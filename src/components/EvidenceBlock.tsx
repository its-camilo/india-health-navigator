import { Quote } from "lucide-react";
import type { EvidenceItem } from "@/types/healthcare";

interface CardProps {
  item: EvidenceItem;
  index: number;
}

function highlightQuote(quote: string, highlight?: string) {
  if (!highlight) return quote;
  const idx = quote.toLowerCase().indexOf(highlight.toLowerCase());
  if (idx === -1) return quote;
  return (
    <>
      {quote.slice(0, idx)}
      <mark className="evidence-highlight">{quote.slice(idx, idx + highlight.length)}</mark>
      {quote.slice(idx + highlight.length)}
    </>
  );
}

function EvidenceCard({ item, index }: CardProps) {
  return (
    <div className="rounded-lg border border-border bg-surface-2/60 p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-muted-foreground">#{index + 1}</span>
          <span className="inline-flex items-center text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded bg-primary/15 text-primary border border-primary/30">
            {item.source}
          </span>
        </div>
        {typeof item.confidence === "number" && (
          <span className="text-[10px] text-muted-foreground font-mono">
            conf {(item.confidence * 100).toFixed(0)}%
          </span>
        )}
      </div>
      <div className="flex gap-2">
        <Quote className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0 mt-1" />
        <p className="text-sm leading-relaxed text-foreground/95">
          {highlightQuote(item.quote, item.highlight)}
        </p>
      </div>
      {item.timestamp && (
        <p className="text-[10px] text-muted-foreground mt-2 ml-5.5 font-mono">
          verified {item.timestamp}
        </p>
      )}
    </div>
  );
}

interface Props {
  evidence: EvidenceItem[];
}

export function EvidenceBlock({ evidence }: Props) {
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          AI Verbatim Evidence
        </h4>
        <span className="text-[10px] text-muted-foreground font-mono">
          {evidence.length} source{evidence.length === 1 ? "" : "s"}
        </span>
      </div>
      {evidence.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No corroborating sources found for this facility.
        </div>
      ) : (
        <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
          {evidence.map((item, i) => (
            <EvidenceCard key={i} item={item} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
