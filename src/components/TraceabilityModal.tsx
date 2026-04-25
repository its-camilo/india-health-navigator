import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MapPin, ShieldCheck, Stethoscope, Users, BedDouble, CalendarCheck, ExternalLink } from "lucide-react";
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
      <DialogContent className="max-w-2xl bg-card border-border max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 mt-0.5" />
            <span>{facility.district}, {facility.state}</span>
          </div>
          <DialogTitle className="text-xl tracking-tight">{facility.name}</DialogTitle>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {facility.capabilities.map((c) => (
              <span
                key={c}
                className="text-[10px] px-2 py-0.5 rounded-full bg-surface-2 border border-border text-foreground/80"
              >
                {c}
              </span>
            ))}
          </div>
        </DialogHeader>

        {/* Top: gauge + key stats */}
        <div className="grid grid-cols-[auto_1fr] gap-6 items-center py-2">
          <TrustGauge score={facility.score} />
          <div className="grid grid-cols-3 gap-3">
            <Stat icon={<Users className="h-4 w-4" />} label="Doctors" value={facility.doctors.toString()} />
            <Stat icon={<BedDouble className="h-4 w-4" />} label="Beds" value={facility.beds.toString()} />
            <Stat icon={<ShieldCheck className="h-4 w-4" />} label="Sources" value={facility.evidence.length.toString()} />
          </div>
        </div>

        {/* Truth gap */}
        <TruthGapAlert inconsistencies={facility.inconsistencies} />

        {/* Evidence */}
        <EvidenceBlock evidence={facility.evidence} />

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 mt-2 border-t border-border text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-3.5 w-3.5" />
            <span>Last verified {facility.lastVerified}</span>
          </div>
          <Button variant="ghost" size="sm" className="h-7 text-xs">
            <ExternalLink className="h-3 w-3 mr-1" /> View raw report
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg bg-surface-2/60 border border-border p-3">
      <div className="flex items-center gap-1.5 text-muted-foreground text-[10px] uppercase tracking-wider">
        {icon}
        {label}
      </div>
      <div className="text-lg font-semibold mt-1 tabular-nums">{value}</div>
    </div>
  );
}
