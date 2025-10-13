// scripts/validate-layout.ts
import { HierarchicalLayoutService } from '../core/hierarchical-layout.service';
import { convertDataToGraphNodesAndEdges } from '../core/data/data-converter';
import type { GraphNode, C1Output, C2Subcategory } from '../core/types';

function bbox(nodeX: number, nodeY: number, width: number, height: number) {
  return { left: nodeX, right: nodeX + width, top: nodeY, bottom: nodeY + height };
}

function overlap(a: ReturnType<typeof bbox>, b: ReturnType<typeof bbox>) {
  return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
}

async function main() {
  // get graph data (same as app)
  const {
    graphNodes,
    graphEdges,
    c1Output,
    c2Subcategories,
  } = convertDataToGraphNodesAndEdges();

  const svc = new HierarchicalLayoutService();
  const out = svc.arrangeGraph(graphNodes, graphEdges, c1Output, c2Subcategories, [], [], {
    // use conservative sizes to match service defaults
    c1Size: { width: 320, height: 90 },
    c2Size: { width: 260, height: 70 },
    nodeSize: { width: 220, height: 64 },
    spacing: { x: 80, y: 80 },
    progressiveThreshold: 80,
  });

  // Basic checks
  let passed = true;
  console.log('Counts -> nodes:', out.graphNodes.length, 'c1:', out.c1Nodes.length, 'c2:', out.c2Nodes.length);

  // 1) Hierarchy order check: every C2 should have y > parent C1.y
  const c1Map = new Map<string, C1Output>();
  out.c1Nodes.forEach((c) => c1Map.set(c.id, c as C1Output));
  let hierarchyIssues = 0;
  out.c2Nodes.forEach((c2) => {
    // find its c1 parent id (C2 has c1CategoryId)
    // if your types differ, adjust field name accordingly
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const parentId = (c2 as any).c1CategoryId;
    if (parentId) {
      const p = c1Map.get(parentId);
      if (p && (c2.position!.y <= p.position!.y)) {
        hierarchyIssues++;
      }
    }
  });

  if (hierarchyIssues) {
    console.warn('Hierarchy issues detected (C2 not below C1):', hierarchyIssues);
    passed = false;
  } else {
    console.log('Hierarchy ordering (C1 above C2) OK');
  }

  // 2) Overlap detection inside each C2 group
  // Build map C2 -> node bboxes
  const c2ToNodes = new Map<string, { id: string; box: ReturnType<typeof bbox> }[]>();
  out.graphNodes.forEach((n) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const containerId = (n as any).c2Id || (n as any).parentC2 || null;
    // if converter doesn't attach parent field, use membership list from c2Subcategories
    if (containerId) {
      const box = bbox(n.position!.x, n.position!.y, 220, 64);
      const arr = c2ToNodes.get(containerId) || [];
      arr.push({ id: n.id, box });
      c2ToNodes.set(containerId, arr);
    }
  });

  let overlapCount = 0;
  for (const [c2Id, items] of c2ToNodes.entries()) {
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        if (overlap(items[i].box, items[j].box)) {
          overlapCount++;
        }
      }
    }
  }

  if (overlapCount > 0) {
    console.warn('Overlapping nodes detected:', overlapCount);
    passed = false;
  } else {
    console.log('No overlaps detected within C2 groups (simple bbox test)');
  }

  console.log('Smoke test result:', passed ? 'PASS' : 'FAIL');
  if (!passed) process.exitCode = 2;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});