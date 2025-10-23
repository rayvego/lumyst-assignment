import ELK from "elkjs/lib/elk.bundled.js";

const elk = new ELK();

export interface GraphNode {
  id: string;
  label?: string;
  width?: number;
  height?: number;
  type?: string;
  children?: GraphNode[];
}

export interface GraphEdge {
  id?: string;
  source: string;
  target: string;
  label?: string;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface LayoutOptions {
  direction?: "DOWN" | "UP" | "RIGHT" | "LEFT";
  nodeSpacing?: number;
  layerSpacing?: number;
  edgeSpacing?: number;
  hierarchyHandling?: "SEPARATE_CHILDREN" | "INCLUDE_CHILDREN";
  crossingMinimization?: "BARYCENTER" | "MEDIAN" | "GREEDY";
  compactness?: boolean;
}

export interface LayoutedNode {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  labels?: Array<{ text: string }>;
  children?: LayoutedNode[];
}

export interface LayoutedEdge {
  id: string;
  sources: string[];
  targets: string[];
  sections?: Array<{
    startPoint: { x: number; y: number };
    endPoint: { x: number; y: number };
    bendPoints?: Array<{ x: number; y: number }>;
  }>;
}

export interface LayoutedGraph {
  id: string;
  children: LayoutedNode[];
  edges: LayoutedEdge[];
  width?: number;
  height?: number;
}

/**
 * Hierarchical graph arrangement using ELK (Eclipse Layout Kernel).
 *
 * This function implements a Sugiyama-based layered layout algorithm optimized for
 * large codebase dependency graphs (~20k LOC). It provides:
 *
 * - **Layer assignment**: Nodes organized by dependency depth
 * - **Crossing reduction**: Barycenter/median heuristics to minimize edge crossings
 * - **Optimal spacing**: Configurable node and layer spacing for readability
 * - **Hierarchy support**: Compound nodes for module/package grouping
 *
 * @param graph - Input graph with nodes and edges
 * @param options - Layout configuration options
 * @returns Promise resolving to graph with computed x/y coordinates and edge routing
 *
 * @example
 * ```typescript
 * const layouted = await arrangeGraph({
 *   nodes: [{ id: 'A', label: 'Module A' }, { id: 'B', label: 'Module B' }],
 *   edges: [{ source: 'A', target: 'B' }]
 * }, {
 *   direction: 'DOWN',
 *   nodeSpacing: 60,
 *   layerSpacing: 100
 * });
 * ```
 */
export async function arrangeGraph(
  graph: Graph,
  options: LayoutOptions = {}
): Promise<LayoutedGraph> {
  const {
    direction = "DOWN",
    nodeSpacing = 60,
    layerSpacing = 100,
    edgeSpacing = 20,
    hierarchyHandling = "SEPARATE_CHILDREN",
    crossingMinimization = "BARYCENTER",
    compactness = false,
  } = options;

  // Build ELK graph structure
  const elkGraph = {
    id: "root",
    layoutOptions: {
      // Core algorithm: layered (Sugiyama-based hierarchical layout)
      "elk.algorithm": "layered",

      // Layout direction (top-to-bottom by default)
      "elk.direction": direction,

      // Spacing configuration for readability
      "elk.spacing.nodeNode": String(nodeSpacing),
      "elk.layered.spacing.nodeNodeBetweenLayers": String(layerSpacing),
      "elk.spacing.edgeNode": String(edgeSpacing),

      // Hierarchy handling for compound nodes (modules/packages)
      "elk.hierarchyHandling": hierarchyHandling,

      // Crossing minimization strategy (reduces visual clutter)
      // BARYCENTER: positions nodes at barycenter of connected nodes
      "elk.layered.crossingMinimization.strategy": crossingMinimization,

      // Additional optimization for large graphs
      "elk.layered.considerModelOrder.strategy": "PREFER_EDGES",
      "elk.layered.nodePlacement.strategy": compactness
        ? "SIMPLE"
        : "BRANDES_KOEPF",

      // Edge routing for cleaner paths
      "elk.edgeRouting": "ORTHOGONAL",
      "elk.layered.edgeRouting.splines.mode": "CONSERVATIVE",

      // Performance optimizations for large graphs
      "elk.layered.thoroughness": "7",
      "elk.layered.cycleBreaking.strategy": "GREEDY",

      // High-degree node handling (prevents congestion around hub nodes)
      "elk.layered.highDegreeNodes.treatment": "true",
      "elk.layered.highDegreeNodes.threshold": "10",
      "elk.layered.highDegreeNodes.treeHeight": "3",
    },
    children: graph.nodes.map((n) => ({
      id: n.id,
      width: n.width || 160,
      height: n.height || 50,
      labels: n.label ? [{ text: n.label }] : undefined,
      // Support for hierarchical/compound nodes
      children: n.children?.map((child) => ({
        id: child.id,
        width: child.width || 140,
        height: child.height || 40,
        labels: child.label ? [{ text: child.label }] : undefined,
      })),
    })),
    edges: graph.edges.map((e, i) => ({
      id: e.id || `edge_${i}`,
      sources: [e.source],
      targets: [e.target],
      labels: e.label ? [{ text: e.label }] : undefined,
    })),
  };

  // Execute layout computation
  const layouted = await elk.layout(elkGraph);

  return layouted as LayoutedGraph;
}

/**
 * Calculate layout metrics for quality assessment.
 * Useful for comparing layout algorithms and tuning parameters.
 *
 * @param layouted - Graph with computed layout
 * @returns Metrics object with statistics
 */
export function calculateLayoutMetrics(layouted: LayoutedGraph) {
  const nodeCount = layouted.children.length;
  const edgeCount = layouted.edges.length;

  // Calculate bounding box
  const bounds = layouted.children.reduce(
    (acc, node) => ({
      minX: Math.min(acc.minX, node.x),
      maxX: Math.max(acc.maxX, node.x + node.width),
      minY: Math.min(acc.minY, node.y),
      maxY: Math.max(acc.maxY, node.y + node.height),
    }),
    { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity }
  );

  const totalWidth = bounds.maxX - bounds.minX;
  const totalHeight = bounds.maxY - bounds.minY;
  const area = totalWidth * totalHeight;

  // Calculate average edge length (approximate)
  const avgEdgeLength =
    layouted.edges.reduce((sum, edge) => {
      const sourceNode = layouted.children.find(
        (n) => n.id === edge.sources[0]
      );
      const targetNode = layouted.children.find(
        (n) => n.id === edge.targets[0]
      );
      if (!sourceNode || !targetNode) return sum;

      const dx = targetNode.x - sourceNode.x;
      const dy = targetNode.y - sourceNode.y;
      return sum + Math.sqrt(dx * dx + dy * dy);
    }, 0) / edgeCount;

  return {
    nodeCount,
    edgeCount,
    totalWidth,
    totalHeight,
    area,
    avgEdgeLength,
    density: nodeCount / (area / 10000), // nodes per 100x100 area
  };
}
