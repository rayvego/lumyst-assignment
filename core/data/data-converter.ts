import type {
	C1Output,
	C2Relationship,
	C2Subcategory,
	CrossC1C2Relationship,
	GraphEdge,
	GraphNode,
} from "../types";
import analysisDataWithCode from "./analysis-with-code.json";
import analysisData from "./analysis.json"; // Keep for categories

interface AnalysisNode {
	id: string;
	label: string;
	code: string | null;
	type: string;
}

interface AnalysisEdge {
	id: string;
	source: string;
	target: string;
	label: string | null;
}

export function convertDataToGraphNodesAndEdges(): {
	graphNodes: GraphNode[];
	graphEdges: GraphEdge[];
	c1Output: C1Output[];
	c2Subcategories: C2Subcategory[];
	c2Relationships: C2Relationship[];
	crossC1C2Relationships: CrossC1C2Relationship[];
} {
	// --- NEW APPROACH: Build a consistent graph from a single data source ---

	// 1. Get the nodes we want to display
	const nodesToDisplay: AnalysisNode[] = analysisDataWithCode.analysisData.graphNodes;
	const validNodeIds = new Set(nodesToDisplay.map(n => n.id));

	// 2. Create GraphNode objects
	const graphNodes: GraphNode[] = nodesToDisplay.map((node: AnalysisNode) => ({
		id: node.id,
		label: node.label,
		type: 'graphNode', // Add a specific type for React Flow
		syntaxType: node.type,
		filePath: node.id.split(':')[1],
	}));
	
	// 3. Filter edges to only include those connecting the nodes we are displaying
	const graphEdges: GraphEdge[] = (analysisData.analysisData.graphEdges || [])
	.filter(edge => validNodeIds.has(edge.source) && validNodeIds.has(edge.target))
	.map((edge: AnalysisEdge) => ({
		id: edge.id,
		source: edge.source,
		target: edge.target,
		label: edge.label ?? "",
	}));

	// 4. Remove the dummy hierarchy to create a flat graph.
	const c1Output: C1Output[] = [];
	const c2Subcategories: C2Subcategory[] = [];
	const c2Relationships: C2Relationship[] = [];
	const crossC1C2Relationships: CrossC1C2Relationship[] = [];

	return {
		graphNodes,
		graphEdges,
		c1Output,
		c2Subcategories,
		c2Relationships,
		crossC1C2Relationships,
	};
}
