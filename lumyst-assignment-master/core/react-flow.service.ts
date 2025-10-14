import dagre from 'dagre';
import { Node, Edge, Position, MarkerType } from '@xyflow/react';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from './types';

// ✨ Combined and updated constants for a well-spaced layout
const NODE_WIDTH = 280;
const NODE_HEIGHT = 70;
const NODE_SEPARATION = 150;    // Increased horizontal space
const RANK_SEPARATION = 200;    // Significantly increased vertical space

export class ReactFlowService {
    /**
     * Arranges the graph using a hierarchical layout.
     */
    private getLayoutedElements(nodes: Node[], edges: Edge[], direction = 'TB') {
        const dagreGraph = new dagre.graphlib.Graph();
        dagreGraph.setDefaultEdgeLabel(() => ({}));
        const isHorizontal = direction === 'LR';
        
        dagreGraph.setGraph({
            rankdir: direction,
            nodesep: NODE_SEPARATION,
            ranksep: RANK_SEPARATION,
        });

        nodes.forEach((node) => {
            dagreGraph.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
        });

        edges.forEach((edge) => {
            dagreGraph.setEdge(edge.source, edge.target);
        });

        dagre.layout(dagreGraph);

        nodes.forEach((node) => {
            const nodeWithPosition = dagreGraph.node(node.id);
            if (nodeWithPosition) {
                node.targetPosition = isHorizontal ? Position.Left : Position.Top;
                node.sourcePosition = isHorizontal ? Position.Right : Position.Bottom;
                node.position = {
                    x: nodeWithPosition.x - NODE_WIDTH / 2,
                    y: nodeWithPosition.y - NODE_HEIGHT / 2,
                };
            }
        });
        return { nodes, edges };
    }

    /**
     * ✨ Detects bidirectional edges and adds a vertical offset for their labels.
     */
    private _handleBidirectionalLabels(edges: Edge[]): Edge[] {
        const edgeMap = new Map<string, Edge>();
        const processed = new Set<string>();

        for (const edge of edges) {
            const key = `${edge.source}-${edge.target}`;
            const reverseKey = `${edge.target}-${edge.source}`;

            if (processed.has(key)) continue;

            if (edgeMap.has(reverseKey)) {
                // Bidirectional pair found
                const reverseEdge = edgeMap.get(reverseKey)!;
                const labelOffset = 20; // The vertical distance to separate the labels

                // Add a 'labelOffset' property to each edge's data object
                edge.data = { ...edge.data, labelOffset };
                reverseEdge.data = { ...reverseEdge.data, labelOffset: -labelOffset };

                processed.add(key);
                processed.add(reverseKey);
            } else {
                edgeMap.set(key, edge);
            }
        }
        return edges;
    }

    /**
     * Converts raw data into styled and positioned nodes and edges for React Flow.
     */
    public convertDataToReactFlowDataTypes(
        graphNodes: GraphNode[],
        c1Nodes: C1Output[],
        c2Nodes: C2Subcategory[],
        edges: GraphEdge[]
    ) {
        // --- Node Creation ---
        const reactFlowNodes: Node[] = [
            ...graphNodes.map((node) => ({
                id: node.id,
                position: { x: 0, y: 0 },
                data: { ...node, label: node.label },
                type: 'graphNode',
            })),
            ...c1Nodes.map((node) => ({
                id: node.id,
                position: { x: 0, y: 0 },
                data: { ...node, label: node.label },
                type: 'c1CategoryNode',
            })),
            ...c2Nodes.map((node) => ({
                id: node.id,
                position: { x: 0, y: 0 },
                data: { ...node, label: node.label },
                type: 'c2SubcategoryNode',
            }))
        ];

        // --- Edge Creation and Styling ---
        let reactFlowEdges: Edge[] = edges.map((edge) => ({
            id: edge.id,
            source: edge.source,
            target: edge.target,
            label: edge.label,
            data: {}, // Initialize an empty data object for every edge.
            labelStyle: { fontSize: '12px', fill: '#334155', fontWeight: '500' },
            labelBgStyle: { fill: '#f1f5f9', stroke: '#e2e8f0', strokeWidth: 1 },
            labelBgPadding: [5, 10],
            labelBgBorderRadius: 6,
            style: { stroke: '#cbd5e1', strokeWidth: 1.5 },
            markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15, color: '#cbd5e1' },
        }));

        // ✨ Run the new label offset logic
        reactFlowEdges = this._handleBidirectionalLabels(reactFlowEdges);

        // --- Final Step: Apply the Layout ---
        return this.getLayoutedElements(reactFlowNodes, reactFlowEdges);
    }
}