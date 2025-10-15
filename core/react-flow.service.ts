import type { C1Output, C2Subcategory, GraphEdge, GraphNode } from './types';

export class ReactFlowService {
	/**
	 * Detects bidirectional edges in the graph
	 * Returns a Set of edge pairs (source-target) that have bidirectional relationships
	 */
	private detectBidirectionalEdges(edges: GraphEdge[]): Map<string, { forward: GraphEdge; reverse: GraphEdge }> {
		const bidirectionalMap = new Map<string, { forward: GraphEdge; reverse: GraphEdge }>();
		const edgeMap = new Map<string, GraphEdge>();

		// Build a map of all edges
		edges.forEach(edge => {
			const key = `${edge.source}->${edge.target}`;
			edgeMap.set(key, edge);
		});

		// Find bidirectional pairs
		edges.forEach(edge => {
			const reverseKey = `${edge.target}->${edge.source}`;
			const reverseEdge = edgeMap.get(reverseKey);
			
			if (reverseEdge) {
				// Use lexicographic ordering to ensure we only add each pair once
				const pairKey = [edge.source, edge.target].sort().join('<->');
				
				if (!bidirectionalMap.has(pairKey)) {
					bidirectionalMap.set(pairKey, {
						forward: edge,
						reverse: reverseEdge
					});
				}
			}
		});

		return bidirectionalMap;
	}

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
		const bidirectionalPairs = this.detectBidirectionalEdges(edges);
		const bidirectionalEdgeIds = new Set<string>();
		
		bidirectionalPairs.forEach(({ forward, reverse }) => {
			bidirectionalEdgeIds.add(forward.id);
			bidirectionalEdgeIds.add(reverse.id);
		});

		const reactFlowEdges = edges.map((edge) => {
			const isBidirectional = bidirectionalEdgeIds.has(edge.id);
			
			// Determine if this is the "forward" or "reverse" edge in a bidirectional pair
			let pathOffset = 0;
			if (isBidirectional) {
				// Use lexicographic comparison to determine which edge curves which way
				pathOffset = edge.source < edge.target ? 15 : -15;
			}

			// Pair metadata for collision-aware labels
			const pairKey = [edge.source, edge.target].sort().join('<->');
			const isPrimary = edge.source < edge.target; // deterministic primary direction

			// Base edge style
			const baseStyle = edge.label === 'contains'
				? { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 1 } // Dashed light gray for containment
				: edge.id.startsWith('c2_relationship')
				? { stroke: '#059669', strokeWidth: 2 } // Dark green for C2-C2 relationships
				: edge.id.startsWith('cross_c1_c2_rel')
				? { stroke: '#d97706', strokeWidth: 2 } // Dark orange for cross C1-C2 relationships
				: { stroke: '#374151', strokeWidth: 1 }; // Dark gray for other edges

			return {
				id: edge.id,
				source: edge.source,
				target: edge.target,
				label: edge.label,
				type: 'default', // Using default curved edge
				style: baseStyle,
				// Enhanced label styling with background box
				labelStyle: { 
					fill: '#1f2937', 
					fontWeight: '600',
					fontSize: '12px'
				},
				labelBgStyle: {
					fill: '#ffffff',
					fillOpacity: 0.95,
					stroke: isBidirectional ? '#3b82f6' : '#e5e7eb',
					strokeWidth: isBidirectional ? 1.5 : 1,
					rx: 4,
					ry: 4,
				},
				labelBgPadding: [8, 6] as [number, number],
				labelBgBorderRadius: 4,
				// Attach data including path offset and pairing info
				data: {
					...(isBidirectional ? { isBidirectional: true, pathOffset } : {}),
					sourceId: edge.source,
					targetId: edge.target,
					pairKey,
					isPrimary,
					// small hint to help estimate width when rendering
					labelLength: (edge.label || '').length,
					// store original styles for highlight reset
					originalStroke: baseStyle.stroke,
					originalStrokeWidth: baseStyle.strokeWidth,
				}
			};
		});

		return {
			nodes: reactFlowNodes,
			edges: reactFlowEdges,
		};
	}
}
