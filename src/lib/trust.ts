import type { TrustBucket } from "@/types/healthcare";

export function trustBucket(score: number): TrustBucket {
  if (score >= 80) return "high";
  if (score >= 50) return "mid";
  if (score >= 30) return "low";
  return "critical";
}

export function trustHsl(score: number): string {
  switch (trustBucket(score)) {
    case "high": return "142 70% 45%";
    case "mid": return "45 95% 55%";
    case "low": return "25 95% 55%";
    case "critical": return "0 80% 58%";
  }
}

export function trustTailwindBg(score: number): string {
  switch (trustBucket(score)) {
    case "high": return "bg-trust-high";
    case "mid": return "bg-trust-mid";
    case "low": return "bg-trust-low";
    case "critical": return "bg-trust-critical";
  }
}

export function trustTailwindText(score: number): string {
  switch (trustBucket(score)) {
    case "high": return "text-trust-high";
    case "mid": return "text-trust-mid";
    case "low": return "text-trust-low";
    case "critical": return "text-trust-critical";
  }
}

export function trustLabel(score: number): string {
  switch (trustBucket(score)) {
    case "high": return "High Trust";
    case "mid": return "Caution";
    case "low": return "Unverified";
    case "critical": return "Critical Risk";
  }
}
