import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from './types';
import type { Edge, Node } from 'reactflow';

export class ReactFlowService {
    /**
     * Converts processed graph data into React Flow compatible nodes and edges.
     * Supports bidirectional edges by assigning them a custom edge type and passing full edge data.
     */
    convertDataToReactFlowDataTypes(
        graphNodes: GraphNode[],
        c1Nodes: C1Output[],
        c2Nodes: C2Subcategory[],
        edges: GraphEdge[]
    ): { nodes: Node[]; edges: Edge[] } {

        // Convert all nodes to React Flow format
        const nodes: Node[] = [
            ...graphNodes.map(node => ({
                id: node.id,
                position: node.position || { x: 0, y: 0 },
                data: { label: node.label },
                type: 'default',
                style: {
                    background: '#dbeafe',
                    border: '2px solid #3b82f6',
                    color: '#1e40af',
                    borderRadius: '6px'
                }
            })),
            ...c1Nodes.map(node => ({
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
                }
            })),
            ...c2Nodes.map(node => ({
                id: node.id,
                position: node.position || { x: 0, y: 0 },
                data: { label: node.label },
                type: 'default',
                style: {
                    background: '#f0fdf4',
                    border: '2px solid #16a34a',
                    color: '#166534',
                    borderRadius: '6px'
                }
            }))
        ];

        // Convert all edges to React Flow format
        const reactFlowEdges: Edge[] = edges.map(edge => {
            const isBidirectional = (edge as any).isBidirectional;

            // Set edge styles based on type
            let style = { stroke: '#374151', strokeWidth: 1 }; // default dark gray
            if (edge.label === 'contains') style = { stroke: '#9ca3af', strokeDasharray: '5,5', strokeWidth: 1 };
            else if (edge.id.startsWith('c2_relationship')) style = { stroke: '#059669', strokeWidth: 2 };
            else if (edge.id.startsWith('cross_c1_c2_rel')) style = { stroke: '#d97706', strokeWidth: 2 };

            return {
                id: edge.id,
                source: edge.source,
                target: edge.target,
                label: edge.label,
                style,
                labelStyle: { fill: '#000', fontWeight: '500' },
                type: isBidirectional ? 'bidirectional' : 'default',
                data: edge // Pass full edge data for custom component
            };
        });

        return { nodes, edges: reactFlowEdges };
    }
}
