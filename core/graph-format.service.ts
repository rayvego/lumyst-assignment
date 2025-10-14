import dagre from 'dagre';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

export class GraphFormatService {
    layoutCategoriesWithNodes(
        graphNodes: GraphNode[],
        graphEdges: GraphEdge[],
        c1Outputs: C1Output[],
        c2Subcategories: C2Subcategory[],
        c2Relationships: C2Relationship[],
        crossC1C2Relationships: CrossC1C2Relationship[]
    ): {
        graphNodes: GraphNode[];
        c1Nodes: C1Output[];
        c2Nodes: C2Subcategory[];
        edges: GraphEdge[];
    } {
        const dagreGraph = new dagre.graphlib.Graph({ compound: true });
        dagreGraph.setDefaultEdgeLabel(() => ({}));
        dagreGraph.setGraph({
            rankdir: 'TB',
            nodesep: 70,
            ranksep: 90,
            edgesep: 10,
            marginx: 20,
            marginy: 20,
        });

        // 1. Add all nodes (C1, C2, and regular graph nodes)
        c1Outputs.forEach(c1 => dagreGraph.setNode(c1.id, { label: c1.label, width: 220, height: 60 }));
        c2Subcategories.forEach(c2 => dagreGraph.setNode(c2.id, { label: c2.label, width: 220, height: 60 }));
        graphNodes.forEach(node => dagreGraph.setNode(node.id, { label: node.label, width: 220, height: 80 }));

        // 2. Set up the hierarchy using compound nodes
        c2Subcategories.forEach(c2 => {
            if (dagreGraph.hasNode(c2.c1CategoryId)) {
                dagreGraph.setParent(c2.id, c2.c1CategoryId);
            }
        });
        c2Subcategories.forEach(c2 => {
            c2.nodeIds.forEach(nodeId => {
                if (dagreGraph.hasNode(nodeId)) {
                    dagreGraph.setParent(nodeId, c2.id);
                }
            });
        });

        // 3. Add all edges
        const c2NameToIdMap = new Map(c2Subcategories.map(c2 => [c2.c2Name, c2.id]));

        const allEdges = [
            // Data is now guaranteed to be consistent from the data-converter
            ...graphEdges,
            ...c2Relationships.map(rel => {
                const sourceId = c2NameToIdMap.get(rel.fromC2);
                const targetId = c2NameToIdMap.get(rel.toC2);
                if (!sourceId || !targetId) return null;
                return { id: rel.id, source: sourceId, target: targetId, label: rel.label };
            }).filter((e): e is GraphEdge => !!e),
            ...crossC1C2Relationships.map(rel => {
                const sourceId = c2NameToIdMap.get(rel.fromC2);
                const targetId = c2NameToIdMap.get(rel.toC2);
                if (!sourceId || !targetId) return null;
                return { id: rel.id, source: sourceId, target: targetId, label: rel.label };
            }).filter((e): e is GraphEdge => !!e),
        ];

        allEdges.forEach((edge) => {
            if (edge && dagreGraph.hasNode(edge.source) && dagreGraph.hasNode(edge.target)) {
                dagreGraph.setEdge(edge.source, edge.target);
            }
        });

        // Calculate layout
        dagre.layout(dagreGraph);
        
        const positionedGraphNodes = graphNodes.map((node) => {
            const nodeWithPosition = dagreGraph.node(node.id);
            return {
                ...node,
                position: {
                    x: (nodeWithPosition?.x || 0) - (nodeWithPosition?.width || 0) / 2,
                    y: (nodeWithPosition?.y || 0) - (nodeWithPosition?.height || 0) / 2,
                },
            };
        });

        const positionedC1Nodes = c1Outputs.map((node) => {
            const nodeWithPosition = dagreGraph.node(node.id);
            return {
                ...node,
                position: {
                    x: (nodeWithPosition?.x || 0) - (nodeWithPosition?.width || 0) / 2,
                    y: (nodeWithPosition?.y || 0) - (nodeWithPosition?.height || 0) / 2,
                },
                width: nodeWithPosition?.width || 220,
                height: nodeWithPosition?.height || 60,
            };
        });

        const positionedC2Nodes = c2Subcategories.map((node) => {
            const nodeWithPosition = dagreGraph.node(node.id);
            return {
                ...node,
                position: {
                    x: (nodeWithPosition?.x || 0) - (nodeWithPosition?.width || 0) / 2,
                    y: (nodeWithPosition?.y || 0) - (nodeWithPosition?.height || 0) / 2,
                },
                width: nodeWithPosition?.width || 220,
                height: nodeWithPosition?.height || 60,
            };
        });

        return {
            graphNodes: positionedGraphNodes,
            c1Nodes: positionedC1Nodes,
            c2Nodes: positionedC2Nodes,
            edges: allEdges,
        };
    }
}
