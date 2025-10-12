export const formatNodeData = (node: any) => {
    // Format node data as needed
    return {
        id: node.id,
        label: node.label,
        // Add any other properties needed for the graph
    };
};

export const formatEdgeData = (edge: any) => {
    // Format edge data as needed
    return {
        source: edge.source,
        target: edge.target,
        // Add any other properties needed for the graph
    };
};

// Additional utility functions can be added here as needed