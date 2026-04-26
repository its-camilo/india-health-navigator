import { ArrowLeft, HeartHandshake, Loader2, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { FacilitySidebar } from "./FacilitySidebar";
import { IndiaMap } from "./IndiaMap";
import { TraceabilityModal } from "./TraceabilityModal";
import { NgoBriefingDialog } from "./NgoBriefingDialog";
import { useHealthcareData } from "@/hooks/useHealthcareData";
import type { Facility } from "@/types/healthcare";

interface Props {
  query: string;
  onQueryChange: (q: string) => void;
  onReset: () => void;
}

export function DashboardLayout({
  query,
  onReset,
}: Props) {
  const [selected, setSelected] = useState<Facility | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [listOverlayOpen, setListOverlayOpen] = useState(false);
  const [ngoBriefOpen, setNgoBriefOpen] = useState(false);

  const { data, isLoading, isError } = useHealthcareData(query);
  const facilities = data?.facilities ?? [];

  useEffect(() => {
    if (modalOpen) setListOverlayOpen(false);
  }, [modalOpen]);

  const handleSelect = (f: Facility) => {
    setSelected(f);
    setListOverlayOpen(false);
    setModalOpen(true);
  };

  const toggleListOverlay = () => {
    if (modalOpen) return;
    setListOverlayOpen((open) => !open);
  };

  const mapContent = isError ? (
    <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
      Failed to load data.
    </div>
  ) : (
    <IndiaMap
      facilities={facilities}
      redZones={data?.redZones ?? []}
      selectedId={selected?.id}
      onSelect={handleSelect}
    />
  );

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top bar */}
      <header className="liquid-glass h-14 shrink-0 flex items-center px-4 gap-4 z-10 border-t-0 border-l-0 border-r-0 rounded-none shadow-none">
        <Button variant="ghost" size="sm" onClick={onReset} className="text-xs gap-1.5 shrink-0">
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Button>

        <div className="h-6 w-px bg-black/10 shrink-0" />

        <div className="flex-1 min-w-0 flex items-center gap-2 text-sm text-foreground/90">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <span className="truncate font-medium">{query}</span>
        </div>

        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground shrink-0 sm:gap-3">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isLoading || isError || !data}
            className="h-8 shrink-0 gap-1.5 border border-white/[0.55] bg-white/[0.32] px-2.5 text-xs font-medium text-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.5)] backdrop-blur-sm hover:bg-white/[0.45] disabled:opacity-50 sm:px-3"
            onClick={() => setNgoBriefOpen(true)}
          >
            <HeartHandshake className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2} />
            <span className="hidden sm:inline">NGO brief</span>
            <span className="sm:hidden">NGO</span>
          </Button>
          {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {data && !isLoading && (
            <span className="inline-flex items-center rounded-full bg-white/[0.6] border border-white/[0.8] px-2.5 py-1 font-medium text-foreground">
              {data.facilities.length} facilities
            </span>
          )}
        </div>
      </header>

      {/* Body — map always fills the viewport, panel floats on top */}
      <div className="relative flex-1 min-h-0">
        <main className="relative h-full">{mapContent}</main>

        {/* Collapsed header chip — always visible */}
        <div className="absolute left-2 right-2 top-3 z-[1200] min-w-0 sm:left-4 sm:right-auto sm:top-4 sm:max-w-[min(92vw,460px)] sm:w-[min(92vw,460px)]">
          <FacilitySidebar
            facilities={facilities}
            selectedId={selected?.id}
            onSelect={handleSelect}
            className="h-auto overflow-hidden rounded-xl"
            showList={false}
            onHeaderClick={toggleListOverlay}
            isExpanded={listOverlayOpen}
          />
        </div>

        {/* Expanded full-height overlay */}
        {listOverlayOpen && (
          <div className="absolute inset-0 z-[1500] bg-black/40 backdrop-blur-[3px] p-2 sm:p-3 md:p-4 box-border min-h-0 min-w-0">
            <FacilitySidebar
              facilities={facilities}
              selectedId={selected?.id}
              onSelect={handleSelect}
              className="h-full max-h-full w-full min-w-0 max-w-full overflow-hidden rounded-xl
                         md:max-w-[min(100%,540px)]"
              onHeaderClick={toggleListOverlay}
              isExpanded={listOverlayOpen}
            />
          </div>
        )}
      </div>

      <TraceabilityModal
        facility={selected}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />

      <NgoBriefingDialog
        open={ngoBriefOpen}
        onOpenChange={setNgoBriefOpen}
        recommendations={data?.ngoRecommendations ?? []}
      />
    </div>
  );
}
