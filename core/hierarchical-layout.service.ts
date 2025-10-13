import dagre from 'dagre';
import type {
  GraphNode,
  GraphEdge,
  C1Output,
  C2Subcategory,
  C2Relationship,
  CrossC1C2Relationship,
} from './types';

export type ArrangeOptions = {
  c1Size?: { width: number; height: number };
  c2Size?: { width: number; height: number };
  nodeSize?: { width: number; height: number };
  spacing?: { x: number; y: number };
  progressiveThreshold?: number; // when to switch to grid layout inside clusters
  seed?: number;
};

export class HierarchicalLayoutService {
  arrangeGraph(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    options?: ArrangeOptions,
  ) {
    const opts: ArrangeOptions = {
      c1Size: { width: 320, height: 90 },
      c2Size: { width: 260, height: 70 },
      nodeSize: { width: 220, height: 64 },
      spacing: { x: 80, y: 80 },
      progressiveThreshold: 80,
      ...options,
    };

    // helper maps
    const c2IdToC2 = new Map<string, C2Subcategory>();
    c2Subcategories.forEach((c2) => c2IdToC2.set(c2.id, c2));

    const nodeIdToNode = new Map<string, GraphNode>();
    graphNodes.forEach((n) => nodeIdToNode.set(n.id, n));

    // 1) Layout C1 categories (top-level)
    const c1Graph = new dagre.graphlib.Graph();
    c1Graph.setDefaultEdgeLabel(() => ({}));
    c1Graph.setGraph({ rankdir: 'TB', nodesep: 1, ranksep: 2 });

    // promote relationships between C2 to C1 level to influence C1 placement
    const c1EdgesSet = new Set<string>();

    // add c1 nodes
    c1Outputs.forEach((c1) => {
      c1Graph.setNode(c1.id, { width: opts.c1Size!.width, height: opts.c1Size!.height });
    });

    // create C1-level edges based on C2 relationships
    c2Relationships.forEach((rel) => {
      const from = c2Subcategories.find((c) => c.c2Name === rel.fromC2);
      const to = c2Subcategories.find((c) => c.c2Name === rel.toC2);
      if (from && to && from.c1CategoryId !== to.c1CategoryId) {
        const key = `${from.c1CategoryId}->${to.c1CategoryId}`;
        if (!c1EdgesSet.has(key)) {
          c1EdgesSet.add(key);
          c1Graph.setEdge(from.c1CategoryId, to.c1CategoryId);
        }
      }
    });

    crossC1C2Relationships.forEach((rel) => {
      if (rel.fromC1 && rel.toC1 && rel.fromC1 !== rel.toC1) {
        const key = `${rel.fromC1}->${rel.toC1}`;
        if (!c1EdgesSet.has(key)) {
          c1EdgesSet.add(key);
          c1Graph.setEdge(rel.fromC1, rel.toC1);
        }
      }
    });

    dagre.layout(c1Graph);

    const positionedC1 = c1Outputs.map((c1) => {
      const n = c1Graph.node(c1.id) as any;
      if (!n) {
        return { ...c1, position: { x: 0, y: 0 } };
      }
      return {
        ...c1,
        position: { x: n.x - n.width / 2, y: n.y - n.height / 2 },
      };
    });

    // 2) For each C1, layout its C2s horizontally
    const positionedC2: C2Subcategory[] = [];
    const c1IdToC2Box = new Map<string, { x: number; y: number; width: number; height: number }>();

    c1Outputs.forEach((c1) => {
      const c2s = c2Subcategories.filter((c2) => c2.c1CategoryId === c1.id);
      if (c2s.length === 0) return;

      const g = new dagre.graphlib.Graph();
      g.setDefaultEdgeLabel(() => ({}));
      g.setGraph({ rankdir: 'LR', nodesep: 1, ranksep: 1 });

      c2s.forEach((c2) => g.setNode(c2.id, { width: opts.c2Size!.width, height: opts.c2Size!.height }));

      // internal C2 relationships (within same C1)
      c2Relationships.forEach((rel) => {
        const from = c2Subcategories.find((c) => c.c2Name === rel.fromC2);
        const to = c2Subcategories.find((c) => c.c2Name === rel.toC2);
        if (from && to && from.c1CategoryId === c1.id && to.c1CategoryId === c1.id) {
          g.setEdge(from.id, to.id);
        }
      });

      // cross c1-c2 relationships that touch this c1
      crossC1C2Relationships.forEach((rel) => {
        if (rel.fromC1 === c1.id && rel.toC1 === c1.id) {
          // both in same c1 -> connect
          const from = c2s.find((c) => c.c2Name === rel.fromC2);
          const to = c2s.find((c) => c.c2Name === rel.toC2);
          if (from && to) g.setEdge(from.id, to.id);
        }
      });

      // run dagre to get an initial order/positioning for C2s
      dagre.layout(g);

      // simple repulsion pass to avoid overlaps when C1 has many C2s
      // nudges nodes horizontally based on neighbor density
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const c2NodesInG = c2s.map((c2) => ({ id: c2.id, x: (g.node(c2.id) as any).x }));
      for (let i = 1; i < c2NodesInG.length; i++) {
        const prev = c2NodesInG[i - 1];
        const cur = c2NodesInG[i];
        const minSep = opts.c2Size!.width + opts.spacing!.x / 2;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if ((cur.x as number) - (prev.x as number) < minSep) {
          // push current to the right
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (g.node(cur.id) as any).x = (prev.x as number) + minSep;
        }
      }

      // compute bounding box for C2 group
      let minX = Infinity,
        minY = Infinity,
        maxX = -Infinity,
        maxY = -Infinity;

      c2s.forEach((c2) => {
        const n = g.node(c2.id) as any;
        const px = n.x - n.width / 2;
        const py = n.y - n.height / 2;
        minX = Math.min(minX, px);
        minY = Math.min(minY, py);
        maxX = Math.max(maxX, px + n.width);
        maxY = Math.max(maxY, py + n.height);
      });

      const boxW = maxX - minX + opts.spacing!.x;
      const boxH = maxY - minY + opts.spacing!.y;

      // center C2s under C1 node
      const c1Pos = positionedC1.find((p) => p.id === c1.id)?.position || { x: 0, y: 0 };
      const offsetX = c1Pos.x + (opts.c1Size!.width - boxW) / 2;
      const offsetY = c1Pos.y + opts.c1Size!.height + opts.spacing!.y / 2;

      c2s.forEach((c2) => {
        const n = g.node(c2.id) as any;
        const px = n.x - n.width / 2;
        const py = n.y - n.height / 2;
        positionedC2.push({
          ...c2,
          position: { x: offsetX + (px - minX), y: offsetY + (py - minY) },
        });
      });

      c1IdToC2Box.set(c1.id, { x: offsetX, y: offsetY, width: boxW, height: boxH });
    });

    // 3) For each C2, layout its internal nodes
    const positionedGraphNodes: GraphNode[] = [];

    c2Subcategories.forEach((c2) => {
      const memberNodeIds = c2.nodeIds || [];
      const members = memberNodeIds.map((id) => nodeIdToNode.get(id)).filter(Boolean) as GraphNode[];
      if (members.length === 0) return;

      // If too many nodes, use simple grid for speed and reduced overlap
      if (members.length > opts.progressiveThreshold!) {
  const cols = Math.ceil(Math.sqrt(members.length));
        const spacingX = opts.nodeSize!.width + opts.spacing!.x / 2;
        const spacingY = opts.nodeSize!.height + opts.spacing!.y / 2;

        members.forEach((m, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const c2Pos = positionedC2.find((p) => p.id === c2.id)?.position || { x: 0, y: 0 };
          const x = c2Pos.x + col * spacingX;
          const y = c2Pos.y + opts.c2Size!.height + 20 + row * spacingY;
          positionedGraphNodes.push({ ...m, position: { x, y } });
        });
        return;
      }

  const g = new dagre.graphlib.Graph();
      g.setDefaultEdgeLabel(() => ({}));
      g.setGraph({ rankdir: 'TB', nodesep: 1, ranksep: 1 });

  members.forEach((m) => g.setNode(m.id, { width: opts.nodeSize!.width, height: opts.nodeSize!.height }));

      // add internal edges between members (from graphEdges)
      graphEdges.forEach((edge) => {
        if (memberNodeIds.includes(edge.source) && memberNodeIds.includes(edge.target)) {
          g.setEdge(edge.source, edge.target);
        }
      });

      dagre.layout(g);

      // position nodes relative to their C2 anchor
      const c2Anchor = positionedC2.find((p) => p.id === c2.id)?.position || { x: 0, y: 0 };
      let minX = Infinity,
        minY = Infinity;
      members.forEach((m) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const n = g.node(m.id) as any;
        const px = n.x - n.width / 2;
        const py = n.y - n.height / 2;
        minX = Math.min(minX, px);
        minY = Math.min(minY, py);
      });

      members.forEach((m) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const n = g.node(m.id) as any;
        const px = n.x - n.width / 2;
        const py = n.y - n.height / 2;
        const x = c2Anchor.x + (px - minX);
        const y = c2Anchor.y + opts.c2Size!.height + 20 + (py - minY);
        positionedGraphNodes.push({ ...m, position: { x, y } });
      });
    });

    // 4) Merge edges; optionally set edge types for better visualization
    const positionedEdges = graphEdges.map((e) => ({
      ...e,
    }));

    // Return same shape as GraphFormatService.layoutCategoriesWithNodes
    return {
      graphNodes: positionedGraphNodes,
      c1Nodes: positionedC1,
      c2Nodes: positionedC2,
      edges: positionedEdges,
    };
  }
}
