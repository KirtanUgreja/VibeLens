import { NODE_COLORS } from "../../utils/colors.ts";

interface StatsOverlayProps {
  graph: Record<string, unknown> | null;
  circularCount: number;
}

export function StatsOverlay({ graph, circularCount }: StatsOverlayProps) {
  if (!graph) return null;
  const meta = graph.metadata as Record<string, unknown>;

  const nodesByType = ((graph.nodes as Record<string, unknown>[]) ?? []).reduce<Record<string, number>>((acc, n) => {
    const t = n.type as string;
    acc[t] = (acc[t] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div style={{
      position: "absolute", bottom: 80, left: 12, zIndex: 10,
      background: "var(--bg-panel)", border: "1px solid var(--border-color)",
      borderRadius: "var(--radius-sm)", padding: "16px 20px",
      backdropFilter: "var(--glass-blur)", WebkitBackdropFilter: "var(--glass-blur)",
      minWidth: 160, boxShadow: "none",
    }}>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.1em", color: "var(--text-muted)", marginBottom: 8, borderBottom: "1px solid var(--border-color)", paddingBottom: 4 }}>
        Project Stats
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-secondary)", marginBottom: 8 }}>
        ⏱ {meta.analysisTimeMs as number}ms analysis
      </div>
      {Object.entries(nodesByType).map(([type, count]) => {
        const accent = NODE_COLORS[type as keyof typeof NODE_COLORS]?.accent || "var(--accent-blue)";
        return (
          <div key={type} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: 0, background: accent, flexShrink: 0 }} />
            <span style={{ fontSize: 11, color: "var(--text-secondary)", flex: 1 }}>{type}</span>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, fontWeight: 500, color: "var(--text-primary)" }}>{count}</span>
          </div>
        );
      })}
      {circularCount > 0 && (
        <div style={{ marginTop: 8, paddingTop: 6, borderTop: "1px solid var(--border-color)", fontSize: 11, color: "var(--accent-red)", fontWeight: 600 }}>
          ⚠️ {circularCount} circular dep{circularCount > 1 ? "s" : ""}
        </div>
      )}
    </div>
  );
}
