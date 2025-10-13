import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from './types';

export class ReactFlowService {
	/**
	 * Detects bidirectional edges by finding pairs of edges between the same nodes
	 */
	private detectBidirectionalEdges(edges: GraphEdge[]): Map<string, GraphEdge[]> {
		const edgeMap = new Map<string, GraphEdge[]>();
		
		edges.forEach(edge => {
			// Create a normalized key for the edge pair (sorted to handle both directions)
			const key = [edge.source, edge.target].sort().join('|');
			
			if (edgeMap.has(key)) {
				edgeMap.get(key)!.push(edge);
			} else {
				edgeMap.set(key, [edge]);
			}
		});
		
		// Return only bidirectional pairs (edges with more than one connection)
		const bidirectionalMap = new Map<string, GraphEdge[]>();
		edgeMap.forEach((edgeList, key) => {
			if (edgeList.length > 1) {
				bidirectionalMap.set(key, edgeList);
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
			// C1 category nodes - Enhanced styling
			...c1Nodes.map((node) => ({
				id: node.id,
				position: node.position || { x: 0, y: 0 },
				data: { label: node.label },
				type: 'default',
				style: {
					background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
					border: '3px solid #dc2626',
					color: '#991b1b',
					fontWeight: 'bold',
					borderRadius: '12px',
					boxShadow: '0 4px 12px rgba(220, 38, 38, 0.15)',
					fontSize: '14px',
					minWidth: '200px',
					textAlign: 'center'
				},
			})),
			// C2 subcategory nodes - Enhanced styling
			...c2Nodes.map((node) => ({
				id: node.id,
				position: node.position || { x: 0, y: 0 },
				data: { label: node.label },
				type: 'default',
				style: {
					background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
					border: '2px solid #16a34a',
					color: '#166534',
					borderRadius: '10px',
					boxShadow: '0 2px 8px rgba(22, 163, 74, 0.12)',
					fontSize: '12px',
					minWidth: '180px',
					textAlign: 'center'
				},
			}))
		];

		// Detect bidirectional edges
		const bidirectionalEdges = this.detectBidirectionalEdges(edges);
		
		// Debug: Log bidirectional edges found
		if (bidirectionalEdges.size > 0) {
			console.log('🔗 Bidirectional edges detected:', bidirectionalEdges.size);
			bidirectionalEdges.forEach((edgeList, key) => {
				console.log(`  ${key}:`, edgeList.map(e => e.label).join(' ↔ '));
			});
		} else {
			console.log('🔍 No bidirectional edges detected');
		}
		
		// Debug: Log all edges being processed
		console.log('📊 Total edges to process:', edges.length);

		const reactFlowEdges = edges.map((edge) => {
			// Check if this edge is part of a bidirectional pair
			const edgeKey = [edge.source, edge.target].sort().join('|');
			const isBidirectional = bidirectionalEdges.has(edgeKey);
			const bidirectionalPair = isBidirectional ? bidirectionalEdges.get(edgeKey)! : null;
			
		// Determine edge configuration
		let edgeConfig: any = {
			type: 'default', // Use default curved edges
			animated: false,
			labelStyle: { 
				fill: '#374151', 
				fontWeight: '600',
				background: 'rgba(255, 255, 255, 0.95)',
				padding: '6px 12px',
				borderRadius: '8px',
				border: '1px solid rgba(0, 0, 0, 0.1)',
				fontSize: '12px',
				boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
			},
			labelBgPadding: [8, 4],
			labelBgBorderRadius: 4,
			pathOptions: {
				borderRadius: 20, // Make edges more curved
			},
		};
		
		if (isBidirectional && bidirectionalPair) {
			const edgeIndex = bidirectionalPair.findIndex(e => e.id === edge.id);
			
			// Use custom edge type for bidirectional edges
			edgeConfig.type = 'bidirectional';
			edgeConfig.data = {
				isFirstEdge: edgeIndex === 0,
				edgeIndex: edgeIndex,
				totalEdges: bidirectionalPair.length
			};
			edgeConfig.labelShowBg = true;
		}

			return {
				id: edge.id,
				source: edge.source,
				target: edge.target,
				label: edge.label,
				...edgeConfig,
				style: edge.label === 'contains'
					? { 
						stroke: '#9ca3af', 
						strokeDasharray: '8,4', 
						strokeWidth: 2,
						opacity: 0.7,
					} // Dashed light gray for containment
					: edge.id.startsWith('c2_relationship')
					? { 
						stroke: '#059669', 
						strokeWidth: 3,
						opacity: 0.9,
						strokeLinecap: 'round',
					} // Dark green for C2-C2 relationships
					: edge.id.startsWith('cross_c1_c2_rel')
					? { 
						stroke: '#d97706', 
						strokeWidth: 3,
						opacity: 0.9,
						strokeLinecap: 'round',
					} // Dark orange for cross C1-C2 relationships
					: { 
						stroke: '#374151', 
						strokeWidth: 2,
						opacity: 0.8,
						strokeLinecap: 'round',
					}, // Dark gray for other edges
				markerEnd: {
					type: 'arrowclosed',
					width: 20,
					height: 20,
					color: edge.label === 'contains'
						? '#9ca3af'
						: edge.id.startsWith('c2_relationship')
						? '#059669'
						: edge.id.startsWith('cross_c1_c2_rel')
						? '#d97706'
						: '#374151',
				},
			};
		});

		return {
			nodes: reactFlowNodes,
			edges: reactFlowEdges,
		};
	}
}
