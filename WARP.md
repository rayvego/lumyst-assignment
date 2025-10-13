# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is a hierarchical graph arrangement algorithm for large codebase graphs (~20k LOC) built with Next.js, TypeScript, and the Eclipse Layout Kernel (ELK). The project provides both a CLI tool and an interactive React-based visualization for arranging graph data.

## Common Commands

### Development
```bash
# Install dependencies
npm install

# Start development server (with Turbopack)
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### CLI Tool
```bash
# Basic graph arrangement
npx tsx lib/cli.ts -i sample-codebase-graph.json -o arranged.json

# Use optimized codebase settings
npx tsx lib/cli.ts -i graph.json --codebase

# Custom algorithm and spacing
npx tsx lib/cli.ts -i data.json --algorithm layered --spacing 80 --direction DOWN

# Show CLI help
npx tsx lib/cli.ts --help
```

### Code Quality
```bash
# Run ESLint
npm run lint

# ESLint uses Next.js config with TypeScript extensions
```

## Architecture

### Core Library (`lib/`)
- **`arrangeGraph.ts`**: Main arrangement algorithm using ELK (Eclipse Layout Kernel)
  - `arrangeGraph()`: Generic graph arrangement with customizable options
  - `arrangeCodebaseGraph()`: Optimized preset for codebase graphs
  - Supports 5 layout algorithms: layered, force, mrtree, radial, disco
  - Handles hierarchical node structures (packages → modules → classes → functions)

- **`cli.ts`**: Command-line interface for batch processing
  - Supports various input/output formats
  - Configurable spacing, algorithms, and directions
  - Optimized codebase mode with `--codebase` flag

### Next.js App (`app/`)
- **`page.tsx`**: Interactive graph visualization using React Flow
- **`layout.tsx`**: App layout with Tailwind CSS
- **`globals.css`**: Global styles including Tailwind base

### Core Services (`core/`)
- **`graph-format.service.ts`**: Graph formatting and layout logic
- **`react-flow.service.ts`**: Conversion between internal format and React Flow
- **`data/`**: Contains large analysis JSON files for testing
- **`types/index.ts`**: Core type definitions for nodes, edges, and categories

### Components (`components/`)
- **`react-flow-nodes.tsx`**: Custom node components for React Flow visualization
- **`ui/button.tsx`**: Shadcn/ui button component

## Key Concepts

### Graph Data Structure
- **Nodes**: Support hierarchical nesting (children property)
- **Node Types**: `package`, `module`, `class`, `function`, `file`
- **Edge Types**: `imports`, `calls`, `extends`, `implements`
- **Positioning**: ELK calculates x, y coordinates and dimensions

### Layout Algorithms
- **Layered** (recommended for codebases): Hierarchical top-down with minimal crossings
- **Force**: Natural clustering but can become chaotic with large graphs  
- **Tree**: Clean hierarchy for pure tree structures
- **Radial**: Circular layout with central focus

### File Organization
The project uses a hybrid structure combining:
- Next.js app directory structure (`app/`)
- Core business logic (`core/`)
- Standalone library (`lib/`) - can be used independently
- Reusable components (`components/`)

## Configuration Files
- **`tsconfig.json`**: TypeScript config with Next.js plugins and path mapping (`@/*`)
- **`eslint.config.mjs`**: ESM config extending Next.js and TypeScript rules
- **`components.json`**: Shadcn/ui configuration for component generation
- **`next.config.ts`**: Next.js configuration file
- **`postcss.config.mjs`**: PostCSS with Tailwind CSS processing

## Development Notes

### Working with Graph Data
- Use `sample-codebase-graph.json` for testing arrangements
- Large test datasets available in `core/data/` (analysis.json, analysis-with-code.json)
- The CLI tool supports processing any JSON file with `nodes` and `edges` arrays

### ELK Integration
- All layout computation happens via ELK.js (WebAssembly-based)
- Custom spacing algorithms prevent node overlap
- Hierarchical structures are preserved during layout
- Edge routing minimizes visual clutter

### React Flow Integration
- The viewer converts internal graph format to React Flow format
- Supports pan, zoom, and selection out of the box
- Custom node types defined in `react-flow-nodes.tsx`

### Performance Considerations
- Tested with graphs up to 20,000 nodes
- ELK handles large graphs efficiently through WebAssembly
- Hierarchical organization reduces visual complexity
- Use `--codebase` flag for optimized settings on large codebases

### Recent Fixes Applied
- Fixed CLI module import issues by adding ES module support
- Updated to use modern `tsx` runner instead of deprecated `ts-node/esm`
- Cleaned up duplicate lockfiles (removed pnpm-lock.yaml)
- Added proper TypeScript configuration for ES modules
- Verified core graph arrangement functionality works correctly
