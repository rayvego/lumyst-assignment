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
				// put full node data into `data` but avoid duplicate `label` key
				data: { ...node, label: node.label },
				type: 'graphNode',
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
				data: { label: node.label, categoryData: { c1Category: node.label, nodesInCategory: node.nodesInCategory } },
				type: 'c1CategoryNode',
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
				data: { label: node.label, categoryData: { c2Name: node.c2Name, nodeCount: node.nodeIds?.length || 0 } },
				type: 'c2SubcategoryNode',
				style: {
					background: '#f0fdf4',
					border: '2px solid #16a34a',
					color: '#166534',
					borderRadius: '6px'
				},
			}))
		];

		const reactFlowEdges = edges.map((edge) => {
			const isContains = edge.label === 'contains';
			const isC2Rel = edge.id.startsWith('c2_relationship') || edge.label === 'rel';
			const isCross = edge.id.startsWith('cross_c1_c2_rel') || edge.label === 'cross';
			return {
				id: edge.id,
				source: edge.source,
				target: edge.target,
				label: edge.label,
				type: isContains ? 'default' : 'smoothstep',
				animated: !isContains && (isC2Rel || isCross),
				style: isContains
					? { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 1 }
					: isC2Rel
					? { stroke: '#059669', strokeWidth: 2 }
					: isCross
					? { stroke: '#d97706', strokeWidth: 2 }
					: { stroke: '#374151', strokeWidth: 1 },
				labelStyle: { fill: '#000', fontWeight: '500' },
			};
		});

		return {
			nodes: reactFlowNodes,
			edges: reactFlowEdges,
		};
	}
}
