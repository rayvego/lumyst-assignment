"use client";

import { useEffect, useState, useCallback } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  Panel,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { convertDataToGraphNodesAndEdges } from "@/core/data/data-converter";

interface LayoutMetrics {
  nodeCount: number;
  edgeCount: number;
  totalWidth: number;
  totalHeight: number;
  area: number;
  avgEdgeLength: number;
  density: number;
}

type Direction = "DOWN" | "UP" | "RIGHT" | "LEFT";
type CrossingMinimization = "BARYCENTER" | "MEDIAN" | "GREEDY";

interface LayoutOptionsState {
  direction: Direction;
  nodeSpacing: number;
  layerSpacing: number;
  crossingMinimization: CrossingMinimization;
}

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRecomputing, setIsRecomputing] = useState(false);
  const [metrics, setMetrics] = useState<LayoutMetrics | null>(null);
  const [layoutOptions, setLayoutOptions] = useState<LayoutOptionsState>({
    direction: "DOWN",
    nodeSpacing: 60,
    layerSpacing: 100,
    crossingMinimization: "BARYCENTER",
  });

  const computeLayout = useCallback(
    async (isInitial = false) => {
      if (isInitial) {
        setIsLoading(true);
      } else {
        setIsRecomputing(true);
      }
      try {
        const { graphNodes, graphEdges } = convertDataToGraphNodesAndEdges();

        const graph = {
          nodes: graphNodes.map((node) => ({
            id: node.id,
            label: node.label,
          })),
          edges: graphEdges.map((edge) => ({
            id: edge.id,
            source: edge.source,
            target: edge.target,
            label: edge.label,
          })),
        };

        const response = await fetch("/api/layout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ graph, options: layoutOptions }),
        });

        if (!response.ok) {
          throw new Error("Layout computation failed");
        }

        const { layouted, metrics } = await response.json();

        const reactFlowNodes: Node[] = layouted.children.map(
          (n: any, index: number) => {
            const hue = (index * 137.5) % 360;
            const saturation = 70;
            const lightness = 85;
            const backgroundColor = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
            const borderColor = `hsl(${hue}, ${saturation}%, ${
              lightness - 25
            }%)`;

            return {
              id: n.id,
              type: "default",
              data: {
                label: n.labels?.[0]?.text || n.id,
              },
              position: { x: n.x, y: n.y },
              style: {
                width: n.width,
                height: n.height,
                backgroundColor,
                border: `2px solid ${borderColor}`,
                borderRadius: 12,
                fontSize: 13,
                fontWeight: 600,
                padding: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow:
                  "0 4px 6px rgba(0,0,0,0.1), 0 2px 4px rgba(0,0,0,0.06)",
                transition: "all 0.2s ease",
                color: "#1a202c",
              },
            };
          }
        );

        const reactFlowEdges: Edge[] = layouted.edges.map((e: any) => ({
          id: e.id,
          source: e.sources[0],
          target: e.targets[0],
          type: "smoothstep",
          animated: false,
          markerEnd: {
            type: "arrowclosed" as any,
            width: 20,
            height: 20,
            color: "#64748b",
          },
          style: {
            stroke: "#64748b",
            strokeWidth: 2,
          },
        }));

        console.log("Setting nodes:", reactFlowNodes.length);
        console.log("Setting edges:", reactFlowEdges.length);
        console.log("First node:", reactFlowNodes[0]);
        setNodes(reactFlowNodes);
        setEdges(reactFlowEdges);
        setMetrics(metrics);
      } catch (error) {
        console.error("Error computing layout:", error);
      } finally {
        setIsLoading(false);
        setIsRecomputing(false);
      }
    },
    [layoutOptions, setNodes, setEdges]
  );

  useEffect(() => {
    computeLayout(true);
  }, []);

  const handleDirectionChange = (
    direction: "DOWN" | "UP" | "RIGHT" | "LEFT"
  ) => {
    setLayoutOptions((prev) => ({ ...prev, direction }));
  };

  const handleSpacingChange = (type: "node" | "layer", value: number) => {
    setLayoutOptions((prev) => ({
      ...prev,
      [type === "node" ? "nodeSpacing" : "layerSpacing"]: value,
    }));
  };

  return (
    <div className="h-screen w-full relative">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        minZoom={0.1}
        maxZoom={2}
        defaultViewport={{ x: 0, y: 0, zoom: 0.8 }}
      >
        <Background color="#cbd5e1" gap={16} size={1} />
        <Controls />
        <MiniMap
          nodeColor={(node) => String(node.style?.backgroundColor || "#6366f1")}
          nodeStrokeColor="#4338ca"
          nodeStrokeWidth={3}
          nodeClassName="minimap-node"
          maskColor="rgba(0, 0, 0, 0.1)"
          position="bottom-right"
          style={{
            backgroundColor: "#ffffff",
            border: "2px solid #e2e8f0",
            height: 200,
            width: 250,
          }}
        />

        <Panel
          position="top-left"
          className="bg-white/95 backdrop-blur-sm p-5 rounded-sm shadow-xl border border-gray-200 space-y-4"
        >
          <div>
            <h2 className="text-lg font-bold mb-2 text-gray-800">
              Graph Layout Controls
            </h2>
            {isLoading && (
              <div className="text-sm text-blue-600 flex items-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="none"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Computing layout...
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-700">
              📐 Direction
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["DOWN", "UP", "RIGHT", "LEFT"] as const).map((dir) => (
                <button
                  key={dir}
                  onClick={() => handleDirectionChange(dir)}
                  className={`px-3 py-2 text-xs font-medium rounded-xs transition-all ${
                    layoutOptions.direction === dir
                      ? "bg-blue-600 text-white shadow-md scale-105"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow"
                  }`}
                  disabled={isRecomputing}
                >
                  {dir === "DOWN" && "⬇️"}
                  {dir === "UP" && "⬆️"}
                  {dir === "RIGHT" && "➡️"}
                  {dir === "LEFT" && "⬅️"} {dir}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-700">
              📏 Node Spacing:{" "}
              <span className="text-blue-600">
                {layoutOptions.nodeSpacing}px
              </span>
            </label>
            <input
              type="range"
              min="20"
              max="150"
              step="10"
              value={layoutOptions.nodeSpacing}
              onChange={(e) =>
                handleSpacingChange("node", Number(e.target.value))
              }
              className="w-full h-2 bg-gray-200 rounded-sm appearance-none cursor-pointer accent-blue-600"
              disabled={isRecomputing}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-gray-700">
              📐 Layer Spacing:{" "}
              <span className="text-blue-600">
                {layoutOptions.layerSpacing}px
              </span>
            </label>
            <input
              type="range"
              min="40"
              max="200"
              step="10"
              value={layoutOptions.layerSpacing}
              onChange={(e) =>
                handleSpacingChange("layer", Number(e.target.value))
              }
              className="w-full h-2 bg-gray-200 rounded-sm appearance-none cursor-pointer accent-blue-600"
              disabled={isRecomputing}
            />
          </div>

          <button
            onClick={() => computeLayout(false)}
            disabled={isRecomputing}
            className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold rounded-xs hover:from-blue-700 hover:to-blue-800 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all"
          >
            {isRecomputing ? "⚙️ Computing..." : "🔄 Recompute Layout"}
          </button>
        </Panel>

        {metrics && (
          <Panel
            position="top-right"
            className="bg-white/95 backdrop-blur-sm p-5 rounded-sm shadow-xl border border-gray-200"
          >
            <h3 className="text-sm font-bold mb-3 text-gray-800 flex items-center gap-2">
              Layout Metrics
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between gap-6 p-2 bg-blue-50 rounded-sm">
                <span className="text-gray-700 font-medium">Nodes:</span>
                <span className="font-mono font-bold text-blue-600">
                  {metrics.nodeCount}
                </span>
              </div>
              <div className="flex justify-between gap-6 p-2 bg-purple-50 rounded-sm">
                <span className="text-gray-700 font-medium">Edges:</span>
                <span className="font-mono font-bold text-purple-600">
                  {metrics.edgeCount}
                </span>
              </div>
              <div className="flex justify-between gap-6 p-2 bg-green-50 rounded-sm">
                <span className="text-gray-700 font-medium">Dimensions:</span>
                <span className="font-mono font-bold text-green-600">
                  {Math.round(metrics.totalWidth)} ×{" "}
                  {Math.round(metrics.totalHeight)}
                </span>
              </div>
              <div className="flex justify-between gap-6 p-2 bg-orange-50 rounded-sm">
                <span className="text-gray-700 font-medium">Avg Edge:</span>
                <span className="font-mono font-bold text-orange-600">
                  {Math.round(metrics.avgEdgeLength)}px
                </span>
              </div>
              <div className="flex justify-between gap-6 p-2 bg-pink-50 rounded-sm">
                <span className="text-gray-700 font-medium">Density:</span>
                <span className="font-mono font-bold text-pink-600">
                  {metrics.density.toFixed(2)}
                </span>
              </div>
            </div>
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
}
