"use client";

import { addEdge, applyEdgeChanges, applyNodeChanges, ReactFlow, Node, Edge } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useState } from "react";
import { convertDataToGraphNodesAndEdges } from "../core/data/data-converter";
import { GraphFormatService } from "../core/graph-format.service";
import { ReactFlowService } from "../core/react-flow.service";
import { BidirectionalEdge } from "../components/bidirectional-edge";
import { nodeTypes } from "../components/react-flow-nodes";

const edgeTypes = {
	bidirectional: BidirectionalEdge,
};

const graphFormatService = new GraphFormatService();
const reactFlowService = new ReactFlowService();

export default function App() {
	const [nodes, setNodes] = useState<Node[]>([]);
	const [edges, setEdges] = useState<Edge[]>([]);

	useEffect(() => {
		const fetchGraphData = async () => {
			const {
				graphNodes,
				graphEdges,
				c1Output,
				c2Subcategories,
				c2Relationships,
				crossC1C2Relationships
			} = convertDataToGraphNodesAndEdges();

			const layoutedData = await graphFormatService.layoutCategoriesWithNodes(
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
				layoutedData.edges,
			);

			setNodes(initialNodes);
			setEdges(initialEdges);
		};

		fetchGraphData();
	}, []);

	const onNodesChange = useCallback(
		(changes: any) => setNodes((nodesSnapshot) => applyNodeChanges(changes, nodesSnapshot)),
		[],
	);
	const onEdgesChange = useCallback(
		(changes: any) => setEdges((edgesSnapshot) => applyEdgeChanges(changes, edgesSnapshot)),
		[],
	);
	const onConnect = useCallback(
		(params: any) => setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)),
		[],
	);

	return (
		<div style={{ width: "100vw", height: "100vh", background: "white" }}>
			<ReactFlow
				nodes={nodes}
				edges={edges}
				nodeTypes={nodeTypes}
				edgeTypes={edgeTypes}
				onNodesChange={onNodesChange}
				onEdgesChange={onEdgesChange}
				onConnect={onConnect}
				fitView
				minZoom={0.1}
				maxZoom={2}
				style={{ background: "white" }}
			/>
		</div>
	);
}
