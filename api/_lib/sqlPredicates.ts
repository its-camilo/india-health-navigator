import {
  COL_CAPABILITY,
  COL_DESCRIPTION,
  COL_EQUIPMENT,
  COL_NAME,
  COL_PROCEDURE,
  COL_SPECIALTIES,
  escapeSqlString,
} from "./constants.js";

const MEDICAL_TEXT_COLS = [
  COL_PROCEDURE,
  COL_SPECIALTIES,
  COL_CAPABILITY,
  COL_EQUIPMENT,
  COL_DESCRIPTION,
] as const;

/**
 * Safe LIKE on string/JSON-as-text columns: skip literal "null", empty, [].
 */
export function dirtyLowerLike(columnSql: string, tokenLower: string): string {
  const lit = escapeSqlString(tokenLower.toLowerCase());
  return `(
    CAST(${columnSql} AS STRING) IS NOT NULL
    AND TRIM(CAST(${columnSql} AS STRING)) <> ''
    AND LOWER(TRIM(CAST(${columnSql} AS STRING))) NOT IN ('null', '[]', '{}', 'n/a', 'na', 'none')
    AND LOWER(TRIM(CAST(${columnSql} AS STRING))) LIKE '%${lit}%'
  )`;
}

/** OR across procedure, specialties, capability, equipment, description for one token. */
export function medicalTermOrGroup(tokenLower: string): string {
  const parts = MEDICAL_TEXT_COLS.map((c) => dirtyLowerLike(c, tokenLower));
  return `(${parts.join(" OR ")})`;
}

/** OR across multiple search tokens (each token = one medicalTermOrGroup). */
export function medicalTermsCombinedOr(terms: string[]): string {
  const groups = terms
    .map((t) => t.toLowerCase().trim())
    .filter((t) => t.length >= 2)
    .map((t) => medicalTermOrGroup(t));
  if (groups.length === 0) return "";
  if (groups.length === 1) return groups[0]!;
  return `(${groups.join(" OR ")})`;
}

export function icuCapabilityOrDescription(): string {
  return `(${dirtyLowerLike(COL_CAPABILITY, "icu")} OR ${dirtyLowerLike(COL_EQUIPMENT, "icu")} OR ${dirtyLowerLike(COL_DESCRIPTION, "icu")})`;
}

export function emergency247OrDescription(): string {
  return `(
    ${dirtyLowerLike(COL_CAPABILITY, "24")}
    OR ${dirtyLowerLike(COL_DESCRIPTION, "24")}
    OR ${dirtyLowerLike(COL_DESCRIPTION, "24/7")}
    OR ${dirtyLowerLike(COL_DESCRIPTION, "24x7")}
    OR ${dirtyLowerLike(COL_DESCRIPTION, "round the clock")}
  )`;
}

export function affordableProxy(): string {
  return `(
    ${dirtyLowerLike(COL_DESCRIPTION, "government")}
    OR ${dirtyLowerLike(COL_NAME, "government")}
    OR ${dirtyLowerLike(COL_DESCRIPTION, "affordable")}
    OR ${dirtyLowerLike(COL_DESCRIPTION, "subsid")}
  )`;
}
