"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { getTicket, updateTicket } from "../../../lib/api";
import type { Ticket } from "../../../types";
import ConfirmModal from "../../../components/ticket/ConfirmModal";

// Urgency indicator component
function UrgencyIndicator({ urgency }: { urgency: string | null }) {
  const className = urgency ? `urgency-indicator urgency-${urgency.toLowerCase()}` : "urgency-indicator";
  return <span className={className} title={urgency || "Unknown"} />;
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-status-${status.toLowerCase()}`}>{status}</span>;
}

// Category badge component
function CategoryBadge({ category }: { category: string | null }) {
  if (!category) return null;
  return <span className={`badge badge-category-${category.toLowerCase()}`}>{category.replace("_", " ")}</span>;
}

// Sentiment display
function SentimentDisplay({ sentiment }: { sentiment: number | null }) {
  if (sentiment === null) return <span style={{ color: "var(--text-muted)" }}>—</span>;

  const percentage = (sentiment / 10) * 100;
  const color =
    sentiment >= 7 ? "var(--urgency-low)" : sentiment >= 4 ? "var(--urgency-medium)" : "var(--urgency-high)";

  return (
    <div className="sentiment-bar">
      <span>{sentiment}/10</span>
      <div className="sentiment-bar-track">
        <div className="sentiment-bar-fill" style={{ width: `${percentage}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

// Toast notification component
function Toast({ message, type, onClose }: { message: string; type: "success" | "error"; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`toast toast-${type}`}>
      {type === "success" ? "✅" : "❌"} {message}
    </div>
  );
}

export default function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draftResponse, setDraftResponse] = useState("");
  const [saving, setSaving] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [showResolveConfirm, setShowResolveConfirm] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  useEffect(() => {
    async function fetchTicket() {
      try {
        setLoading(true);
        const result = await getTicket(id);
        setTicket(result.ticket);
        setDraftResponse(result.ticket.draftResponse || "");
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch ticket");
      } finally {
        setLoading(false);
      }
    }
    fetchTicket();
  }, [id]);

  const handleSaveDraft = async () => {
    if (!ticket) return;

    setSaving(true);
    try {
      const result = await updateTicket(ticket.id, { draftResponse });
      setTicket(result.ticket);
      setToast({ message: "Draft saved successfully", type: "success" });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to save",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async () => {
    if (!ticket) return;

    setShowResolveConfirm(false);
    setResolving(true);
    try {
      const result = await updateTicket(ticket.id, {
        draftResponse,
        status: "RESOLVED",
      });
      setTicket(result.ticket);
      setToast({ message: "Ticket resolved!", type: "success" });
    } catch (err) {
      setToast({
        message: err instanceof Error ? err.message : "Failed to resolve",
        type: "error",
      });
    } finally {
      setResolving(false);
    }
  };

  const openResolveConfirm = () => {
    setShowResolveConfirm(true);
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString();
  };

  if (loading) {
    return (
      <main className="container">
        <div className="loading">
          <div className="spinner" />
          Loading ticket...
        </div>
      </main>
    );
  }

  if (error || !ticket) {
    return (
      <main className="container">
        <div className="detail-header">
          <Link href="/" className="back-link">
            ← Back to tickets
          </Link>
        </div>
        <div className="empty-state">
          <h2>⚠️ Error</h2>
          <p>{error || "Ticket not found"}</p>
        </div>
      </main>
    );
  }

  const isResolved = ticket.status === "RESOLVED";
  const canEdit = ticket.status === "READY";
  const isPending = ticket.status === "PENDING";

  return (
    <main className="container">
      <div className="detail-header">
        <Link href="/" className="back-link">
          ← Back to tickets
        </Link>
      </div>

      <div className="detail-content">
        <h1 className="detail-title">
          <UrgencyIndicator urgency={ticket.urgency} />
          {ticket.title}
          <StatusBadge status={ticket.status} />
        </h1>

        <div className="detail-info">
          <div className="detail-info-item">
            <span className="detail-info-label">Category</span>
            <span className="detail-info-value">
              <CategoryBadge category={ticket.category} />
              {!ticket.category && "—"}
            </span>
          </div>
          <div className="detail-info-item">
            <span className="detail-info-label">Sentiment</span>
            <span className="detail-info-value">
              <SentimentDisplay sentiment={ticket.sentiment} />
            </span>
          </div>
          <div className="detail-info-item">
            <span className="detail-info-label">Urgency</span>
            <span className="detail-info-value">{ticket.urgency || "—"}</span>
          </div>
          <div className="detail-info-item">
            <span className="detail-info-label">Created</span>
            <span className="detail-info-value">{formatDate(ticket.createdAt)}</span>
          </div>
        </div>

        {ticket.title && (
          <div className="detail-section">
            <h3 className="detail-section-title">Title</h3>
            <div className="detail-description">{ticket.title}</div>
          </div>
        )}

        {ticket.description && (
          <div className="detail-section">
            <h3 className="detail-section-title">Description</h3>
            <div className="detail-description">{ticket.description}</div>
          </div>
        )}

        <div className="detail-section">
          <h3 className="detail-section-title">{isPending ? "AI Response (Processing...)" : "AI Draft Response"}</h3>
          {isPending ? (
            <div className="detail-description" style={{ fontStyle: "italic", color: "var(--text-muted)" }}>
              <div className="spinner" style={{ display: "inline-block", marginRight: "0.5rem" }} />
              AI is processing this ticket...
            </div>
          ) : (
            <textarea
              className="textarea"
              value={draftResponse}
              onChange={(e) => setDraftResponse(e.target.value)}
              disabled={!canEdit}
              placeholder={ticket.draftResponse ? undefined : "No AI response generated"}
            />
          )}
        </div>

        {!isPending && (
          <div className="detail-actions">
            {canEdit && (
              <>
                <button
                  className="btn btn-secondary"
                  onClick={handleSaveDraft}
                  disabled={saving || draftResponse === ticket.draftResponse}
                >
                  {saving ? "Saving..." : "💾 Save Draft"}
                </button>
                <button className="btn btn-success" onClick={openResolveConfirm} disabled={resolving}>
                  {resolving ? "Resolving..." : "✅ Resolve"}
                </button>
              </>
            )}
            {isResolved && <span style={{ color: "var(--text-secondary)" }}>✅ This ticket has been resolved</span>}
            {ticket.status === "FAILED" && (
              <span style={{ color: "var(--urgency-high)" }}>⚠️ AI processing failed. Return to list to requeue.</span>
            )}
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {showResolveConfirm && (
        <ConfirmModal
          title="Resolve Ticket"
          message="Are you sure you want to resolve this ticket? This will send the current draft response to the customer and mark the ticket as resolved."
          confirmText="Confirm Resolve"
          confirmVariant="success"
          onConfirm={handleResolve}
          onCancel={() => setShowResolveConfirm(false)}
        />
      )}
    </main>
  );
}
