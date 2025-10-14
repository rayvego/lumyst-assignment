import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from './types';

export class ReactFlowService {
	private findBidirectionalEdges(edges: GraphEdge[]): Map<string, GraphEdge[]> {
		const bidirectionalMap = new Map<string, GraphEdge[]>();
		
		edges.forEach(edge => {
			// Create a unique key for each node pair, sorted to ensure same key for both directions
			const nodes = [edge.source, edge.target].sort();
			const key = `${nodes[0]}-${nodes[1]}`;
			
			if (!bidirectionalMap.has(key)) {
				bidirectionalMap.set(key, []);
			}
			bidirectionalMap.get(key)!.push(edge);
		});
		
		// Keep only bidirectional edges (pairs)
		return new Map([...bidirectionalMap].filter(([_, edges]) => edges.length > 1));
	}

	convertDataToReactFlowDataTypes(
		graphNodes: GraphNode[],
		c1Nodes: C1Output[],
		c2Nodes: C2Subcategory[],
		edges: GraphEdge[]
	) {
		// Calculate initial positions in a flow chart layout
		const calculateNodePosition = (index: number, total: number, type: string) => {
			const horizontalSpacing = 250;
			const verticalSpacing = 150;
			const nodesPerRow = Math.ceil(Math.sqrt(total));
			
			let row = Math.floor(index / nodesPerRow);
			let col = index % nodesPerRow;
			
			// Offset different node types for better visualization
			let typeOffset = {
				'graph': { x: 0, y: 0 },
				'c1': { x: horizontalSpacing / 2, y: verticalSpacing / 2 },
				'c2': { x: -horizontalSpacing / 2, y: verticalSpacing / 2 }
			}[type] || { x: 0, y: 0 };
			
			return {
				x: col * horizontalSpacing + typeOffset.x,
				y: row * verticalSpacing + typeOffset.y
			};
		};

		const reactFlowNodes = [
			// Regular graph nodes
			...graphNodes.map((node, idx) => ({
				id: node.id,
				position: node.position || calculateNodePosition(idx, graphNodes.length, 'graph'),
				data: { label: node.label },
				type: 'default',
				style: {
					background: 'linear-gradient(45deg, #dbeafe, #bfdbfe)',
					border: '2px solid #3b82f6',
					color: '#1e40af',
					borderRadius: '12px',
					padding: '12px',
					boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
					width: '180px',
					fontSize: '14px'
				},
			})),
			// C1 category nodes
			...c1Nodes.map((node, idx) => ({
				id: node.id,
				position: node.position || calculateNodePosition(idx, c1Nodes.length, 'c1'),
				data: { label: node.label },
				type: 'default',
				style: {
					background: 'linear-gradient(45deg, #fef2f2, #fee2e2)',
					border: '3px solid #dc2626',
					color: '#991b1b',
					fontWeight: 'bold',
					borderRadius: '12px',
					padding: '12px',
					boxShadow: '0 4px 6px -1px rgba(220, 38, 38, 0.1)',
					width: '200px',
					fontSize: '14px'
				},
			})),
			// C2 subcategory nodes
			...c2Nodes.map((node, idx) => ({
				id: node.id,
				position: node.position || calculateNodePosition(idx, c2Nodes.length, 'c2'),
				data: { label: node.label },
				type: 'default',
				style: {
					background: 'linear-gradient(45deg, #f0fdf4, #dcfce7)',
					border: '2px solid #16a34a',
					color: '#166534',
					borderRadius: '12px',
					padding: '12px',
					boxShadow: '0 4px 6px -1px rgba(22, 163, 74, 0.1)',
					width: '190px',
					fontSize: '14px'
				},
			}))
		];

		const bidirectionalEdges = this.findBidirectionalEdges(edges);
		
		const reactFlowEdges = edges.map((edge) => {
			const isBidirectional = [...bidirectionalEdges.values()].some(
				edgePair => edgePair.some(e => e.id === edge.id)
			);
			
			// Find if this edge has a bidirectional pair
			const edgePair = isBidirectional ? 
				[...bidirectionalEdges.values()].find(
					edgePair => edgePair.some(e => e.id === edge.id)
				) : null;
			
			// For bidirectional edges, determine if this is the first or second edge
			const isSecondEdge = edgePair?.indexOf(edge) === 1;
			
			return {
				id: edge.id,
				source: edge.source,
				target: edge.target,
				label: edge.label,
				type: 'default',
				animated: isBidirectional,
				sourceHandle: isBidirectional ? (isSecondEdge ? 'right' : 'left') : undefined,
				targetHandle: isBidirectional ? (isSecondEdge ? 'right' : 'left') : undefined,
				style: {
					...(edge.label === 'contains'
						? { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 1, opacity: 0.7 }
						: edge.id.startsWith('c2_relationship')
						? { stroke: '#059669', strokeWidth: 2, opacity: 0.9 }
						: edge.id.startsWith('cross_c1_c2_rel')
						? { stroke: '#d97706', strokeWidth: 2, opacity: 0.9 }
						: { stroke: '#374151', strokeWidth: 1.5, opacity: 0.8 }),
					// Enhanced styling for bidirectional edges
					...(isBidirectional && {
						curvature: isSecondEdge ? -0.3 : 0.3,
						opacity: 1,
						filter: 'drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1))',
					}),
				},
				labelStyle: { 
					fill: isBidirectional ? '#000' : '#374151',
					fontWeight: isBidirectional ? '600' : '500',
					fontSize: '12px',
					padding: '4px 8px',
					backgroundColor: isBidirectional ? 
						(isSecondEdge ? 'rgba(255, 255, 255, 0.9)' : 'rgba(243, 244, 246, 0.9)') : 
						'transparent',
					borderRadius: '4px',
					transform: isBidirectional ? 
						`translate(${isSecondEdge ? '5px' : '-5px'}, ${isSecondEdge ? '15px' : '-15px'})` : 
						'translate(0, 0)',
					transition: 'all 0.3s ease',
				},
			};
		});

		return {
			nodes: reactFlowNodes,
			edges: reactFlowEdges,
		};
	}
}
