import { Handle, Position } from "@xyflow/react";
import type { C1Output, C2Subcategory } from "../core/types";

interface BaseNodeProps {
	data: {
		label: string;
		type?: string;
		syntaxType?: string;
		filePath?: string;
	};
	selected?: boolean;
}

interface CategoryNodeProps extends BaseNodeProps {
	data: {
		label: string;
		categoryData: C1Output | C2Subcategory;
	};
}

// C1 Category Node Component
export function C1CategoryNode({ data, selected }: CategoryNodeProps) {
	const category = data.categoryData as C1Output;
	return (
		<div
			className={`bg-red-50 border-2 border-red-200 rounded-lg p-4 shadow-md w-full h-full flex flex-col justify-center items-center ${
				selected ? "ring-2 ring-red-400" : ""
			}`}
		>
			<h3 className="font-bold text-red-800 text-lg text-center">{category.c1Category}</h3>
			<p className="text-red-600 text-sm">{category.nodesInCategory} nodes</p>
		</div>
	);
}

// C2 Subcategory Node Component
export function C2SubcategoryNode({ data, selected }: CategoryNodeProps) {
	const subcategory = data.categoryData as C2Subcategory;
	return (
		<div
			className={`bg-green-50 border-2 border-green-200 rounded-lg p-3 shadow-md w-full h-full flex flex-col justify-center items-center ${
				selected ? "ring-2 ring-green-400" : ""
			}`}
		>
			<h4 className="font-semibold text-green-800 text-base text-center">{subcategory.c2Name}</h4>
			<p className="text-green-600 text-xs">{subcategory.nodeCount} nodes</p>
		</div>
	);
}

// Graph Node Component (for individual code elements)
export function CustomGraphNode({ data, selected }: BaseNodeProps) {
	// Get colors based on node type - matching formatService.ts
	const getNodeColors = (nodeType?: string) => {
		switch (nodeType?.toLowerCase()) {
			case "class":
			case "interface":
				return {
					bg: "#faf5ff", // purple-50
					border: "#d8b4fe", // purple-300
					text: "#5b21b6", // purple-800
					handle: "#a855f7", // purple-500
				};
			case "method":
			case "function":
			case "constructor":
				return {
					bg: "#fefce8", // yellow-50
					border: "#fde047", // yellow-300
					text: "#854d0e", // yellow-800
					handle: "#eab308", // yellow-500
				};
			case "variable":
			case "property":
				return {
					bg: "#eff6ff", // blue-50
					border: "#93c5fd", // blue-300
					text: "#1e40af", // blue-800
					handle: "#3b82f6", // blue-500
				};
			case "file":
				return {
					bg: "#f0fdfa", // teal-50
					border: "#99f6e4", // teal-200
					text: "#134e4a", // teal-900
					handle: "#14b8a6", // teal-500
				};
			case "folder":
				return {
					bg: "#f0f9ff", // sky-50
					border: "#bae6fd", // sky-200
					text: "#0c4a6e", // sky-900
					handle: "#0ea5e9", // sky-500
				};
			default:
				return {
					bg: "#f9fafb", // gray-50
					border: "#d1d5db", // gray-300
					text: "#374151", // gray-700
					handle: "#6b7280", // gray-500
				};
		}
	};

	const colors = getNodeColors(data.type);

	return (
		<div
			className={`border-2 rounded-lg p-2 shadow-md hover:shadow-lg transition-all cursor-pointer w-full h-full flex flex-col justify-center ${selected ? "ring-2 ring-offset-2" : ""
			}`}
			style={{
				backgroundColor: colors.bg,
				borderColor: colors.border,
				'--tw-ring-color': colors.border,
			} as React.CSSProperties}
		>
			<Handle
				type="target"
				position={Position.Top}
				className="w-3 h-3"
				style={{ background: colors.handle }}
			/>

			<div className="flex items-center gap-2">
				<div
					className="w-2 h-2 rounded-full flex-shrink-0"
					style={{ background: colors.handle }}
				/>
				<div className="flex-1 min-w-0">
					<h4 className="font-semibold text-sm truncate" style={{ color: colors.text }} title={data.label}>
						{data.label}
					</h4>
					{data.type && (
						<p className="text-xs" style={{ color: colors.text }}>
							{data.type}
						</p>
					)}
					{data.filePath && (
						<p className="text-xs truncate" style={{ color: colors.text }} title={data.filePath}>
							{data.filePath.split("/").pop()}
						</p>
					)}
				</div>
			</div>

			<Handle
				type="source"
				position={Position.Bottom}
				className="w-3 h-3"
				style={{ background: colors.handle }}
			/>
		</div>
	);
}

// Node type definitions for React Flow
export const nodeTypes = {
	c1CategoryNode: C1CategoryNode,
	c2SubcategoryNode: C2SubcategoryNode,
	graphNode: CustomGraphNode,
};
