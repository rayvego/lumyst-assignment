import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from './types';

export class ReactFlowService {
	convertDataToReactFlowDataTypes(
		graphNodes: GraphNode[],
		c1Nodes: C1Output[],
		c2Nodes: C2Subcategory[],
		edges: GraphEdge[]
	) {
		const reactFlowNodes = [
			// Regular graph nodes
			...graphNodes.map((node) => ({
				id: node.id,
				position: node.position || { x: 0, y: 0 },
				data: { label: node.label },
				type: 'default',
				style: {
					background: '#dbeafe',
					border: '2px solid #3b82f6',
					color: '#1e40af',
					borderRadius: '6px'
				},
			})),
			// C1 category nodes
			...c1Nodes.map((node) => ({
				id: node.id,
				position: node.position || { x: 0, y: 0 },
				data: { label: node.label },
				type: 'default',
				style: {
					background: '#fef2f2',
					border: '3px solid #dc2626',
					color: '#991b1b',
					fontWeight: 'bold',
					borderRadius: '6px'
				},
			})),
			// C2 subcategory nodes
			...c2Nodes.map((node) => ({
				id: node.id,
				position: node.position || { x: 0, y: 0 },
				data: { label: node.label },
				type: 'default',
				style: {
					background: '#f0fdf4',
					border: '2px solid #16a34a',
					color: '#166534',
					borderRadius: '6px'
				},
			}))
		];

		// Detect bidirectional edges
		const bidirectionalPairs = new Map<string, GraphEdge[]>();
		
		edges.forEach((edge) => {
			const reverseEdge = edges.find(
				(e) => e.source === edge.target && e.target === edge.source
			);
			
			if (reverseEdge) {
				// Create a unique key for this pair (always use smaller id first)
				const pairKey = edge.source < edge.target 
					? `${edge.source}-${edge.target}`
					: `${edge.target}-${edge.source}`;
				
				if (!bidirectionalPairs.has(pairKey)) {
					bidirectionalPairs.set(pairKey, [edge, reverseEdge]);
				}
			}
		});

		// Create a set of edge IDs that are part of bidirectional pairs
		const bidirectionalEdgeIds = new Set<string>();
		bidirectionalPairs.forEach((pair) => {
			pair.forEach((edge) => bidirectionalEdgeIds.add(edge.id));
		});

		const reactFlowEdges = edges.map((edge, index) => {
			const isBidirectional = bidirectionalEdgeIds.has(edge.id);
			
			// Determine edge index for bidirectional pairs (0 or 1)
			let edgeIndex = 0;
			if (isBidirectional) {
				const pairKey = edge.source < edge.target 
					? `${edge.source}-${edge.target}`
					: `${edge.target}-${edge.source}`;
				const pair = bidirectionalPairs.get(pairKey);
				if (pair) {
					edgeIndex = pair.findIndex((e) => e.id === edge.id);
				}
			}

			return {
				id: edge.id,
				source: edge.source,
				target: edge.target,
				label: edge.label,
				type: 'custom', // Use custom for ALL edges to get consistent label styling
				style: edge.label === 'contains'
					? { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 1 } // Dashed light gray for containment
					: edge.id.startsWith('c2_relationship')
					? { stroke: '#059669', strokeWidth: 2 } // Dark green for C2-C2 relationships
					: edge.id.startsWith('cross_c1_c2_rel')
					? { stroke: '#d97706', strokeWidth: 2 } // Dark orange for cross C1-C2 relationships
					: { stroke: '#374151', strokeWidth: 1 }, // Dark gray for other edges
				labelStyle: { display: 'none' }, // Hide default SVG labels since we're using custom rendering
				data: {
					isBidirectional,
					edgeIndex,
				},
			};
		});

		return {
			nodes: reactFlowNodes,
			edges: reactFlowEdges,
		};
	}
}
