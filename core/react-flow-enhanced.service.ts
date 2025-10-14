// core/react-flow-enhanced.service.ts

import { AdvancedLayoutService } from './layout/advanced-layout.service';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship, ReactFlowNode, ReactFlowEdge } from './types';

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
    options?: { layoutStrategy?: 'radial' | 'hierarchical' | 'force-directed' | 'circular' | 'tree' }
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
        maxNodesPerLevel: 15
      }
    );

    // Convert graph nodes
    const reactFlowNodes: ReactFlowNode[] = layoutResult.graphNodes.map(node => ({
      id: node.id,
      position: node.position,
      data: {
        label: node.label,
        type: node.type,
        syntaxType: node.syntaxType,
        filePath: node.filePath,
        isAbstract: node.isAbstract,
        isOverride: node.isOverride
      },
      style: this.getGraphNodeStyle(node.type),
      type: 'graphNode'
    }));

    // Convert C1 nodes
    const c1ReactFlowNodes: ReactFlowNode[] = layoutResult.c1Nodes.map(node => ({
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
      type: 'c1CategoryNode'
    }));

    // Convert C2 nodes
    const c2ReactFlowNodes: ReactFlowNode[] = layoutResult.c2Nodes.map(node => ({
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
      type: 'c2SubcategoryNode'
    }));

    const allNodes = [...reactFlowNodes, ...c1ReactFlowNodes, ...c2ReactFlowNodes];

    // Convert edges
    const reactFlowEdges: ReactFlowEdge[] = layoutResult.edges.map(edge => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label,
      type: this.getEdgeType(edge.type),
      data: { label: edge.label },
      style: this.getEdgeStyle(edge.type),
      markerEnd: this.getEdgeMarker(edge.type),
      markerStart: edge.type === 'bidirectional' ? this.getEdgeMarker(edge.type) : undefined,
      curvature: edge.curvature,
    }));

    return {
      nodes: allNodes,
      edges: reactFlowEdges
    };
  }

  private getGraphNodeStyle(nodeType?: string) {
    const baseStyle = {
      borderRadius: '8px',
      color: 'white',
      fontSize: '11px',
      fontWeight: '500',
      width: '160px',
      height: '40px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: '2px solid',
      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
      transition: 'all 0.2s ease-in-out'
    };

    switch (nodeType) {
      case 'class':
        return {
          ...baseStyle,
          background: 'linear-gradient(135deg, #7C3AED, #5B21B6)',
          borderColor: '#A78BFA',
        };
      case 'interface':
        return {
          ...baseStyle,
          background: 'linear-gradient(135deg, #059669, #047857)',
          borderColor: '#34D399',
        };
      case 'method':
      case 'function':
        return {
          ...baseStyle,
          background: 'linear-gradient(135deg, #F59E0B, #D97706)',
          borderColor: '#FBBF24',
        };
      case 'property':
        return {
          ...baseStyle,
          background: 'linear-gradient(135deg, #EF4444, #DC2626)',
          borderColor: '#F87171',
        };
      case 'file':
        return {
          ...baseStyle,
          background: 'linear-gradient(135deg, #0EA5E9, #0284C7)',
          borderColor: '#38BDF8',
        };
      default:
        return {
          ...baseStyle,
          background: 'linear-gradient(135deg, #6B7280, #4B5563)',
          borderColor: '#9CA3AF',
        };
    }
  }

  private getC1NodeStyle() {
    return {
      background: 'linear-gradient(135deg, #8B5CF6, #7C3AED)',
      border: '3px solid #A78BFA',
      borderRadius: '12px',
      color: 'white',
      fontSize: '14px',
      fontWeight: '600',
      width: '220px',
      height: '65px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 10px 15px -3px rgba(139, 92, 246, 0.3), 0 4px 6px -2px rgba(139, 92, 246, 0.1)',
      transition: 'all 0.2s ease-in-out'
    };
  }

  private getC2NodeStyle() {
    return {
      background: 'linear-gradient(135deg, #EC4899, #DB2777)',
      border: '2px solid #F472B6',
      borderRadius: '10px',
      color: 'white',
      fontSize: '12px',
      fontWeight: '500',
      width: '180px',
      height: '50px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 6px 10px -2px rgba(236, 72, 153, 0.3), 0 2px 4px -1px rgba(236, 72, 153, 0.1)',
      transition: 'all 0.2s ease-in-out'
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
      strokeWidth: 2,
      transition: 'all 0.2s ease-in-out'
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
      color: color,
      width: 20,
      height: 20
    };
  }
}