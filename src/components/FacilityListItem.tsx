import { AlertTriangle } from "lucide-react";
import type { Facility } from "@/types/healthcare";
import { trustHsl, trustLabel } from "@/lib/trust";
import { cn } from "@/lib/utils";

interface Props {
  facility: Facility;
  selected: boolean;
  onSelect: (f: Facility) => void;
  rank: number;
}

export function FacilityListItem({ facility, selected, onSelect, rank }: Props) {
  const color = trustHsl(facility.score);
  const hasGap = facility.inconsistencies.length > 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(facility)}
      className={cn(
        "w-full text-left rounded-lg border p-3 transition-all backdrop-blur-sm",
        "hover:border-primary/50 hover:bg-white/[0.6]",
        selected
          ? "bg-white/[0.8] border-primary/50 shadow-[0_0_0_1px_hsl(var(--primary)/0.35)]"
          : "bg-white/[0.4] border-white/[0.5]",
      )}
    >
      <div className="flex items-start gap-2 sm:gap-3 min-w-0 w-full max-w-full">
        {/* Score badge */}
        <div
          className="shrink-0 h-12 w-12 rounded-lg flex flex-col items-center justify-center font-bold"
          style={{
            backgroundColor: `hsl(${color} / 0.15)`,
            color: `hsl(${color})`,
            border: `1px solid hsl(${color} / 0.4)`,
          }}
        >
          <span className="text-base leading-none">{facility.score}</span>
          <span className="text-[9px] uppercase tracking-wider opacity-80 mt-0.5">
            {trustLabel(facility.score).split(" ")[0]}
          </span>
        </div>

        <div className="min-w-0 flex-1 overflow-hidden max-w-full">
          <div className="flex items-start gap-1.5 min-w-0 w-full max-w-full">
            <span className="text-[10px] font-mono text-muted-foreground shrink-0 pt-0.5">#{rank}</span>
            <h4 className="min-w-0 flex-1 font-medium text-sm break-words sm:truncate sm:whitespace-nowrap">
              {facility.name}
            </h4>
            {hasGap && (
              <AlertTriangle className="h-3.5 w-3.5 text-trust-critical shrink-0 mt-0.5" />
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 break-words">
            {facility.district}, {facility.state}
          </p>
          {facility.evidence[0] && (
            <p className="text-xs text-muted-foreground/80 mt-1.5 line-clamp-2 italic">
              "{facility.evidence[0].quote}"
            </p>
          )}
          <div className="flex flex-wrap gap-1 mt-2">
            {facility.capabilities.slice(0, 3).map((c) => (
              <span
                key={c}
                className="text-[10px] px-1.5 py-0.5 rounded bg-white/[0.5] text-muted-foreground border border-white/[0.6]"
              >
                {c}
              </span>
            ))}
            {facility.capabilities.length > 3 && (
              <span className="text-[10px] px-1.5 py-0.5 text-muted-foreground">
                +{facility.capabilities.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
