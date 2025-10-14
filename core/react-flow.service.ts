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
					borderRadius: '6px',
					wordWrap: 'break-word'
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
					borderRadius: '6px',
					wordWrap: 'break-word'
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
					borderRadius: '6px',
					wordWrap: 'break-word'
				},
			}))
		];

		const reactFlowEdges = edges.map((edge) => {
			const edgeType = 'default';
			const style: any = {
				strokeWidth: 1.5,
			};
			let markerEnd: any = {
				type: 'arrowclosed',
				width: 20,
				height: 20,
			};
			let pathOptions: any = {
				offset: 20,
			};

			if (edge.label === 'contains') {
				style.stroke = '#6b7280';
				style.strokeDasharray = '5,5';
				markerEnd = {}; // No arrow for containment edges
				pathOptions = { offset: 50 };
			} else if (edge.id.startsWith('c2_relationship')) {
				style.stroke = '#22c55e'; // Green
				markerEnd.color = '#22c55e';
			} else if (edge.id.startsWith('cross_c1_c2_rel')) {
				style.stroke = '#f97316'; // Orange
				style.animated = true;
				markerEnd.color = '#f97316';
			} else {
				style.stroke = '#4b5563';
				markerEnd.color = '#4b5563';
			}

			return {
				id: edge.id,
				source: edge.source,
				target: edge.target,
				label: edge.label,
				type: edgeType,
				style,
				markerEnd,
				pathOptions,
			};
		});

		return {
			nodes: reactFlowNodes,
			edges: reactFlowEdges,
		};
	}
}
