// core/zoom-level.service.ts

export class ZoomLevelService {
  private zoomLevels = {
    overview: { min: 0.1, max: 0.3 },
    category: { min: 0.3, max: 0.7 },
    detailed: { min: 0.7, max: 2.0 }
  };

  getVisibleElements(zoom: number, nodes: any[], edges: any[]) {
    if (zoom <= this.zoomLevels.overview.max) {
      return this.getOverviewLevel(nodes, edges);
    } else if (zoom <= this.zoomLevels.category.max) {
      return this.getCategoryLevel(nodes, edges);
    } else {
      return this.getDetailedLevel(nodes, edges);
    }
  }

  private getOverviewLevel(nodes: any[], edges: any[]) {
    // Show only C1 categories and major relationships
    const visibleNodes = nodes.filter(node => 
      node.type === 'c1CategoryNode' || 
      (node.data.categoryData && node.data.categoryData.c1Category)
    );
    
    const visibleEdges = edges.filter(edge => 
      edge.type === 'c2-relationship' || 
      edge.id.startsWith('cross_c1_c2_rel')
    );

    return { nodes: visibleNodes, edges: visibleEdges };
  }

  private getCategoryLevel(nodes: any[], edges: any[]) {
    // Show C1, C2 categories and their relationships
    const visibleNodes = nodes.filter(node => 
      node.type === 'c1CategoryNode' || 
      node.type === 'c2SubcategoryNode' ||
      (node.data.categoryData && (node.data.categoryData.c1Category || node.data.categoryData.c2Name))
    );
    
    const visibleEdges = edges.filter(edge => 
      edge.type !== 'default' && 
      !edge.id.includes('to-node-')
    );

    return { nodes: visibleNodes, edges: visibleEdges };
  }

  private getDetailedLevel(nodes: any[], edges: any[]) {
    // Show all nodes and edges
    return { nodes, edges };
  }
}