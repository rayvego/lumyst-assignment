"use client";

import {
    ReactFlow,
    ReactFlowProvider, // Import the provider
    addEdge,
    useNodesState,
    useEdgesState,
    Background,
    Node,
    Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useState } from "react";

// Data processing and layout services
import { convertDataToGraphNodesAndEdges } from "../core/data/data-converter";
import { GraphFormatService } from "../core/graph-format.service";
import { ReactFlowService } from "../core/react-flow.service";

// Custom components
import { nodeTypes } from "../components/react-flow-nodes";
import LabelOffsetEdge from "../components/ui/label-offset-edge";

// --- 1. Initialize Services and Process Data ---
const graphFormatService = new GraphFormatService();
const reactFlowService = new ReactFlowService();

const {
    graphNodes,
    graphEdges,
    c1Output,
    c2Subcategories,
    c2Relationships,
    crossC1C2Relationships,
} = convertDataToGraphNodesAndEdges();

const layoutedData = graphFormatService.layoutCategoriesWithNodes(
    graphNodes,
    graphEdges,
    c1Output,
    c2Subcategories,
    c2Relationships,
    crossC1C2Relationships
);

const { nodes: initialNodes, edges: initialEdges } = reactFlowService.convertDataToReactFlowDataTypes(
    layoutedData.graphNodes,
    layoutedData.c1Nodes,
    layoutedData.c2Nodes,
    layoutedData.edges
);

// --- 2. Define Custom Component Maps & Styles ---
const edgeTypes = {
    default: LabelOffsetEdge,
};

const defaultEdgeStyle = { stroke: '#94a3b8', strokeWidth: 1.5 };
const incomingEdgeStyle = { stroke: '#22c55e', strokeWidth: 2.5 }; // Green
const outgoingEdgeStyle = { stroke: '#3b82f6', strokeWidth: 2.5 }; // Blue
const highlightedEdgeStyle = { stroke: '#ef4444', strokeWidth: 3 }; // Red for highlight

// --- Main Graph Component ---
function Flow() {
    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
    const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
    const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

    const onConnect = useCallback(
        (params: any) => setEdges((eds) => addEdge(params, eds)),
        [setEdges]
    );

    // Handlers for Selection
    const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
        setSelectedNodeId(node.id);
        setSelectedEdgeId(null);
    }, []);

    const onEdgeClick = useCallback((_: React.MouseEvent, edge: Edge) => {
        setSelectedEdgeId(edge.id);
        setSelectedNodeId(null);
    }, []);

    const onPaneClick = useCallback(() => {
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
    }, []);

    // Effect to Dynamically Style Edges
    useEffect(() => {
        setEdges((eds) =>
            eds.map((edge) => {
                if (edge.id === selectedEdgeId) {
                    return { ...edge, style: highlightedEdgeStyle, animated: true };
                }
                const isIncoming = edge.target === selectedNodeId;
                const isOutgoing = edge.source === selectedNodeId;
                if (isIncoming) return { ...edge, style: incomingEdgeStyle, animated: true };
                if (isOutgoing) return { ...edge, style: outgoingEdgeStyle, animated: true };
                return { ...edge, style: defaultEdgeStyle, animated: false };
            })
        );
    }, [selectedNodeId, selectedEdgeId, setEdges]);

    return (
        <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onEdgeClick={onEdgeClick}
            onPaneClick={onPaneClick}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView
            proOptions={{ hideAttribution: true }}
            minZoom={0.05}
        >
            <Background />
        </ReactFlow>
    );
}

// --- App Wrapper with Provider ---
export default function App() {
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <ReactFlowProvider>
        <Flow />
      </ReactFlowProvider>
    </div>
  );
}