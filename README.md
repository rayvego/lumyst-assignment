# Lumyst Assignment: Graph Arrangement Algorithm

A hierarchical arrangement algorithm for large codebase graphs (~20k LOC) designed to improve readability and reduce visual congestion.

## Overview

This project provides a sophisticated graph layout system that:
- Uses Eclipse Layout Kernel (ELK) with custom hierarchical logic
- Optimizes node spacing and edge routing for large codebases
- Supports multiple layout algorithms (layered, force-directed, tree, radial)
- Includes both programmatic API and CLI interface
- Features a React-based interactive visualization

## Features

### Core Algorithm (`lib/arrangeGraph.ts`)
- **Hierarchical Layout**: Properly handles nested structures (packages → modules → classes → functions)
- **Smart Spacing**: Custom spacing algorithms based on node types and relationships
- **Edge Optimization**: Reduces edge crossings and implements proper edge routing
- **Configurable**: Multiple algorithm options with fine-tuned parameters

### CLI Tool (`lib/cli.ts`)
- Process graph data from JSON files
- Multiple output formats
- Configurable layout parameters

### Interactive Viewer (Next.js App)
- React Flow-based visualization
- Real-time layout switching
- Pan, zoom, and selection capabilities
- Responsive design with Tailwind CSS

## Installation

```bash
npm install
```

## Usage

### CLI Interface

```bash
# Basic usage
npm run arrange -- -i sample-codebase-graph.json -o arranged.json

# With custom algorithm and spacing
npm run arrange -- -i graph.json --algorithm layered --spacing 80

# Optimized for codebase graphs
npm run arrange -- -i codebase.json --codebase
```

### Programmatic API

```typescript
import { arrangeGraph, arrangeCodebaseGraph } from './lib/arrangeGraph';

// Basic arrangement
const arranged = await arrangeGraph(nodes, edges, {
  algorithm: 'layered',
  direction: 'DOWN',
  spacing: {
    nodeNode: 60,
    edgeNode: 25,
    componentComponent: 100
  }
});

// Optimized for codebases
const codebaseArranged = await arrangeCodebaseGraph(nodes, edges);
```

### Interactive Viewer

```bash
npm run dev
```

Open http://localhost:3000 to view the interactive graph visualization.

## Input Format

The algorithm expects JSON data with hierarchical node structure:

```json
{
  "nodes": [
    {
      "id": "pkg-core",
      "label": "core",
      "type": "package",
      "children": [
        {
          "id": "mod-utils",
          "label": "utils.ts",
          "type": "module",
          "children": [...]
        }
      ]
    }
  ],
  "edges": [
    {
      "id": "edge-1",
      "source": "node1",
      "target": "node2",
      "type": "imports"
    }
  ]
}
```

### Node Types
- `package`: Top-level containers
- `module`: File-level containers  
- `class`: Class definitions
- `function`: Function definitions
- `file`: Generic file nodes

### Edge Types
- `imports`: Import/dependency relationships
- `calls`: Function call relationships
- `extends`: Class inheritance
- `implements`: Interface implementation

## Algorithms

### Layered (Recommended for Codebases)
- Hierarchical top-down layout
- Minimal edge crossings
- Clear dependency flow
- Best for understanding code structure

### Force-Directed
- Natural node clustering
- Good for exploring relationships
- Can become chaotic with large graphs

### Tree (Multi-Root)
- Clean hierarchical structure
- Good for pure tree structures
- Limited edge crossing handling

### Radial
- Circular layout with central focus
- Good for hub-and-spoke patterns
- Can be overwhelming with many nodes

## Architecture

```
lumyst-assignment/
├── lib/                    # Core algorithm library
│   ├── arrangeGraph.ts    # Main arrangement logic
│   └── cli.ts             # Command-line interface
├── app/                   # Next.js viewer application
├── components/            # React components
├── sample-codebase-graph.json  # Example data
└── README.md
```

## Development

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Run CLI tool
npm run arrange -- --help
```

## Performance Considerations

- Tested with graphs up to 20,000 nodes
- ELK.js handles layout computation efficiently
- Hierarchical structure reduces visual complexity
- Custom spacing prevents node overlap
- Edge routing minimizes visual clutter

## Deliverables

✅ **Function/Service**: Core `arrangeGraph()` function with multiple algorithm options  
✅ **Visualization**: Interactive React-based viewer with pan/zoom capabilities  
✅ **CLI Tool**: Command-line interface for batch processing  
✅ **Sample Data**: Example codebase graph for testing  
✅ **Documentation**: Comprehensive usage guide and API reference

## Future Improvements

- WebAssembly integration for faster layout computation
- Custom layout algorithms for specific codebase patterns
- Real-time collaborative graph editing
- Export to various formats (SVG, PNG, PDF)
- Integration with static analysis tools
