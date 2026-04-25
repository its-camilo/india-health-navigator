import { AlertTriangle } from "lucide-react";

interface Props {
  inconsistencies: string[];
}

export function TruthGapAlert({ inconsistencies }: Props) {
  if (inconsistencies.length === 0) return null;
  return (
    <div className="rounded-lg border border-trust-critical/40 bg-trust-critical/10 p-4">
      <div className="flex items-center gap-2 mb-2">
        <AlertTriangle className="h-4 w-4 text-trust-critical" />
        <h4 className="text-sm font-semibold text-trust-critical">
          Truth Gap Detected · {inconsistencies.length} inconsistenc{inconsistencies.length === 1 ? "y" : "ies"}
        </h4>
      </div>
      <ul className="space-y-1.5 ml-1">
        {inconsistencies.map((g, i) => (
          <li key={i} className="text-sm text-foreground/90 flex gap-2">
            <span className="text-trust-critical mt-1">▸</span>
            <span>{g}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
