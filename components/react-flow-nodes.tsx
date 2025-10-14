// components/react-flow-nodes.tsx
"use client";

import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";

interface BaseNodeProps {
  data: {
    label: string;
    type?: string;
    syntaxType?: string;
    filePath?: string;
    isAbstract?: boolean;
    isOverride?: boolean;
    categoryData?: {
      c1Category?: string;
      c2Name?: string;
      nodesInCategory?: number;
      nodeCount?: number;
      categoryDescription?: string;
      description?: string;
    };
  };
  selected?: boolean;
}

interface CategoryNodeProps extends BaseNodeProps {
  data: BaseNodeProps["data"] & {
    categoryData?: {
      c1Category?: string;
      c2Name?: string;
      nodesInCategory?: number;
      nodeCount?: number;
      categoryDescription?: string;
      description?: string;
    };
  };
}

// C1 Category Node Component
export function C1CategoryNode({ data, selected }: CategoryNodeProps) {
  return (
    <div
      className={`
        bg-gradient-to-br from-purple-600 to-purple-800 
        border-3 border-purple-400 
        rounded-xl p-4 
        shadow-xl hover:shadow-2xl 
        transition-all duration-200 
        cursor-pointer 
        min-w-[200px] max-w-[240px] w-[220px] 
        overflow-hidden
        backdrop-blur-sm
        ${selected ? "ring-3 ring-purple-300 ring-opacity-50 scale-105" : "hover:scale-102"}
      `}
    >
      <Handle type="target" position={Position.Top} className="w-3 h-3 bg-purple-300 border-2 border-white" />

      <div className="flex items-center gap-3">
        <div className="w-3 h-3 bg-purple-300 rounded-full flex-shrink-0 border border-white" />
        <div className="flex-1 min-w-0">
          <h3
            className="font-bold text-white text-sm line-clamp-2 leading-tight"
            title={data.categoryData?.c1Category || data.label}
          >
            {data.categoryData?.c1Category || data.label}
          </h3>
          <p className="text-purple-200 text-xs mt-1 font-medium">
            {data.categoryData?.nodesInCategory || 0} elements
          </p>
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-purple-300 border-2 border-white" />
    </div>
  );
}

// C2 Subcategory Node Component
export function C2SubcategoryNode({ data, selected }: CategoryNodeProps) {
  return (
    <div
      className={`
        bg-gradient-to-br from-pink-600 to-pink-800 
        border-2 border-pink-400 
        rounded-lg p-3 
        shadow-lg hover:shadow-xl 
        transition-all duration-200 
        cursor-pointer 
        min-w-[170px] max-w-[210px] w-[190px] 
        overflow-hidden
        backdrop-blur-sm
        ${selected ? "ring-2 ring-pink-300 ring-opacity-50 scale-105" : "hover:scale-102"}
      `}
    >
      <Handle type="target" position={Position.Top} className="w-3 h-3 bg-pink-300 border-2 border-white" />

      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-pink-300 rounded-full flex-shrink-0 border border-white" />
        <div className="flex-1 min-w-0">
          <h4
            className="font-semibold text-white text-sm line-clamp-2 leading-tight"
            title={data.categoryData?.c2Name || data.label}
          >
            {data.categoryData?.c2Name || data.label}
          </h4>
          <p className="text-pink-200 text-xs mt-1">
            {data.categoryData?.nodeCount || 0} nodes
          </p>
        </div>
      </div>

      <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-pink-300 border-2 border-white" />
    </div>
  );
}

// Graph Node Component (for individual code elements)
export function GraphNode({ data, selected }: BaseNodeProps) {
  // Get colors based on node type
  const getNodeColors = (nodeType?: string) => {
    switch (nodeType) {
      case "class":
        return {
      from: "#7c3aed",
      to: "#5b21b6",
      border: "#a78bfa",
      handle: "#ddd6fe",
      text: "#e9d5ff",
    };
      case "interface":
        return {
      from: "#059669",
      to: "#047857",
      border: "#34d399",
      handle: "#a7f3d0",
      text: "#a7f3d0",
    };
      case "method":
      case "function":
      case "constructor":
        return {
      from: "#f59e0b",
      to: "#d97706",
      border: "#fbbf24",
      handle: "#fde68a",
      text: "#fde68a",
    };
      case "variable":
      case "property":
        return {
      from: "#ef4444",
      to: "#dc2626",
      border: "#f87171",
      handle: "#fecaca",
      text: "#fecaca",
    };
      case "file":
        return {
      from: "#0ea5e9",
      to: "#0284c7",
      border: "#38bdf8",
      handle: "#bae6fd",
      text: "#bae6fd",
    };
      case "folder":
        return {
      from: "#8b5cf6",
      to: "#7c3aed",
      border: "#a78bfa",
      handle: "#ddd6fe",
      text: "#ddd6fe",
    };
      default:
        return {
      from: "#6b7280",
      to: "#4b5563",
      border: "#9ca3af",
      handle: "#d1d5db",
      text: "#d1d5db",
    };
    }
  };

  const colors = getNodeColors(data.type);

  return (
    <div
      className={`
        border-2 rounded-lg p-3 
        shadow-lg hover:shadow-xl 
        transition-all duration-200 
        cursor-pointer 
        min-w-[150px] max-w-[190px] w-[170px] 
        overflow-hidden
        backdrop-blur-sm
        ${selected ? "ring-2 ring-opacity-50 scale-105" : "hover:scale-102"}
      `}
      style={{
        background: `linear-gradient(to bottom right, ${colors.from}, ${colors.to})`,
        borderColor: colors.border,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 border-2 border-white"
        style={{ backgroundColor: colors.handle }}
      />

      <div className="flex items-center gap-2">
        <div
          className="w-2 h-2 rounded-full flex-shrink-0 border border-white"
          style={{ backgroundColor: colors.handle }}
        />
        <div className="flex-1 min-w-0">
          <h4 
            className="font-semibold text-white text-sm line-clamp-2 leading-tight" 
            title={data.label}
          >
            {data.label}
          </h4>
          <p className="text-xs font-medium mt-1" style={{ color: colors.text }}>
            {data.syntaxType || data.type}
          </p>
          {data.filePath && (
            <p 
              className="text-xs truncate mt-1" 
              style={{ color: colors.text }} 
              title={data.filePath}
            >
              📁 {data.filePath.split("/").pop()}
            </p>
          )}
          <div className="flex gap-1 mt-1">
            {data.isAbstract && (
              <span className="text-xs font-bold px-1 rounded" style={{ color: colors.text, background: 'rgba(255,255,255,0.2)' }}>
                Abstract
              </span>
            )}
            {data.isOverride && (
              <span className="text-xs font-bold px-1 rounded" style={{ color: colors.text, background: 'rgba(255,255,255,0.2)' }}>
                Override
              </span>
            )}
          </div>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 border-2 border-white"
        style={{ backgroundColor: colors.handle }}
      />
    </div>
  );
}

// Node type definitions for React Flow
export const nodeTypes = {
  c1CategoryNode: C1CategoryNode,
  c2SubcategoryNode: C2SubcategoryNode,
  graphNode: GraphNode,
};