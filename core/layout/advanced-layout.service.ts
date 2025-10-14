// core/layout/advanced-layout.service.ts

import dagre from 'dagre';
import { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from '../types';

export interface AdvancedLayoutOptions {
  layoutStrategy: 'radial' | 'hierarchical' | 'force-directed' | 'circular' | 'tree';
  clusterBy: 'category' | 'type' | 'complexity';
  spacing: 'compact' | 'balanced' | 'spacious';
  maxNodesPerLevel: number;
}

interface PositionedNode {
  id: string;
  position: { x: number; y: number };
  level: number;
  [key: string]: any;
}

export class AdvancedLayoutService {
  private defaultOptions: AdvancedLayoutOptions = {
    layoutStrategy: 'radial',
    clusterBy: 'category',
    spacing: 'balanced',
    maxNodesPerLevel: 15
  };

  layoutWithMultipleStrategies(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    options: Partial<AdvancedLayoutOptions> = {}
  ) {
    const config = { ...this.defaultOptions, ...options };
    
    console.log(`Applying ${config.layoutStrategy} layout to ${graphNodes.length} nodes`);

    switch (config.layoutStrategy) {
      case 'radial':
        return this.radialClusterLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
      case 'hierarchical':
        return this.enhancedHierarchicalLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
      case 'force-directed':
        return this.forceDirectedLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
      case 'circular':
        return this.circularLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
      case 'tree':
        return this.treeLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
      default:
        return this.radialClusterLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
    }
  }

  private radialClusterLayout(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    config: AdvancedLayoutOptions
  ) {
    const center = { x: 1400, y: 800 };
    const baseRadius = Math.max(600, c1Outputs.length * 120);
    
    // Position C1 categories in outer ring
    const positionedC1: PositionedNode[] = c1Outputs.map((c1, index) => {
      const angle = (2 * Math.PI * index) / c1Outputs.length;
      const radius = baseRadius * 1.5;
      const spread = 0.8 + (Math.random() * 0.4); // Add some variation
      return {
        ...c1,
        position: {
          x: center.x + radius * spread * Math.cos(angle),
          y: center.y + radius * spread * Math.sin(angle)
        },
        level: 0
      };
    });

    // Position C2 subcategories in middle ring around their C1
    const positionedC2: PositionedNode[] = c2Subcategories.map(c2 => {
      const parentC1 = positionedC1.find(c1 => c1.id === c2.c1CategoryId);
      if (!parentC1) {
        return { 
          ...c2, 
          position: { x: center.x + (Math.random() - 0.5) * 200, y: center.y + (Math.random() - 0.5) * 200 }, 
          level: 1 
        };
      }
      
      const c2sInC1 = c2Subcategories.filter(c => c.c1CategoryId === c2.c1CategoryId);
      const c2Index = c2sInC1.findIndex(c => c.id === c2.id);
      const totalC2s = c2sInC1.length;
      
      // Distribute C2 nodes in a semi-circle around parent
      const angle = (Math.PI * c2Index) / Math.max(1, totalC2s - 1);
      const c2Radius = baseRadius * 0.8;
      
      return {
        ...c2,
        position: {
          x: parentC1.position.x + c2Radius * Math.cos(angle - Math.PI/2),
          y: parentC1.position.y + c2Radius * Math.sin(angle - Math.PI/2)
        },
        level: 1
      };
    });

    // Position graph nodes in clusters around their C2 with anti-overlap
    const nodePositions = new Map<string, {x: number, y: number}>();
    const positionedGraphNodes: PositionedNode[] = [];

    graphNodes.forEach(node => {
      const parentC2 = positionedC2.find(c2 => c2.nodeIds.includes(node.id));
      if (!parentC2) {
        // Fallback position
        const angle = Math.random() * 2 * Math.PI;
        const radius = baseRadius * 0.4;
        positionedGraphNodes.push({
          ...node,
          position: {
            x: center.x + radius * Math.cos(angle),
            y: center.y + radius * Math.sin(angle)
          },
          level: 2
        });
        return;
      }

      const nodesInC2 = graphNodes.filter(n => parentC2.nodeIds.includes(n.id));
      const nodeIndex = nodesInC2.findIndex(n => n.id === node.id);
      
      // Use Fibonacci spiral for beautiful distribution
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const radius = baseRadius * 0.3 * Math.sqrt(nodeIndex);
      const angle = nodeIndex * goldenAngle;
      
      const position = {
        x: parentC2.position.x + radius * Math.cos(angle),
        y: parentC2.position.y + radius * Math.sin(angle)
      };

      // Check for overlaps and adjust
      const adjustedPosition = this.adjustForOverlap(position, nodePositions, 60);
      nodePositions.set(node.id, adjustedPosition);

      positionedGraphNodes.push({
        ...node,
        position: adjustedPosition,
        level: 2
      });
    });

    return {
      graphNodes: positionedGraphNodes,
      c1Nodes: positionedC1,
      c2Nodes: positionedC2,
      edges: this.processAllEdges(
        graphEdges, c2Relationships, crossC1C2Relationships,
        positionedGraphNodes, positionedC1, positionedC2
      )
    };
  }

  private adjustForOverlap(
    position: { x: number; y: number }, 
    existingPositions: Map<string, {x: number, y: number}>, 
    minDistance: number
  ): { x: number; y: number } {
    let adjustedPosition = { ...position };
    let attempts = 0;
    const maxAttempts = 10;

    while (attempts < maxAttempts) {
      let hasOverlap = false;
      
      for (const existingPos of existingPositions.values()) {
        const dx = existingPos.x - adjustedPosition.x;
        const dy = existingPos.y - adjustedPosition.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < minDistance) {
          hasOverlap = true;
          // Move away from overlapping node
          const angle = Math.atan2(dy, dx);
          adjustedPosition.x -= Math.cos(angle) * minDistance * 0.5;
          adjustedPosition.y -= Math.sin(angle) * minDistance * 0.5;
          break;
        }
      }
      
      if (!hasOverlap) break;
      attempts++;
    }

    return adjustedPosition;
  }

  private enhancedHierarchicalLayout(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    config: AdvancedLayoutOptions
  ) {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    const spacing = config.spacing === 'compact' ? 120 : config.spacing === 'spacious' ? 250 : 180;
    
    dagreGraph.setGraph({
      rankdir: 'TB',
      nodesep: spacing,
      ranksep: spacing * 1.5,
      marginx: 150,
      marginy: 150
    });

    // Add nodes with appropriate sizes
    const allNodes = [
      ...graphNodes.map(node => ({ ...node, type: 'graph', width: 180, height: 45 })),
      ...c1Outputs.map(c1 => ({ ...c1, type: 'c1', width: 240, height: 70 })),
      ...c2Subcategories.map(c2 => ({ ...c2, type: 'c2', width: 200, height: 55 }))
    ];

    allNodes.forEach(node => {
      dagreGraph.setNode(node.id, { width: node.width, height: node.height });
    });

    const allEdges = this.processAllEdges(
      graphEdges, c2Relationships, crossC1C2Relationships,
      graphNodes, c1Outputs, c2Subcategories
    );

    allEdges.forEach(edge => {
      if (edge.source && edge.target && !dagreGraph.hasEdge(edge.source, edge.target)) {
        dagreGraph.setEdge(edge.source, edge.target);
      }
    });

    dagre.layout(dagreGraph);

    // Center the layout
    const centerX = 1200;
    const positionedGraphNodes = graphNodes.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: (dagreNode.x - dagreNode.width / 2) + centerX,
          y: dagreNode.y - dagreNode.height / 2,
        },
        level: 2
      };
    });

    const positionedC1Nodes = c1Outputs.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: (dagreNode.x - dagreNode.width / 2) + centerX,
          y: dagreNode.y - dagreNode.height / 2,
        },
        level: 0
      };
    });

    const positionedC2Nodes = c2Subcategories.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: (dagreNode.x - dagreNode.width / 2) + centerX,
          y: dagreNode.y - dagreNode.height / 2,
        },
        level: 1
      };
    });

    return {
      graphNodes: positionedGraphNodes,
      c1Nodes: positionedC1Nodes,
      c2Nodes: positionedC2Nodes,
      edges: allEdges
    };
  }

  private forceDirectedLayout(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    config: AdvancedLayoutOptions
  ) {
    // Start with radial layout as base
    const baseLayout = this.radialClusterLayout(
      graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config
    );

    // Apply force-directed refinement
    this.refineWithForceDirected(baseLayout, config);

    return baseLayout;
  }

  private circularLayout(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    config: AdvancedLayoutOptions
  ) {
    const center = { x: 1400, y: 800 };
    const baseRadius = Math.max(700, c1Outputs.length * 150);
    
    // Multiple concentric circles
    const positionedC1 = c1Outputs.map((c1, index) => {
      const angle = (2 * Math.PI * index) / c1Outputs.length;
      return {
        ...c1,
        position: {
          x: center.x + baseRadius * Math.cos(angle),
          y: center.y + baseRadius * Math.sin(angle)
        },
        level: 0
      };
    });

    const positionedC2 = c2Subcategories.map((c2, index) => {
      const angle = (2 * Math.PI * index) / c2Subcategories.length;
      return {
        ...c2,
        position: {
          x: center.x + baseRadius * 0.6 * Math.cos(angle),
          y: center.y + baseRadius * 0.6 * Math.sin(angle)
        },
        level: 1
      };
    });

    const positionedGraphNodes = graphNodes.map((node, index) => {
      const angle = (2 * Math.PI * index) / graphNodes.length;
      const radius = baseRadius * 0.3 * (0.8 + (index % 3) * 0.1); // Multiple rings
      return {
        ...node,
        position: {
          x: center.x + radius * Math.cos(angle),
          y: center.y + radius * Math.sin(angle)
        },
        level: 2
      };
    });

    return {
      graphNodes: positionedGraphNodes,
      c1Nodes: positionedC1,
      c2Nodes: positionedC2,
      edges: this.processAllEdges(
        graphEdges, c2Relationships, crossC1C2Relationships,
        positionedGraphNodes, positionedC1, positionedC2
      )
    };
  }

  private treeLayout(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    config: AdvancedLayoutOptions
  ) {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    dagreGraph.setGraph({
      rankdir: 'LR', // Left to right for wide trees
      nodesep: 100,
      ranksep: 150,
      marginx: 100,
      marginy: 100
    });

    const allNodes = [
      ...graphNodes.map(node => ({ ...node, type: 'graph', width: 160, height: 40 })),
      ...c1Outputs.map(c1 => ({ ...c1, type: 'c1', width: 200, height: 60 })),
      ...c2Subcategories.map(c2 => ({ ...c2, type: 'c2', width: 180, height: 50 }))
    ];

    allNodes.forEach(node => {
      dagreGraph.setNode(node.id, { width: node.width, height: node.height });
    });

    const allEdges = this.processAllEdges(
      graphEdges, c2Relationships, crossC1C2Relationships,
      graphNodes, c1Outputs, c2Subcategories
    );

    allEdges.forEach(edge => {
      if (edge.source && edge.target && !dagreGraph.hasEdge(edge.source, edge.target)) {
        dagreGraph.setEdge(edge.source, edge.target);
      }
    });

    dagre.layout(dagreGraph);

    const positionedGraphNodes = graphNodes.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: dagreNode.x - dagreNode.width / 2,
          y: dagreNode.y - dagreNode.height / 2,
        },
        level: 2
      };
    });

    const positionedC1Nodes = c1Outputs.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: dagreNode.x - dagreNode.width / 2,
          y: dagreNode.y - dagreNode.height / 2,
        },
        level: 0
      };
    });

    const positionedC2Nodes = c2Subcategories.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: dagreNode.x - dagreNode.width / 2,
          y: dagreNode.y - dagreNode.height / 2,
        },
        level: 1
      };
    });

    return {
      graphNodes: positionedGraphNodes,
      c1Nodes: positionedC1Nodes,
      c2Nodes: positionedC2Nodes,
      edges: allEdges
    };
  }

  private refineWithForceDirected(layout: any, config: AdvancedLayoutOptions) {
    const { graphNodes, c1Nodes, c2Nodes, edges } = layout;
    const allNodes = [...graphNodes, ...c1Nodes, ...c2Nodes];
    const iterations = 25;
    const k = config.spacing === 'compact' ? 120 : config.spacing === 'spacious' ? 250 : 180;

    for (let iter = 0; iter < iterations; iter++) {
      allNodes.forEach((node: any) => {
        let fx = 0, fy = 0;

        // Repulsion from all other nodes
        allNodes.forEach((otherNode: any) => {
          if (node.id !== otherNode.id) {
            const dx = otherNode.position.x - node.position.x;
            const dy = otherNode.position.y - node.position.y;
            const distance = Math.sqrt(dx * dx + dy * dy) || 1;
            
            // Stronger repulsion for closer nodes
            if (distance < k * 3) {
              const force = (k * k) / distance;
              fx -= (force * dx) / distance;
              fy -= (force * dy) / distance;
            }
          }
        });

        // Attraction for edges
        edges.forEach((edge: GraphEdge) => {
          if (edge.source === node.id || edge.target === node.id) {
            const otherId = edge.source === node.id ? edge.target : edge.source;
            const otherNode = allNodes.find((n: any) => n.id === otherId);
            if (otherNode) {
              const dx = otherNode.position.x - node.position.x;
              const dy = otherNode.position.y - node.position.y;
              const distance = Math.sqrt(dx * dx + dy * dy) || 1;
              const force = distance * 0.08; // Gentle attraction
              fx += (force * dx) / distance;
              fy += (force * dy) / distance;
            }
          }
        });

        // Apply force with cooling
        const cooling = 1 - (iter / iterations);
        node.position.x += fx * cooling * 0.1;
        node.position.y += fy * cooling * 0.1;
      });
    }
  }

  private processAllEdges(
    graphEdges: GraphEdge[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    graphNodes: any[], c1Nodes: any[], c2Nodes: any[]
  ): GraphEdge[] {
    const allEdges: GraphEdge[] = [...graphEdges];

    // Add hierarchical edges
    c2Nodes.forEach((c2: any) => {
      const parentC1 = c1Nodes.find((c1: any) => c1.id === c2.c1CategoryId);
      if (parentC1) {
        allEdges.push({
          id: `c1-${parentC1.id}-to-c2-${c2.id}`,
          source: parentC1.id,
          target: c2.id,
          label: 'contains',
          type: 'hierarchical'
        });
      }
    });

    graphNodes.forEach((node: any) => {
      const parentC2 = c2Nodes.find((c2: any) => c2.nodeIds.includes(node.id));
      if (parentC2) {
        allEdges.push({
          id: `c2-${parentC2.id}-to-node-${node.id}`,
          source: parentC2.id,
          target: node.id,
          label: 'contains',
          type: 'hierarchical'
        });
      }
    });

    // Add relationship edges
    c2Relationships.forEach(rel => {
      allEdges.push({
        id: rel.id,
        source: rel.fromC2,
        target: rel.toC2,
        label: rel.label,
        type: 'relationship'
      });
    });

    crossC1C2Relationships.forEach(rel => {
      allEdges.push({
        id: rel.id,
        source: rel.fromC2,
        target: rel.toC2,
        label: rel.label,
        type: 'cross-relationship'
      });
    });

    return allEdges;
  }
}