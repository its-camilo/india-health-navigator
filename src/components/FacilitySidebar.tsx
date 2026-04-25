import { ScrollArea } from "@/components/ui/scroll-area";
import { Trophy } from "lucide-react";
import type { Facility } from "@/types/healthcare";
import { FacilityListItem } from "./FacilityListItem";

interface Props {
  facilities: Facility[];
  selectedId?: number;
  onSelect: (f: Facility) => void;
}

export function FacilitySidebar({ facilities, selectedId, onSelect }: Props) {
  const top = facilities.slice(0, 10);

  return (
    <aside className="w-[380px] shrink-0 border-r border-border bg-surface-1/40 backdrop-blur-sm flex flex-col">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-primary" />
          <h2 className="font-semibold text-sm tracking-tight">Top 10 Recommended Facilities</h2>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Ranked by AI Trust Score · {facilities.length} matches
        </p>
      </div>
      <ScrollArea className="flex-1">
        <div className="p-3 space-y-2">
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
      </ScrollArea>
    </aside>
  );
}
