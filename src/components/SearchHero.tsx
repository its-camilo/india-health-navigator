import { Activity, Search, Stethoscope } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const EXAMPLES = [
  "Emergency appendectomy with part-time specialists in Rural Bihar",
  "24/7 trauma centre with ICU near Bundelkhand",
  "Pediatric encephalitis care in eastern UP",
  "Tertiary cardiology referral options in north India",
];

interface SearchHeroProps {
  onSearch: (query: string) => void;
  countryContext: "india" | "global";
  onContextChange: (ctx: "india" | "global") => void;
}

export function SearchHero({ onSearch, countryContext, onContextChange }: SearchHeroProps) {
  const [value, setValue] = useState("");

  const submit = (q: string) => {
    if (!q.trim()) return;
    setValue(q);
    onSearch(q);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-3xl">
        {/* Brand */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center shadow-[var(--glow-primary)]">
            <Activity className="h-5 w-5 text-primary-foreground" strokeWidth={2.5} />
          </div>
          <span className="font-semibold tracking-tight text-lg">MedTrust Atlas</span>
        </div>

        {/* Headline */}
        <h1 className="text-center text-4xl md:text-5xl font-semibold tracking-tight mb-4 leading-tight">
          India Healthcare<br />
          <span className="bg-gradient-to-r from-primary to-primary-glow bg-clip-text text-transparent">
            Crisis Map
          </span>
        </h1>
        <p className="text-center text-muted-foreground text-lg mb-10 max-w-2xl mx-auto">
          Locate verified facilities and uncover medical deserts with agentic Trust Scores
          backed by source-level evidence.
        </p>

        {/* Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(value);
          }}
          className="relative"
        >
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground pointer-events-none" />
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Describe your medical emergency or facility need (e.g., 'Emergency appendectomy with part-time specialists in Rural Bihar')."
            className="h-14 pl-12 pr-32 text-base bg-surface-1 border-border focus-visible:ring-primary shadow-[var(--shadow-card)]"
          />
          <Button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 h-10 px-5 bg-gradient-to-r from-primary to-primary-glow text-primary-foreground hover:opacity-90"
          >
            Analyze
          </Button>
        </form>

        {/* Examples */}
        <div className="mt-6 flex flex-wrap gap-2 justify-center">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => submit(ex)}
              className="text-xs px-3 py-1.5 rounded-full bg-surface-2 border border-border text-muted-foreground hover:text-foreground hover:border-primary/50 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>

        {/* Context toggle */}
        <div className="mt-12 flex items-center justify-center gap-3 text-sm text-muted-foreground">
          <Stethoscope className="h-4 w-4" />
          <Label htmlFor="ctx-switch" className="cursor-pointer">Simulate Country Context</Label>
          <Switch
            id="ctx-switch"
            checked={countryContext === "global"}
            onCheckedChange={(c) => onContextChange(c ? "global" : "india")}
          />
          <span className="font-medium text-foreground">
            {countryContext === "india" ? "India" : "Global (World Bank)"}
          </span>
        </div>
      </div>
    </div>
  );
}
