// scripts/validate-layout.js
// Simple validator that reads pre-generated JSON data from data/analysis.json or data/analysis-with-code.json
// and validates hierarchy ordering (C1 above C2 above nodes) and simple bbox overlaps.
const fs = require('fs');
const path = require('path');

function readData() {
  const candidates = [
    path.join(__dirname, '..', 'data', 'analysis-with-code.json'),
    path.join(__dirname, '..', 'data', 'analysis.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  }
  throw new Error('No data file found in data/analysis-with-code.json or data/analysis.json');
}

function bbox(x, y, w, h) {
  return { left: x, right: x + w, top: y, bottom: y + h };
}
function overlap(a, b) {
  return !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
}

function main() {
  const data = readData();
  // The data format may vary; we try to detect structures commonly used by the app's data converter
  // data likely contains arrays: c1Output, c2Subcategories, graphNodes
  const c1 = data.c1Output || data.c1 || data.categories || [];
  const c2 = data.c2Subcategories || data.c2 || [];
  const nodes = data.graphNodes || data.nodes || [];

  console.log('Loaded counts -> c1:', c1.length, 'c2:', c2.length, 'nodes:', nodes.length);

  // The JSON probably does not include positions. We can only validate membership / structure here.
  // If positions are present, validate ordering and overlaps. Otherwise report structure success.
  const hasPositions = c1.some((x) => x.position) || c2.some((x) => x.position) || nodes.some((x) => x.position);

  if (!hasPositions) {
    console.log('No positions present in JSON data. Validator will check membership and counts only.');
    // Basic sanity: each C2 should list nodeIds and reference a c1CategoryId
    let missing = 0;
    for (const c of c2) {
      if (!c.c1CategoryId && !c.c1) missing++;
      if (!c.nodeIds || c.nodeIds.length === 0) missing++;
    }
    if (missing > 0) {
      console.warn('Possible data completeness issues detected (missing c1 refs or nodeIds):', missing);
      process.exitCode = 2;
      return;
    }
    console.log('Basic data structure looks OK. To validate layout positions, run the app and use the visual checks or run the TS validator with ts-node.');
    return;
  }

  // Build maps
  const c1Map = new Map(c1.map((x) => [x.id, x]));
  const c2Map = new Map(c2.map((x) => [x.id, x]));

  let passed = true;

  // 1) Hierarchy: each C2 should be below its C1
  let hierarchyIssues = 0;
  for (const item of c2) {
    const parentId = item.c1CategoryId || item.c1;
    if (parentId) {
      const p = c1Map.get(parentId);
      if (p && item.position && p.position) {
        if (!(item.position.y > p.position.y)) hierarchyIssues++;
      }
    }
  }
  if (hierarchyIssues) {
    console.warn('Hierarchy issues detected (C2 not below C1):', hierarchyIssues);
    passed = false;
  } else {
    console.log('Hierarchy ordering OK');
  }

  // 2) Overlaps inside C2 groups
  const c2ToBoxes = new Map();
  for (const n of nodes) {
    const parent = n.c2Id || n.parentC2 || n.c2 || null;
    if (parent && n.position) {
      const box = bbox(n.position.x, n.position.y, 220, 64);
      if (!c2ToBoxes.has(parent)) c2ToBoxes.set(parent, []);
      c2ToBoxes.get(parent).push({ id: n.id, box });
    }
  }

  let overlapCount = 0;
  for (const [k, items] of c2ToBoxes.entries()) {
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        if (overlap(items[i].box, items[j].box)) overlapCount++;
      }
    }
  }
  if (overlapCount > 0) {
    console.warn('Overlapping nodes detected:', overlapCount);
    passed = false;
  } else {
    console.log('No overlaps detected within C2 groups');
  }

  console.log('Validator result:', passed ? 'PASS' : 'FAIL');
  if (!passed) process.exitCode = 2;
}

try {
  main();
} catch (err) {
  console.error(err);
  process.exit(1);
}
