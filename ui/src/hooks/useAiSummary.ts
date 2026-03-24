import { useState, useCallback, useRef } from "react";
import { fetchAiSummary } from "../api/graphApi";

export function useAiSummary() {
  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Use a ref so getSummary always sees the most current summaries map
  // without needing summaries in its dependency array (avoids stale closure)
  const summariesRef = useRef<Record<string, string>>({});

  const getSummary = useCallback(async (
    nodeId: string,
    apiKey: string,
    modelId: string,
    force = false
  ) => {
    // Use ref for cache check so this never reads a stale closure
    if (!force && summariesRef.current[nodeId]) return summariesRef.current[nodeId];
    setLoading(p => ({ ...p, [nodeId]: true }));
    setErrors(p => ({ ...p, [nodeId]: "" }));
    try {
      const res = await fetchAiSummary(nodeId, apiKey, modelId);
      summariesRef.current = { ...summariesRef.current, [nodeId]: res.summary };
      setSummaries(p => ({ ...p, [nodeId]: res.summary }));
      return res.summary;
    } catch (e: any) {
      setErrors(p => ({ ...p, [nodeId]: e.message }));
    } finally {
      setLoading(p => ({ ...p, [nodeId]: false }));
    }
  }, []); // Empty deps: getSummary is now stable, reads from ref

  return { summaries, loading, errors, getSummary };
}
