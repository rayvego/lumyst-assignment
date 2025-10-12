// core/graph-format.service.ts
import dagre from "dagre";
import type {
  GraphNode,
  GraphEdge,
  C1Output,
  C2Subcategory,
  C2Relationship,
  CrossC1C2Relationship,
} from "./types";

/**
 * Minimal, two-stage hierarchical layout:
 * 1) Per-C1 local layout (C2 subcategories + their member nodes) to avoid internal congestion.
 * 2) Master layout of C1 groups (each group sized to its subgraph bounding box).
 *
 * This file intentionally changes only layout logic — no UI/theme changes.
 */

/* Tunable layout constants - increase for more spacing */
const NODE_W = 150;
const NODE_H = 50;
const C2_W = 160;
const C2_H = 64;
const C1_PADDING = 32;
const SUB_NODESEP = 24;
const SUB_RANKSEP = 30;
const MASTER_NODESEP = 80;
const MASTER_RANKSEP = 120;

export class GraphFormatService {
  layoutCategoriesWithNodes(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[]
  ) {
    // maps for quick lookup
    const graphNodeById = new Map<string, GraphNode>(
      graphNodes.map((n) => [n.id, n])
    );
    const c2ById = new Map<string, C2Subcategory>(
      c2Subcategories.map((c) => [c.id, c])
    );
    const c1ById = new Map<string, C1Output>(c1Outputs.map((c) => [c.id, c]));

    // group C2s by C1 parent
    const c1ToC2s = new Map<string, C2Subcategory[]>();
    c2Subcategories.forEach((c2) => {
      const arr = c1ToC2s.get(c2.c1CategoryId) || [];
      arr.push(c2);
      c1ToC2s.set(c2.c1CategoryId, arr);
    });

    type SubLayout = {
      c1Id: string;
      nodes: {
        id: string;
        x: number;
        y: number;
        width: number;
        height: number;
      }[];
      width: number;
      height: number;
      minX: number;
      minY: number;
    };

    const subLayouts: SubLayout[] = [];

    // Stage 1: per-C1 subgraph layouts
    for (const c1 of c1Outputs) {
      const local = new dagre.graphlib.Graph();
      local.setDefaultEdgeLabel(() => ({}));
      local.setGraph({
        rankdir: "TB",
        nodesep: SUB_NODESEP,
        ranksep: SUB_RANKSEP,
      });

      // add c2 nodes
      const c2s = c1ToC2s.get(c1.id) || [];
      c2s.forEach((c2) => local.setNode(c2.id, { width: C2_W, height: C2_H }));

      // add member graphNodes and containment edges (c2 -> node)
      const memberNodeIds: string[] = [];
      c2s.forEach((c2) => {
        (c2.nodeIds || []).forEach((nid) => {
          if (!local.node(nid)) {
            local.setNode(nid, { width: NODE_W, height: NODE_H });
          }
          local.setEdge(c2.id, nid, { label: "contains" });
          memberNodeIds.push(nid);
        });
      });

      // add C2->C2 relationships that belong to this C1
      c2Relationships
        .filter((r) => r.c1CategoryId === c1.id)
        .forEach((rel) => {
          const from = c2Subcategories.find((s) => s.c2Name === rel.fromC2)?.id;
          const to = c2Subcategories.find((s) => s.c2Name === rel.toC2)?.id;
          if (from && to && local.node(from) && local.node(to)) {
            local.setEdge(from, to, { label: rel.label });
          }
        });

      // add internal graphEdges connecting member nodes (so internal edges route nicely)
      graphEdges.forEach((e) => {
        if (
          memberNodeIds.includes(e.source) &&
          memberNodeIds.includes(e.target)
        ) {
          if (!local.edge(e.source, e.target))
            local.setEdge(e.source, e.target);
        }
      });

      // layout local graph
      dagre.layout(local);

      // compute bounding box and normalized node positions
      let minX = Number.POSITIVE_INFINITY,
        minY = Number.POSITIVE_INFINITY,
        maxX = Number.NEGATIVE_INFINITY,
        maxY = Number.NEGATIVE_INFINITY;

      const nodes: SubLayout["nodes"] = [];
      local.nodes().forEach((nid: string) => {
        const n = local.node(nid);
        nodes.push({
          id: nid,
          x: n.x,
          y: n.y,
          width: n.width,
          height: n.height,
        });
        minX = Math.min(minX, n.x - n.width / 2);
        minY = Math.min(minY, n.y - n.height / 2);
        maxX = Math.max(maxX, n.x + n.width / 2);
        maxY = Math.max(maxY, n.y + n.height / 2);
      });

      const width = Math.max(1, maxX - minX + C1_PADDING * 2);
      const height = Math.max(1, maxY - minY + C1_PADDING * 2);

      // normalize node positions so group origin is (0,0)
      const normalized = nodes.map((n) => ({
        id: n.id,
        x: n.x - minX + C1_PADDING,
        y: n.y - minY + C1_PADDING,
        width: n.width,
        height: n.height,
      }));

      subLayouts.push({
        c1Id: c1.id,
        nodes: normalized,
        width,
        height,
        minX,
        minY,
      });
    }

    // Stage 2: master layout of C1 groups
    const master = new dagre.graphlib.Graph();
    master.setDefaultEdgeLabel(() => ({}));
    master.setGraph({
      rankdir: "LR", // left-to-right arrangement of top-level categories
      nodesep: MASTER_NODESEP,
      ranksep: MASTER_RANKSEP,
    });

    subLayouts.forEach((sg) => {
      master.setNode(sg.c1Id, {
        width: Math.max(200, sg.width),
        height: Math.max(120, sg.height),
      });
    });

    // add coarse edges between C1 groups derived from cross-category c2 relationships (guides master ordering)
    // map c2Name -> c2 id and c1
    const c2NameToC2 = new Map(c2Subcategories.map((c) => [c.c2Name, c]));

    c2Relationships.forEach((rel) => {
      const from = c2NameToC2.get(rel.fromC2);
      const to = c2NameToC2.get(rel.toC2);
      if (!from || !to) return;
      if (from.c1CategoryId !== to.c1CategoryId) {
        if (!master.edge(from.c1CategoryId, to.c1CategoryId))
          master.setEdge(from.c1CategoryId, to.c1CategoryId);
      }
    });

    crossC1C2Relationships.forEach((rel) => {
      const from = c2NameToC2.get(rel.fromC2);
      const to = c2NameToC2.get(rel.toC2);
      if (!from || !to) return;
      if (from.c1CategoryId !== to.c1CategoryId) {
        if (!master.edge(from.c1CategoryId, to.c1CategoryId))
          master.setEdge(from.c1CategoryId, to.c1CategoryId);
      }
    });

    // layout master
    dagre.layout(master);

    // translate normalized positions into final absolute coordinates using master positions
    const positionedGraphNodes: GraphNode[] = [];
    const positionedC2Nodes: C2Subcategory[] = [];
    const positionedC1Nodes: C1Output[] = [];

    subLayouts.forEach((sg) => {
      const masterNode = master.node(sg.c1Id);
      // place group's top-left at masterNode.x - width/2, masterNode.y - height/2
      const groupOriginX = masterNode.x - masterNode.width / 2;
      const groupOriginY = masterNode.y - masterNode.height / 2;

      sg.nodes.forEach((n) => {
        const finalX = groupOriginX + n.x - n.width / 2;
        const finalY = groupOriginY + n.y - n.height / 2;

        // if this id is a C2
        const c2 = c2ById.get(n.id);
        if (c2) {
          positionedC2Nodes.push({
            ...c2,
            position: { x: finalX, y: finalY },
          });
          return;
        }

        // otherwise it's a graph node
        const gnode = graphNodeById.get(n.id);
        if (gnode) {
          positionedGraphNodes.push({
            ...gnode,
            position: { x: finalX, y: finalY },
          });
        }
      });

      // keep C1 node position (put label slightly above group)
      const c1 = c1ById.get(sg.c1Id);
      if (c1) {
        positionedC1Nodes.push({
          ...c1,
          position: {
            x: master.node(sg.c1Id).x - master.node(sg.c1Id).width / 2,
            y: master.node(sg.c1Id).y - master.node(sg.c1Id).height / 2 - 80,
          },
        });
      }
    });

    // produce the same edges format as before (React Flow wiring unchanged)
    const allEdges: GraphEdge[] = [
      ...graphEdges,
      ...c2Subcategories.map((c2) => ({
        id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
        source: c2.c1CategoryId,
        target: c2.id,
        label: "contains",
      })),
      ...c2Subcategories.flatMap((c2) =>
        (c2.nodeIds || []).map((nid) => ({
          id: `c2-${c2.id}-to-node-${nid}`,
          source: c2.id,
          target: nid,
          label: "contains",
        }))
      ),
      ...c2Relationships
        .map((rel) => {
          const source = c2Subcategories.find(
            (c) => c.c2Name === rel.fromC2
          )?.id;
          const target = c2Subcategories.find((c) => c.c2Name === rel.toC2)?.id;
          if (!source || !target) return null;
          return { id: rel.id, source, target, label: rel.label } as GraphEdge;
        })
        .filter((e): e is GraphEdge => e !== null),
      ...crossC1C2Relationships
        .map((rel) => {
          const source = c2Subcategories.find(
            (c) => c.c2Name === rel.fromC2
          )?.id;
          const target = c2Subcategories.find((c) => c.c2Name === rel.toC2)?.id;
          if (!source || !target) return null;
          return { id: rel.id, source, target, label: rel.label } as GraphEdge;
        })
        .filter((e): e is GraphEdge => e !== null),
    ];

    return {
      graphNodes: positionedGraphNodes,
      c1Nodes: positionedC1Nodes,
      c2Nodes: positionedC2Nodes,
      edges: allEdges,
    };
  }
}
