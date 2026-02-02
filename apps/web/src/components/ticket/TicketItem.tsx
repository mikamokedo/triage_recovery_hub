import React, { useState } from "react";
import type { Ticket } from "../../types";
import { CategoryBadge } from "./CategoryBadge";
import { StatusBadge } from "./StatusBadge";
import { SentimentDisplay } from "./SentimentDisplay";
import { UrgencyIndicator } from "./UrgencyIndicator";
import { formatRelativeTime } from "../../lib/utils";

export function TicketItem({ ticket, onRequeue }: { ticket: Ticket; onRequeue: (id: string) => Promise<void> }) {
  const [isRequeuing, setIsRequeuing] = useState(false);

  const handleRequeue = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsRequeuing(true);
    try {
      await onRequeue(ticket.id);
    } finally {
      setIsRequeuing(false);
    }
  };

  return (
    <tr
      className="ticket-row"
      onClick={() => (window.location.href = `/tickets/${ticket.id}`)}
      style={{ cursor: "pointer" }}
    >
      <td className="col-title">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span>{ticket.title}</span>
        </div>
      </td>
      <td className="col-created">{formatRelativeTime(ticket.createdAt)}</td>
      <td className="col-category">
        <CategoryBadge category={ticket.category} />
      </td>
      <td className="col-status">
        <StatusBadge status={ticket.status} />
      </td>
      <td className="col-score">
        <SentimentDisplay sentiment={ticket.sentiment} />
      </td>
      <td className="col-urgency">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <UrgencyIndicator urgency={ticket.urgency} />
          <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>{ticket.urgency || "—"}</span>
        </div>
      </td>
      <td className="col-actions">
        {ticket.status === "FAILED" && (
          <button
            className="btn btn-danger btn-sm"
            onClick={handleRequeue}
            disabled={isRequeuing}
            style={{ padding: "0.25rem 0.5rem", fontSize: "0.75rem" }}
          >
            {isRequeuing ? "..." : "🔄"}
          </button>
        )}
      </td>
    </tr>
  );
}
