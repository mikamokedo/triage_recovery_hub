"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getTickets, requeueTicket } from "../lib/api";
import type { Ticket, PaginatedResponse, TicketFilterOptions } from "../types";

import { TicketItem } from "../components/ticket/TicketItem";

export default function HomePage() {
  const [data, setData] = useState<PaginatedResponse<Ticket> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<TicketFilterOptions>({});
  const [search, setSearch] = useState(""); // Local search state for input
  const limit = 5;

  const fetchTickets = async (pageNum: number = page, currentFilters: TicketFilterOptions = filters) => {
    try {
      setLoading(true);
      const result = await getTickets(pageNum, limit, currentFilters);
      setData(result);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch tickets");
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch and polling
  useEffect(() => {
    fetchTickets(page, filters);
    const interval = setInterval(() => fetchTickets(page, filters), 10000);
    return () => clearInterval(interval);
  }, [page, filters]);

  const handleRequeue = async (id: string) => {
    try {
      await requeueTicket(id);
      await fetchTickets(page, filters);
    } catch (err) {
      console.error("Failed to requeue ticket:", err);
    }
  };

  const handleFilterChange = (key: keyof TicketFilterOptions, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value || undefined }));
    setPage(1); // Reset to first page
  };

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    handleFilterChange("search", search);
  };

  const totalPages = data ? Math.ceil(data.pagination.total / limit) : 1;

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setPage(newPage);
    }
  };

  return (
    <main className="container">
      <header className="header">
        <h1>Triage Recovery Hub</h1>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
            {data?.pagination.total ?? 0} tickets
          </span>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="filter-bar">
        <form className="filter-group" onSubmit={handleSearchSubmit}>
          <span className="filter-label">Search:</span>
          <input
            type="text"
            className="filter-input"
            placeholder="Title or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: "200px" }}
          />
          <button type="submit" className="btn btn-secondary" style={{ padding: "0.5rem 1rem" }}>
            Search
          </button>
        </form>

        <div className="filter-group">
          <span className="filter-label">Category:</span>
          <select
            className="filter-select"
            value={filters.category || ""}
            onChange={(e) => handleFilterChange("category", e.target.value)}
          >
            <option value="">All Categories</option>
            <option value="BILLING">Billing</option>
            <option value="TECHNICAL">Technical</option>
            <option value="FEATURE_REQUEST">Feature Request</option>
          </select>
        </div>

        <div className="filter-group">
          <span className="filter-label">Status:</span>
          <select
            className="filter-select"
            value={filters.status || ""}
            onChange={(e) => handleFilterChange("status", e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="READY">Ready</option>
            <option value="RESOLVED">Resolved</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>

        <div className="filter-group">
          <span className="filter-label">Urgency:</span>
          <select
            className="filter-select"
            value={filters.urgency || ""}
            onChange={(e) => handleFilterChange("urgency", e.target.value)}
          >
            <option value="">All Urgency</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        <div className="filter-actions">
          <button
            className="btn btn-secondary"
            onClick={() => {
              setFilters({});
              setSearch("");
              setPage(1);
            }}
            style={{ fontSize: "0.8rem", padding: "0.4rem 0.8rem" }}
          >
            Clear Filters
          </button>
        </div>
      </div>

      {loading && !data ? (
        <div className="loading">
          <div className="spinner" />
          Loading tickets...
        </div>
      ) : error ? (
        <div className="empty-state">
          <h2>⚠️ Error</h2>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={() => fetchTickets(page)} style={{ marginTop: "1rem" }}>
            Retry
          </button>
        </div>
      ) : data?.items.length === 0 ? (
        <div className="empty-state">
          <h2>📭 No tickets found</h2>
          <p>Try adjusting your filters or create a new ticket.</p>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="ticket-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Created Time</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th>Urgency</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data?.items.map((ticket) => (
                  <TicketItem key={ticket.id} ticket={ticket} onRequeue={handleRequeue} />
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pagination">
              <button className="btn btn-secondary" onClick={() => handlePageChange(page - 1)} disabled={page === 1}>
                ← Prev
              </button>
              <span className="pagination-info">
                Page {page} of {totalPages}
              </span>
              <button
                className="btn btn-secondary"
                onClick={() => handlePageChange(page + 1)}
                disabled={page === totalPages}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
