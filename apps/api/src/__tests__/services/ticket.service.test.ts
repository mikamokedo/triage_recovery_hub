import { ticketService, TriageResult } from "../../services/ticket.service";
import { prisma, TicketStatus, TicketCategory, UrgencyLevel } from "@triage/db";
import { triageQueue } from "../../queues";

// Mock dependencies
jest.mock("@triage/db", () => ({
  prisma: {
    ticket: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
  },
  TicketStatus: {
    PENDING: "PENDING",
    READY: "READY",
    RESOLVED: "RESOLVED",
    FAILED: "FAILED",
  },
  TicketCategory: {
    BILLING: "BILLING",
    TECHNICAL: "TECHNICAL",
    FEATURE_REQUEST: "FEATURE_REQUEST",
  },
  UrgencyLevel: {
    HIGH: "HIGH",
    MEDIUM: "MEDIUM",
    LOW: "LOW",
  },
}));

jest.mock("../../queues", () => ({
  triageQueue: {
    add: jest.fn(),
  },
}));

const mockPrisma = prisma as jest.Mocked<typeof prisma>;
const mockQueue = triageQueue as jest.Mocked<typeof triageQueue>;

describe("ticketService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("create", () => {
    it("should create a ticket and enqueue for AI processing", async () => {
      const mockTicket = {
        id: "ticket-123",
        title: "Test ticket",
        description: "Test description",
        status: TicketStatus.PENDING,
        category: null,
        sentiment: null,
        urgency: null,
        draftResponse: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.ticket.create as jest.Mock).mockResolvedValue(mockTicket);
      (mockQueue.add as jest.Mock).mockResolvedValue({});

      const result = await ticketService.create({
        title: "Test ticket",
        description: "Test description",
      });

      expect(result).toEqual(mockTicket);
      expect(mockPrisma.ticket.create).toHaveBeenCalledWith({
        data: {
          title: "Test ticket",
          description: "Test description",
        },
      });
      expect(mockQueue.add).toHaveBeenCalledWith(
        "process-ticket",
        { ticketId: "ticket-123" },
        expect.objectContaining({
          delay: 6000,
          attempts: expect.any(Number),
          backoff: expect.objectContaining({
            type: "fixed",
            delay: 2000,
          }),
        }),
      );
    });

    it("should create a ticket without description", async () => {
      const mockTicket = {
        id: "ticket-456",
        title: "Title only",
        description: undefined,
        status: TicketStatus.PENDING,
        category: null,
        sentiment: null,
        urgency: null,
        draftResponse: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.ticket.create as jest.Mock).mockResolvedValue(mockTicket);
      (mockQueue.add as jest.Mock).mockResolvedValue({});

      const result = await ticketService.create({ title: "Title only" });

      expect(result.title).toBe("Title only");
      expect(mockQueue.add).toHaveBeenCalled();
    });
  });

  describe("findById", () => {
    it("should return ticket when found", async () => {
      const mockTicket = {
        id: "ticket-123",
        title: "Test",
        status: TicketStatus.READY,
      };

      (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(mockTicket);

      const result = await ticketService.findById("ticket-123");

      expect(result).toEqual(mockTicket);
      expect(mockPrisma.ticket.findUnique).toHaveBeenCalledWith({
        where: { id: "ticket-123" },
      });
    });

    it("should throw NotFoundError when ticket does not exist", async () => {
      (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(ticketService.findById("nonexistent")).rejects.toThrow("Ticket not found");
    });
  });

  describe("update", () => {
    it("should update ticket when it exists", async () => {
      const existingTicket = { id: "ticket-123", title: "Test" };
      const updatedTicket = {
        ...existingTicket,
        draftResponse: "Updated response",
        status: TicketStatus.RESOLVED,
      };

      (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(existingTicket);
      (mockPrisma.ticket.update as jest.Mock).mockResolvedValue(updatedTicket);

      const result = await ticketService.update("ticket-123", {
        draftResponse: "Updated response",
        status: TicketStatus.RESOLVED,
      });

      expect(result.draftResponse).toBe("Updated response");
      expect(result.status).toBe(TicketStatus.RESOLVED);
    });

    it("should throw NotFoundError when updating non-existent ticket", async () => {
      (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(ticketService.update("nonexistent", { draftResponse: "Test" })).rejects.toThrow("Ticket not found");
    });
  });

  describe("applyTriageResult", () => {
    it("should update ticket with AI triage results", async () => {
      const triageResult: TriageResult = {
        category: TicketCategory.BILLING,
        sentiment: 3,
        urgency: UrgencyLevel.HIGH,
        draftResponse: "We apologize for the billing issue.",
      };

      const updatedTicket = {
        id: "ticket-123",
        ...triageResult,
        status: TicketStatus.READY,
      };

      (mockPrisma.ticket.update as jest.Mock).mockResolvedValue(updatedTicket);

      const result = await ticketService.applyTriageResult("ticket-123", triageResult);

      expect(result.category).toBe(TicketCategory.BILLING);
      expect(result.urgency).toBe(UrgencyLevel.HIGH);
      expect(result.status).toBe(TicketStatus.READY);
      expect(mockPrisma.ticket.update).toHaveBeenCalledWith({
        where: { id: "ticket-123" },
        data: {
          category: TicketCategory.BILLING,
          sentiment: 3,
          urgency: UrgencyLevel.HIGH,
          draftResponse: "We apologize for the billing issue.",
          status: TicketStatus.READY,
        },
      });
    });
  });

  describe("markFailed", () => {
    it("should mark ticket as failed with error message", async () => {
      const failedTicket = {
        id: "ticket-123",
        status: TicketStatus.FAILED,
        draftResponse: "[AI Processing Failed] API timeout",
      };

      (mockPrisma.ticket.update as jest.Mock).mockResolvedValue(failedTicket);

      const result = await ticketService.markFailed("ticket-123", "API timeout");

      expect(result.status).toBe(TicketStatus.FAILED);
      expect(result.draftResponse).toContain("API timeout");
      expect(mockPrisma.ticket.update).toHaveBeenCalledWith({
        where: { id: "ticket-123" },
        data: {
          status: TicketStatus.FAILED,
          draftResponse: "[AI Processing Failed] API timeout",
        },
      });
    });
  });

  describe("requeue", () => {
    it("should requeue a FAILED ticket for AI processing", async () => {
      const failedTicket = {
        id: "ticket-123",
        status: TicketStatus.FAILED,
      };
      const requeuedTicket = {
        ...failedTicket,
        status: TicketStatus.PENDING,
        draftResponse: null,
        category: null,
        sentiment: null,
        urgency: null,
      };

      (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(failedTicket);
      (mockPrisma.ticket.update as jest.Mock).mockResolvedValue(requeuedTicket);
      (mockQueue.add as jest.Mock).mockResolvedValue({});

      const result = await ticketService.requeue("ticket-123");

      expect(result.status).toBe(TicketStatus.PENDING);
      expect(mockQueue.add).toHaveBeenCalledWith(
        "process-ticket",
        { ticketId: "ticket-123" },
        expect.objectContaining({
          attempts: expect.any(Number),
          backoff: expect.objectContaining({
            type: "exponential",
          }),
        }),
      );
    });

    it("should throw NotFoundError when requeuing non-existent ticket", async () => {
      (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(ticketService.requeue("nonexistent")).rejects.toThrow("Ticket not found");
    });

    it("should throw InvalidStateError when requeuing non-FAILED ticket", async () => {
      const pendingTicket = {
        id: "ticket-123",
        status: TicketStatus.PENDING,
      };

      (mockPrisma.ticket.findUnique as jest.Mock).mockResolvedValue(pendingTicket);

      await expect(ticketService.requeue("ticket-123")).rejects.toThrow("Only FAILED tickets can be requeued");
    });
  });

  describe("findAll", () => {
    it("should return paginated tickets", async () => {
      const mockTickets = [
        { id: "1", title: "Ticket 1" },
        { id: "2", title: "Ticket 2" },
      ];

      (mockPrisma.ticket.findMany as jest.Mock).mockResolvedValue(mockTickets);
      (mockPrisma.ticket.count as jest.Mock).mockResolvedValue(50);

      const result = await ticketService.findAll({ page: 1, limit: 10 });

      expect(result.items).toHaveLength(2);
      expect(result.pagination.total).toBe(50);
      expect(result.pagination.totalPages).toBe(5);
      expect(result.pagination.hasNext).toBe(true);
      expect(result.pagination.hasPrev).toBe(false);
    });

    it("should apply filters correctly", async () => {
      (mockPrisma.ticket.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.ticket.count as jest.Mock).mockResolvedValue(0);

      await ticketService.findAll({
        page: 1,
        limit: 10,
        category: TicketCategory.BILLING,
        status: TicketStatus.READY,
        urgency: UrgencyLevel.HIGH,
      });

      expect(mockPrisma.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            category: TicketCategory.BILLING,
            status: TicketStatus.READY,
            urgency: UrgencyLevel.HIGH,
          }),
        }),
      );
    });

    it("should apply search filter to title and description", async () => {
      (mockPrisma.ticket.findMany as jest.Mock).mockResolvedValue([]);
      (mockPrisma.ticket.count as jest.Mock).mockResolvedValue(0);

      await ticketService.findAll({
        page: 1,
        limit: 10,
        search: "billing",
      });

      expect(mockPrisma.ticket.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { title: { contains: "billing", mode: "insensitive" } },
              { description: { contains: "billing", mode: "insensitive" } },
            ],
          }),
        }),
      );
    });
  });
});
