// core/react-flow-enhanced.service.ts

import { AdvancedLayoutService } from './layout/advanced-layout.service';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

export class ReactFlowEnhancedService {
  private layoutService: AdvancedLayoutService;

  constructor() {
    this.layoutService = new AdvancedLayoutService();
  }

  convertToEnhancedReactFlowData(
    graphNodes: GraphNode[],
    graphEdges: GraphEdge[],
    c1Outputs: C1Output[],
    c2Subcategories: C2Subcategory[],
    c2Relationships: C2Relationship[],
    crossC1C2Relationships: CrossC1C2Relationship[],
    options?: { layoutStrategy?: 'circular' | 'hierarchical' | 'force-directed' | 'radial' }
  ) {
    const layoutResult = this.layoutService.layoutWithMultipleStrategies(
      graphNodes,
      graphEdges,
      c1Outputs,
      c2Subcategories,
      c2Relationships,
      crossC1C2Relationships,
      {
        layoutStrategy: options?.layoutStrategy || 'radial',
        clusterBy: 'category',
        spacing: 'balanced',
        maxNodesPerLevel: 12
      }
    );

    // Convert nodes with proper styling (no conflicting border properties)
    const reactFlowNodes = layoutResult.graphNodes.map(node => ({
      id: node.id,
      position: node.position,
      data: {
        label: node.label,
        type: 'graph'
      },
      style: this.getGraphNodeStyle(),
      type: 'graphNode' as const
    }));

    const c1ReactFlowNodes = layoutResult.c1Nodes.map(node => ({
      id: node.id,
      position: node.position,
      data: {
        label: node.c1Category,
        categoryData: {
          c1Category: node.c1Category,
          nodesInCategory: node.nodesInCategory
        },
        type: 'c1'
      },
      style: this.getC1NodeStyle(),
      type: 'c1CategoryNode' as const
    }));

    const c2ReactFlowNodes = layoutResult.c2Nodes.map(node => ({
      id: node.id,
      position: node.position,
      data: {
        label: node.c2Name,
        categoryData: {
          c2Name: node.c2Name,
          nodeCount: node.nodeCount,
          description: node.description
        },
        type: 'c2'
      },
      style: this.getC2NodeStyle(),
      type: 'c2SubcategoryNode' as const
    }));

    const allNodes = [...reactFlowNodes, ...c1ReactFlowNodes, ...c2ReactFlowNodes];

    // Convert edges
    const reactFlowEdges = layoutResult.edges.map(edge => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label,
      type: this.getEdgeType(edge.type),
      data: { label: edge.label },
      style: this.getEdgeStyle(edge.type),
      markerEnd: this.getEdgeMarker(edge.type),
      markerStart: edge.type === 'bidirectional' ? this.getEdgeMarker(edge.type) : undefined,
    }));

    return {
      nodes: allNodes,
      edges: reactFlowEdges
    };
  }

  // Fixed styling methods - no conflicting border properties
  private getGraphNodeStyle() {
    return {
      background: 'linear-gradient(135deg, #6366F1, #4F46E5)',
      border: '2px solid #818CF8',
      borderRadius: '8px',
      color: 'white',
      fontSize: '12px',
      fontWeight: '500',
      width: '160px',
      height: '40px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    };
  }

  private getC1NodeStyle() {
    return {
      background: 'linear-gradient(135deg, #8B5CF6, #7C3AED)',
      border: '3px solid #A78BFA',
      borderRadius: '10px',
      color: 'white',
      fontSize: '14px',
      fontWeight: '600',
      width: '200px',
      height: '60px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    };
  }

  private getC2NodeStyle() {
    return {
      background: 'linear-gradient(135deg, #EC4899, #DB2777)',
      border: '2px solid #F472B6',
      borderRadius: '8px',
      color: 'white',
      fontSize: '13px',
      fontWeight: '500',
      width: '180px',
      height: '50px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    };
  }

  private getEdgeType(edgeType?: string): string {
    switch (edgeType) {
      case 'bidirectional': return 'bidirectional';
      case 'hierarchical': return 'smoothstep';
      case 'relationship': return 'smoothstep';
      case 'cross-relationship': return 'straight';
      default: return 'smoothstep';
    }
  }

  private getEdgeStyle(edgeType?: string) {
    const baseStyle = {
      strokeWidth: 2
    };

    switch (edgeType) {
      case 'hierarchical':
        return {
          ...baseStyle,
          stroke: '#9CA3AF',
          strokeDasharray: '5,5'
        };
      case 'relationship':
        return {
          ...baseStyle,
          stroke: '#10B981'
        };
      case 'cross-relationship':
        return {
          ...baseStyle,
          stroke: '#F59E0B'
        };
      default:
        return {
          ...baseStyle,
          stroke: '#6B7280'
        };
    }
  }

  private getEdgeMarker(edgeType?: string) {
    const color = this.getEdgeStyle(edgeType).stroke;
    return {
      type: 'arrowclosed' as const,
      color: color
    };
  }
}