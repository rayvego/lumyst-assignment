"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { addEdge, applyEdgeChanges, applyNodeChanges, ReactFlow, Background } from "@xyflow/react";
import type { Node, Edge, NodeChange, EdgeChange, Connection } from '@xyflow/react';
import "@xyflow/react/dist/style.css";
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from "../core/types";
import { ReactFlowService } from "../core/react-flow.service";
import { HierarchicalLayoutService } from "../core/hierarchical-layout.service";
import { nodeTypes } from "./react-flow-nodes";

const layoutService = new HierarchicalLayoutService();
const reactFlowService = new ReactFlowService();

export default function HierarchicalGraph(props: {
  graphNodes: GraphNode[];
  graphEdges: GraphEdge[];
  c1Output: C1Output[];
  c2Subcategories: C2Subcategory[];
  c2Relationships: C2Relationship[];
  crossC1C2Relationships: CrossC1C2Relationship[];
}) {
  const { graphNodes, graphEdges, c1Output, c2Subcategories, c2Relationships, crossC1C2Relationships } = props;

  const [layoutOptions] = useState({});
  const [useProgressive, setUseProgressive] = useState(true);
  const [layoutSeed, setLayoutSeed] = useState(0);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);

  const layouted = useMemo(() => {
    return layoutService.arrangeGraph(
      graphNodes,
      graphEdges,
      c1Output,
      c2Subcategories,
      c2Relationships,
      crossC1C2Relationships,
      { ...layoutOptions, progressiveThreshold: useProgressive ? undefined : 999999 },
    );
  }, [graphNodes, graphEdges, c1Output, c2Subcategories, c2Relationships, crossC1C2Relationships, layoutOptions, useProgressive, layoutSeed]);

  useEffect(() => {
    const { nodes: rfNodes, edges: rfEdges } = reactFlowService.convertDataToReactFlowDataTypes(
      layouted.graphNodes,
      layouted.c1Nodes,
      layouted.c2Nodes,
      layouted.edges,
    );
    setNodes(rfNodes);
    setEdges(rfEdges);
  }, [layouted]);

  // allow user to re-run layout (e.g. try different heuristics) by bumping seed
  const rerunLayout = () => setLayoutSeed((s) => s + 1);

  // small control bar
  const Controls = () => (
    <div style={{ position: 'absolute', left: 16, top: 16, zIndex: 20, display: 'flex', gap: 8 }}>
      <button
        onClick={() => setUseProgressive((v) => !v)}
        style={{ padding: '6px 8px', background: useProgressive ? '#06b6d4' : '#e5e7eb', borderRadius: 6 }}
      >
        {useProgressive ? 'Progressive ON' : 'Progressive OFF'}
      </button>
      <button onClick={rerunLayout} style={{ padding: '6px 8px', background: '#fde68a', borderRadius: 6 }}>
        Rerun Layout
      </button>
    </div>
  );

  const onNodesChange = useCallback((changes: NodeChange[]) => setNodes((ns) => applyNodeChanges(changes, ns)), []);
  const onEdgesChange = useCallback((changes: EdgeChange[]) => setEdges((es) => applyEdgeChanges(changes, es)), []);
  const onConnect = useCallback((params: Connection) => setEdges((es) => addEdge(params, es)), []);

  return (
    <div style={{ width: '100vw', height: '100vh', background: 'white' }}>
      <Controls />
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
        nodeTypes={nodeTypes}
        minZoom={0.1}
        maxZoom={2}
        style={{ background: 'white' }}
      >
        <Background gap={16} />
      </ReactFlow>
    </div>
  );
}
