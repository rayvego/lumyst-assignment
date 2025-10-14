// In app/components/ui/react-flow-nodes.tsx

import { Handle, Position, type NodeProps } from "@xyflow/react";
import type {
    C1CategoryNodeData,
    C2SubcategoryNodeData,
    GraphNodeData,
    C1CategoryNode as C1CategoryNodeType,
    C2SubcategoryNode as C2SubcategoryNodeType,
    GraphFlowNode,
} from "../core/types";

// C1 Category Node Component
export function C1CategoryNode({
    data,
    selected,
}: NodeProps<C1CategoryNodeType>) {
    return (
        <div
            // ✨ Professional Colors: Changed from teal/red to a consistent cool blue (sky)
            className={`bg-gradient-to-br from-sky-500 to-sky-700 border-2 border-sky-400 rounded-lg p-3 shadow-lg hover:shadow-xl transition-all cursor-pointer min-w-[240px] w-auto ${
                selected ? "ring-2 ring-offset-2 ring-sky-300" : ""
            }`}
        >
            <Handle
                type="target"
                position={Position.Top}
                className="!w-3 !h-3 !bg-sky-300"
            />
            <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-sky-300 rounded-full flex-shrink-0" />
                <div className="flex-1 min-w-0">
                    <h3
                        className="font-bold text-white text-md truncate"
                        title={data.c1Category}
                    >
                        {data.c1Category}
                    </h3>
                    <p className="text-sky-200 text-xs">{data.nodesInCategory} nodes</p>
                </div>
            </div>
            <Handle
                type="source"
                position={Position.Bottom}
                className="!w-3 !h-3 !bg-sky-300"
            />
        </div>
    );
}

// C2 Subcategory Node Component
export function C2SubcategoryNode({
    data,
    selected,
}: NodeProps<C2SubcategoryNodeType>) {
    return (
        <div
            // ✨ Attractive Colors: Changed from light-indigo/green to a consistent deep indigo
            className={`bg-gradient-to-br from-indigo-500 to-indigo-700 border-2 border-indigo-400 rounded-lg p-3 shadow-lg hover:shadow-xl transition-all cursor-pointer min-w-[240px] w-auto ${
                selected ? "ring-2 ring-offset-2 ring-indigo-300" : ""
            }`}
        >
            <Handle
                type="target"
                position={Position.Top}
                className="!w-3 !h-3 !bg-indigo-300"
            />
            <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-indigo-300 rounded-full flex-shrink-0" />
                <div className="flex-1 min-w-0">
                    <h4
                        className="font-semibold text-white text-sm truncate"
                        title={data.c2Name}
                    >
                        {data.c2Name}
                    </h4>
                    <p className="text-indigo-200 text-xs">{data.nodeCount} nodes</p>
                </div>
            </div>
            <Handle
                type="source"
                position={Position.Bottom}
                className="!w-3 !h-3 !bg-indigo-300"
            />
        </div>
    );
}

// Graph Node Component (This component's colors are already varied and professional)
export function GraphNode({ data, selected }: NodeProps<GraphFlowNode>) {
    const getNodeColors = (nodeType: string) => {
        switch (nodeType) {
            case "class":
            case "interface":
                return { from: "#7c3aed", to: "#5b21b6", border: "#a78bfa", handle: "#ddd6fe", text: "#e9d5ff" };
            case "method":
            case "function":
            case "constructor":
                return { from: "#f59e0b", to: "#d97706", border: "#fbbf24", handle: "#fde68a", text: "#fde68a" };
            default:
                return { from: "#6b7280", to: "#4b5563", border: "#9ca3af", handle: "#d1d5db", text: "#d1d5db" };
        }
    };
    const colors = getNodeColors(data.type);

    return (
        <div
            className={`border-2 rounded-lg p-3 shadow-lg hover:shadow-xl transition-all cursor-pointer min-w-[220px] ${
                selected ? `ring-2 ring-offset-2 ring-white/50` : ""
            }`}
            style={{
                background: `linear-gradient(to bottom right, ${colors.from}, ${colors.to})`,
                borderColor: colors.border,
            }}
        >
            <Handle
                type="target"
                position={Position.Top}
                className="!w-3 !h-3"
                style={{ backgroundColor: colors.handle }}
            />
            <div className="flex items-center gap-2">
                <div
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ backgroundColor: colors.handle }}
                />
                <div className="flex-1 min-w-0">
                    <h4
                        className="font-semibold text-white text-sm line-clamp-2"
                        title={data.label}
                    >
                        {data.label}
                    </h4>
                    <p className="text-xs" style={{ color: colors.text }}>
                        {data.syntaxType || data.type}
                    </p>
                    {data.filePath && (
                        <p
                            className="text-xs truncate"
                            style={{ color: colors.text }}
                            title={data.filePath}
                        >
                            {data.filePath.split("/").pop()}
                        </p>
                    )}
                </div>
            </div>
            <Handle
                type="source"
                position={Position.Bottom}
                className="!w-3 !h-3"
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