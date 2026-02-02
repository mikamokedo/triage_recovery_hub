// Shared types for the Triage Recovery Hub frontend

export type TicketStatus = "PENDING" | "READY" | "RESOLVED" | "FAILED";
export type TicketCategory = "BILLING" | "TECHNICAL" | "FEATURE_REQUEST";
export type UrgencyLevel = "HIGH" | "MEDIUM" | "LOW";

export interface Ticket {
  id: string;
  title: string;
  description: string | null;
  status: TicketStatus;
  category: TicketCategory | null;
  sentiment: number | null;
  urgency: UrgencyLevel | null;
  draftResponse: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface TicketUpdateInput {
  draftResponse?: string;
  status?: TicketStatus;
}

export interface TicketFilterOptions {
  search?: string;
  category?: TicketCategory | "";
  status?: TicketStatus | "";
  urgency?: UrgencyLevel | "";
  sentiment?: number;
}
