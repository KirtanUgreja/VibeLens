import { Handle, Position } from "@xyflow/react";
import { getNodeColor, HTTP_METHOD_COLORS } from "../../utils/colors.ts";

interface VLNodeProps {
  data: any;
  selected: boolean;
  type: string;
}

function VLNodeBase({ data, selected, nodeType }: { data: any; selected: boolean; nodeType: string }) {
  const colors = getNodeColor(nodeType);
  const isCircular = data._isCircular;

  const styleParams = {
    "--node-accent": colors.accent,
    "--node-accent-transparent": `${colors.accent}66`,
    borderTopColor: colors.accent,
    borderTopWidth: 3,
  } as React.CSSProperties;

  return (
    <div
      className={`vl-node${selected ? " selected" : ""}`}
      style={styleParams}
    >
      <Handle 
        type="target" 
        position={Position.Left} 
        style={{ 
          background: colors.accent, 
          width: 5, 
          height: 32, 
          borderRadius: 4, 
          border: "none", 
          left: -3,
          boxShadow: `0 0 8px ${colors.accent}80`
        }} 
      />

      <div className="node-header">
        <span className="node-icon">{colors.icon}</span>
        <span className="node-label" title={data.label}>{data.label}</span>
        <span
          className="node-type-badge"
          style={{ 
            background: colors.accent + "20", 
            color: colors.accent, 
            border: `1px solid ${colors.accent}40` 
          }}
        >
          {nodeType === "apiRoute" ? "API" : nodeType}
        </span>
      </div>

      <div className="node-path" title={data.filePath}>{data.filePath}</div>

      <div className="node-stats">
        <span className="node-stat">📏 {data.linesOfCode}</span>
        {data.exports?.length > 0 && (
          <span className="node-stat">↑ {data.exports.length}</span>
        )}
        {data.functions?.length > 0 && (
          <span className="node-stat">ƒ {data.functions.length}</span>
        )}
        {data.aiSummary && <span className="node-stat" title="Has AI summary">✨</span>}
        {isCircular && <span className="node-stat" style={{ color: "var(--accent-red)" }}>⚠️</span>}
      </div>

      {data.parseError && (
        <div className="node-parse-error">⚠ parse error</div>
      )}

      <Handle 
        type="source" 
        position={Position.Right} 
        style={{ 
          background: colors.accent, 
          width: 5, 
          height: 32, 
          borderRadius: 4, 
          border: "none", 
          right: -3,
          boxShadow: `0 0 8px ${colors.accent}80`
        }} 
      />
    </div>
  );
}

export const FileNode = ({ data, selected }: VLNodeProps) => <VLNodeBase data={data} selected={selected} nodeType="file" />;
export const ComponentNode = ({ data, selected }: VLNodeProps) => <VLNodeBase data={data} selected={selected} nodeType="component" />;
export const ApiRouteNode = ({ data, selected }: VLNodeProps) => {
  const methodColor = data.routeMethod ? HTTP_METHOD_COLORS[data.routeMethod] ?? "#8b949e" : undefined;
  return (
    <div style={{ position: "relative" }}>
      {methodColor && (
        <span style={{
          position: "absolute", top: -8, left: 8,
          fontSize: 9, fontWeight: 700, padding: "1px 5px",
          borderRadius: "var(--radius-sm)", background: methodColor + "33", color: methodColor,
          border: `1px solid ${methodColor}55`,
        }}>
          {data.routeMethod}
        </span>
      )}
      <VLNodeBase data={data} selected={selected} nodeType="apiRoute" />
    </div>
  );
};
export const UtilNode = ({ data, selected }: VLNodeProps) => <VLNodeBase data={data} selected={selected} nodeType="util" />;
export const PageNode = ({ data, selected }: VLNodeProps) => <VLNodeBase data={data} selected={selected} nodeType="page" />;
export const HookNode = ({ data, selected }: VLNodeProps) => <VLNodeBase data={data} selected={selected} nodeType="hook" />;

export const NODE_TYPES = {
  file: FileNode,
  component: ComponentNode,
  apiRoute: ApiRouteNode,
  util: UtilNode,
  page: PageNode,
  hook: HookNode,
};
