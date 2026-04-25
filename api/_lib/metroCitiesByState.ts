/**
 * Major urban centers by state/region (lowercase) for rural hybrid SQL (NOT IN).
 * Keys are normalized substrings matched against stateHint (see metroCitiesForState).
 */
export const METRO_CITIES_BY_STATE: Record<string, string[]> = {
  bihar: [
    "patna",
    "gaya",
    "bhagalpur",
    "muzaffarpur",
    "darbhanga",
    "bihar sharif",
  ],
  maharashtra: [
    "mumbai",
    "pune",
    "nagpur",
    "thane",
    "nashik",
    "aurangabad",
    "navi mumbai",
    "kalyan",
    "vasai-virar",
  ],
  delhi: ["new delhi", "delhi", "north west delhi", "south delhi"],
  ncr: ["gurgaon", "gurugram", "noida", "faridabad", "ghaziabad", "greater noida"],
  uttar: ["lucknow", "kanpur", "agra", "varanasi", "meerut", "prayagraj", "allahabad"],
  karnataka: ["bengaluru", "bangalore", "mysuru", "mysore", "mangaluru", "hubli"],
  tamil: ["chennai", "coimbatore", "madurai", "tiruchirappalli", "salem"],
  west: ["kolkata", "howrah"],
  gujarat: ["ahmedabad", "surat", "vadodara", "rajkot"],
  telangana: ["hyderabad"],
  rajasthan: ["jaipur", "jodhpur", "udaipur", "kota"],
  madhya: ["indore", "bhopal", "gwalior", "jabalpur"],
  odisha: ["bhubaneswar", "cuttack", "rourkela"],
  punjab: ["ludhiana", "amritsar", "jalandhar", "patiala"],
};

/** Return metro city list (lowercase) when stateHint matches a known region; else undefined. */
export function metroCitiesForState(stateHint: string | null): string[] | undefined {
  if (!stateHint) return undefined;
  const n = stateHint.toLowerCase().trim();
  if (!n) return undefined;
  if (n.includes("bihar")) return METRO_CITIES_BY_STATE.bihar;
  if (n.includes("maharashtra")) return METRO_CITIES_BY_STATE.maharashtra;
  if (n.includes("delhi") || n === "ncr" || n.includes("national capital"))
    return [...new Set([...METRO_CITIES_BY_STATE.delhi, ...METRO_CITIES_BY_STATE.ncr])];
  if (n.includes("uttar pradesh") || n === "up") return METRO_CITIES_BY_STATE.uttar;
  if (n.includes("karnataka")) return METRO_CITIES_BY_STATE.karnataka;
  if (n.includes("tamil")) return METRO_CITIES_BY_STATE.tamil;
  if (n.includes("west bengal") || n.includes("bengal")) return METRO_CITIES_BY_STATE.west;
  if (n.includes("gujarat")) return METRO_CITIES_BY_STATE.gujarat;
  if (n.includes("telangana")) return METRO_CITIES_BY_STATE.telangana;
  if (n.includes("rajasthan")) return METRO_CITIES_BY_STATE.rajasthan;
  if (n.includes("madhya")) return METRO_CITIES_BY_STATE.madhya;
  if (n.includes("odisha") || n.includes("orissa")) return METRO_CITIES_BY_STATE.odisha;
  if (n.includes("punjab")) return METRO_CITIES_BY_STATE.punjab;
  return undefined;
}
