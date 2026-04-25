import { useState } from "react";
import { SearchHero } from "@/components/SearchHero";
import { DashboardLayout } from "@/components/DashboardLayout";

const Index = () => {
  const [query, setQuery] = useState<string | null>(null);

  if (query === null) {
    return <SearchHero onSearch={setQuery} />;
  }

  return (
    <DashboardLayout
      query={query}
      onQueryChange={setQuery}
      onReset={() => setQuery(null)}
    />
  );
};

export default Index;
