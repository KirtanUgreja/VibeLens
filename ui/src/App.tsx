import { useState, useCallback, useEffect, useMemo } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "./styles/index.css";
import { useGraphData } from "./hooks/useGraphData.ts";
import { NODE_TYPES } from "./components/nodes/CustomNodes.tsx";
import { EDGE_TYPES } from "./components/edges/ImportEdge.tsx";
import { DetailPanel } from "./components/panels/DetailPanel.tsx";
import { StatsOverlay } from "./components/panels/StatsOverlay.tsx";
import { getNodeColor } from "./utils/colors.ts";

const FILTER_OPTIONS = ["all", "component", "apiRoute", "util", "page", "hook", "file"];

function GraphCanvas() {
  const { graph, loading, error } = useGraphData();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNode, setSelectedNode] = useState<Record<string, unknown> | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const { fitView } = useReactFlow();

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore keypresses inside inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>(".search-input")?.focus();
      }
      if (e.key === "Escape") { setSelectedNode(null); setSearch(""); }
      if (e.key.toLowerCase() === "f") fitView({ padding: 0.1, duration: 800 });
      if (e.key === "0") setFilter("all");
      if (e.key === "1") setFilter("component");
      if (e.key === "2") setFilter("apiRoute");
      if (e.key === "3") setFilter("util");
      if (e.key === "4") setFilter("page");
      if (e.key === "5") setFilter("hook");
      if (e.key === "6") setFilter("file");
      if (e.key.toLowerCase() === "d") setTheme(t => t === "dark" ? "light" : "dark");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [fitView]);

  useEffect(() => {
    if (!graph) return;
    const rfNodes: Node[] = (graph.nodes as Record<string, unknown>[]).map((n) => ({
      id: n.id as string,
      type: n.type as string,
      position: n.position as { x: number; y: number },
      data: n.data as Record<string, unknown>,
    }));
    const rfEdges: Edge[] = (graph.edges as Record<string, unknown>[]).map((e) => ({
      id: e.id as string,
      source: e.source as string,
      target: e.target as string,
      type: "step",
      animated: true,
      data: { isCircular: e.type === "circular" },
      style: { 
        stroke: e.type === "circular" ? "var(--accent-red)" : "var(--border-color)", 
        strokeWidth: e.type === "circular" ? 2.5 : 2.0,
        filter: "none"
      },
    }));
    setNodes(rfNodes);
    setEdges(rfEdges);
    setTimeout(() => fitView({ padding: 0.1, duration: 1000 }), 100);
  }, [graph, fitView, setNodes, setEdges]);

  const circularCount = useMemo(() => {
    if (!graph) return 0;
    return (graph.edges as Record<string, unknown>[]).filter(e => e.type === "circular").length;
  }, [graph]);

  const visibleNodeIds = useMemo(() => {
    if (!graph) return new Set<string>();
    const ids = new Set<string>();
    for (const n of (graph.nodes as Record<string, unknown>[])) {
      const data = n.data as Record<string, unknown>;
      const matchesFilter = filter === "all" || n.type === filter;
      const q = search.toLowerCase();
      const matchesSearch = !search ||
        (data.label as string).toLowerCase().includes(q) ||
        (data.filePath as string).toLowerCase().includes(q) ||
        (data.functions as { name: string }[] ?? []).some((f) => f.name.toLowerCase().includes(q)) ||
        (data.exports as { name: string }[] ?? []).some((ex) => ex.name.toLowerCase().includes(q));
      if (matchesFilter && matchesSearch) ids.add(n.id as string);
    }
    return ids;
  }, [graph, search, filter]);

  useEffect(() => {
    if (!graph) return;
    const hasFilter = search !== "" || filter !== "all";
    setNodes((nds) =>
      nds.map((n) => ({
        ...n,
        className: hasFilter ? (visibleNodeIds.has(n.id) ? "highlighted" : "dimmed") : "",
      }))
    );
  }, [visibleNodeIds, search, filter, graph, setNodes]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const graphNode = (graph?.nodes as Record<string, unknown>[])?.find((n) => n.id === node.id);
    setSelectedNode(graphNode ?? (node as unknown as Record<string, unknown>));
  }, [graph]);

  const navigateTo = useCallback((id: string) => {
    setNodes((nds) => nds.map((n) => ({ ...n, selected: n.id === id })));
    const target = nodes.find((n) => n.id === id);
    if (target) fitView({ nodes: [target], padding: 0.3 });
  }, [nodes, fitView, setNodes]);

  if (loading) return (
    <div className="loading-state">
      <div className="loading-spinner" />
      <div className="loading-title">Analyzing project...</div>
      <div className="loading-sub">Building interactive graph</div>
    </div>
  );

  if (error) return (
    <div className="error-state">
      <div className="error-icon">💥</div>
      <div className="error-msg">Failed to load graph</div>
      <div className="error-sub">{error}<br />Is VibeLens running on port 4242?</div>
    </div>
  );

  return (
    <div id="root-inner" style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <header className="header">
        <div className="header-logo">🔍 VibeLens</div>
        {graph && (
          <>
            <span className="header-meta" style={{ background: "transparent", color: "var(--accent-green)", border: "1px solid var(--border-color)", borderRadius: "var(--radius)" }}>{(graph.metadata as Record<string, unknown>).framework as string}</span>
            <span className="header-meta" style={{ background: "transparent", color: "var(--accent-orange)", border: "1px solid var(--border-color)", borderRadius: "var(--radius)" }}>{(graph.metadata as Record<string, unknown>).projectName as string}</span>
            <span className="header-meta" style={{ background: "transparent", color: "var(--text-muted)", border: "1px solid var(--border-color)", borderRadius: "var(--radius)" }}>{(graph.metadata as Record<string, unknown>).totalNodes as number} nodes</span>
            <span className="header-meta" style={{ background: "transparent", color: "var(--text-muted)", border: "1px solid var(--border-color)", borderRadius: "var(--radius)" }}>{(graph.metadata as Record<string, unknown>).totalEdges as number} edges</span>
          </>
        )}
        <div className="header-spacer" />
        <div className="search-wrap">
          <input
            className="search-input"
            placeholder="Search nodes… (⌘K)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && <button className="search-clear" onClick={() => setSearch("")}>✕</button>}
        </div>
        <div className="filters">
          {FILTER_OPTIONS.map((f) => (
            <button key={f} className={`filter-btn${filter === f ? " active" : ""}`} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
        <button className="theme-toggle" onClick={() => setTheme((t) => t === "dark" ? "light" : "dark")}>
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      </header>

      <div className="main-layout">
        <div className="canvas-wrap">
          <ReactFlow
            nodes={nodes} edges={edges}
            onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
            onNodeClick={onNodeClick} onPaneClick={() => setSelectedNode(null)}
            nodeTypes={NODE_TYPES} edgeTypes={EDGE_TYPES} fitView
            attributionPosition="bottom-left"
            style={{ background: "var(--bg-primary)" }}
          >
            <Background color="var(--border-color)" gap={24} size={1} />
            <Controls showZoom={true} showFitView={true} showInteractive={true} style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius)" }} />
            <MiniMap
              style={{ background: "var(--bg-secondary)", border: "1px solid var(--border-color)", borderRadius: "var(--radius)" }}
              nodeColor={(n) => getNodeColor(n.type ?? "file").accent}
            />
          </ReactFlow>
          <StatsOverlay graph={graph} circularCount={circularCount} />
        </div>
        {selectedNode && (
          <DetailPanel node={selectedNode} onClose={() => setSelectedNode(null)} onNavigate={navigateTo} />
        )}
      </div>
    </div>
  );
}

export default function App() {
  return <ReactFlowProvider><GraphCanvas /></ReactFlowProvider>;
}
