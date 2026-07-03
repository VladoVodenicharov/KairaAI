import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getJourneyState, type JourneyState } from "@/lib/journey.functions";

/**
 * Reads the current journey step. Cached for the session — pages can
 * call this freely to render `NextStepCard` and the breadcrumb.
 */
export function useJourneyState() {
  const fetcher = useServerFn(getJourneyState);
  return useQuery<JourneyState>({
    queryKey: ["journey-state"],
    queryFn: () => fetcher(),
    staleTime: 30_000,
  });
}