import {
	BaseEdge,
	EdgeLabelRenderer,
	EdgeProps,
	getBezierPath,
} from "@xyflow/react";
import { FC } from "react";

// The data passed to this custom edge should contain the labels for both directions
type BidirectionalEdgeData = {
	label1: string; // Label for the forward edge (source -> target)
	label2: string; // Label for the backward edge (target -> source)
};

const BidirectionalCurvedEdge: FC<EdgeProps<BidirectionalEdgeData>> = ({
	id,
	sourceX,
	sourceY,
	targetX,
	targetY,
	sourcePosition,
	targetPosition,
	data,
	markerEnd,
}) => {
	// Path for the first edge (forward)
	const [edgePath1, labelX1, labelY1] = getBezierPath({
		sourceX,
		sourceY,
		sourcePosition,
		targetX,
		targetY,
		targetPosition,
		curvature: 0.3, // Positive curvature
	});

	// Path for the second edge (backward) - by swapping source and target
	const [edgePath2, labelX2, labelY2] = getBezierPath({
		sourceX: targetX,
		sourceY: targetY,
		sourcePosition: targetPosition,
		targetX: sourceX,
		targetY: sourceY,
		targetPosition: sourcePosition,
		curvature: 0.3, // Same positive curvature creates the opposite arc
	});

	return (
		<>
			{/* Render the first edge path */}
			<BaseEdge id={`${id}-forward`} path={edgePath1} markerEnd={markerEnd} />
			<EdgeLabelRenderer>
				<div
					style={{
						position: "absolute",
						transform: `translate(-50%, -50%) translate(${labelX1}px,${labelY1}px)`,
						background: "#eef2ff",
						padding: "2px 6px",
						borderRadius: "4px",
						border: "1px solid #c7d2fe",
						fontSize: 11,
						fontWeight: 600,
						pointerEvents: "all",
					}}
					className="nodrag nopan"
				>
					{data?.label1}
				</div>
			</EdgeLabelRenderer>

			{/* Render the second edge path */}
			<BaseEdge id={`${id}-backward`} path={edgePath2} markerEnd={markerEnd} />
			<EdgeLabelRenderer>
				<div
					style={{
						position: "absolute",
						transform: `translate(-50%, -50%) translate(${labelX2}px,${labelY2}px)`,
						background: "#f0fdf4",
						padding: "2px 6px",
						borderRadius: "4px",
						border: "1px solid #bbf7d0",
						fontSize: 11,
						fontWeight: 600,
						pointerEvents: "all",
					}}
					className="nodrag nopan"
				>
					{data?.label2}
				</div>
			</EdgeLabelRenderer>
		</>
	);
};

export default BidirectionalCurvedEdge;