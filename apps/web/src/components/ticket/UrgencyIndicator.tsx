import React from "react";

export function UrgencyIndicator({ urgency }: { urgency: string | null }) {
  const className = urgency ? `urgency-indicator urgency-${urgency.toLowerCase()}` : "urgency-indicator";
  return <span className={className} title={urgency || "Unknown"} />;
}
