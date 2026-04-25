/** JSON-safe view of a Databricks row (BigInt, Date, nested plain objects). */
export function serializeRowForJson(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(raw)) {
    out[key] = serializeValue(raw[key]);
  }
  return out;
}

function serializeValue(v: unknown): unknown {
  if (v === null || v === undefined) return null;
  if (typeof v === "bigint") return v.toString();
  if (typeof v === "number" || typeof v === "boolean" || typeof v === "string")
    return v;
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(serializeValue);
  if (typeof v === "object") {
    if (typeof Buffer !== "undefined" && Buffer.isBuffer(v))
      return v.toString("base64");
    const o = v as Record<string, unknown>;
    if (
      Object.getPrototypeOf(o) === Object.prototype ||
      o.constructor?.name === "Object"
    ) {
      const inner: Record<string, unknown> = {};
      for (const k of Object.keys(o)) inner[k] = serializeValue(o[k]);
      return inner;
    }
  }
  return String(v);
}
