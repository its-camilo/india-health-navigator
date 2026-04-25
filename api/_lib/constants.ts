/**
 * Unity Catalog table and column names for vf_hackathon_dataset_india_large (Genie-aligned).
 * If SQL fails with "unresolved column", confirm names/types in Databricks and adjust here.
 */
export const TABLE_REF = "`workspace`.`default`.`vf_hackathon_dataset_india_large`";
/** Single-table alias for SELECT * projection in generated SQL. */
export const TABLE_ALIAS = "fac";
export const COL_NAME = "name";
export const COL_LAT = "latitude";
export const COL_LNG = "longitude";
export const COL_STATE = "address_stateOrRegion";
export const COL_DISTRICT = "address_city";
export const COL_DESCRIPTION = "description";
export const COL_PROCEDURE = "procedure";
export const COL_SPECIALTIES = "specialties";
export const COL_CAPABILITY = "capability";
export const COL_EQUIPMENT = "equipment";
export const COL_CAPACITY = "capacity";
export const COL_DOCTORS = "numberDoctors";
export const COL_STAFF = "affiliated_staff_presence";

export const SQL_LIMIT = 15;
export const MAX_QUERY_LEN = 200;
/** Max tokens after stop-word filter for token fallback SQL. */
export const MAX_TOKEN_FALLBACK = 8;

/** Rural hybrid: capacity branch threshold (Strategy B). */
export const RURAL_CAPACITY_THRESHOLD =
  Number(process.env.API_RURAL_CAPACITY_MAX ?? "30") || 30;
export const SMALL_FACILITY_CAPACITY_MAX =
  Number(process.env.API_SMALL_FACILITY_CAPACITY_MAX ?? "50") || 50;

/** India-ish bounds for validating user-supplied coordinates (degrees). */
export const INDIA_LAT_MIN = 6;
export const INDIA_LAT_MAX = 37;
export const INDIA_LNG_MIN = 68;
export const INDIA_LNG_MAX = 98;

export const STOP_WORDS = new Set([
  "in",
  "with",
  "a",
  "for",
  "and",
  "the",
  "of",
  "en",
  "con",
  "de",
  "el",
  "la",
  "los",
  "las",
  "para",
  "to",
  "an",
  "or",
  "on",
  "at",
  "by",
  "from",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "must",
  "shall",
  "can",
  "cannot",
  "need",
  "want",
  "like",
  "just",
  "also",
  "only",
  "even",
  "not",
  "no",
  "yes",
  "all",
  "any",
  "some",
  "such",
  "than",
  "too",
  "very",
  "when",
  "where",
  "which",
  "who",
  "whom",
  "this",
  "that",
  "these",
  "those",
  "what",
  "how",
  "why",
  "there",
  "here",
  "then",
  "now",
  "into",
  "onto",
  "over",
  "under",
  "again",
  "once",
  "both",
  "each",
  "few",
  "more",
  "most",
  "other",
  "another",
  "such",
  "own",
  "same",
  "so",
  "if",
  "about",
  "above",
  "below",
  "between",
  "through",
  "during",
  "before",
  "after",
  "while",
  "within",
  "without",
  "against",
  "among",
  "perform",
  "typically",
  "leverages",
  "parttime",
  "find",
  "show",
  "give",
  "get",
  "list",
  "search",
  "looking",
  "look",
  "nearest",
  "near",
  "close",
  "best",
  "good",
  "top",
  "please",
  "help",
  "me",
  "my",
  "we",
  "our",
  "you",
  "your",
  "they",
  "their",
  "hospital",
  "hospitals",
  "facility",
  "facilities",
  "clinic",
  "clinics",
  "center",
  "centre",
  "medical",
  "health",
  "care",
  "doctor",
  "doctors",
  "patient",
  "patients",
  "service",
  "services",
  "need",
  "needs",
  "want",
  "wants",
  "tell",
  "tellme",
  "using",
  "use",
  "used",
  "make",
  "made",
  "way",
  "well",
  "still",
  "back",
  "out",
  "up",
  "down",
  "off",
  "per",
  "via",
  "across",
  "around",
  "amongst",
  "within",
  "wherein",
  "whose",
  "whilst",
  "although",
  "because",
  "since",
  "until",
  "unless",
  "whether",
  "either",
  "neither",
  "nor",
  "yet",
  "ever",
  "never",
  "always",
  "sometimes",
  "often",
  "maybe",
  "perhaps",
  "quite",
  "rather",
  "really",
  "actually",
  "basically",
  "generally",
  "specifically",
  "especially",
  "probably",
  "possibly",
  "definitely",
  "certainly",
  "clearly",
  "simply",
  "just",
  "ever",
  "even",
  "still",
  "already",
  "soon",
  "today",
  "tomorrow",
  "something",
  "anything",
  "everything",
  "nothing",
  "someone",
  "anyone",
  "everyone",
  "somewhere",
  "anywhere",
  "everywhere",
]);

export function escapeSqlString(s: string): string {
  return s.replace(/'/g, "''");
}

export function selectColumnsSql(): string {
  return [
    COL_NAME,
    COL_LAT,
    COL_LNG,
    COL_STATE,
    COL_DISTRICT,
    COL_DESCRIPTION,
    COL_PROCEDURE,
    `COALESCE(TRY_CAST(${COL_DOCTORS} AS INT), 0) AS doctors_norm`,
    COL_STAFF,
  ].join(", ");
}

/** Full row plus normalized doctor count for mapping. */
export function selectStarWithDoctorsNormSql(): string {
  return `${TABLE_ALIAS}.*, COALESCE(TRY_CAST(${TABLE_ALIAS}.${COL_DOCTORS} AS INT), 0) AS doctors_norm`;
}

export function fromClauseAliased(): string {
  return `FROM ${TABLE_REF} AS ${TABLE_ALIAS}`;
}

/** Legacy single haystack (state + city + description + procedure). */
export function haystackExpr(): string {
  return `LOWER(CONCAT_WS(' ', COALESCE(CAST(${COL_STATE} AS STRING), ''), COALESCE(CAST(${COL_DISTRICT} AS STRING), ''), COALESCE(CAST(${COL_DESCRIPTION} AS STRING), ''), COALESCE(CAST(${COL_PROCEDURE} AS STRING), '')))`;
}
