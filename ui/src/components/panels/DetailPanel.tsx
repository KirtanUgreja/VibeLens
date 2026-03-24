import { useState } from "react";
import { useAiSummary } from "../../hooks/useAiSummary.ts";

interface DetailPanelProps {
  node: any;
  onClose: () => void;
  onNavigate: (id: string) => void;
}

export function DetailPanel({ node, onClose, onNavigate }: DetailPanelProps) {
  const { data } = node;
  const [apiKey, setApiKey] = useState(() => sessionStorage.getItem("vl_api_key") || "");
  const [modelId, setModelId] = useState(() => sessionStorage.getItem("vl_model_id") || "google/gemini-2.5-pro");
  const { summaries, loading, errors, getSummary } = useAiSummary();

  const handleGetSummary = async () => {
    if (!apiKey || !modelId) return;
    sessionStorage.setItem("vl_api_key", apiKey);
    sessionStorage.setItem("vl_model_id", modelId);
    await getSummary(node.id, apiKey, modelId);
  };

  const localImports = data.imports?.filter((i: any) => !i.isExternal) ?? [];
  const extImports = data.imports?.filter((i: any) => i.isExternal) ?? [];
  const hasSummary = summaries[node.id];
  const isLoading = loading[node.id];
  const err = errors[node.id];

  return (
    <div className="detail-panel">
      <div className="panel-header">
        <div className="panel-title">
          <div className="panel-filename">{data.label}</div>
          <div className="panel-path">{data.filePath}</div>
        </div>
        <button className="panel-close" onClick={onClose}>✕</button>
      </div>

      <div className="panel-body">
        {/* Stats */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-value">{data.linesOfCode}</div>
            <div className="stat-label">Lines</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{data.exports?.length ?? 0}</div>
            <div className="stat-label">Exports</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{data.functions?.length ?? 0}</div>
            <div className="stat-label">Functions</div>
          </div>
        </div>

        {/* Local Imports */}
        {localImports.length > 0 && (
          <div className="panel-section">
            <div className="panel-section-title">Imports ({localImports.length})</div>
            {localImports.slice(0, 8).map((imp: any, i: number) => (
              <div key={i} className="import-item" onClick={() => {
                const tid = imp.resolvedPath?.replace(data.absolutePath.replace(data.filePath, ""), "");
                if (tid) onNavigate(tid);
              }}>
                <span className="ext-badge">→</span>
                {imp.source}
              </div>
            ))}
          </div>
        )}

        {/* External Imports */}
        {extImports.length > 0 && (
          <div className="panel-section">
            <div className="panel-section-title">Packages ({extImports.length})</div>
            {extImports.slice(0, 6).map((imp: any, i: number) => (
              <div key={i} className="import-item" style={{ cursor: "default" }}>
                <span className="ext-badge">npm</span>
                {imp.source}
              </div>
            ))}
          </div>
        )}

        {/* Exports */}
        {data.exports?.length > 0 && (
          <div className="panel-section">
            <div className="panel-section-title">Exports</div>
            {data.exports.slice(0, 8).map((exp: any, i: number) => (
              <div key={i} className="export-item" style={{ cursor: "default" }}>
                <span className="ext-badge">{exp.type}</span>
                {exp.name}
              </div>
            ))}
          </div>
        )}

        {/* Functions */}
        {data.functions?.length > 0 && (
          <div className="panel-section">
            <div className="panel-section-title">Functions</div>
            {data.functions.map((fn: any, i: number) => (
              <div key={i} className="fn-item">
                <div className="fn-name">{fn.name}({fn.params?.map((p: any) => p.name).join(", ")})</div>
                <div className="fn-meta">
                  {fn.isAsync && <span className="fn-badge async">async</span>}
                  <span className="fn-badge lines">L{fn.lineStart}–{fn.lineEnd}</span>
                  {fn.isExported && <span className="fn-badge async">exported</span>}
                </div>
                {fn.jsdoc && (
                  <div style={{ fontSize: 10, color: "var(--text-muted)", marginTop: 4 }}>{fn.jsdoc}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* AI Summary */}
        <div className="panel-section">
          <div className="panel-section-title">✨ AI Explanation</div>
          <div className="ai-section">
            {!hasSummary ? (
              <>
                <input
                  className="ai-key-input"
                  type="password"
                  placeholder="OpenRouter API key (sk-or-v1-)..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <input
                  className="ai-key-input"
                  type="text"
                  placeholder="Model ID (e.g. google/gemini-2.5-pro)"
                  value={modelId}
                  onChange={(e) => setModelId(e.target.value)}
                  style={{ marginBottom: 12 }}
                />
                <button
                  className="ai-btn"
                  onClick={handleGetSummary}
                  disabled={!apiKey || !modelId || isLoading}
                >
                  {isLoading ? "Generating..." : "✨ Explain this file"}
                </button>
                {err && <div className="ai-error">{err}</div>}
              </>
            ) : (
              <>
                <div className="ai-summary-text">{hasSummary}</div>
                <button
                  className="ai-btn"
                  style={{ marginTop: 8 }}
                  disabled={isLoading}
                  onClick={() => {
                    getSummary(node.id, apiKey, modelId, true);
                  }}
                >
                  {isLoading ? "Refreshing..." : "🔄 Refresh"}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
