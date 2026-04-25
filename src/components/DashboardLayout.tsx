import { Activity, ArrowLeft, Globe, Loader2, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { FacilitySidebar } from "./FacilitySidebar";
import { IndiaMap } from "./IndiaMap";
import { TraceabilityModal } from "./TraceabilityModal";
import { useHealthcareData } from "@/hooks/useHealthcareData";
import type { CountryContext, Facility } from "@/types/healthcare";

interface Props {
  query: string;
  onQueryChange: (q: string) => void;
  onReset: () => void;
  countryContext: CountryContext;
  onContextChange: (ctx: CountryContext) => void;
}

export function DashboardLayout({
  query,
  onQueryChange,
  onReset,
  countryContext,
  onContextChange,
}: Props) {
  const [draft, setDraft] = useState(query);
  const [selected, setSelected] = useState<Facility | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const { data, isLoading, isError } = useHealthcareData(query, countryContext);

  const handleSelect = (f: Facility) => {
    setSelected(f);
    setModalOpen(true);
  };

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top bar */}
      <header className="h-14 shrink-0 border-b border-border bg-surface-1/70 backdrop-blur-md flex items-center px-4 gap-3 z-10">
        <button
          onClick={onReset}
          className="flex items-center gap-2 hover:opacity-80 transition-opacity"
        >
          <div className="h-7 w-7 rounded-md bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center">
            <Activity className="h-4 w-4 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="font-semibold text-sm tracking-tight hidden md:inline">
            MedTrust Atlas
          </span>
        </button>

        <div className="h-6 w-px bg-border mx-1 hidden md:block" />

        <Button variant="ghost" size="sm" onClick={onReset} className="text-xs gap-1.5">
          <ArrowLeft className="h-3.5 w-3.5" /> New search
        </Button>

        <form
          className="flex-1 max-w-2xl relative"
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) onQueryChange(draft);
          }}
        >
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Refine your query…"
            className="h-9 pl-9 bg-surface-2 border-border text-sm"
          />
        </form>

        <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
          {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          {data && !isLoading && (
            <span className="hidden sm:inline">
              <span className="text-foreground font-medium">{data.facilities.length}</span> facilities
            </span>
          )}
          <div className="h-6 w-px bg-border" />
          <div className="flex items-center gap-2">
            <Globe className="h-3.5 w-3.5" />
            <Switch
              checked={countryContext === "global"}
              onCheckedChange={(c) => onContextChange(c ? "global" : "india")}
              aria-label="Country context"
            />
            <span className="hidden sm:inline">{countryContext === "india" ? "India" : "Global"}</span>
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 flex min-h-0">
        <FacilitySidebar
          facilities={data?.facilities ?? []}
          selectedId={selected?.id}
          onSelect={handleSelect}
        />
        <main className="flex-1 relative">
          {isError ? (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
              Failed to load data.
            </div>
          ) : (
            <IndiaMap
              facilities={data?.facilities ?? []}
              redZones={data?.redZones ?? []}
              selectedId={selected?.id}
              onSelect={handleSelect}
            />
          )}
        </main>
      </div>

      <TraceabilityModal
        facility={selected}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
