import { BaseEdge, EdgeLabelRenderer, getBezierPath } from "@xyflow/react";

export default function BidirectionalEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  data,
}: any) {
  const offset = data?.isReverse ? 40 : -40;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    curvature: 0.25,
  });

  const labelYOffset = data?.isReverse ? 15 : -15;

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={{ stroke: "#333", strokeWidth: 2 }} />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY + labelYOffset}px)`,
              background: "white",
              padding: "2px 6px",
              borderRadius: "6px",
              fontSize: 12,
              border: "1px solid #ddd",
              pointerEvents: "all",
            }}
            className="nodrag nopan"
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
