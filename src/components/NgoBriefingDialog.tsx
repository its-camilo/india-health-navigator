import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  recommendations: string[];
}

export function NgoBriefingDialog({ open, onOpenChange, recommendations }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[min(85vh,640px)] w-[min(96vw,520px)] max-w-lg gap-0 overflow-hidden border-0 bg-transparent p-0 shadow-none sm:rounded-2xl">
        <div className="liquid-glass flex max-h-[min(85vh,640px)] flex-col overflow-hidden rounded-2xl border border-white/[0.8] shadow-2xl">
          <DialogHeader className="shrink-0 space-y-1 border-b border-black/[0.06] px-5 py-4 text-left sm:px-6">
            <DialogTitle className="text-lg font-semibold tracking-tight">
              NGO field recommendations
            </DialogTitle>
            <p className="text-xs font-normal text-muted-foreground">
              AI-generated, actionable ideas for verification and outreach. Not medical
              advice.
            </p>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {recommendations.length === 0 ? (
              <p className="liquid-glass-inset rounded-xl p-4 text-sm text-muted-foreground">
                No briefing was generated for this search (e.g. no risk signals or model
                unavailable). Try a query that returns low-trust facilities or a
                geographic gap.
              </p>
            ) : (
              <ul className="space-y-3 text-sm leading-relaxed text-foreground/90">
                {recommendations.map((line, i) => (
                  <li
                    key={i}
                    className="liquid-glass-inset rounded-xl border-0 px-3.5 py-2.5"
                  >
                    <span className="mr-2 font-semibold text-primary/90">{i + 1}.</span>
                    {line}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
