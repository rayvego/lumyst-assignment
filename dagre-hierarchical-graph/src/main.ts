import { arrangeGraph } from './algorithm/dagre-arrangement';
import { Node, Edge } from './types';

const nodes: Node[] = [
    { id: '1', label: 'Node 1' },
    { id: '2', label: 'Node 2' },
    { id: '3', label: 'Node 3' },
];

const edges: Edge[] = [
    { source: '1', target: '2' },
    { source: '1', target: '3' },
];

const arrangedGraph = arrangeGraph(nodes, edges);

// Here you can add code to render the arranged graph using your preferred method
console.log(arrangedGraph);