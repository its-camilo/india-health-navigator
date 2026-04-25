import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  MapPin,
  ShieldCheck,
  Users,
  BedDouble,
  CalendarCheck,
  ExternalLink,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Facility } from "@/types/healthcare";
import { TrustGauge } from "./TrustGauge";
import { EvidenceBlock } from "./EvidenceBlock";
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
      <DialogContent className="h-[min(92vh,860px)] w-[min(96vw,1200px)] max-w-none gap-0 overflow-hidden border-0 bg-transparent p-0 shadow-none sm:rounded-2xl">
        <div className="liquid-glass flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-white/[0.8] shadow-2xl">
          <div className="border-b border-black/5 px-5 py-5 pr-14 sm:px-6">
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                {facility.district}, {facility.state}
              </span>
            </div>
            <DialogTitle className="mt-2 text-2xl tracking-tight sm:text-3xl">
              {facility.name}
            </DialogTitle>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
            <div className="grid gap-6 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)] lg:gap-8">
              <aside className="space-y-5">
                <div className="flex justify-center rounded-xl border border-white/[0.6] bg-white/[0.5] px-4 py-5 backdrop-blur-sm">
                  <TrustGauge score={facility.score} size={176} />
                </div>

                {facility.trustSummary && facility.trustSummary.trim().length > 0 ? (
                  <section className="space-y-2 rounded-xl border border-white/[0.6] bg-white/[0.45] p-4 backdrop-blur-sm">
                    <SectionLabel>Trust score rationale</SectionLabel>
                    <p className="text-sm leading-relaxed text-foreground/90">
                      {facility.trustSummary}
                    </p>
                  </section>
                ) : null}

                <section className="space-y-3">
                  <SectionLabel>Capabilities</SectionLabel>
                  <div className="flex flex-wrap gap-2">
                    {facility.capabilities.map((capability) => (
                      <span
                        key={capability}
                        className="rounded-full border border-white/[0.6] bg-white/[0.5] px-3 py-1 text-xs text-foreground/85"
                      >
                        {capability}
                      </span>
                    ))}
                  </div>
                </section>

                <section className="space-y-3">
                  <SectionLabel>Capacity Snapshot</SectionLabel>
                  <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
                    <Stat
                      icon={<Users className="h-4 w-4" />}
                      label="Doctors"
                      value={facility.doctors.toString()}
                    />
                    <Stat
                      icon={<BedDouble className="h-4 w-4" />}
                      label="Beds"
                      value={facility.beds.toString()}
                    />
                    <Stat
                      icon={<ShieldCheck className="h-4 w-4" />}
                      label="Sources"
                      value={facility.evidence.length.toString()}
                    />
                  </div>
                </section>
              </aside>

              <section className="min-w-0 space-y-5">
                <div className="space-y-3">
                  <SectionLabel>Verification Summary</SectionLabel>
                  <TruthGapAlert inconsistencies={facility.inconsistencies} />
                </div>

                <section className="space-y-3">
                  <SectionLabel>Source Evidence</SectionLabel>
                  <EvidenceBlock evidence={facility.evidence} />
                </section>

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
                    <pre className="max-h-[min(280px,40vh)] overflow-auto rounded-xl border border-white/[0.6] bg-black/[0.04] p-3 text-[11px] leading-snug text-foreground/90">
                      {rawJson}
                    </pre>
                  ) : (
                    <p className="rounded-xl border border-dashed border-white/[0.5] bg-white/[0.35] p-4 text-sm text-muted-foreground">
                      No source row payload for this listing (e.g. mock data).
                    </p>
                  )}
                </section>

                <div className="flex flex-col gap-3 border-t border-black/5 pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>Last verified {facility.lastVerified}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => void copyRawReport()}
                    >
                      <Copy className="mr-1 h-3 w-3" /> Copy source JSON
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs"
                      disabled={!rawJson}
                      onClick={() => downloadRawReport()}
                    >
                      <ExternalLink className="mr-1 h-3 w-3" /> View raw report
                    </Button>
                  </div>
                </div>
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
    <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
      {children}
    </h3>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.6] bg-white/[0.5] p-4 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
