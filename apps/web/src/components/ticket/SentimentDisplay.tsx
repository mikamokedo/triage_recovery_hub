import React from "react";

export function SentimentDisplay({ sentiment }: { sentiment: number | null }) {
  if (sentiment === null) return <span className="text-muted">—</span>;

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
