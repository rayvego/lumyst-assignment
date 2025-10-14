import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from './types';
import type { Edge, Node } from '@xyflow/react';

// Define the data structure for your custom bidirectional edge
type BidirectionalEdgeData = {
	label1: string;
	label2: string;
};

export class ReactFlowService {
    convertDataToReactFlowDataTypes(
        graphNodes: GraphNode[],
        c1Nodes: C1Output[],
        c2Nodes: C2Subcategory[],
        edges: GraphEdge[]
    ): { nodes: Node[]; edges: Edge[] } {
        const reactFlowNodes: Node[] = [
			...graphNodes.map((node) => ({
				id: node.id,
				position: node.position || { x: 0, y: 0 },
				data: { label: node.label },
				type: 'default',
				style: {
					background: '#dbeafe',
					border: '2px solid #000000ff',
					color: '#1e40af',
					borderRadius: '6px'//changed the shape more smother
				},
			})),
			...c1Nodes.map((node) => ({
				id: node.id,
				position: node.position || { x: 0, y: 0 },
				data: { label: node.label },
				type: 'default',
				style: {
					background: '#fef2f2',
					border: '3px solid #000000ff',
					color: '#991b1b',
					fontWeight: 'bold',
					borderRadius: '6px'
				},
			})),
			...c2Nodes.map((node) => ({
				id: node.id,
				position: node.position || { x: 0, y: 0 },
				data: { label: node.label },
				type: 'default',
				style: {
					background: '#f0fdf4',
					border: '2px solid #000000ff',
					color: '#166534',
					borderRadius: '6px'
				},
			}))
		];
    
        const processedEdgeIds = new Set<string>();
        const reactFlowEdges: Edge[] = [];

        for (const edge of edges) {
            if (processedEdgeIds.has(edge.id)) {
                continue;
            }

            const oppositeEdge = edges.find(
                (e) => e.source === edge.target && e.target === edge.source
            );

            if (oppositeEdge && !processedEdgeIds.has(oppositeEdge.id)) {
                reactFlowEdges.push({
                    id: `${edge.source}-${edge.target}-bidirectional`,
                    source: edge.source,
                    target: edge.target,
                    type: 'bidirectionalCurved',
                    data: {
                        label1: edge.label,
                        label2: oppositeEdge.label,
                    },
                    markerEnd: {
                        type: 'arrowclosed',
                        color: '#374151',
                    },
                });
                processedEdgeIds.add(edge.id);
                processedEdgeIds.add(oppositeEdge.id);
            } else {
                reactFlowEdges.push({
                    id: edge.id,
                    source: edge.source,
                    target: edge.target,
                    label: edge.label,
                    type: 'default',
                    style: this.getEdgeStyle(edge),
                    labelStyle: {
                        fill: '#000000',
                        fontWeight: '500',
                        fontSize: '12px',
                    },
                    labelBgStyle: {
                        fill: '#ffffff',
                        fillOpacity: 0.8,
                        rx: 4,
                    },
                    labelBgPadding: [8, 4],
                    markerEnd: {
                        type: 'arrowclosed',
                        color: this.getEdgeStyle(edge).stroke?.toString(),
                    },
                });
            }
        }

        return {
            nodes: reactFlowNodes,
            edges: reactFlowEdges,
        };
    }

    private getEdgeStyle(edge: GraphEdge): React.CSSProperties {
        if (edge.label === 'contains') {
            return { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 1 };
        } else if (edge.id.startsWith('c2_relationship')) {
            return { stroke: '#059669', strokeWidth: 2 };
        } else if (edge.id.startsWith('cross_c1_c2_rel')) {
            return { stroke: '#d97706', strokeWidth: 2 };
        }
        return { stroke: '#374151', strokeWidth: 1 };
    }
}