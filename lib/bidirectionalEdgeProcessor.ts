interface Edge {
    id: string;
    source: string;
    target: string;
    label?: string;
    style?: any;
    labelStyle?: any;
    [key: string]: any;
  }
  
  interface ProcessedEdge extends Edge {
    type: string;
    data?: {
      label?: string;
      isBidirectional?: boolean;
      offsetDirection?: 'positive' | 'negative';
    };
  }
  
  /**
   * Detects and marks bidirectional edges in a React Flow graph
   * @param edges - Array of edges from your graph data
   * @returns Processed edges with bidirectional flags and offset directions
   */
  export function processBidirectionalEdges(edges: Edge[]): ProcessedEdge[] {
    // Create a map to track bidirectional pairs
    const bidirectionalPairs = new Set<string>();
  
    // First pass: identify all bidirectional pairs
    edges.forEach((edge) => {
      const reverseEdge = edges.find(
        (e) => e.source === edge.target && e.target === edge.source
      );
  
      if (reverseEdge) {
        // Create a consistent key for the pair (sorted)
        const pairKey = [edge.source, edge.target].sort().join('-');
        bidirectionalPairs.add(pairKey);
      }
    });
  
    // Second pass: process all edges
    const processedEdges: ProcessedEdge[] = edges.map((edge) => {
      const forwardKey = `${edge.source}-${edge.target}`;
      const reverseKey = `${edge.target}-${edge.source}`;
      const pairKey = [edge.source, edge.target].sort().join('-');
  
      // Check if this edge is part of a bidirectional pair
      const isBidirectional = bidirectionalPairs.has(pairKey);
  
      if (isBidirectional) {
        // Determine offset direction based on lexicographic order
        // This ensures consistent offsetting for both edges in the pair
        const offsetDirection = forwardKey < reverseKey ? 'positive' : 'negative';
  
        return {
          ...edge,
          type: 'custom',
          data: {
            label: edge.label,
            isBidirectional: true,
            offsetDirection,
          },
        };
      }
  
      // For non-bidirectional edges
      return {
        ...edge,
        type: 'custom',
        data: {
          label: edge.label,
          isBidirectional: false,
        },
      };
    });
  
    return processedEdges;
  }