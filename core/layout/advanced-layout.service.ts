// core/layout/advanced-layout.service.ts

import dagre from 'dagre';
import { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from '../types';

export interface AdvancedLayoutOptions {
  layoutStrategy: 'circular' | 'hierarchical' | 'force-directed' | 'radial' | 'tree';
  clusterBy: 'category' | 'type' | 'complexity';
  spacing: 'compact' | 'balanced' | 'spacious';
  maxNodesPerLevel: number;
}

export class AdvancedLayoutService {
  private defaultOptions: AdvancedLayoutOptions = {
    layoutStrategy: 'radial',
    clusterBy: 'category',
    spacing: 'balanced',
    maxNodesPerLevel: 12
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
    
    switch (config.layoutStrategy) {
      case 'radial':
        return this.radialClusterLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
      case 'hierarchical':
        return this.enhancedHierarchicalLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
      case 'force-directed':
        return this.forceDirectedLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
      case 'circular':
        return this.circularLayout(graphNodes, graphEdges, c1Outputs, c2Subcategories, c2Relationships, crossC1C2Relationships, config);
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
    const center = { x: 1200, y: 600 };
    const baseRadius = 400;
    
    // Position C1 categories in outer ring with generous spacing
    const positionedC1 = c1Outputs.map((c1, index) => {
      const angle = (2 * Math.PI * index) / c1Outputs.length;
      const radius = baseRadius * 1.8;
      return {
        ...c1,
        position: {
          x: center.x + radius * Math.cos(angle),
          y: center.y + radius * Math.sin(angle)
        },
        level: 0
      };
    });

    // Position C2 subcategories in middle ring
    const positionedC2 = c2Subcategories.map(c2 => {
      const parentC1 = positionedC1.find(c1 => c1.id === c2.c1CategoryId);
      if (!parentC1) return { ...c2, position: { x: center.x, y: center.y }, level: 1 };
      
      const c2sInC1 = c2Subcategories.filter(c => c.c1CategoryId === c2.c1CategoryId);
      const c2Index = c2sInC1.findIndex(c => c.id === c2.id);
      const totalC2s = c2sInC1.length;
      
      // Distribute C2 nodes around their C1 parent with good spacing
      const angle = (2 * Math.PI * c2Index) / totalC2s;
      const c2Radius = baseRadius * 1.2;
      
      // Calculate position relative to C1 parent but scaled down
      const parentAngle = Math.atan2(parentC1.position.y - center.y, parentC1.position.x - center.x);
      const finalAngle = parentAngle + (angle - Math.PI) * 0.3; // Cluster around parent
      
      return {
        ...c2,
        position: {
          x: parentC1.position.x + c2Radius * 0.3 * Math.cos(finalAngle),
          y: parentC1.position.y + c2Radius * 0.3 * Math.sin(finalAngle)
        },
        level: 1
      };
    });

    // Position graph nodes in inner rings with anti-overlap
    const positionedGraphNodes = graphNodes.map(node => {
      const parentC2 = positionedC2.find(c2 => c2.nodeIds.includes(node.id));
      if (!parentC2) {
        // Fallback: distribute around center with random offset
        const angle = Math.random() * 2 * Math.PI;
        const radius = baseRadius * 0.3;
        return {
          ...node,
          position: {
            x: center.x + radius * Math.cos(angle),
            y: center.y + radius * Math.sin(angle)
          },
          level: 2
        };
      }

      const nodesInC2 = graphNodes.filter(n => parentC2.nodeIds.includes(n.id));
      const nodeIndex = nodesInC2.findIndex(n => n.id === node.id);
      const totalNodes = nodesInC2.length;
      
      // Use spiral distribution to prevent overlap
      const spiralFactor = 0.8;
      const angle = (2 * Math.PI * nodeIndex) / Math.max(8, totalNodes);
      const radius = baseRadius * 0.4 * (1 + (nodeIndex / totalNodes) * spiralFactor);
      
      // Add small random offset to prevent perfect alignment
      const randomOffset = 20;
      const offsetX = (Math.random() - 0.5) * randomOffset;
      const offsetY = (Math.random() - 0.5) * randomOffset;
      
      return {
        ...node,
        position: {
          x: parentC2.position.x + radius * Math.cos(angle) + offsetX,
          y: parentC2.position.y + radius * Math.sin(angle) + offsetY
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

    // Use larger spacing for better readability
    dagreGraph.setGraph({
      rankdir: 'TB',
      nodesep: config.spacing === 'compact' ? 80 : config.spacing === 'spacious' ? 200 : 120,
      ranksep: config.spacing === 'compact' ? 120 : config.spacing === 'spacious' ? 300 : 180,
      marginx: 100,
      marginy: 100
    });

    // Add nodes with appropriate sizes
    const allNodes = [
      ...graphNodes.map(node => ({ ...node, type: 'graph', width: 180, height: 45 })),
      ...c1Outputs.map(c1 => ({ ...c1, type: 'c1', width: 220, height: 70 })),
      ...c2Subcategories.map(c2 => ({ ...c2, type: 'c2', width: 200, height: 55 }))
    ];

    allNodes.forEach(node => {
      dagreGraph.setNode(node.id, { width: node.width, height: node.height });
    });

    // Add hierarchical edges first (they influence the layout more)
    const allEdges = this.processAllEdges(
      graphEdges, c2Relationships, crossC1C2Relationships,
      graphNodes, c1Outputs, c2Subcategories
    );

    // Add edges in order of importance
    allEdges.forEach(edge => {
      if (edge.source && edge.target && !dagreGraph.hasEdge(edge.source, edge.target)) {
        dagreGraph.setEdge(edge.source, edge.target);
      }
    });

    dagre.layout(dagreGraph);

    // Apply positions with center alignment
    const centerX = 1000;
    const positionedGraphNodes = graphNodes.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: (dagreNode.x - dagreNode.width / 2) + centerX,
          y: dagreNode.y - dagreNode.height / 2,
        }
      };
    });

    const positionedC1Nodes = c1Outputs.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: (dagreNode.x - dagreNode.width / 2) + centerX,
          y: dagreNode.y - dagreNode.height / 2,
        }
      };
    });

    const positionedC2Nodes = c2Subcategories.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: (dagreNode.x - dagreNode.width / 2) + centerX,
          y: dagreNode.y - dagreNode.height / 2,
        }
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
    const center = { x: 1200, y: 600 };
    const baseRadius = 500;
    
    // Simple circular layout with multiple rings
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
      return {
        ...node,
        position: {
          x: center.x + baseRadius * 0.3 * Math.cos(angle),
          y: center.y + baseRadius * 0.3 * Math.sin(angle)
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

       
    private refineWithForceDirected(layout: any, config: AdvancedLayoutOptions) {
        const { graphNodes, c1Nodes, c2Nodes, edges } = layout;
        const allNodes = [...graphNodes, ...c1Nodes, ...c2Nodes];
        const iterations = 20;
        const k = config.spacing === 'compact' ? 100 : config.spacing === 'spacious' ? 200 : 150;

        for (let iter = 0; iter < iterations; iter++) {
            allNodes.forEach(node => {
            let fx = 0, fy = 0;

            // Repulsion from all other nodes
            allNodes.forEach(otherNode => {
                if (node.id !== otherNode.id) {
                const dx = otherNode.position.x - node.position.x;
                const dy = otherNode.position.y - node.position.y;
                const distance = Math.sqrt(dx * dx + dy * dy) || 1;
                
                // Stronger repulsion for closer nodes
                if (distance < k * 2) {
                    const force = (k * k) / distance;
                    fx -= (force * dx) / distance;
                    fy -= (force * dy) / distance;
                }
                }
            });

            // Attraction for edges - FIXED: Added proper type for edge parameter
            edges.forEach((edge: GraphEdge) => {
                if (edge.source === node.id || edge.target === node.id) {
                const otherId = edge.source === node.id ? edge.target : edge.source;
                const otherNode = allNodes.find(n => n.id === otherId);
                if (otherNode) {
                    const dx = otherNode.position.x - node.position.x;
                    const dy = otherNode.position.y - node.position.y;
                    const distance = Math.sqrt(dx * dx + dy * dy) || 1;
                    const force = distance * 0.1; // Gentle attraction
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
    c2Nodes.forEach(c2 => {
      const parentC1 = c1Nodes.find(c1 => c1.id === c2.c1CategoryId);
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

    graphNodes.forEach(node => {
      const parentC2 = c2Nodes.find(c2 => c2.nodeIds.includes(node.id));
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