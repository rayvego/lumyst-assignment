import dagre from 'dagre';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

export class GraphFormatService {
	layoutCategoriesWithNodes(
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
		const dagreGraph = new dagre.graphlib.Graph();
		dagreGraph.setDefaultEdgeLabel(() => ({}));

		// Set up the graph
		dagreGraph.setGraph({ rankdir: 'TB' });

		// Add all nodes to dagre
		const allNodes = [
			...graphNodes,
			...c1Outputs.map(c1 => ({ ...c1, type: 'c1' })),
			...c2Subcategories.map(c2 => ({ ...c2, type: 'c2' }))
		];


		allNodes.forEach((node) => {
			dagreGraph.setNode(node.id, { width: 150, height: 50 });
		});

	       // Add all edges to dagre
	       // Step 1: Gather all edges (including relationships)
	       let allEdges: any[] = [
		       ...graphEdges,
		       ...c2Subcategories.map(c2 => ({
			       id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
			       source: c2.c1CategoryId,
			       target: c2.id,
			       label: 'contains'
		       })),
		       ...c2Subcategories.flatMap(c2 =>
			       c2.nodeIds.map(nodeId => ({
				       id: `c2-${c2.id}-to-node-${nodeId}`,
				       source: c2.id,
				       target: nodeId,
				       label: 'contains'
			       }))
		       ),
		       ...c2Relationships.map(rel => {
			       const sourceId = c2NameToIdMap.get(rel.fromC2);
			       const targetId = c2NameToIdMap.get(rel.toC2);
			       if (!sourceId || !targetId) return null;
			       return {
				       id: rel.id,
				       source: sourceId,
				       target: targetId,
				       label: rel.label
			       };
		       }).filter((edge): edge is GraphEdge => edge !== null),
		       ...crossC1C2Relationships.map(rel => {
			       const sourceId = c2NameToIdMap.get(rel.fromC2);
			       const targetId = c2NameToIdMap.get(rel.toC2);
			       if (!sourceId || !targetId) return null;
			       return {
				       id: rel.id,
				       source: sourceId,
				       target: targetId,
				       label: rel.label
			       };
		       }).filter((edge): edge is GraphEdge => edge !== null)
	       ];

	       // Step 2: Detect and mark bidirectional pairs
	       // Only for edges between the same two nodes in both directions (excluding 'contains' edges)
	       const edgeKey = (a: string, b: string) => `${a}__${b}`;
	       const edgeMap = new Map<string, any>();
	       const bidirectionalPairs = new Set<string>();

	       // Build map for quick lookup
	       allEdges.forEach((edge) => {
		       if (!edge) return;
		       if (edge.label === 'contains') return;
		       edgeMap.set(edgeKey(edge.source, edge.target), edge);
	       });

	       // Find bidirectional pairs
	       allEdges.forEach((edge) => {
		       if (!edge) return;
		       if (edge.label === 'contains') return;
		       const reverse = edgeMap.get(edgeKey(edge.target, edge.source));
		       if (reverse && edge.source !== edge.target) {
			       bidirectionalPairs.add(edgeKey(edge.source, edge.target));
			       bidirectionalPairs.add(edgeKey(edge.target, edge.source));
		       }
	       });

	       // Mark bidirectional and isReverse
	       allEdges = allEdges.map((edge) => {
		       if (!edge) return edge;
		       if (edge.label === 'contains') return edge;
		       const isBidirectional = bidirectionalPairs.has(edgeKey(edge.source, edge.target));
		       if (isBidirectional) {
			       // Mark one direction as reverse for offset
			       const isReverse = edge.source > edge.target; // Arbitrary but stable
			       return { ...edge, bidirectional: true, isReverse };
		       }
		       return edge;
	       });

		allEdges.forEach((edge) => {
			if (edge) {
				dagreGraph.setEdge(edge.source, edge.target);
			}
		});

		// Calculate layout
		dagre.layout(dagreGraph);

		// Apply positions to all nodes
		const positionedGraphNodes = graphNodes.map((node) => {
			const nodeWithPosition = dagreGraph.node(node.id);
			return {
				...node,
				position: {
					x: nodeWithPosition.x - nodeWithPosition.width / 2,
					y: nodeWithPosition.y - nodeWithPosition.height / 2,
				},
			};
		});

		const positionedC1Nodes = c1Outputs.map((node) => {
			const nodeWithPosition = dagreGraph.node(node.id);
			return {
				...node,
				position: {
					x: nodeWithPosition.x - nodeWithPosition.width / 2,
					y: nodeWithPosition.y - nodeWithPosition.height / 2,
				},
			};
		});

		const positionedC2Nodes = c2Subcategories.map((node) => {
			const nodeWithPosition = dagreGraph.node(node.id);
			return {
				...node,
				position: {
					x: nodeWithPosition.x - nodeWithPosition.width / 2,
					y: nodeWithPosition.y - nodeWithPosition.height / 2,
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
