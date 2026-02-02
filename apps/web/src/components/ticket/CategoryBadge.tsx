import React from "react";

export function CategoryBadge({ category }: { category: string | null }) {
  if (!category) return null;
  return <span className={`badge badge-category-${category.toLowerCase()}`}>{category.replace("_", " ")}</span>;
}
