import type { GraphNode, GraphEdge, C1Output, C2Subcategory } from "./types";

export class ReactFlowService {
  convertDataToReactFlowDataTypes(
    graphNodes: GraphNode[],
    c1Nodes: C1Output[],
    c2Nodes: C2Subcategory[],
    edges: GraphEdge[]
  ) {
    const reactFlowNodes = [
      // Regular graph nodes
      ...graphNodes.map((node) => ({
        id: node.id,
        position: node.position || { x: 0, y: 0 },
        data: { label: node.label },
        type: "default",
        style: {
          background: "#dbeafe",
          border: "2px solid #3b82f6",
          color: "#1e40af",
          borderRadius: "6px",
        },
      })),
      // C1 category nodes
      ...c1Nodes.map((node) => ({
        id: node.id,
        position: node.position || { x: 0, y: 0 },
        data: { label: node.label },
        type: "default",
        style: {
          background: "#fef2f2",
          border: "3px solid #dc2626",
          color: "#991b1b",
          fontWeight: "bold",
          borderRadius: "6px",
        },
      })),
      // C2 subcategory nodes
      ...c2Nodes.map((node) => ({
        id: node.id,
        position: node.position || { x: 0, y: 0 },
        data: { label: node.label },
        type: "default",
        style: {
          background: "#f0fdf4",
          border: "2px solid #16a34a",
          color: "#166534",
          borderRadius: "6px",
        },
      })),
    ];

    // Precompute set of keys so we can deterministically decide which edge of a pair is visible.
    const keySet = new Set<string>();
    for (const e of edges) {
      keySet.add(`${e.source}::${e.target}`);
    }

    // We'll choose the lexicographically smaller key to be the visible edge for a bidirectional pair.
    const reactFlowEdges = edges.map((edge) => {
      const key = `${edge.source}::${edge.target}`;
      const reverseKey = `${edge.target}::${edge.source}`;
      const reverseExists = keySet.has(reverseKey);

      let hiddenDuplicate = false;
      let isBidirectional = false;

      if (reverseExists) {
        isBidirectional = true;
        if (key > reverseKey) {
          hiddenDuplicate = true;
        }
      }

      // base style preserved exactly as before
      const baseStyle =
        edge.label === "contains"
          ? { stroke: "#9ca3af", strokeDasharray: "5,5", strokeWidth: 1 }
          : edge.id.startsWith("c2_relationship")
          ? { stroke: "#059669", strokeWidth: 2 }
          : edge.id.startsWith("cross_c1_c2_rel")
          ? { stroke: "#d97706", strokeWidth: 2 }
          : { stroke: "#374151", strokeWidth: 1 };

      const finalStyle =
        isBidirectional && !hiddenDuplicate && edge.label !== "contains"
          ? {
              ...baseStyle,
              stroke: "#ef4444", // red for bidirectional representative
              strokeWidth: (baseStyle as any).strokeWidth ? (baseStyle as any).strokeWidth + 0 : 1,
            }
          : baseStyle;

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        type: "customCurved",
        data: {
          bidirectional: isBidirectional,
          hiddenDuplicate,
        },
        style: finalStyle,
        labelStyle: { fill: "#000", fontWeight: "500" },
      };
    });

    return {
      nodes: reactFlowNodes,
      edges: reactFlowEdges,
    };
  }
}
