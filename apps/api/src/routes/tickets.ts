import { Router, Request, Response, NextFunction } from "express";
import { ticketService, NotFoundError, InvalidStateError } from "../services/ticket.service";
import { createTicketSchema, updateTicketSchema, filterTicketSchema } from "../schemas/ticket.schema";
import { DEFAULT_PAGE, DEFAULT_LIMIT, MAX_LIMIT } from "../utils/constants";

export const ticketRouter = Router();

// POST /api/tickets - Create ticket and enqueue for AI processing
ticketRouter.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validate request body
    const validationResult = createTicketSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: validationResult.error.errors,
      });
    }

    const ticket = await ticketService.create(validationResult.data);

    return res.status(201).json({
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      createdAt: ticket.createdAt,
      message: "Ticket created and queued for processing",
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/tickets - List tickets with pagination and filtering
ticketRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Parse query params (convert strings to numbers/enums where needed)
    // Zod's coerce can help, but we defined schemas strictly.
    // Let's manually convert the numeric/enum fields if they are strings
    const query = {
      ...req.query,
      page: req.query.page ? parseInt(req.query.page as string) : undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      sentiment: req.query.sentiment ? parseInt(req.query.sentiment as string) : undefined,
    };

    const validationResult = filterTicketSchema.safeParse(query);

    if (!validationResult.success) {
      return res.status(400).json({
        error: "Invalid query parameters",
        details: validationResult.error.errors,
      });
    }

    const result = await ticketService.findAll(validationResult.data);
    return res.json(result);
  } catch (error) {
    next(error);
  }
});

// POST /api/tickets/:id/requeue - Requeue FAILED ticket for AI processing (manager action)
ticketRouter.post("/:id/requeue", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ticket = await ticketService.requeue(req.params.id as string);
    return res.json({
      ticket,
      message: "Ticket requeued for processing",
    });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return res.status(404).json({ error: error.message });
    }
    if (error instanceof InvalidStateError) {
      return res.status(400).json({ error: error.message });
    }
    next(error);
  }
});

// GET /api/tickets/:id - Get single ticket
ticketRouter.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ticket = await ticketService.findById(req.params.id as string);
    return res.json({ ticket });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return res.status(404).json({ error: error.message });
    }
    next(error);
  }
});

// PATCH /api/tickets/:id - Update ticket (agent edits draft or resolves)
ticketRouter.patch("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Validate request body
    const validationResult = updateTicketSchema.safeParse(req.body);

    if (!validationResult.success) {
      return res.status(400).json({
        error: "Validation failed",
        details: validationResult.error.errors,
      });
    }

    const ticket = await ticketService.update(req.params.id as string, validationResult.data);
    return res.json({ ticket });
  } catch (error) {
    if (error instanceof NotFoundError) {
      return res.status(404).json({ error: error.message });
    }
    next(error);
  }
});
