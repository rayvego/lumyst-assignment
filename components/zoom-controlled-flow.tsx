// components/zoom-controlled-flow.tsx
"use client";

import { 
  ReactFlow,
  Background,
  Controls,
  useReactFlow,
  useViewport,
  Node,
  Edge
} from "@xyflow/react";
import { useEffect, useState } from "react";
import { ZoomLevelService } from "../core/zoom-level.service";

interface ZoomControlledFlowProps {
  initialNodes: Node[];
  initialEdges: Edge[];
  nodeTypes: any;
  edgeTypes: any;
}

const zoomService = new ZoomLevelService();

export function ZoomControlledFlow({ 
  initialNodes, 
  initialEdges, 
  nodeTypes, 
  edgeTypes 
}: ZoomControlledFlowProps) {
  const { zoom } = useViewport();
  const { fitView } = useReactFlow();
  
  const [visibleNodes, setVisibleNodes] = useState<Node[]>(initialNodes);
  const [visibleEdges, setVisibleEdges] = useState<Edge[]>(initialEdges);
  const [currentZoom, setCurrentZoom] = useState(zoom);

  useEffect(() => {
    const { nodes, edges } = zoomService.getVisibleElements(zoom, initialNodes, initialEdges);
    setVisibleNodes(nodes);
    setVisibleEdges(edges);
    setCurrentZoom(zoom);
  }, [zoom, initialNodes, initialEdges]);

  const getLayoutDescription = () => {
    if (currentZoom <= 0.3) return "Overview - Showing major categories only";
    if (currentZoom <= 0.7) return "Category View - Showing subcategories";
    return "Detailed View - Showing all elements";
  };

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative" }}>
      <ReactFlow
        nodes={visibleNodes}
        edges={visibleEdges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        minZoom={0.1}
        maxZoom={2}
        style={{ background: "#f8fafc" }}
      >
        <Background />
        <Controls />
        
        {/* Zoom level indicator */}
        <div className="react-flow__panel top left bg-white p-3 rounded shadow-lg">
          <div className="text-sm font-medium">Zoom Level: {(currentZoom * 100).toFixed(0)}%</div>
          <div className="text-xs text-gray-600 mt-1">{getLayoutDescription()}</div>
        </div>

        {/* Layout controls */}
        <div className="react-flow__panel top right bg-white p-4 rounded shadow-lg space-y-2">
          <h4 className="font-semibold text-sm">Layout Controls</h4>
          <button 
            onClick={() => fitView({ duration: 800, minZoom: 0.1 })}
            className="w-full bg-blue-500 text-white px-3 py-1 rounded text-sm hover:bg-blue-600"
          >
            Fit View
          </button>
          <button 
            onClick={() => fitView({ duration: 800, minZoom: 0.3, maxZoom: 0.3 })}
            className="w-full bg-green-500 text-white px-3 py-1 rounded text-sm hover:bg-green-600"
          >
            Overview Mode
          </button>
          <button 
            onClick={() => fitView({ duration: 800, minZoom: 0.7, maxZoom: 0.7 })}
            className="w-full bg-purple-500 text-white px-3 py-1 rounded text-sm hover:bg-purple-600"
          >
            Category Mode
          </button>
        </div>
      </ReactFlow>
    </div>
  );
}