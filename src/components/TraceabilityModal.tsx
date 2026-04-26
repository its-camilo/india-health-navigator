import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Users, BedDouble, CalendarCheck, ExternalLink, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Facility } from "@/types/healthcare";
import { TrustGauge } from "./TrustGauge";
import { TruthGapAlert } from "./TruthGapAlert";
import { toast } from "sonner";

interface Props {
  facility: Facility | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TraceabilityModal({ facility, open, onOpenChange }: Props) {
  if (!facility) return null;

  const rawJson =
    facility.sourceRow && Object.keys(facility.sourceRow).length > 0
      ? JSON.stringify(facility.sourceRow, null, 2)
      : "";

  async function copyRawReport() {
    if (!rawJson) {
      toast.error("No source record available to copy.");
      return;
    }
    try {
      await navigator.clipboard.writeText(rawJson);
      toast.success("Source record JSON copied to clipboard.");
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }

  function downloadRawReport() {
    if (!rawJson) {
      toast.error("No source record to download.");
      return;
    }
    try {
      const blob = new Blob([rawJson], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `facility-${facility.id}-source.json`;
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Download started.");
    } catch {
      toast.error("Download failed.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="h-[min(92vh,860px)] w-[min(96vw,1200px)] max-w-none gap-0 overflow-hidden border-0 bg-transparent p-0 shadow-none sm:rounded-2xl [&>button]:!opacity-100 [&>button]:right-4 [&>button]:top-5 [&>button]:flex [&>button]:h-9 [&>button]:w-9 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:border [&>button]:border-white/[0.55] [&>button]:bg-white/[0.28] [&>button]:text-primary [&>button]:shadow-[inset_0_1px_0_hsl(0_0%_100%/0.55)] [&>button]:backdrop-blur-md [&>button]:ring-0 [&>button]:ring-offset-0 [&>button]:transition-colors [&>button]:hover:bg-white/[0.42] [&>button]:hover:text-primary [&>button]:focus-visible:ring-2 [&>button]:focus-visible:ring-primary/35 [&>button]:focus-visible:ring-offset-0 [&>button]:data-[state=open]:bg-white/[0.28] [&>button]:data-[state=open]:text-primary [&>button>svg]:text-primary"
      >
        <div className="liquid-glass flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl">
          <header className="shrink-0 border-b border-black/[0.06] px-5 pb-5 pt-6 pr-14 sm:px-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
              {facility.district}, {facility.state}
            </p>
            <DialogTitle className="mt-2.5 text-balance text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {facility.name}
            </DialogTitle>
            <div
              className="mt-4 h-px w-full max-w-md bg-gradient-to-r from-primary/35 via-black/[0.08] to-transparent"
              aria-hidden
            />
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-7 sm:py-7 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <div className="grid gap-7 lg:grid-cols-[minmax(260px,320px)_minmax(0,1fr)] lg:gap-10">
              <aside className="flex flex-col gap-5">
                <div className="liquid-glass-inset flex justify-center px-4 py-6">
                  <TrustGauge score={facility.score} size={176} />
                </div>

                {facility.trustSummary && facility.trustSummary.trim().length > 0 ? (
                  <section className="liquid-glass-inset space-y-2.5 p-4">
                    <SectionLabel>Trust score rationale</SectionLabel>
                    <p className="text-sm leading-relaxed text-foreground/90">{facility.trustSummary}</p>
                  </section>
                ) : null}

                <section className="space-y-3">
                  <SectionLabel>Capabilities</SectionLabel>
                  <div className="flex flex-wrap gap-2">
                    {facility.capabilities.map((capability) => (
                      <span
                        key={capability}
                        className="rounded-full border border-white/[0.55] bg-white/[0.35] px-3 py-1.5 text-xs font-medium text-foreground/88 shadow-[inset_0_1px_0_hsl(0_0%_100%/0.65)] backdrop-blur-sm"
                      >
                        {capability}
                      </span>
                    ))}
                  </div>
                </section>

                <section className="space-y-3">
                  <SectionLabel>Capacity snapshot</SectionLabel>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                    <Stat
                      icon={<Users className="h-3.5 w-3.5 text-primary" strokeWidth={2} />}
                      label="Doctors"
                      value={facility.doctors.toString()}
                    />
                    <Stat
                      icon={<BedDouble className="h-3.5 w-3.5 text-primary" strokeWidth={2} />}
                      label="Beds"
                      value={facility.beds.toString()}
                    />
                  </div>
                </section>
              </aside>

              <section className="flex min-w-0 flex-col gap-6">
                <div className="space-y-3">
                  <SectionLabel>Verification summary</SectionLabel>
                  <TruthGapAlert inconsistencies={facility.inconsistencies} />
                </div>

                <section className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <SectionLabel>Source record (Delta row)</SectionLabel>
                    {facility.excelRow != null && facility.excelRow !== "" ? (
                      <span className="text-xs text-muted-foreground">
                        Excel / source row:{" "}
                        <span className="font-mono text-foreground">{String(facility.excelRow)}</span>
                      </span>
                    ) : null}
                  </div>
                  {rawJson ? (
                    <pre className="liquid-glass-inset-muted max-h-[min(280px,40vh)] overflow-auto p-3 font-mono text-[11px] leading-snug text-foreground/90 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                      {rawJson}
                    </pre>
                  ) : (
                    <p className="liquid-glass-inset border-dashed p-4 text-sm text-muted-foreground">
                      No source row payload for this listing (e.g. mock data).
                    </p>
                  )}
                </section>

                <footer className="liquid-glass-inset mt-auto flex flex-col gap-3 p-3.5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className={cnGlassIconChip("h-7 w-7")}>
                      <CalendarCheck className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
                    </span>
                    <span className="text-foreground/75">Last verified {facility.lastVerified}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-9 gap-1.5 border border-white/[0.55] bg-white/[0.32] px-3 text-xs font-medium text-foreground shadow-[inset_0_1px_0_hsl(0_0%_100%/0.55)] backdrop-blur-md hover:bg-white/[0.48]"
                      onClick={() => void copyRawReport()}
                    >
                      <Copy className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden />
                      Copy source JSON
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-9 gap-1.5 border border-transparent px-3 text-xs font-medium text-foreground/85 hover:border-white/[0.5] hover:bg-white/[0.32] hover:backdrop-blur-md"
                      disabled={!rawJson}
                      onClick={() => downloadRawReport()}
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2} aria-hidden />
                      View raw report
                    </Button>
                  </div>
                </footer>
              </section>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
      {children}
    </h3>
  );
}

function cnGlassIconChip(extra?: string): string {
  return [
    "inline-flex shrink-0 items-center justify-center rounded-lg border border-white/[0.55] bg-white/[0.28] text-primary shadow-[inset_0_1px_0_hsl(0_0%_100%/0.6)] backdrop-blur-md [&_svg]:shrink-0",
    extra,
  ]
    .filter(Boolean)
    .join(" ");
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="liquid-glass-inset min-w-0 p-4">
      <div className="flex items-center gap-2.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        <span className={cnGlassIconChip("h-7 w-7")}>{icon}</span>
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-foreground">{value}</div>
    </div>
  );
}
