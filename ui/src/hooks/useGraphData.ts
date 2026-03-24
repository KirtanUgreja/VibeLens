import { useState, useEffect } from "react";
import { fetchGraph } from "../api/graphApi";

export function useGraphData() {
  const [graph, setGraph] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchGraph()
      .then(setGraph)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return { graph, loading, error };
}
