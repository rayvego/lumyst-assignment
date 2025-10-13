#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import { arrangeGraph, arrangeCodebaseGraph, GraphNode, GraphEdge } from './arrangeGraph.js';

interface CLIOptions {
  input: string;
  output?: string;
  algorithm?: 'layered' | 'force' | 'mrtree' | 'radial' | 'disco';
  direction?: 'DOWN' | 'UP' | 'LEFT' | 'RIGHT';
  spacing?: number;
  codebase?: boolean;
  help?: boolean;
}

function parseArgs(): CLIOptions {
  const args = process.argv.slice(2);
  const options: CLIOptions = { input: '' };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    switch (arg) {
      case '-i':
      case '--input':
        options.input = args[++i];
        break;
      case '-o':
      case '--output':
        options.output = args[++i];
        break;
      case '-a':
      case '--algorithm':
        options.algorithm = args[++i] as any;
        break;
      case '-d':
      case '--direction':
        options.direction = args[++i] as any;
        break;
      case '-s':
      case '--spacing':
        options.spacing = parseInt(args[++i]);
        break;
      case '-c':
      case '--codebase':
        options.codebase = true;
        break;
      case '-h':
      case '--help':
        options.help = true;
        break;
    }
  }

  return options;
}

function printHelp() {
  console.log(`
Graph Arrangement CLI - Hierarchical layout for large codebase graphs

Usage: npm run arrange -- [options]

Options:
  -i, --input <file>      Input JSON file with graph data (required)
  -o, --output <file>     Output JSON file (default: arranged-graph.json)
  -a, --algorithm <type>  Layout algorithm: layered, force, mrtree, radial, disco (default: layered)
  -d, --direction <dir>   Layout direction: DOWN, UP, LEFT, RIGHT (default: DOWN)  
  -s, --spacing <num>     Base spacing between nodes (default: 50)
  -c, --codebase         Use optimized codebase settings
  -h, --help             Show this help

Input JSON Format:
{
  "nodes": [
    {
      "id": "node1",
      "label": "MyClass",
      "type": "class"
    }
  ],
  "edges": [
    {
      "id": "edge1", 
      "source": "node1",
      "target": "node2",
      "type": "calls"
    }
  ]
}

Examples:
  npm run arrange -- -i graph.json -o layout.json
  npm run arrange -- -i codebase.json --codebase --algorithm layered
  npm run arrange -- -i data.json -d LEFT -s 80
`);
}

async function main() {
  const options = parseArgs();

  if (options.help || !options.input) {
    printHelp();
    process.exit(options.help ? 0 : 1);
  }

  try {
    // Read input file
    const inputPath = resolve(options.input);
    const inputData = JSON.parse(readFileSync(inputPath, 'utf-8'));
    
    if (!inputData.nodes || !inputData.edges) {
      throw new Error('Input file must contain "nodes" and "edges" arrays');
    }

    const nodes: GraphNode[] = inputData.nodes;
    const edges: GraphEdge[] = inputData.edges;

    console.log(`📊 Arranging graph with ${nodes.length} nodes and ${edges.length} edges...`);

    // Arrange the graph
    const arranged = options.codebase 
      ? await arrangeCodebaseGraph(nodes, edges)
        : await arrangeGraph(nodes, edges, {
          algorithm: options.algorithm || 'layered',
          direction: options.direction || 'DOWN',
          ...(options.spacing && {
            spacing: {
              nodeNode: options.spacing,
              edgeNode: Math.floor(options.spacing * 0.4),
              edgeEdge: Math.floor(options.spacing * 0.2),
              componentComponent: Math.floor(options.spacing * 1.6),
            }
          }),
        });

    // Write output
    const outputPath = options.output || 'arranged-graph.json';
    writeFileSync(outputPath, JSON.stringify(arranged, null, 2));

    console.log(`✅ Successfully arranged graph!`);
    console.log(`   Algorithm: ${options.algorithm || 'layered'}`);
    console.log(`   Direction: ${options.direction || 'DOWN'}`);
    console.log(`   Bounds: ${arranged.bounds.width}x${arranged.bounds.height}`);
    console.log(`   Output: ${outputPath}`);

  } catch (error) {
    console.error(`❌ Error: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  }
}

// Run the CLI
main().catch(console.error);
