import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";

export default function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  data,
  style,
}: EdgeProps) {
  const isBidirectional = data?.isBidirectional;

  const isReversed = id.split("-")[0] > id.split("-")[1];

  const offset = isBidirectional ? (isReversed ? 30 : -30) : 0;

  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    offset: offset,
  });

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} />

      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            background: "#f8f8f8",
            padding: "2px 8px",
            borderRadius: "6px",
            fontSize: 12,
            fontWeight: 500,
            pointerEvents: "all",
            border: "1px solid #e0e0e0",
          }}
          className="nodrag nopan"
        >
          {label}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
