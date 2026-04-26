import { Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Iridescence } from "@/components/ui/Iridescence";

const EXAMPLES = [
  "Find the nearest facility in rural Bihar that can perform an emergency appendectomy and typically leverages parttime doctors.",
  "Find rural hospitals in Uttar Pradesh with emergency services, general surgery, and inpatient beds.",
  "Show facilities in Madhya Pradesh offering maternity care, pediatrics, and basic diagnostic imaging.",
];

interface SearchHeroProps {
  onSearch: (query: string) => void;
}

export function SearchHero({ onSearch }: SearchHeroProps) {
  const [value, setValue] = useState("");

  const submit = (q: string) => {
    if (!q.trim()) return;
    setValue(q);
    onSearch(q);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-6 py-12 overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 z-0">
        <Iridescence 
          color={[0.8, 0.9, 1.0]} 
          speed={0.8} 
          amplitude={0.05} 
        />
      </div>

      <div className="liquid-glass relative z-10 w-full max-w-3xl rounded-2xl px-5 py-8 sm:px-8 sm:py-10">
        {/* Headline */}
        <h1 className="text-center text-4xl md:text-5xl font-semibold tracking-tight mb-4 leading-tight text-foreground">
          India Health Navigator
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
            placeholder="Describe your medical emergency or facility need (e.g., rural geography, procedure, staffing constraints)."
            className="h-14 pl-12 pr-32 text-base bg-white/[0.5] border border-white/[0.6] focus-visible:ring-primary shadow-[var(--shadow-card)] placeholder:text-muted-foreground"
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
              className="text-xs px-3 py-1.5 rounded-full bg-white/[0.4] border border-white/[0.5] text-foreground hover:bg-white/[0.6] transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>

      </div>
    </div>
  );
}
