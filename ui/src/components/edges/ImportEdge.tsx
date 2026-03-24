import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type EdgeProps } from "@xyflow/react";

export function ImportEdge({
  id, sourceX, sourceY, targetX, targetY,
  sourcePosition, targetPosition, data, style,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX, sourceY, sourcePosition,
    targetX, targetY, targetPosition,
  });

  const isCircular = data?.isCircular;
  const names: string[] = (data?.importedNames as string[]) ?? [];
  const label = names.slice(0, 2).join(", ") + (names.length > 2 ? ` +${names.length - 2}` : "");

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              fontSize: 9,
              fontFamily: "var(--font-mono)",
              background: isCircular ? "rgba(255,85,85,0.15)" : "var(--bg-panel)",
              border: `1px solid ${isCircular ? "var(--accent-red)" : "var(--border-color)"}`,
              color: isCircular ? "var(--accent-red)" : "var(--text-secondary)",
              padding: "2px 6px",
              borderRadius: 4,
              pointerEvents: "none",
              whiteSpace: "nowrap",
            }}
            className="nodrag nopan"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export const EDGE_TYPES = { import: ImportEdge };
