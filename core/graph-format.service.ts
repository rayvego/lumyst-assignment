import dagre from 'dagre';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

export class GraphFormatService {
    private _processEdgesForBundling(edges: GraphEdge[]): GraphEdge[] {
        const edgeMap = new Map<string, GraphEdge>();
        const processedEdges: GraphEdge[] = [];
        const bundledEdgeIds = new Set<string>();

        edges.forEach(edge => {
            const key = [edge.source, edge.target].sort().join('-');
            const reverseKey = [edge.target, edge.source].sort().join('-');
            const reverseEdge = edgeMap.get(reverseKey);

            if (reverseEdge) {
                const bundleId = key;
                const existingEdgeIndex = processedEdges.findIndex(e => e.id === reverseEdge.id);
                if (existingEdgeIndex !== -1) {
                    processedEdges[existingEdgeIndex] = {
                        ...processedEdges[existingEdgeIndex],
                        isBidirectional: true,
                        bundleId,
                        direction: 'B_TO_A'
                    };
                }
                processedEdges.push({
                    ...edge,
                    isBidirectional: true,
                    bundleId,
                    direction: 'A_TO_B'
                });
                bundledEdgeIds.add(edge.id);
                bundledEdgeIds.add(reverseEdge.id);
            } else if (!bundledEdgeIds.has(edge.id)) {
                edgeMap.set(key, edge);
                processedEdges.push(edge);
            }
        });

        return processedEdges.filter((edge, index, self) =>
            index === self.findIndex((e) => e.id === edge.id)
        );
    }

    layoutCategoriesWithNodes(
        graphNodes: GraphNode[],
        graphEdges: GraphEdge[],
        c1Outputs: C1Output[],
        c2Subcategories: C2Subcategory[],
        c2Relationships: C2Relationship[],
        crossC1C2Relationships: CrossC1C2Relationship[]
    ) {
        const c2NameToIdMap = new Map<string, string>();
        c2Subcategories.forEach(c2 => {
            c2NameToIdMap.set(c2.c2Name, c2.id);
        });

        const dagreGraph = new dagre.graphlib.Graph();
        dagreGraph.setDefaultEdgeLabel(() => ({}));
        dagreGraph.setGraph({ rankdir: 'TB' });
		// Add all edges to dagre
		const allEdges: GraphEdge[] = [
			...graphEdges,
			// Edges from C1 to their C2 subcategories
			...c2Subcategories.map(c2 => ({
				id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
				source: c2.c1CategoryId,
				target: c2.id,
				label: 'contains'
			})),

			// C2 relationships
			...c2Relationships.map(rel => {
				const sourceId = c2NameToIdMap.get(rel.fromC2);
				const targetId = c2NameToIdMap.get(rel.toC2);
				if (!sourceId || !targetId) {
					// Skip relationships where C2 nodes don't exist
					return null;
				}
				return {
					id: rel.id,
					source: sourceId,
					target: targetId,
					label: rel.label
				};
			}).filter((edge): edge is GraphEdge => edge !== null),
		];

        const allNodes = [
            ...graphNodes,
            ...c1Outputs.map(c1 => ({ ...c1, type: 'c1' })),
            ...c2Subcategories.map(c2 => ({ ...c2, type: 'c2' }))
        ];

        allNodes.forEach(node => {
            dagreGraph.setNode(node.id, { width: 150, height: 50 });
        });

        const allEdges: GraphEdge[] = [
            ...graphEdges,
            ...c2Subcategories.map(c2 => ({
                id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
                source: c2.c1CategoryId,
                target: c2.id,
                label: 'contains'
            })),
            ...c2Subcategories.flatMap(c2 =>
                c2.nodeIds.map(nodeId => ({
                    id: `c2-${c2.id}-to-node-${nodeId}`,
                    source: c2.id,
                    target: nodeId,
                    label: 'contains'
                }))
            ),
            ...c2Relationships.map(rel => {
                const sourceId = c2NameToIdMap.get(rel.fromC2);
                const targetId = c2NameToIdMap.get(rel.toC2);
                if (!sourceId || !targetId) return null;
                return { id: rel.id, source: sourceId, target: targetId, label: rel.label };
            }).filter((edge): edge is GraphEdge => edge !== null),
            ...crossC1C2Relationships.map(rel => {
                const sourceId = c2NameToIdMap.get(rel.fromC2);
                const targetId = c2NameToIdMap.get(rel.toC2);
                if (!sourceId || !targetId) return null;
                return { id: rel.id, source: sourceId, target: targetId, label: rel.label };
            }).filter((edge): edge is GraphEdge => edge !== null)
        ];

        const processedEdges = this._processEdgesForBundling(allEdges);

        processedEdges.forEach(edge => {
            dagreGraph.setEdge(edge.source, edge.target);
        });

        dagre.layout(dagreGraph);

        const getPositionedNodes = (nodes: any[]) =>
            nodes.map(node => {
                const n = dagreGraph.node(node.id);
                return { ...node, position: { x: n.x - n.width / 2, y: n.y - n.height / 2 } };
            });

        return {
            graphNodes: getPositionedNodes(graphNodes),
            c1Nodes: getPositionedNodes(c1Outputs),
            c2Nodes: getPositionedNodes(c2Subcategories),
            edges: processedEdges,
        };
    }
}
