import dagre from 'dagre';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

// Constants for layout tuning
const NODE_WIDTH = 280;
const NODE_HEIGHT = 70;
const NODE_SEPARATION = 90;
const RANK_SEPARATION = 120;

export class GraphFormatService {
    public layoutCategoriesWithNodes(
        graphNodes: GraphNode[],
        graphEdges: GraphEdge[],
        c1Outputs: C1Output[],
        c2Subcategories: C2Subcategory[],
        c2Relationships: C2Relationship[],
        crossC1C2Relationships: CrossC1C2Relationship[]
    ): { graphNodes: any[], c1Nodes: any[], c2Nodes: any[], edges: GraphEdge[] } {

        const c2NameToIdMap = new Map<string, string>();
        c2Subcategories.forEach(c2 => c2NameToIdMap.set(c2.c2Name, c2.id));

        const dagreGraph = new dagre.graphlib.Graph();
        dagreGraph.setDefaultEdgeLabel(() => ({}));

        dagreGraph.setGraph({
            rankdir: 'TB',
            nodesep: NODE_SEPARATION,
            ranksep: RANK_SEPARATION,
        });

        const allNodes = [ ...graphNodes, ...c1Outputs, ...c2Subcategories ];
        allNodes.forEach((node) => {
            dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
        });

        const allEdges: GraphEdge[] = [
            ...graphEdges,
            ...c2Subcategories.map(c2 => ({
                id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
                source: c2.c1CategoryId,
                target: c2.id,
                label: 'contains'
            })),

            // "contains" edges from each C2 subcategory to its graph nodes
            ...c2Subcategories.flatMap(c2 =>
                // ✨ FIX: Use (c2.nodeIds ?? []) to prevent the error.
                // This provides an empty array as a fallback if nodeIds is undefined.
                (c2.nodeIds ?? []).map(nodeId => ({
                    id: `c2-${c2.id}-contains-${nodeId}`,
                    source: c2.id,
                    target: nodeId,
                    label: 'contains'
                }))
            ),

            ...c2Relationships
                .map(rel => {
                    const sourceId = c2NameToIdMap.get(rel.fromC2);
                    const targetId = c2NameToIdMap.get(rel.toC2);
                    if (!sourceId || !targetId) return null;
                    return { id: rel.id, source: sourceId, target: targetId, label: rel.label };
                })
                .filter(Boolean),
            ...crossC1C2Relationships
                .map(rel => {
                    const sourceId = c2NameToIdMap.get(rel.fromC2);
                    const targetId = c2NameToIdMap.get(rel.toC2);
                    if (!sourceId || !targetId) return null;
                    return { id: rel.id, source: sourceId, target: targetId, label: rel.label };
                })
                .filter(Boolean),
        ];

        allEdges.forEach((edge) => {
            if (edge && dagreGraph.hasNode(edge.source) && dagreGraph.hasNode(edge.target)) {
                dagreGraph.setEdge(edge.source, edge.target);
            }
        });

        dagre.layout(dagreGraph);

        const positionedNodes = new Map<string, { x: number; y: number }>();
        dagreGraph.nodes().forEach(nodeId => {
            const nodeWithPosition = dagreGraph.node(nodeId);
            if (nodeWithPosition) {
                positionedNodes.set(nodeId, {
                    x: nodeWithPosition.x - nodeWithPosition.width / 2,
                    y: nodeWithPosition.y - nodeWithPosition.height / 2,
                });
            }
        });

        return {
            graphNodes: graphNodes.map(n => ({ ...n, position: positionedNodes.get(n.id) })),
            c1Nodes: c1Outputs.map(n => ({ ...n, position: positionedNodes.get(n.id) })),
            c2Nodes: c2Subcategories.map(n => ({ ...n, position: positionedNodes.get(n.id) })),
            edges: allEdges,
        };
    }
}