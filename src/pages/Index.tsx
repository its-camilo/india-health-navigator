import { useState } from "react";
import { SearchHero } from "@/components/SearchHero";
import { DashboardLayout } from "@/components/DashboardLayout";
import type { CountryContext } from "@/types/healthcare";

const Index = () => {
  const [query, setQuery] = useState<string | null>(null);
  const [countryContext, setCountryContext] = useState<CountryContext>("india");

  if (query === null) {
    return (
      <SearchHero
        onSearch={setQuery}
        countryContext={countryContext}
        onContextChange={setCountryContext}
      />
    );
  }

  return (
    <DashboardLayout
      query={query}
      onQueryChange={setQuery}
      onReset={() => setQuery(null)}
      countryContext={countryContext}
      onContextChange={setCountryContext}
    />
  );
};

export default Index;
