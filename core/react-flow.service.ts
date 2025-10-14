import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from './types';

export class ReactFlowService {
	convertDataToReactFlowDataTypes(
		graphNodes: GraphNode[],
		c1Nodes: C1Output[],
		c2Nodes: C2Subcategory[],
		edges: GraphEdge[]
	) {
		// Detect bidirectional edges and assign types
		const processedEdges = this.processBidirectionalEdges(edges);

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

		const reactFlowEdges = processedEdges.map((edge) => ({
			id: edge.id,
			source: edge.source,
			target: edge.target,
			label: edge.label,
			type: edge.type || 'default',
			data: { label: edge.label }, // Add label to data for custom edge
			style: edge.label === 'contains'
				? { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 1 }
				: edge.id.startsWith('c2_relationship')
				? { stroke: '#059669', strokeWidth: 2 }
				: edge.id.startsWith('cross_c1_c2_rel')
				? { stroke: '#d97706', strokeWidth: 2 }
				: { stroke: '#374151', strokeWidth: 1 },
			labelStyle: { fill: '#000', fontWeight: '500' },
			// Add curvature and markers for bidirectional edges
			...(edge.type === 'bidirectional' && {
				markerEnd: { type: 'arrowclosed', color: '#374151' },
				markerStart: { type: 'arrowclosed', color: '#374151' },
				curvature: edge.curvature || 0
			}),
		}));

		return {
			nodes: reactFlowNodes,
			edges: reactFlowEdges,
		};
	}

	private processBidirectionalEdges(edges: GraphEdge[]): GraphEdge[] {
		const edgeMap = new Map();
		const bidirectionalEdges = new Set();

		// First pass: identify bidirectional pairs
		edges.forEach(edge => {
			const key = `${edge.source}-${edge.target}`;
			const reverseKey = `${edge.target}-${edge.source}`;
			
			edgeMap.set(key, edge);
			
			// If reverse edge exists, mark both as bidirectional
			if (edgeMap.has(reverseKey)) {
				bidirectionalEdges.add(key);
				bidirectionalEdges.add(reverseKey);
			}
		});

		// Second pass: update edges with bidirectional type and curvature
		return edges.map(edge => {
			const key = `${edge.source}-${edge.target}`;
			
			if (bidirectionalEdges.has(key)) {
				// Determine which edge gets which curvature
				const isForward = edge.source < edge.target;
				
				return {
					...edge,
					type: 'bidirectional',
					curvature: isForward ? 0.3 : -0.3 // Curve in opposite directions
				};
			}
			
			return edge;
		});
	}
}