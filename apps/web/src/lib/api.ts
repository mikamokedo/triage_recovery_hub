// API client for Triage Recovery Hub

import type { Ticket, PaginatedResponse, TicketUpdateInput, TicketFilterOptions } from "../types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `API Error: ${response.status}`);
  }

  return response.json();
}

// Ticket API functions

export async function getTickets(
  page = 1,
  limit = 20,
  filters: TicketFilterOptions = {},
): Promise<PaginatedResponse<Ticket>> {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  if (filters.search) params.append("search", filters.search);
  if (filters.category) params.append("category", filters.category);
  if (filters.status) params.append("status", filters.status);
  if (filters.urgency) params.append("urgency", filters.urgency);
  if (filters.sentiment !== undefined) params.append("sentiment", filters.sentiment.toString());

  return fetchAPI<PaginatedResponse<Ticket>>(`/api/tickets?${params.toString()}`);
}

export async function getTicket(id: string): Promise<{ ticket: Ticket }> {
  return fetchAPI<{ ticket: Ticket }>(`/api/tickets/${id}`);
}

export async function updateTicket(id: string, data: TicketUpdateInput): Promise<{ ticket: Ticket }> {
  return fetchAPI<{ ticket: Ticket }>(`/api/tickets/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function requeueTicket(id: string): Promise<{ ticket: Ticket; message: string }> {
  return fetchAPI<{ ticket: Ticket; message: string }>(`/api/tickets/${id}/requeue`, {
    method: "POST",
  });
}
