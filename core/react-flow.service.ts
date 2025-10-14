import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from './types';

export class ReactFlowService {
    convertDataToReactFlowDataTypes(
        graphNodes: GraphNode[],
        c1Nodes: C1Output[],
        c2Nodes: C2Subcategory[],
        edges: GraphEdge[]
    ) {
        const reactFlowNodes = [
            ...graphNodes.map((node) => ({
                id: node.id,
                position: node.position || { x: 0, y: 0 },
                data: { label: node.label, type: node.syntaxType, filePath: node.filePath },
                type: 'graphNode',
            })),
            ...c1Nodes.map((node) => ({
                id: node.id,
                position: node.position || { x: 0, y: 0 },
                data: { label: node.label, categoryData: { ...node } },
                type: 'c1CategoryNode',
                style: { width: node.width, height: node.height },
            })),
            ...c2Nodes.map((node) => ({
                id: node.id,
                position: node.position || { x: 0, y: 0 },
                data: { label: node.label, categoryData: { ...node } },
                type: 'c2SubcategoryNode',
                style: { width: node.width, height: node.height },
            })),
        ];

        const reactFlowEdges = edges.map((edge) => ({
            id: edge.id,
            source: edge.source,
            target: edge.target,
            label: edge.label,
            animated: edge.label !== 'contains',
            style: edge.id.startsWith('c2_relationship')
                ? { stroke: '#059669', strokeWidth: 2 } // Dark green for C2-C2 relationships
                : edge.id.startsWith('cross_c1_c2_rel')
                ? { stroke: '#d97706', strokeWidth: 2 } // Dark orange for cross C1-C2 relationships
                : { stroke: '#6b7280', strokeWidth: 1 }, // Dark gray for other edges
            labelStyle: { fill: '#000', fontWeight: '500' },
        }));

        return {
            nodes: reactFlowNodes,
            edges: reactFlowEdges,
        };
    }
}
