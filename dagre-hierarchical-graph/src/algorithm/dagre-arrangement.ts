import { Graph } from 'dagre';
import { Node, Edge } from '../types';

export function arrangeGraph(nodes: Node[], edges: Edge[]): { nodes: Node[], edges: Edge[] } {
    const g = new Graph({ directed: true });
    
    // Add nodes to the graph
    nodes.forEach(node => {
        g.setNode(node.id, { label: node.label });
    });

    // Add edges to the graph
    edges.forEach(edge => {
        g.setEdge(edge.source, edge.target);
    });

    // Apply the Dagre layout algorithm
    const layout = g.layout();

    // Update node positions based on the layout
    const arrangedNodes = nodes.map(node => {
        const { x, y } = layout.node(node.id);
        return { ...node, position: { x, y } };
    });

    return { nodes: arrangedNodes, edges };
}