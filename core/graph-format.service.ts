import dagre from 'dagre';
import ELK from "elkjs/lib/elk.bundled";
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

interface LayoutedGraphData {
    graphNodes: GraphNode[];
    c1Nodes: C1Output[];
    c2Nodes: C2Subcategory[];
    edges: GraphEdge[];
}

export class GraphFormatService {
	/**
	 * Arranges the graph hierarchically using ELK.js.
	 * This function takes various graph components (nodes, edges, categories) and applies a layered layout algorithm
	 * to position them in a clear and organized manner, reducing congestion and improving readability.
	 *
	 * @param graphNodes - An array of GraphNode objects representing the individual nodes in the graph.
	 * @param graphEdges - An array of GraphEdge objects representing the connections between graphNodes.
	 * @param c1Outputs - An array of C1Output objects, representing top-level C1 categories.
	 * @param c2Subcategories - An array of C2Subcategory objects, representing subcategories within C1 categories.
	 * @param c2Relationships - An array of C2Relationship objects, representing relationships between C2 subcategories.
	 * @param crossC1C2Relationships - An array of CrossC1C2Relationship objects, representing relationships across C1 and C2 categories.
	 * @returns A promise that resolves to an object containing the layouted graph nodes, C1 nodes, C2 nodes, and edges.
	 */
	async layoutCategoriesWithNodes(
		graphNodes: GraphNode[],
		graphEdges: GraphEdge[],
		c1Outputs: C1Output[],
		c2Subcategories: C2Subcategory[],
		c2Relationships: C2Relationship[],
		crossC1C2Relationships: CrossC1C2Relationship[]
	): Promise<LayoutedGraphData> {
		const elk = new ELK();

		// Combine all nodes for ELK processing
		const allNodes = [
			...graphNodes,
			...c1Outputs,
			...c2Subcategories,
		];

		// Combine all edges for ELK processing
		const allEdges = [
			...graphEdges,
			...c2Relationships.map(rel => {
				// Find source and target C2 nodes to ensure they exist
				const sourceId = c2Subcategories.find(c2 => c2.id === rel.fromC2)?.id;
				const targetId = c2Subcategories.find(c2 => c2.id === rel.toC2)?.id;

				if (!sourceId || !targetId) {
					// Skip relationships where C2 nodes don't exist
					return null;
				}
				return {
					id: rel.id,
					source: sourceId,
					target: targetId,
					label: rel.label
				};
			}).filter(Boolean) as GraphEdge[], // Filter out nulls and cast
			...crossC1C2Relationships.map(rel => {
				let sourceNodeId: string | undefined;
				if (rel.fromC1) {
					sourceNodeId = c1Outputs.find(c1 => c1.id === rel.fromC1)?.id;
				} else if (rel.fromC2) {
					sourceNodeId = c2Subcategories.find(c2 => c2.id === rel.fromC2)?.id;
				}

				let targetNodeId: string | undefined;
				if (rel.toC1) {
					targetNodeId = c1Outputs.find(c1 => c1.id === rel.toC1)?.id;
				} else if (rel.toC2) {
					targetNodeId = c2Subcategories.find(c2 => c2.id === rel.toC2)?.id;
				}

				if (!sourceNodeId || !targetNodeId) {
					// Skip relationships where nodes don't exist
					return null;
				}
				return {
					id: rel.id,
					source: sourceNodeId,
					target: targetNodeId,
					label: rel.label
				};
			}).filter(Boolean) as GraphEdge[], // Filter out nulls and cast
		];


		const elkNodes = allNodes.map(node => ({
			id: node.id,
			width: 150, // Default width, adjust as needed
			height: 50, // Default height, adjust as needed
		}));

		const elkEdges = allEdges.map(edge => ({
			id: edge.id,
			sources: [edge.source],
			targets: [edge.target],
		}));

		const graph = {
			id: 'root',
			layoutOptions: { 'elk.algorithm': 'layered', 'elk.direction': 'DOWN', 'elk.spacing.nodeNode': '75', 'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX' },
			children: elkNodes,
			edges: elkEdges,
		};

		const positionedGraph = await elk.layout(graph);

		// Apply positions to all nodes
		const positionedGraphNodes = graphNodes.map((node) => {
			const positionedNode = positionedGraph.children?.find(n => n.id === node.id);
			return {
				...node,
				position: {
					x: positionedNode?.x || 0,
					y: positionedNode?.y || 0,
				},
			};
		});

		const positionedC1Nodes = c1Outputs.map((node) => {
			const positionedNode = positionedGraph.children?.find(n => n.id === node.id);
			return {
				...node,
				position: {
					x: positionedNode?.x || 0,
					y: positionedNode?.y || 0,
				},
			};
		});

		const positionedC2Nodes = c2Subcategories.map((node) => {
			const positionedNode = positionedGraph.children?.find(n => n.id === node.id);
			return {
				...node,
				position: {
					x: positionedNode?.x || 0,
					y: positionedNode?.y || 0,
				},
			};
		});

		return {
			graphNodes: positionedGraphNodes,
			c1Nodes: positionedC1Nodes,
			c2Nodes: positionedC2Nodes,
			edges: allEdges,
		};
	}
}


