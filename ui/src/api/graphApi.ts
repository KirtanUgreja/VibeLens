// API fetch layer
const BASE = "";

export async function fetchGraph() {
  const res = await fetch(`${BASE}/api/graph`);
  if (!res.ok) throw new Error(`Failed: ${res.status}`);
  return res.json();
}

export async function fetchNode(id: string) {
  const res = await fetch(`${BASE}/api/node/${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error(`Failed: ${res.status}`);
  return res.json();
}

export async function fetchAiSummary(nodeId: string, apiKey: string, modelId: string) {
  const res = await fetch(`${BASE}/api/ai-summary`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nodeId, apiKey, modelId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as any).message || `Request failed: ${res.status}`);
  }
  return res.json();
}

export async function fetchHealth() {
  const res = await fetch(`${BASE}/api/health`);
  return res.json();
}
