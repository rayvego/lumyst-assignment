import { BaseEdge, EdgeLabelRenderer, EdgeProps, getBezierPath } from "@xyflow/react";
import { useMemo } from "react";

export function CustomEdge({
	id,
	sourceX,
	sourceY,
	targetX,
	targetY,
	sourcePosition,
	targetPosition,
	label,
	style = {},
	markerEnd,
	data,
}: EdgeProps) {
	// Check if this is a bidirectional edge (indicated by data.isBidirectional)
	const isBidirectional = data?.isBidirectional || false;
	const edgeIndex = data?.edgeIndex || 0;

	// Calculate offset for bidirectional edges to prevent overlap
	const offset = useMemo(() => {
		if (!isBidirectional) return 0;
		
		// For bidirectional edges, offset them based on their index
		// First edge (index 0) goes slightly right/down, second (index 1) goes slightly left/up
		return edgeIndex === 0 ? 40 : -40;
	}, [isBidirectional, edgeIndex]);

	// Calculate the edge path
	const edgePath = useMemo(() => {
		// For bidirectional edges, create custom curved path with offset
		if (isBidirectional && offset !== 0) {
			// Calculate midpoint
			const midX = (sourceX + targetX) / 2;
			const midY = (sourceY + targetY) / 2;

			// Calculate perpendicular offset direction
			const dx = targetX - sourceX;
			const dy = targetY - sourceY;
			const length = Math.sqrt(dx * dx + dy * dy);
			
			if (length === 0) {
				return `M ${sourceX},${sourceY} L ${targetX},${targetY}`;
			}

			// Perpendicular vector (normalized)
			const perpX = -dy / length;
			const perpY = dx / length;

			// Apply offset to create curve
			const controlX = midX + perpX * offset;
			const controlY = midY + perpY * offset;

			return `M ${sourceX},${sourceY} Q ${controlX},${controlY} ${targetX},${targetY}`;
		}

		// For non-bidirectional edges, use standard Bezier path
		const [path] = getBezierPath({
			sourceX,
			sourceY,
			targetX,
			targetY,
			sourcePosition,
			targetPosition,
		});
		
		return path;
	}, [sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, offset, isBidirectional]);

	// Calculate label position using the same method as "contains"
	// This places labels directly on the edge path at its midpoint
	const [labelX, labelY] = useMemo(() => {
		if (isBidirectional && offset !== 0) {
			// For bidirectional edges, calculate the point on the quadratic Bezier curve at t=0.5
			const midX = (sourceX + targetX) / 2;
			const midY = (sourceY + targetY) / 2;

			const dx = targetX - sourceX;
			const dy = targetY - sourceY;
			const length = Math.sqrt(dx * dx + dy * dy);
			
			if (length === 0) {
				return [midX, midY];
			}

			const perpX = -dy / length;
			const perpY = dx / length;

			const controlX = midX + perpX * offset;
			const controlY = midY + perpY * offset;

			// Calculate the point on the quadratic Bezier curve at t=0.5
			const t = 0.5;
			const curvePointX = (1 - t) * (1 - t) * sourceX + 2 * (1 - t) * t * controlX + t * t * targetX;
			const curvePointY = (1 - t) * (1 - t) * sourceY + 2 * (1 - t) * t * controlY + t * t * targetY;
			
			// For bidirectional edges, stack labels vertically (one above, one below the intersection)
			// First label goes above (+Y offset), second goes below (-Y offset)
			const verticalOffset = 16;
			const labelPosY = curvePointY + (edgeIndex === 0 ? -verticalOffset : verticalOffset);
			
			return [curvePointX, labelPosY];
		}

		// For non-bidirectional edges, use getBezierPath to get the label center
		// This centers the label ON the edge path (like "contains" does)
		const [, centerX, centerY] = getBezierPath({
			sourceX,
			sourceY,
			targetX,
			targetY,
			sourcePosition,
			targetPosition,
		});
		
		return [centerX, centerY];
	}, [sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, offset, isBidirectional, edgeIndex]);

	return (
		<>
			<BaseEdge id={id} path={edgePath} style={style} markerEnd={markerEnd} />
			{label && (
				<EdgeLabelRenderer>
					<div
						style={{
							position: "absolute",
							transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
							pointerEvents: "all",
							fontSize: "10px",
							fontWeight: 500,
							zIndex: 1000,
							whiteSpace: "nowrap",
							maxWidth: "180px",
							overflow: "visible",
							backgroundColor: "white",
							padding: "2px 6px",
							borderRadius: "4px",
							border: "1px solid rgb(156, 163, 175)",
							boxShadow: "0 1px 2px rgba(0, 0, 0, 0.05)",
							display: "flex",
							alignItems: "center",
							gap: "4px",
						}}
						className="nodrag nopan"
					>
						{/* Arrow pointing toward the edge it's connected to */}
						{isBidirectional && (
							<span
								style={{
									fontSize: "8px",
									display: "inline-block",
									// Top label points down (toward its edge above), bottom label points up (toward its edge below)
									transform: edgeIndex === 0 ? "rotate(0deg)" : "rotate(180deg)",
									flexShrink: 0,
									color: "#059669",
									fontWeight: "bold",
								}}
								title={edgeIndex === 0 ? "Points to upper edge" : "Points to lower edge"}
							>
								▼
							</span>
						)}
						{label}
					</div>
				</EdgeLabelRenderer>
			)}
		</>
	);
}
