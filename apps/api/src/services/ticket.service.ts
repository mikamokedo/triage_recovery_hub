import { prisma, Ticket, TicketStatus, TicketCategory, UrgencyLevel } from "@triage/db";
import { triageQueue } from "../queues";
import { CreateTicketInput, UpdateTicketInput } from "../schemas/ticket.schema";
import { DEFAULT_PAGE, DEFAULT_LIMIT } from "../utils/constants";
import { MAX_ATTEMPTS } from "../utils/constants/worker";

// Result type for AI triage processing
export type TriageResult = {
  category: TicketCategory;
  sentiment: number;
  urgency: UrgencyLevel;
  draftResponse: string;
};

// Custom error for not found
export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

// Custom error for invalid state (e.g. requeue non-FAILED ticket)
export class InvalidStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidStateError";
  }
}

// Filter options
export type TicketFilterOptions = {
  search?: string;
  category?: TicketCategory;
  status?: TicketStatus;
  urgency?: UrgencyLevel;
  sentiment?: number;
};

// Pagination options and result
export type PaginationOptions = {
  page: number;
  limit: number;
} & TicketFilterOptions;

export type PaginatedResult<T> = {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};

export const ticketService = {
  /**
   * Create a new ticket and enqueue for AI processing
   */
  async create(input: CreateTicketInput): Promise<Ticket> {
    const ticket = await prisma.ticket.create({
      data: {
        title: input.title,
        description: input.description,
      },
    });

    // Enqueue for background AI processing
    await triageQueue.add(
      "process-ticket",
      { ticketId: ticket.id },
      {
        attempts: MAX_ATTEMPTS,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
      },
    );

    return ticket;
  },

  /**
   * Get tickets with pagination and filtering, ordered by creation date (newest first)
   */
  async findAll(
    options: PaginationOptions = { page: DEFAULT_PAGE, limit: DEFAULT_LIMIT },
  ): Promise<PaginatedResult<Ticket>> {
    const { page, limit, search, category, status, urgency, sentiment } = options;
    const skip = (page - 1) * limit;

    const where: any = {};

    if (status) where.status = status;
    if (category) where.category = category;
    if (urgency) where.urgency = urgency;
    if (sentiment !== undefined) where.sentiment = sentiment;

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const [tickets, total] = await Promise.all([
      prisma.ticket.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.ticket.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      items: tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  },

  /**
   * Get a single ticket by ID
   */
  async findById(id: string): Promise<Ticket> {
    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      throw new NotFoundError("Ticket not found");
    }

    return ticket;
  },

  /**
   * Update a ticket (agent edits draft or resolves)
   */
  async update(id: string, input: UpdateTicketInput): Promise<Ticket> {
    // Check if ticket exists first
    const existing = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundError("Ticket not found");
    }

    return prisma.ticket.update({
      where: { id },
      data: input,
    });
  },

  /**
   * Update ticket with AI triage results (called by worker)
   */
  async applyTriageResult(id: string, result: TriageResult): Promise<Ticket> {
    return prisma.ticket.update({
      where: { id },
      data: {
        category: result.category,
        sentiment: result.sentiment,
        urgency: result.urgency,
        draftResponse: result.draftResponse,
        status: TicketStatus.READY,
      },
    });
  },

  /**
   * Mark ticket as failed (AI processing failed after retries)
   */
  async markFailed(id: string, errorMessage: string): Promise<Ticket> {
    return prisma.ticket.update({
      where: { id },
      data: {
        status: TicketStatus.FAILED,
        draftResponse: `[AI Processing Failed] ${errorMessage}`,
      },
    });
  },

  /**
   * Requeue a FAILED ticket for AI processing (manager action)
   */
  async requeue(id: string): Promise<Ticket> {
    const ticket = await prisma.ticket.findUnique({
      where: { id },
    });

    if (!ticket) {
      throw new NotFoundError("Ticket not found");
    }

    if (ticket.status !== TicketStatus.FAILED) {
      throw new InvalidStateError("Only FAILED tickets can be requeued. Current status: " + ticket.status);
    }

    const updated = await prisma.ticket.update({
      where: { id },
      data: {
        status: TicketStatus.PENDING,
        draftResponse: null,
        category: null,
        sentiment: null,
        urgency: null,
      },
    });

    await triageQueue.add(
      "process-ticket",
      { ticketId: id },
      {
        attempts: MAX_ATTEMPTS,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
      },
    );

    return updated;
  },
};
