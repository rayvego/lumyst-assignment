import dagre from 'dagre';
import ELK from 'elkjs/lib/elk.bundled';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

export class GraphFormatService {
	async layoutCategoriesWithNodes(
		graphNodes: GraphNode[],
		graphEdges: GraphEdge[],
		c1Outputs: C1Output[],
		c2Subcategories: C2Subcategory[],
		c2Relationships: C2Relationship[],
		crossC1C2Relationships: CrossC1C2Relationship[]
	) {
		// Create a mapping from C2 names to C2 IDs for relationships
		const c2NameToIdMap = new Map();
		c2Subcategories.forEach(c2 => {
			c2NameToIdMap.set(c2.c2Name, c2.id);
		});

		// Add all nodes to dagre
		const allNodes = [
			...graphNodes,
			...c1Outputs.map(c1 => ({ ...c1, type: 'c1' })),
			...c2Subcategories.map(c2 => ({ ...c2, type: 'c2' }))
		];

		// Add all edges to dagre
		const allEdges: GraphEdge[] = [
			...graphEdges,
			// Edges from C1 to their C2 subcategories
			...c2Subcategories.map(c2 => ({
				id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
				source: c2.c1CategoryId,
				target: c2.id,
				label: 'contains'
			})),

			// C2 relationships
			...c2Relationships.map(rel => {
				const sourceId = c2NameToIdMap.get(rel.fromC2);
				const targetId = c2NameToIdMap.get(rel.toC2);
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
			}).filter((edge): edge is GraphEdge => edge !== null),
		];

		const elk = new ELK();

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
