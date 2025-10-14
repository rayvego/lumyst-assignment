import dagre from 'dagre';
import type { 
  GraphNode, 
  GraphEdge, 
  C1Output, 
  C2Subcategory, 
  C2Relationship, 
  CrossC1C2Relationship 
} from './types';

// Extended edge type for internal use with weight property
interface WeightedGraphEdge extends GraphEdge {
  weight: number;  // Required, not optional
}

export class GraphFormatService {
  // Helper function to calculate node dimensions based on label length
  private calculateNodeDimensions(label: string, nodeType: 'graph' | 'c1' | 'c2') {
    const baseWidth = 180;
    const charWidth = 8;
    const minWidth = nodeType === 'c1' ? 250 : nodeType === 'c2' ? 220 : 180;
    const maxWidth = nodeType === 'c1' ? 400 : nodeType === 'c2' ? 350 : 280;
    
    const calculatedWidth = Math.max(minWidth, Math.min(baseWidth + label.length * charWidth, maxWidth));
    
    const height = nodeType === 'c1' ? 80 : nodeType === 'c2' ? 70 : 60;
    
    return { width: calculatedWidth, height };
  }

  layoutCategoriesWithNodes(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[]
  ) {
    // Create a mapping from C2 names to C2 IDs for relationships
    const c2NameToIdMap = new Map<string, string>();
    c2Subcategories.forEach(c2 => {
      c2NameToIdMap.set(c2.c2Name, c2.id);
    });

    const dagreGraph = new dagre.graphlib.Graph({ compound: true });
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    // IMPROVED: Enhanced graph configuration with better spacing
    dagreGraph.setGraph({
      rankdir: 'TB',           // Top to Bottom hierarchy
      align: 'UL',             // Align nodes to upper-left
      nodesep: 120,            // Horizontal space between nodes (increased from default 50)
      edgesep: 80,             // Space between edges (increased from default 10)
      ranksep: 200,            // Vertical space between ranks/levels (increased from default 50)
      marginx: 80,             // Horizontal margin
      marginy: 80,             // Vertical margin
      acyclicer: 'greedy',     // Better cycle removal for cleaner layout
      ranker: 'network-simplex' // Better ranking algorithm
    });

    // Combine all nodes with type information for hierarchical ranking
    const allNodes = [
      ...graphNodes.map(n => ({ ...n, nodeType: 'graph' as const, rank: 2 })),
      ...c1Outputs.map(c1 => ({ ...c1, nodeType: 'c1' as const, rank: 0 })),
      ...c2Subcategories.map(c2 => ({ ...c2, nodeType: 'c2' as const, rank: 1 }))
    ];

    // IMPROVED: Add nodes with dynamic dimensions and explicit ranking
    allNodes.forEach((node) => {
      const dimensions = this.calculateNodeDimensions(node.label, node.nodeType);
      
      dagreGraph.setNode(node.id, {
        width: dimensions.width,
        height: dimensions.height,
        rank: node.rank  // Enforce hierarchical layers
      });
    });

    // Build comprehensive edge list - start with existing edges with weight
    const weightedExistingEdges: WeightedGraphEdge[] = graphEdges.map(edge => ({
      ...edge,
      weight: 1
    }));

    // C1 → C2 edges (hierarchy)
    const c1ToC2Edges: WeightedGraphEdge[] = c2Subcategories.map(c2 => ({
      id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
      source: c2.c1CategoryId,
      target: c2.id,
      label: 'contains',
      weight: 10
    }));

    // C2 → GraphNode edges (hierarchy)
    const c2ToNodeEdges: WeightedGraphEdge[] = c2Subcategories.flatMap(c2 =>
      c2.nodeIds.map(nodeId => ({
        id: `c2-${c2.id}-to-node-${nodeId}`,
        source: c2.id,
        target: nodeId,
        label: 'contains',
        weight: 10
      }))
    );

    // C2 relationships (same level) - build array without nulls
    const c2RelEdges: WeightedGraphEdge[] = [];
    c2Relationships.forEach(rel => {
      const sourceId = c2NameToIdMap.get(rel.fromC2);
      const targetId = c2NameToIdMap.get(rel.toC2);
      if (sourceId && targetId) {
        c2RelEdges.push({
          id: rel.id,
          source: sourceId,
          target: targetId,
          label: rel.label,
          weight: 1
        });
      }
    });

    // Cross C1-C2 relationships - build array without nulls
    const crossRelEdges: WeightedGraphEdge[] = [];
    crossC1C2Relationships.forEach(rel => {
      const sourceId = c2NameToIdMap.get(rel.fromC2);
      const targetId = c2NameToIdMap.get(rel.toC2);
      if (sourceId && targetId) {
        crossRelEdges.push({
          id: rel.id,
          source: sourceId,
          target: targetId,
          label: rel.label,
          weight: 1
        });
      }
    });

    // Combine all edges
    const allEdges: WeightedGraphEdge[] = [
      ...weightedExistingEdges,
      ...c1ToC2Edges,
      ...c2ToNodeEdges,
      ...c2RelEdges,
      ...crossRelEdges
    ];

    // IMPROVED: Add edges with weight consideration
    allEdges.forEach((edge) => {
      dagreGraph.setEdge(edge.source, edge.target, {
        weight: edge.weight,
        minlen: edge.weight === 10 ? 1 : 2 // Hierarchy edges are shorter
      });
    });

    // Run the improved layout algorithm
    dagre.layout(dagreGraph);

    // IMPROVED: Apply calculated positions with proper centering
    const positionedGraphNodes = graphNodes.map((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: nodeWithPosition.x - nodeWithPosition.width / 2,
          y: nodeWithPosition.y - nodeWithPosition.height / 2,
        },
        // Pass dimensions for React Flow
        style: {
          width: nodeWithPosition.width,
          height: nodeWithPosition.height
        }
      };
    });

    const positionedC1Nodes = c1Outputs.map((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: nodeWithPosition.x - nodeWithPosition.width / 2,
          y: nodeWithPosition.y - nodeWithPosition.height / 2,
        },
        style: {
          width: nodeWithPosition.width,
          height: nodeWithPosition.height
        }
      };
    });

    const positionedC2Nodes = c2Subcategories.map((node) => {
      const nodeWithPosition = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: nodeWithPosition.x - nodeWithPosition.width / 2,
          y: nodeWithPosition.y - nodeWithPosition.height / 2,
        },
        style: {
          width: nodeWithPosition.width,
          height: nodeWithPosition.height
        }
      };
    });

    // Convert back to GraphEdge[] for return (remove weight property)
    const finalEdges: GraphEdge[] = allEdges.map(({ weight, ...edge }) => edge);

    return {
      graphNodes: positionedGraphNodes,
      c1Nodes: positionedC1Nodes,
      c2Nodes: positionedC2Nodes,
      edges: finalEdges,
    };
  }
}