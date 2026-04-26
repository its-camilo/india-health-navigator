/**
 * Approximate geographic centers for Indian states/UTs (for "data gap" rings only).
 * Keys are normalized: lowercase, collapsed spaces.
 */
const TABLE: Record<string, [number, number]> = {
  "andhra pradesh": [15.9, 79.74],
  "arunachal pradesh": [27.1, 93.62],
  assam: [26.2, 92.94],
  bihar: [25.61, 85.12],
  chhattisgarh: [21.28, 81.87],
  goa: [15.3, 74.12],
  gujarat: [22.67, 71.57],
  haryana: [29.06, 76.09],
  "himachal pradesh": [31.84, 77.17],
  "jammu and kashmir": [33.93, 76.78],
  jharkhand: [23.61, 85.28],
  karnataka: [15.32, 75.72],
  kerala: [10.85, 76.27],
  "madhya pradesh": [22.97, 78.66],
  maharashtra: [19.75, 75.71],
  manipur: [24.66, 93.9],
  meghalaya: [25.47, 91.37],
  mizoram: [23.16, 92.94],
  nagaland: [26.16, 94.57],
  odisha: [20.95, 85.1],
  orissa: [20.95, 85.1],
  punjab: [31.15, 75.34],
  rajasthan: [26.92, 75.79],
  sikkim: [27.53, 88.51],
  "tamil nadu": [11.13, 78.66],
  telangana: [18.11, 79.02],
  tripura: [23.94, 91.29],
  "uttar pradesh": [27.57, 80.66],
  uttarakhand: [30.32, 78.05],
  "west bengal": [22.99, 87.85],
  "national capital territory of delhi": [28.61, 77.23],
  delhi: [28.61, 77.23],
  "nct of delhi": [28.61, 77.23],
  puducherry: [11.94, 79.81],
  ladakh: [34.23, 77.47],
  "dadra and nagar haveli": [20.27, 73.02],
  "daman and diu": [20.4, 72.83],
  chandigarh: [30.73, 76.78],
  lakshadweep: [10.57, 72.64],
  "andaman and nicobar islands": [11.74, 92.66],
};

function normKey(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\./g, "");
}

/**
 * Resolve approximate [lat, lng] for a free-text state hint from refine.
 */
export function resolveStateCentroid(stateHint: string): [number, number] | null {
  const k = normKey(stateHint);
  if (!k) return null;
  if (TABLE[k]) return TABLE[k];
  for (const [key, coord] of Object.entries(TABLE)) {
    if (k.includes(key) || key.includes(k)) return coord;
  }
  return null;
}

export function isWithinIndiaBounds(lat: number, lng: number): boolean {
  return (
    lat >= 6 &&
    lat <= 37 &&
    lng >= 68 &&
    lng <= 98
  );
}
