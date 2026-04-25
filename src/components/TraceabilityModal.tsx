import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { MapPin, ShieldCheck, Users, BedDouble, CalendarCheck, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Facility } from "@/types/healthcare";
import { TrustGauge } from "./TrustGauge";
import { EvidenceBlock } from "./EvidenceBlock";
import { TruthGapAlert } from "./TruthGapAlert";

interface Props {
  facility: Facility | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TraceabilityModal({ facility, open, onOpenChange }: Props) {
  if (!facility) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[min(92vh,860px)] w-[min(96vw,1200px)] max-w-none gap-0 overflow-hidden border-0 bg-transparent p-0 shadow-none sm:rounded-2xl">
        <div className="liquid-glass flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-white/[0.8] shadow-2xl">
          <div className="border-b border-black/5 px-5 py-5 pr-14 sm:px-6">
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{facility.district}, {facility.state}</span>
            </div>
            <DialogTitle className="mt-2 text-2xl tracking-tight sm:text-3xl">{facility.name}</DialogTitle>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
            <div className="grid gap-6 lg:grid-cols-[minmax(280px,340px)_minmax(0,1fr)] lg:gap-8">
              <aside className="space-y-5">
                <div className="flex justify-center rounded-xl border border-white/[0.6] bg-white/[0.5] px-4 py-5 backdrop-blur-sm">
                  <TrustGauge score={facility.score} size={176} />
                </div>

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
                    <Stat icon={<Users className="h-4 w-4" />} label="Doctors" value={facility.doctors.toString()} />
                    <Stat icon={<BedDouble className="h-4 w-4" />} label="Beds" value={facility.beds.toString()} />
                    <Stat icon={<ShieldCheck className="h-4 w-4" />} label="Sources" value={facility.evidence.length.toString()} />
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

                <div className="flex flex-col gap-3 border-t border-black/5 pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>Last verified {facility.lastVerified}</span>
                  </div>
                  <Button variant="ghost" size="sm" className="h-8 self-start text-xs sm:self-auto">
                    <ExternalLink className="mr-1 h-3 w-3" /> View raw report
                  </Button>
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
  return <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{children}</h3>;
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.6] bg-white/[0.5] p-4 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 text-muted-foreground text-[10px] uppercase tracking-wider">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
