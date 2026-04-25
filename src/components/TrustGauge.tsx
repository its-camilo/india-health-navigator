import { ShieldCheck } from "lucide-react";
import { trustHsl, trustLabel } from "@/lib/trust";

interface Props {
  score: number;
  size?: number;
}

export function TrustGauge({ score, size = 140 }: Props) {
  const color = trustHsl(score);
  const radius = (size - 18) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--border))"
          strokeWidth={9}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={`hsl(${color})`}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 0.7s ease",
            filter: `drop-shadow(0 0 8px hsl(${color} / 0.5))`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tracking-tight" style={{ color: `hsl(${color})` }}>
          {score}
        </span>
        <span className="mt-0.5 flex items-center justify-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
          <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden />
          Trust Score
        </span>
        <span className="text-xs font-medium mt-1" style={{ color: `hsl(${color})` }}>
          {trustLabel(score)}
        </span>
      </div>
    </div>
  );
}
