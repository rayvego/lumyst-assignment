// In app/core/types.ts

import type { Node } from '@xyflow/react';

// These are the missing type definitions.
// Based on their usage, they seem to be the raw data types
// before being converted into React Flow nodes.

export interface GraphNode {
    id: string;
    label: string;
    type: string;
}

export interface GraphEdge {
    id: string;
    source: string;
    target: string;
    label?: string;
}

export interface C1Output {
    id: string;
    label: string;
    c1Category: string;
    nodesInCategory: number;
}

export interface C2Subcategory {
    id: string;
    c1CategoryId: string;
    label: string;
    c2Name: string;
    description: string;
    nodeCount: number;
    nodeIds: string[]; // ✨ ADD THIS LINE
    purpose?: string;
}

export interface C2Relationship {
    id: string;
    fromC2: string;
    toC2: string;
    label: string;
    c1CategoryId?: string; // Added to match data-converter
}

export interface CrossC1C2Relationship {
    id: string;
    fromC1: string;
    fromC2: string;
    toC1: string;
    toC2: string;
    label: string;
}

// 2. Data shape for C2 Subcategory Nodes (Flattened)
export interface C2SubcategoryNodeData {
    [key: string]: unknown; // ✨ Add index signature
    label: string;
    c2Name: string;
    nodeCount: number;
    description: string;
}

// 3. Data shape for standard Graph Nodes
export interface GraphNodeData {
    [key: string]: unknown; // ✨ Add index signature
    label: string;
    type: string;
    syntaxType?: string;
    filePath?: string;
    isAbstract?: boolean;
    isOverride?: boolean;
}

// 1. Data shape for C1 Category Nodes (Flattened)
export interface C1CategoryNodeData {
    [key: string]: unknown; // ✨ Add index signature
    label: string;
    c1Category: string;
    nodesInCategory: number;
}

// 4. React Flow Node types
export type C1CategoryNode = Node<C1CategoryNodeData, 'c1CategoryNode'>;
export type C2SubcategoryNode = Node<C2SubcategoryNodeData, 'c2SubcategoryNode'>;
export type GraphFlowNode = Node<GraphNodeData, 'graphNode'>;