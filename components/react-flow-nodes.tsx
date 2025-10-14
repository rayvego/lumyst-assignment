import { Handle, Position } from "@xyflow/react";
import type { ReactFlowNode } from "../core/types";
import { useState } from "react";

interface BaseNodeProps {
  data: ReactFlowNode["data"];
  selected?: boolean;
}

interface CategoryNodeProps extends BaseNodeProps {
  data: ReactFlowNode["data"] & {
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

export function C1CategoryNode({ data, selected }: CategoryNodeProps) {
  const [clicked, setClicked] = useState(false);

  return (
    <div
      onClick={() => setClicked(!clicked)}
      className={`bg-gradient-to-br from-purple-600 to-purple-800 border-2 rounded-lg p-3 shadow-md hover:shadow-xl transition-all cursor-pointer w-[220px] overflow-hidden ${
        clicked || selected
          ? "border-yellow-300 ring-2 ring-yellow-400"
          : "border-purple-400"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 bg-purple-300"
      />

      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-yellow-200 rounded-full flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <h3
            className="font-bold text-white text-sm truncate"
            title={data.categoryData?.c1Category || data.label}
          >
            {data.categoryData?.c1Category || data.label}
          </h3>
          <p className="text-yellow-200 text-xs mt-1 font-medium">
            {data.categoryData?.nodesInCategory || 0} nodes
          </p>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 bg-purple-300"
      />
    </div>
  );
}

export function C2SubcategoryNode({ data, selected }: CategoryNodeProps) {
  const [clicked, setClicked] = useState(false);

  return (
    <div
      onClick={() => setClicked(!clicked)}
      className={`bg-gradient-to-br from-indigo-600 to-indigo-800 border-2 rounded-lg p-3 shadow-md hover:shadow-xl transition-all cursor-pointer w-[220px] overflow-hidden ${
        clicked || selected
          ? "border-pink-300 ring-2 ring-pink-400"
          : "border-indigo-400"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3 bg-indigo-300"
      />

      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-pink-200 rounded-full flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <h4
            className="font-bold text-white text-sm truncate"
            title={data.categoryData?.c2Name || data.label}
          >
            {data.categoryData?.c2Name || data.label}
          </h4>
          <p className="text-pink-200 text-xs mt-1 font-medium">
            {data.categoryData?.nodeCount || 0} nodes
          </p>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3 bg-indigo-300"
      />
    </div>
  );
}

export function GraphNode({ data, selected }: BaseNodeProps) {
  const [clicked, setClicked] = useState(false);

  const getNodeColors = (nodeType: string) => {
    switch (nodeType) {
      case "class":
      case "interface":
        return {
          from: "#7c3aed",
          to: "#5b21b6",
          border: "#a78bfa",
          handle: "#ddd6fe",
          text: "#fff",
        };
      case "method":
      case "function":
        return {
          from: "#f59e0b",
          to: "#d97706",
          border: "#fbbf24",
          handle: "#fde68a",
          text: "#fff",
        };
      case "variable":
        return {
          from: "#ef4444",
          to: "#dc2626",
          border: "#f87171",
          handle: "#fecaca",
          text: "#fff",
        };
      case "file":
        return {
          from: "#10b981",
          to: "#059669",
          border: "#34d399",
          handle: "#a7f3d0",
          text: "#fff",
        };
      case "folder":
        return {
          from: "#0ea5e9",
          to: "#0284c7",
          border: "#38bdf8",
          handle: "#bae6fd",
          text: "#fff",
        };
      default:
        return {
          from: "#6b7280",
          to: "#4b5563",
          border: "#9ca3af",
          handle: "#d1d5db",
          text: "#fff",
        };
    }
  };

  const colors = getNodeColors(data.type ?? "default");

  return (
    <div
      onClick={() => setClicked(!clicked)}
      className={`border-2 rounded-lg p-3 shadow-md hover:shadow-xl transition-all cursor-pointer w-[220px] overflow-hidden ${
        clicked || selected ? "border-yellow-400 ring-2 ring-yellow-400" : ""
      }`}
      style={{
        background: `linear-gradient(to bottom right, ${colors.from}, ${colors.to})`,
        borderColor: colors.border,
      }}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="w-3 h-3"
        style={{ backgroundColor: colors.handle }}
      />

      <div className="flex flex-col gap-1">
        <h4
          className="font-bold text-white text-sm truncate"
          title={data.label}
        >
          {data.label}
        </h4>
        <p className="text-xs" style={{ color: colors.text }}>
          {data.syntaxType || data.type}
        </p>
      </div>

      <Handle
        type="source"
        position={Position.Bottom}
        className="w-3 h-3"
        style={{ backgroundColor: colors.handle }}
      />
    </div>
  );
}

export const nodeTypes = {
  c1CategoryNode: C1CategoryNode,
  c2SubcategoryNode: C2SubcategoryNode,
  graphNode: GraphNode,
};
