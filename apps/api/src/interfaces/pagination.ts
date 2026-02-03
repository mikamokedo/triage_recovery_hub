// Pagination options and result
export type PaginationOptions<T> = {
  page: number;
  limit: number;
} & T;

export type PaginatedResult<T> = {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
};
