# Lumyst Assignment - Graph Visualization with Bidirectional Edges

## Overview
This project implements a sophisticated graph visualization system using React Flow, featuring improved bidirectional edge rendering with clean, non-overlapping labels and professional visual design.

## Key Features

### 🔗 Bidirectional Edge Visualization
- **Custom Edge Component**: Implemented a specialized `BidirectionalEdge` component for handling bidirectional relationships
- **Curved Edge Paths**: Uses quadratic Bézier curves instead of straight lines or smoothstep for better visual appeal
- **Non-overlapping Labels**: Labels are positioned with perpendicular offsets to prevent overlap
- **Dynamic Alignment**: Labels stay aligned when nodes are moved due to relative positioning
- **Enhanced Separation**: 30px distance between bidirectional edges with improved curve intensity

### 🎨 Professional Visual Design
- **Gradient Backgrounds**: Beautiful gradient styling for both C1 and C2 nodes
- **Enhanced Shadows**: Box shadows for depth and modern appearance
- **Rounded Corners**: Increased border radius for softer, modern look
- **Improved Typography**: Better font weights, sizes, and readability
- **Professional Color Scheme**: Clean, organized color palette

### 🌳 Hierarchical Tree Layout
- **Separate Tree Areas**: Three distinct, well-organized tree areas for each C1 category
- **Grid Organization**: C2 nodes arranged in logical grids within each tree
- **Clean Spacing**: Proper margins and padding (1000px between categories)
- **Visual Hierarchy**: Clear distinction between different node types

## Technical Implementation

### Architecture
```
├── components/
│   ├── bidirectional-edge.tsx    # Custom bidirectional edge component
│   └── react-flow-nodes.tsx      # Node type definitions
├── core/
│   ├── graph-format.service.ts   # Layout and positioning logic
│   ├── react-flow.service.ts     # Edge detection and styling
│   └── types/
│       └── index.ts              # Type definitions
└── app/
    └── page.tsx                  # Main ReactFlow integration
```

### Key Strategies Used

#### 1. Bidirectional Edge Detection
```typescript
private detectBidirectionalEdges(edges: GraphEdge[]): Map<string, GraphEdge[]> {
  const edgeMap = new Map<string, GraphEdge[]>();
  
  edges.forEach(edge => {
    const key = [edge.source, edge.target].sort().join('|');
    if (edgeMap.has(key)) {
      edgeMap.get(key)!.push(edge);
    } else {
      edgeMap.set(key, [edge]);
    }
  });
  
  // Return only bidirectional pairs
  const bidirectionalMap = new Map<string, GraphEdge[]>();
  edgeMap.forEach((edgeList, key) => {
    if (edgeList.length > 1) {
      bidirectionalMap.set(key, edgeList);
    }
  });
  
  return bidirectionalMap;
}
```

#### 2. Curved Path Generation
```typescript
// Calculate perpendicular offset for edge separation
const perpX = -dy / length;
const perpY = dx / length;

// Apply offset based on edge index
const offset = isFirstEdge ? offsetDistance / 2 : -offsetDistance / 2;
const offsetX = perpX * offset;
const offsetY = perpY * offset;

// Create curved path using quadratic Bézier curves
const curvedPath = `M ${sourceX + offsetX} ${sourceY + offsetY} Q ${controlX} ${controlY} ${targetX + offsetX} ${targetY + offsetY}`;
```

#### 3. Label Positioning Strategy
```typescript
// Calculate label position with offset for better visibility
const labelOffsetX = offsetX + perpX * (isFirstEdge ? 8 : -8);
const labelOffsetY = offsetY + perpY * (isFirstEdge ? 8 : -8);
```

#### 4. Hierarchical Layout System
```typescript
// Layout strategy: Create clean, organized tree areas
const c1Spacing = 1000; // Horizontal spacing between C1 categories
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

// Position C2 nodes in a clean grid layout within each C1 area
const nodesPerRow = Math.ceil(Math.sqrt(c2NodesForThisC1.length));
```

### Edge Styling Enhancements

#### Visual Improvements
- **Stroke Width**: Increased to 3px for relationship edges
- **Opacity**: Enhanced to 0.9 for better visibility
- **Line Caps**: Added `strokeLinecap: 'round'` for smoother edges
- **Dash Patterns**: Improved dash patterns for containment edges

#### Label Styling
```typescript
labelStyle: { 
  fill: '#374151', 
  fontWeight: '600',
  background: 'rgba(255, 255, 255, 0.95)',
  padding: '6px 12px',
  borderRadius: '8px',
  border: '1px solid rgba(0, 0, 0, 0.1)',
  fontSize: '12px',
  boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
}
```

## Constraints Satisfied

✅ **Curved Edges**: All edges use curved paths (quadratic Bézier curves) instead of straight lines  
✅ **Non-overlapping Labels**: Bidirectional edge labels are positioned with perpendicular offsets  
✅ **Dynamic Alignment**: Labels stay aligned when nodes are moved due to relative positioning  
✅ **Visible Labels**: Labels have enhanced background styling and proper positioning  

## Data Structure

The visualization handles three main data types:
- **C1 Categories**: Main functional areas (red-bordered nodes)
- **C2 Subcategories**: Specific components within categories (green-bordered nodes)  
- **Relationships**: Both within-category and cross-category relationships

### Edge Types
1. **Contains**: C1 to C2 relationships (dashed gray lines)
2. **C2 Relationships**: Within-category relationships (green lines)
3. **Cross C1-C2**: Between-category relationships (orange lines)
4. **Bidirectional**: Special curved edges with separated labels

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) to view the visualization

## Key Benefits

- **Professional Appearance**: Modern, clean design with gradients and shadows
- **Clear Organization**: Well-separated tree areas with logical node positioning
- **Enhanced Readability**: Non-overlapping labels with improved typography
- **Responsive Design**: Labels and edges adapt when nodes are moved
- **Scalable Architecture**: Modular design supporting different edge types and layouts

## Future Enhancements

- Interactive node filtering
- Edge weight visualization
- Animation support for dynamic updates
- Export functionality for high-resolution images
- Custom node templates for different data types

---

*This implementation demonstrates advanced React Flow customization with focus on bidirectional edge handling, professional visual design, and hierarchical layout management.*
