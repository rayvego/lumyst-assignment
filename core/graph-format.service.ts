import dagre from 'dagre';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

export class GraphFormatService {
	layoutCategoriesWithNodes(
		graphNodes: GraphNode[],
		graphEdges: GraphEdge[],
		c1Outputs: C1Output[],
		c2Subcategories: C2Subcategory[],
		c2Relationships: C2Relationship[],
		crossC1C2Relationships: CrossC1C2Relationship[]
	) {
		// Create a mapping from C2 names to C2 IDs for relationships
		const c2NameToIdMap = new Map();
		c2Subcategories.forEach(c2 => {
			c2NameToIdMap.set(c2.c2Name, c2.id);
		});

		// Layout strategy: Create clean, organized tree areas
		const c1Spacing = 1000; // Horizontal spacing between C1 categories
		const c1Width = 900; // Width allocated to each C1 category
		const c1Height = 600; // Height allocated to each C1 category
		const c2VerticalSpacing = 150; // Vertical spacing between C2 nodes
		const c2HorizontalSpacing = 220; // Horizontal spacing between C2 nodes

		// Position C1 categories in a clean horizontal layout
		const positionedC1Nodes = c1Outputs.map((node, index) => ({
			...node,
			position: {
				x: 50 + (index * c1Spacing),
				y: 80,
			},
		}));

		// Group C2 subcategories by their C1 category
		const c2ByC1 = new Map();
		c2Subcategories.forEach(c2 => {
			if (!c2ByC1.has(c2.c1CategoryId)) {
				c2ByC1.set(c2.c1CategoryId, []);
			}
			c2ByC1.get(c2.c1CategoryId).push(c2);
		});

		// Position C2 nodes in a clean grid layout within each C1 area
		const positionedC2Nodes: C2Subcategory[] = [];
		c1Outputs.forEach((c1Node, c1Index) => {
			const c2NodesForThisC1 = c2ByC1.get(c1Node.id) || [];
			const baseX = 50 + (c1Index * c1Spacing);
			const baseY = 250;
			
			// Calculate grid layout
			const nodesPerRow = Math.ceil(Math.sqrt(c2NodesForThisC1.length));
			const actualWidth = Math.min(nodesPerRow, c2NodesForThisC1.length);
			
			// Position C2 nodes in a clean grid
			c2NodesForThisC1.forEach((c2Node: C2Subcategory, c2Index: number) => {
				const row = Math.floor(c2Index / nodesPerRow);
				const col = c2Index % nodesPerRow;
				const centerOffset = (nodesPerRow - actualWidth) * c2HorizontalSpacing / 2;
				
				positionedC2Nodes.push({
					...c2Node,
					position: {
						x: baseX + (col * c2HorizontalSpacing) + centerOffset,
						y: baseY + (row * c2VerticalSpacing),
					},
				});
			});
		});

		// Position regular graph nodes (if any) in a separate area
		const positionedGraphNodes = graphNodes.map((node, index) => ({
			...node,
			position: {
				x: (c1Outputs.length * c1Spacing) + (index * 300),
				y: 50,
			},
		}));

		// Build the edges array
		const allEdges: GraphEdge[] = [
			...graphEdges,
			// Edges from C1 to their C2 subcategories
			...c2Subcategories.map(c2 => ({
				id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
				source: c2.c1CategoryId,
				target: c2.id,
				label: 'contains'
			})),

			// C2 relationships (within same C1 category)
			...c2Relationships.map(rel => {
				const sourceId = c2NameToIdMap.get(rel.fromC2);
				const targetId = c2NameToIdMap.get(rel.toC2);
				if (!sourceId || !targetId) {
					return null;
				}
				
				// Only include relationships within the same C1 category
				const sourceC2 = c2Subcategories.find(c2 => c2.id === sourceId);
				const targetC2 = c2Subcategories.find(c2 => c2.id === targetId);
				
				if (sourceC2 && targetC2 && sourceC2.c1CategoryId === targetC2.c1CategoryId) {
					return {
						id: rel.id,
						source: sourceId,
						target: targetId,
						label: rel.label
					};
				}
				return null;
			}).filter((edge): edge is GraphEdge => edge !== null),

			// Cross C1-C2 relationships (between different C1 categories)
			...crossC1C2Relationships.map(rel => {
				const sourceId = c2NameToIdMap.get(rel.fromC2);
				const targetId = c2NameToIdMap.get(rel.toC2);
				if (!sourceId || !targetId) {
					return null;
				}
				
				// Only include cross-category relationships
				const sourceC2 = c2Subcategories.find(c2 => c2.id === sourceId);
				const targetC2 = c2Subcategories.find(c2 => c2.id === targetId);
				
				if (sourceC2 && targetC2 && sourceC2.c1CategoryId !== targetC2.c1CategoryId) {
					return {
						id: rel.id,
						source: sourceId,
						target: targetId,
						label: rel.label
					};
				}
				return null;
			}).filter((edge): edge is GraphEdge => edge !== null),
		];

		return {
			graphNodes: positionedGraphNodes,
			c1Nodes: positionedC1Nodes,
			c2Nodes: positionedC2Nodes,
			edges: allEdges,
		};
	}
}
