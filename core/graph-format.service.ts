import dagre from 'dagre';
import type { GraphNode, GraphEdge, C1Output, C2Subcategory, C2Relationship, CrossC1C2Relationship } from './types';

export class GraphFormatService {
	/* CHANGES START */
    
	layoutCategoriesWithNodes(
		graphNodes: GraphNode[],
		graphEdges: GraphEdge[],
		c1Outputs: C1Output[],
		c2Subcategories: C2Subcategory[],
		c2Relationships: C2Relationship[],
		crossC1C2Relationships: CrossC1C2Relationship[]
	) {
		const c2NameToIdMap = new Map<string, string>();
		c2Subcategories.forEach(c2 => c2NameToIdMap.set(c2.c2Name, c2.id));

		const containsEdges: GraphEdge[] = [
			...c2Subcategories.map(c2 => ({
				id: `c1-${c2.c1CategoryId}-to-c2-${c2.id}`,
				source: c2.c1CategoryId,
				target: c2.id,
				label: 'contains',
			})),
			...c2Subcategories.flatMap(c2 => c2.nodeIds.map(nodeId => ({
				id: `c2-${c2.id}-to-node-${nodeId}`,
				source: c2.id,
				target: nodeId,
				label: 'contains',
			})))
		];

		// Build list of all edges (graph relationships + local contains + c2 relationships)
		const c2RelEdges: GraphEdge[] = c2Relationships.map(rel => {
			const sid = c2NameToIdMap.get(rel.fromC2);
			const tid = c2NameToIdMap.get(rel.toC2);
			if (!sid || !tid) return null;
			return { id: rel.id, source: sid, target: tid, label: rel.label } as GraphEdge;
		}).filter((e): e is GraphEdge => e !== null);

		const crossEdges: GraphEdge[] = crossC1C2Relationships.map(rel => {
			const sid = c2NameToIdMap.get(rel.fromC2);
			const tid = c2NameToIdMap.get(rel.toC2);
			if (!sid || !tid) return null;
			return { id: rel.id, source: sid, target: tid, label: rel.label } as GraphEdge;
		}).filter((e): e is GraphEdge => e !== null);

		const allEdges: GraphEdge[] = [
			...graphEdges,
			...containsEdges,
			...c2RelEdges,
			...crossEdges,
		];

		// 1) Layout C1 categories using dagre so categories are well spaced.
		const c1Graph = new dagre.graphlib.Graph();
		c1Graph.setDefaultEdgeLabel(() => ({}));
		// horizontal layout for categories
		c1Graph.setGraph({ rankdir: 'LR', nodesep: 250, ranksep: 220 });

		c1Outputs.forEach(c1 => {
			// size tuned for category headers
			c1Graph.setNode(c1.id, { width: 220, height: 80 });
		});

		// Optionally create edges between c1s if crossEdges connect their children
		// create a simple connectivity edge if any C2 in c1 connects to C2 in another c1
		const c1Connectivity = new Map<string, Set<string>>();
		crossEdges.forEach(e => {
			const fromC2 = c2Subcategories.find(c => c.id === e.source);
			const toC2 = c2Subcategories.find(c => c.id === e.target);
			if (!fromC2 || !toC2) return;
			if (fromC2.c1CategoryId !== toC2.c1CategoryId) {
				const a = fromC2.c1CategoryId;
				const b = toC2.c1CategoryId;
				if (!c1Connectivity.has(a)) c1Connectivity.set(a, new Set());
				c1Connectivity.get(a)!.add(b);
			}
		});

		c1Connectivity.forEach((targets, source) => {
			targets.forEach(t => c1Graph.setEdge(String(source), String(t)));
		});

		dagre.layout(c1Graph);

		const c1Positions = new Map<string, { x: number; y: number; width: number; height: number }>();
		c1Outputs.forEach(c1 => {
			const n = c1Graph.node(c1.id);
			c1Positions.set(c1.id, { x: n.x - n.width / 2, y: n.y - n.height / 2, width: n.width, height: n.height });
		});

		// 2) For each C1 category, layout its C2s and member nodes locally
		const positionedGraphNodes: GraphNode[] = [];
		const positionedC1Nodes: C1Output[] = [];
		const positionedC2Nodes: C2Subcategory[] = [];

		// index nodes by id for quick lookup
		const nodeById = new Map(graphNodes.map(n => [n.id, n] as const));

		for (const c1 of c1Outputs) {
			// collect c2s for this c1
			const localC2s = c2Subcategories.filter(c2 => c2.c1CategoryId === c1.id);
			// collect graph nodes that belong to these C2s
			const localNodeIds = new Set(localC2s.flatMap(c => c.nodeIds));
			const localNodes = graphNodes.filter(n => localNodeIds.has(n.id));

			// build a dagre graph for this cluster
			const localG = new dagre.graphlib.Graph();
			localG.setDefaultEdgeLabel(() => ({}));
			// vertical stacking inside cluster
			localG.setGraph({ rankdir: 'TB', nodesep: 80, ranksep: 70 });

			// Add C2 nodes first (give them space)
			localC2s.forEach(c2 => localG.setNode(c2.id, { width: 180, height: 64 }));

			// Add member nodes
			localNodes.forEach(n => localG.setNode(n.id, { width: 140, height: 48 }));

			// connect C2 -> nodes
			localC2s.forEach(c2 => {
				c2.nodeIds.forEach(nid => {
					if (localNodeIds.has(nid)) {
						localG.setEdge(c2.id, nid);
					}
				});
			});

			// include local C2 relationships
			c2RelEdges.forEach(e => {
				// only include if both in this cluster
				if (localC2s.find(c => c.id === e.source) && localC2s.find(c => c.id === e.target)) {
					localG.setEdge(e.source, e.target);
				}
			});

			// run layout for cluster
			dagre.layout(localG);


			// Determine cluster bounding box and collect local placements
			let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
			const localPlacements: { id: string; width: number; height: number; left: number; top: number; isC2: boolean }[] = [];
			localG.nodes().forEach((nid: any) => {
				const n = localG.node(nid);
				const left = n.x - n.width / 2;
				const top = n.y - n.height / 2;
				localPlacements.push({ id: nid, width: n.width, height: n.height, left, top, isC2: !!localC2s.find(c => c.id === nid) });
				minX = Math.min(minX, left);
				minY = Math.min(minY, top);
				maxX = Math.max(maxX, left + n.width);
				maxY = Math.max(maxY, top + n.height);
			});

			const clusterWidth = (isFinite(minX) && isFinite(maxX)) ? (maxX - minX) : 0;
			const clusterHeight = (isFinite(minY) && isFinite(maxY)) ? (maxY - minY) : 0;

			// Simple collision resolver for this local cluster (quadratic but per-cluster)
			const resolveLocalCollisions = (items: typeof localPlacements, padding = 8, maxIter = 120) => {
				// convert to centers for easier math
				const pts = items.map(it => ({
					id: it.id,
					w: it.width,
					h: it.height,
					x: it.left + it.width / 2,
					y: it.top + it.height / 2,
				}));

				for (let iter = 0; iter < maxIter; iter++) {
					let moved = false;
					for (let i = 0; i < pts.length; i++) {
						for (let j = i + 1; j < pts.length; j++) {
							const a = pts[i];
							const b = pts[j];
							const dx = b.x - a.x;
							const dy = b.y - a.y;
							const overlapX = (a.w / 2 + b.w / 2 + padding) - Math.abs(dx);
							const overlapY = (a.h / 2 + b.h / 2 + padding) - Math.abs(dy);
							if (overlapX > 0 && overlapY > 0) {
								// choose axis with larger penetration to separate
								if (overlapX < overlapY) {
									const shift = overlapX / 2 + 0.5;
									const sign = dx === 0 ? (Math.random() > 0.5 ? 1 : -1) : dx > 0 ? 1 : -1;
									a.x -= sign * shift;
									b.x += sign * shift;
								} else {
									const shift = overlapY / 2 + 0.5;
									const sign = dy === 0 ? (Math.random() > 0.5 ? 1 : -1) : dy > 0 ? 1 : -1;
									a.y -= sign * shift;
									b.y += sign * shift;
								}
								moved = true;
							}
						}
					}
					if (!moved) break;
				}

				// write back centers to items as left/top
				pts.forEach(p => {
					const it = items.find(x => x.id === p.id)!;
					it.left = p.x - it.width / 2;
					it.top = p.y - it.height / 2;
				});
			};

			// run collision resolver on local placements
			if (localPlacements.length > 1) resolveLocalCollisions(localPlacements, 10, 180);

			// Position cluster under the corresponding C1 node
			const c1Pos = c1Positions.get(c1.id) || { x: 0, y: 0, width: 220, height: 80 };
			// increase vertical gap based on cluster height
			const clusterOffsetX = c1Pos.x + (c1Pos.width / 2) - clusterWidth / 2;
			const clusterOffsetY = c1Pos.y + c1Pos.height + Math.max(80, clusterHeight * 0.6);

			// apply positions (after collision resolution)
			localPlacements.forEach(it => {
				const absX = clusterOffsetX + (it.left - minX);
				const absY = clusterOffsetY + (it.top - minY);

				// if this is a C2
				const c2 = localC2s.find(c => c.id === it.id);
				if (c2) {
					positionedC2Nodes.push({ ...c2, position: { x: absX, y: absY } });
					return;
				}

				// else it's a graph node
				const gnode = nodeById.get(it.id);
				if (gnode) {
					positionedGraphNodes.push({ ...gnode, position: { x: absX, y: absY } });
				}
			});

			// position the c1 header node at c1Pos
			positionedC1Nodes.push({ ...c1, position: { x: c1Pos.x, y: c1Pos.y } });
		}

		return {
			graphNodes: positionedGraphNodes,
			c1Nodes: positionedC1Nodes,
			c2Nodes: positionedC2Nodes,
			edges: allEdges,
		};
	}
}
