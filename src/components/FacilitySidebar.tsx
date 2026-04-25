import { ChevronDown, ChevronUp, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Facility } from "@/types/healthcare";
import { FacilityListItem } from "./FacilityListItem";

interface Props {
  facilities: Facility[];
  selectedId?: number;
  onSelect: (f: Facility) => void;
  className?: string;
  showList?: boolean;
  onHeaderClick?: () => void;
  isExpanded?: boolean;
}

export function FacilitySidebar({
  facilities,
  selectedId,
  onSelect,
  className,
  showList = true,
  onHeaderClick,
  isExpanded,
}: Props) {
  const top = facilities.slice(0, 10);
  const header = (
    <>
      <div className="flex items-center gap-2">
        <Trophy className="h-4 w-4 text-primary" />
        <h2 className="font-semibold text-sm tracking-tight">Top 10 Recommended Facilities</h2>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground min-w-0">
        <p className="min-w-0 break-words">Ranked by AI Trust Score · {facilities.length} matches</p>
        {onHeaderClick ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground/80">
            {isExpanded ? "Hide" : "Show"}
            {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        ) : null}
      </div>
    </>
  );

  return (
    <aside
      className={cn(
        "liquid-glass flex h-full min-h-0 w-full min-w-0 max-w-full flex-col rounded-xl",
        className,
      )}
    >
      {onHeaderClick ? (
        <button
          type="button"
          onClick={onHeaderClick}
          aria-expanded={isExpanded}
          className="w-full border-b border-black/5 p-4 text-left transition-colors hover:bg-white/[0.6]"
        >
          {header}
        </button>
      ) : (
        <div className="border-b border-black/5 p-4">{header}</div>
      )}

      <div
        className={cn(
          "scrollbar-none flex-1 min-h-0 overflow-y-auto overflow-x-hidden",
          !showList && "hidden",
        )}
      >
        <div className="min-w-0 p-3 space-y-2">
          {top.map((f, i) => (
            <FacilityListItem
              key={f.id}
              facility={f}
              rank={i + 1}
              selected={selectedId === f.id}
              onSelect={onSelect}
            />
          ))}
          {top.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-12">
              No facilities matched your query.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
