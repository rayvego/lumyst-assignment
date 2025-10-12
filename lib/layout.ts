import dagre from 'dagre';

export type GraphNode = {
  id: string;
  width: number;
  height: number;
  [key: string]: any;
};

export type GraphEdge = {
  from: string;
  to: string;
  [key: string]: any;
};

/**
 * Arranges nodes and edges hierarchically using Dagre.
 * @param nodes Array of nodes with id, width, height
 * @param edges Array of edges with from, to
 * @returns Array of nodes with x, y positions and unchanged edges
 */
export function arrangeGraph(
  nodes: GraphNode[],
  edges: GraphEdge[],
  options?: {
    rankdir?: 'TB' | 'LR';
    nodesep?: number;
    ranksep?: number;
    marginx?: number;
    marginy?: number;
  }
) {
  const g = new dagre.graphlib.Graph();
  g.setGraph({
    rankdir: options?.rankdir ?? 'TB',
    nodesep: options?.nodesep ?? 50,
    ranksep: options?.ranksep ?? 100,
    marginx: options?.marginx ?? 20,
    marginy: options?.marginy ?? 20,
  });

  g.setDefaultEdgeLabel(() => ({}));

  nodes.forEach((node) => {
    g.setNode(node.id, { width: node.width, height: node.height });
  });

  edges.forEach((edge) => {
    g.setEdge(edge.from, edge.to);
  });

  dagre.layout(g);

  // Return nodes with positions and original edges
  const positionedNodes = nodes.map((node) => {
    const dagreNode = g.node(node.id);
    return {
      ...node,
      x: dagreNode.x,
      y: dagreNode.y,
    };
  });

  return {
    nodes: positionedNodes,
    edges,
  };
}