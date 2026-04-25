import { useQuery } from "@tanstack/react-query";
import { ApiService } from "@/services/ApiService";
import type { CountryContext } from "@/types/healthcare";

export function useHealthcareData(query: string | null, context: CountryContext = "india") {
  return useQuery({
    queryKey: ["facility-search", query, context],
    queryFn: () => ApiService.searchFacilities(query ?? "", context),
    enabled: query !== null,
    staleTime: 1000 * 60 * 5,
  });
}
