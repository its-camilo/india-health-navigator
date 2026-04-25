import { useQuery } from "@tanstack/react-query";
import { ApiService } from "@/services/ApiService";

export function useHealthcareData(query: string | null) {
  return useQuery({
    queryKey: ["facility-search", query],
    queryFn: () => ApiService.searchFacilities(query ?? ""),
    enabled: query !== null,
    staleTime: 1000 * 60 * 5,
  });
}
