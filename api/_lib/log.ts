/** Set API_SEARCH_LOG_VERBOSE=0 to silence [api/search] logs. */
const VERBOSE = process.env.API_SEARCH_LOG_VERBOSE !== "0";

export function slog(
  step: string,
  data: Record<string, unknown> & { sql?: string },
): void {
  if (!VERBOSE) return;
  const copy: Record<string, unknown> = { ...data };
  if (typeof copy.sql === "string" && copy.sql.length > 800) {
    copy.sql = `${(copy.sql as string).slice(0, 800)}…(${(copy.sql as string).length} chars total)`;
  }
  console.log(
    `[api/search] ${step}`,
    JSON.stringify(copy, (_, v) => (typeof v === "bigint" ? v.toString() : v)),
  );
}
