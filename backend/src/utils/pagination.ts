export interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

/**
 * Clamp pagination inputs so a caller cannot request negative pages or
 * enormous page sizes (which can exhaust the database / server).
 */
export const parsePagination = (
  pageRaw: unknown,
  limitRaw: unknown,
  defaultLimit = 20,
  maxLimit = 100
): Pagination => {
  const page = Math.max(1, Number(pageRaw) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number(limitRaw) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};
