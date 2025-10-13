import ELK, { ElkNode, ElkExtendedEdge, LayoutOptions } from 'elkjs';

export interface GraphNode {
  id: string;
  label: string;
  type: 'file' | 'function' | 'class' | 'module' | 'package';
  size?: { width: number; height: number };
  children?: GraphNode[];
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  type: 'imports' | 'calls' | 'extends' | 'implements';
}

export interface ArrangementOptions {
  spacing: {
    nodeNode: number;
    edgeNode: number;
    edgeEdge: number;
    componentComponent: number;
  };
  direction: 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';
  algorithm: 'layered' | 'force' | 'mrtree' | 'radial' | 'disco';
  separateConnectedComponents: boolean;
}

export interface ArrangedGraph {
  nodes: Array<GraphNode & { x: number; y: number; width: number; height: number }>;
  edges: Array<GraphEdge & { points?: Array<{ x: number; y: number }> }>;
  bounds: { width: number; height: number };
}

const DEFAULT_OPTIONS: ArrangementOptions = {
  spacing: {
    nodeNode: 50,
    edgeNode: 20,
    edgeEdge: 10,
    componentComponent: 80,
  },
  direction: 'DOWN',
  algorithm: 'layered',
  separateConnectedComponents: true,
};

/**
 * Hierarchical arrangement algorithm for large codebase graphs
 * Uses ELK (Eclipse Layout Kernel) with custom spacing and hierarchical logic
 * Optimized for readability and reduced congestion in large codebases (~20k LOC)
 */
export async function arrangeGraph(
  nodes: GraphNode[],
  edges: GraphEdge[],
  options: Partial<ArrangementOptions> = {}
): Promise<ArrangedGraph> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const elk = new ELK();

  // Convert to ELK format with hierarchical structure
  const elkNodes = convertNodesToElk(nodes, opts);
  const elkEdges = convertEdgesToElk(edges);

  const elkGraph: ElkNode = {
    id: 'root',
    layoutOptions: getLayoutOptions(opts),
    children: elkNodes,
    edges: elkEdges,
  };

  // Apply ELK layout algorithm
  const laidOutGraph = await elk.layout(elkGraph);

  // Convert back to our format
  return convertFromElk(laidOutGraph, nodes, edges);
}

function convertNodesToElk(nodes: GraphNode[], options: ArrangementOptions): ElkNode[] {
  return nodes.map((node) => {
    const elkNode: ElkNode = {
      id: node.id,
      width: node.size?.width || getNodeWidth(node),
      height: node.size?.height || getNodeHeight(node),
      layoutOptions: {
        'elk.padding': '[top=10,left=10,bottom=10,right=10]',
        'elk.spacing.nodeNode': options.spacing.nodeNode.toString(),
      },
    };

    // Add hierarchy for better organization
    if (node.children && node.children.length > 0) {
      elkNode.children = convertNodesToElk(node.children, options);
      // Increase spacing for hierarchical levels
      elkNode.layoutOptions!['elk.spacing.componentComponent'] = 
        options.spacing.componentComponent.toString();
    }

    return elkNode;
  });
}

function convertEdgesToElk(edges: GraphEdge[]): ElkExtendedEdge[] {
  return edges.map((edge) => ({
    id: edge.id,
    sources: [edge.source],
    targets: [edge.target],
  }));
}

function getLayoutOptions(options: ArrangementOptions): LayoutOptions {
  return {
    'elk.algorithm': `org.eclipse.elk.${options.algorithm}`,
    'elk.direction': options.direction,
    'elk.spacing.nodeNode': options.spacing.nodeNode.toString(),
    'elk.spacing.edgeNode': options.spacing.edgeNode.toString(),
    'elk.spacing.edgeEdge': options.spacing.edgeEdge.toString(),
    'elk.spacing.componentComponent': options.spacing.componentComponent.toString(),
    'elk.separateConnectedComponents': options.separateConnectedComponents.toString(),
    // Layered algorithm specific options for better hierarchy
    'elk.layered.spacing.nodeNodeBetweenLayers': (options.spacing.nodeNode * 1.5).toString(),
    'elk.layered.spacing.edgeNodeBetweenLayers': options.spacing.edgeNode.toString(),
    'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
    'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
    'elk.layered.nodePlacement.strategy': 'BRANDES_KOEPF',
    // Reduce edge crossings for better readability
    'elk.layered.crossingMinimization.semiInteractive': 'true',
    'elk.layered.mergeEdges': 'true',
  };
}

function convertFromElk(
  elkGraph: ElkNode,
  originalNodes: GraphNode[],
  originalEdges: GraphEdge[]
): ArrangedGraph {
  const arrangedNodes: ArrangedGraph['nodes'] = [];
  const arrangedEdges: ArrangedGraph['edges'] = [];

  // Convert nodes recursively
  function processElkNode(elkNode: ElkNode, originalNode?: GraphNode) {
    const original = originalNode || originalNodes.find(n => n.id === elkNode.id);
    if (original && elkNode.x !== undefined && elkNode.y !== undefined) {
      arrangedNodes.push({
        ...original,
        x: elkNode.x,
        y: elkNode.y,
        width: elkNode.width || 0,
        height: elkNode.height || 0,
      });
    }

    if (elkNode.children) {
      elkNode.children.forEach(child => processElkNode(child));
    }
  }

  elkGraph.children?.forEach(child => processElkNode(child));

  // Convert edges with routing points
  originalEdges.forEach((edge) => {
    const elkEdge = elkGraph.edges?.find(e => e.id === edge.id);
    arrangedEdges.push({
      ...edge,
      points: elkEdge?.sections?.[0]?.bendPoints || [],
    });
  });

  return {
    nodes: arrangedNodes,
    edges: arrangedEdges,
    bounds: {
      width: elkGraph.width || 0,
      height: elkGraph.height || 0,
    },
  };
}

function getNodeWidth(node: GraphNode): number {
  const baseWidth = 120;
  const typeMultipliers = {
    package: 1.8,
    module: 1.5,
    class: 1.3,
    function: 1.0,
    file: 1.2,
  };
  return Math.max(baseWidth * typeMultipliers[node.type], node.label.length * 8 + 40);
}

function getNodeHeight(node: GraphNode): number {
  const baseHeight = 40;
  const typeMultipliers = {
    package: 1.5,
    module: 1.2,
    class: 1.1,
    function: 1.0,
    file: 1.0,
  };
  return Math.max(baseHeight * typeMultipliers[node.type], 40);
}

/**
 * Convenience function for arranging codebase graphs with optimized settings
 */
export async function arrangeCodebaseGraph(
  nodes: GraphNode[],
  edges: GraphEdge[]
): Promise<ArrangedGraph> {
  return arrangeGraph(nodes, edges, {
    spacing: {
      nodeNode: 60,
      edgeNode: 25,
      edgeEdge: 15,
      componentComponent: 100,
    },
    algorithm: 'layered',
    direction: 'DOWN',
    separateConnectedComponents: true,
  });
}
