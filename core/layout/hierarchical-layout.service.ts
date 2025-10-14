// core/layout/hierarchical-layout.service.ts

import dagre from 'dagre';
import { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from '../types';

export interface LayoutOptions {
  rankDir?: 'TB' | 'LR' | 'BT' | 'RL';
  nodeSpacing?: number;
  rankSpacing?: number;
  clusterPadding?: number;
  edgeRouting?: 'orthogonal' | 'direct';
  minimizeEdgeCrossing?: boolean;
  maxIterations?: number;
}

export class HierarchicalLayoutService {
  private defaultOptions: LayoutOptions = {
    rankDir: 'TB',
    nodeSpacing: 100,
    rankSpacing: 150,
    clusterPadding: 50,
    edgeRouting: 'orthogonal',
    minimizeEdgeCrossing: true,
    maxIterations: 100
  };

  layoutCategoriesWithNodes(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    options: LayoutOptions = {}
  ) {
    const config = { ...this.defaultOptions, ...options };
    
    // Create hierarchical clusters
    const clusters = this.createHierarchicalClusters(
      graphNodes,
      c1Outputs,
      c2Subcategories
    );

    // Build the graph with proper hierarchy
    const { nodes, edges } = this.buildHierarchicalGraph(
      clusters,
      graphEdges,
      c2Relationships,
      crossC1C2Relationships,
      config
    );

    // Apply multi-pass layout algorithm
    return this.multiPassLayout(nodes, edges, clusters, config);
  }

  private createHierarchicalClusters(
    graphNodes: GraphNode[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[]
  ) {
    const clusters = {
      c1: new Map<string, any>(),
      c2: new Map<string, any>(),
      nodes: new Map<string, any>()
    };

    // Organize C1 categories
    c1Outputs.forEach(c1 => {
      clusters.c1.set(c1.id, {
        ...c1,
        type: 'c1',
        c2Clusters: new Map(),
        nodes: []
      });
    });

    // Organize C2 subcategories under C1
    c2Subcategories.forEach(c2 => {
      const c1Cluster = clusters.c1.get(c2.c1CategoryId);
      if (c1Cluster) {
        const c2Cluster = {
          ...c2,
          type: 'c2',
          nodes: []
        };
        c1Cluster.c2Clusters.set(c2.id, c2Cluster);
        clusters.c2.set(c2.id, c2Cluster);
      }
    });

    // Distribute graph nodes to C2 clusters
    graphNodes.forEach(node => {
      let assigned = false;
      
      // Try to find matching C2 cluster
      for (const c2 of clusters.c2.values()) {
        if (c2.nodeIds.includes(node.id)) {
          c2.nodes.push(node);
          clusters.nodes.set(node.id, { ...node, clusterId: c2.id, type: 'graph' });
          assigned = true;
          break;
        }
      }

      // If not assigned to any C2, assign to C1 directly
      if (!assigned) {
        for (const c1 of clusters.c1.values()) {
          if (c1.nodeIds.includes(node.id)) {
            c1.nodes.push(node);
            clusters.nodes.set(node.id, { ...node, clusterId: c1.id, type: 'graph' });
            break;
          }
        }
      }
    });

    return clusters;
  }

  private buildHierarchicalGraph(
    clusters: any,
    graphEdges: GraphEdge[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    config: LayoutOptions
  ) {
    const nodes: any[] = [];
    const edges: GraphEdge[] = [...graphEdges];

    // Add C1 nodes as top-level clusters
    clusters.c1.forEach((c1Cluster: any) => {
      nodes.push({
        id: c1Cluster.id,
        type: 'c1',
        width: 200,
        height: 80,
        cluster: true,
        data: c1Cluster
      });
    });

    // Add C2 nodes within their C1 parents
    clusters.c2.forEach((c2Cluster: any) => {
      nodes.push({
        id: c2Cluster.id,
        type: 'c2',
        width: 180,
        height: 60,
        cluster: true,
        parentId: c2Cluster.c1CategoryId,
        data: c2Cluster
      });
    });

    // Add graph nodes within their C2 parents
    clusters.nodes.forEach((node: any) => {
      nodes.push({
        id: node.id,
        type: 'graph',
        width: 160,
        height: 40,
        parentId: node.clusterId,
        data: node
      });
    });

    // Add hierarchical edges
    clusters.c2.forEach((c2Cluster: any) => {
      edges.push({
        id: `c1-${c2Cluster.c1CategoryId}-to-c2-${c2Cluster.id}`,
        source: c2Cluster.c1CategoryId,
        target: c2Cluster.id,
        label: 'contains',
        type: 'hierarchical'
      });
    });

    clusters.nodes.forEach((node: any) => {
      edges.push({
        id: `cluster-${node.clusterId}-to-node-${node.id}`,
        source: node.clusterId,
        target: node.id,
        label: 'contains',
        type: 'hierarchical'
      });
    });

    // Add C2 relationships
    c2Relationships.forEach(rel => {
      edges.push({
        id: rel.id,
        source: rel.fromC2,
        target: rel.toC2,
        label: rel.label,
        type: 'c2-relationship'
      });
    });

    // Add cross C1-C2 relationships
    crossC1C2Relationships.forEach(rel => {
      edges.push({
        id: rel.id,
        source: rel.fromC2,
        target: rel.toC2,
        label: rel.label,
        type: 'cross-relationship'
      });
    });

    return { nodes, edges };
  }

  private multiPassLayout(nodes: any[], edges: GraphEdge[], clusters: any, config: LayoutOptions) {
    // First pass: Coarse layout with Dagre
    const coarseLayout = this.coarseDagreLayout(nodes, edges, config);
    
    // Second pass: Refine cluster positioning
    const refinedLayout = this.refineClusterLayout(coarseLayout.nodes, coarseLayout.edges, clusters, config);
    
    // Third pass: Minimize edge crossings
    const finalLayout = this.minimizeEdgeCrossings(refinedLayout.nodes, refinedLayout.edges, config);
    
    return finalLayout;
  }

  private coarseDagreLayout(nodes: any[], edges: GraphEdge[], config: LayoutOptions) {
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));

    dagreGraph.setGraph({
      rankdir: config.rankDir,
      nodesep: config.nodeSpacing,
      ranksep: config.rankSpacing,
      marginx: 50,
      marginy: 50
    });

    // Add nodes with different sizes based on type
    nodes.forEach(node => {
      dagreGraph.setNode(node.id, {
        width: node.width,
        height: node.height,
        ...(node.parentId && { parent: node.parentId })
      });
    });

    // Add edges
    edges.forEach(edge => {
      if (edge.source && edge.target) {
        dagreGraph.setEdge(edge.source, edge.target);
      }
    });

    dagre.layout(dagreGraph);

    // Apply positions
    const positionedNodes = nodes.map(node => {
      const dagreNode = dagreGraph.node(node.id);
      return {
        ...node,
        position: {
          x: dagreNode.x - dagreNode.width / 2,
          y: dagreNode.y - dagreNode.height / 2,
        },
      };
    });

    return {
      nodes: positionedNodes,
      edges: edges.map(edge => ({
        ...edge,
        curvature: this.calculateEdgeCurvature(edge, positionedNodes)
      }))
    };
  }

  private refineClusterLayout(nodes: any[], edges: GraphEdge[], clusters: any, config: LayoutOptions) {
    // Group nodes by parent for cluster optimization
    const nodesByParent = new Map<string, any[]>();
    
    nodes.forEach(node => {
      if (node.parentId) {
        if (!nodesByParent.has(node.parentId)) {
          nodesByParent.set(node.parentId, []);
        }
        nodesByParent.get(node.parentId)!.push(node);
      }
    });

    // Apply force-directed layout within clusters
    nodesByParent.forEach((childNodes, parentId) => {
      this.applyForceDirectedLayout(childNodes, edges, config);
    });

    return { nodes, edges };
  }

  private applyForceDirectedLayout(nodes: any[], edges: GraphEdge[], config: LayoutOptions) {
    const iterations = config.maxIterations || 50;
    const k = config.nodeSpacing || 100;
    const temperature = k * 2;
    
    for (let i = 0; i < iterations; i++) {
      this.calculateForces(nodes, edges, k, temperature * (1 - i / iterations));
    }
  }

  private calculateForces(nodes: any[], edges: GraphEdge[], k: number, temperature: number) {
    const forces = new Map<string, { x: number; y: number }>();
    
    nodes.forEach(node => {
      forces.set(node.id, { x: 0, y: 0 });
    });

    // Repulsive forces between all nodes
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const nodeA = nodes[i];
        const nodeB = nodes[j];
        
        const dx = nodeB.position.x - nodeA.position.x;
        const dy = nodeB.position.y - nodeA.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 0.1;
        
        if (distance > 0) {
          const force = (k * k) / distance;
          const fx = (force * dx) / distance;
          const fy = (force * dy) / distance;
          
          const forceA = forces.get(nodeA.id)!;
          const forceB = forces.get(nodeB.id)!;
          
          forceA.x -= fx;
          forceA.y -= fy;
          forceB.x += fx;
          forceB.y += fy;
        }
      }
    }

    // Attractive forces for edges
    edges.forEach(edge => {
      const sourceNode = nodes.find(n => n.id === edge.source);
      const targetNode = nodes.find(n => n.id === edge.target);
      
      if (sourceNode && targetNode) {
        const dx = targetNode.position.x - sourceNode.position.x;
        const dy = targetNode.position.y - sourceNode.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy) || 0.1;
        
        const force = (distance * distance) / k;
        const fx = (force * dx) / distance;
        const fy = (force * dy) / distance;
        
        const forceSource = forces.get(sourceNode.id)!;
        const forceTarget = forces.get(targetNode.id)!;
        
        forceSource.x += fx;
        forceSource.y += fy;
        forceTarget.x -= fx;
        forceTarget.y -= fy;
      }
    });

    // Apply forces with temperature
    nodes.forEach(node => {
      const force = forces.get(node.id)!;
      const forceMagnitude = Math.sqrt(force.x * force.x + force.y * force.y);
      
      if (forceMagnitude > 0) {
        const limitedForce = Math.min(forceMagnitude, temperature);
        const scale = limitedForce / forceMagnitude;
        
        node.position.x += force.x * scale;
        node.position.y += force.y * scale;
      }
    });
  }

  private minimizeEdgeCrossings(nodes: any[], edges: GraphEdge[], config: LayoutOptions) {
    if (!config.minimizeEdgeCrossing) {
      return { nodes, edges };
    }

    // Simple edge crossing minimization by reordering nodes
    const crossingCount = this.countEdgeCrossings(nodes, edges);
    
    // Try small perturbations to reduce crossings
    for (let i = 0; i < 10; i++) {
      const perturbedNodes = this.perturbNodePositions(nodes);
      const newCrossingCount = this.countEdgeCrossings(perturbedNodes, edges);
      
      if (newCrossingCount < crossingCount) {
        return { nodes: perturbedNodes, edges };
      }
    }
    
    return { nodes, edges };
  }

  private countEdgeCrossings(nodes: any[], edges: GraphEdge[]): number {
    let crossings = 0;
    const nodePositions = new Map();
    
    nodes.forEach(node => {
      nodePositions.set(node.id, node.position);
    });

    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const edgeA = edges[i];
        const edgeB = edges[j];
        
        if (this.edgesCross(edgeA, edgeB, nodePositions)) {
          crossings++;
        }
      }
    }
    
    return crossings;
  }

  private edgesCross(edgeA: GraphEdge, edgeB: GraphEdge, nodePositions: Map<string, any>): boolean {
    const a1 = nodePositions.get(edgeA.source);
    const a2 = nodePositions.get(edgeA.target);
    const b1 = nodePositions.get(edgeB.source);
    const b2 = nodePositions.get(edgeB.target);
    
    if (!a1 || !a2 || !b1 || !b2) return false;
    
    return this.linesIntersect(
      a1.x, a1.y, a2.x, a2.y,
      b1.x, b1.y, b2.x, b2.y
    );
  }

  private linesIntersect(x1: number, y1: number, x2: number, y2: number, 
                        x3: number, y3: number, x4: number, y4: number): boolean {
    const denom = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);
    if (denom === 0) return false;
    
    const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denom;
    const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denom;
    
    return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1;
  }

  private perturbNodePositions(nodes: any[]): any[] {
    return nodes.map(node => ({
      ...node,
      position: {
        x: node.position.x + (Math.random() - 0.5) * 20,
        y: node.position.y + (Math.random() - 0.5) * 20
      }
    }));
  }

  private calculateEdgeCurvature(edge: GraphEdge, nodes: any[]): number {
    // Calculate curvature based on edge type and node positions
    const sourceNode = nodes.find(n => n.id === edge.source);
    const targetNode = nodes.find(n => n.id === edge.target);
    
    if (!sourceNode || !targetNode) return 0;
    
    const dx = targetNode.position.x - sourceNode.position.x;
    const dy = targetNode.position.y - sourceNode.position.y;
    
    // More curvature for longer edges
    const distance = Math.sqrt(dx * dx + dy * dy);
    const baseCurvature = Math.min(0.5, distance / 1000);
    
    // Adjust based on edge type
    switch (edge.type) {
      case 'bidirectional':
        return sourceNode.id < targetNode.id ? baseCurvature : -baseCurvature;
      case 'hierarchical':
        return 0; // Straight lines for hierarchical edges
      default:
        return baseCurvature * 0.5;
    }
  }
}