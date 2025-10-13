import {
  BaseEdge,
  EdgeLabelRenderer,
  EdgeProps,
  getBezierPath,
  useReactFlow,
} from "@xyflow/react";
import React from "react";

export default function LabelOffsetEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  data,
  markerEnd,
}: EdgeProps) {
  const { setEdges } = useReactFlow();

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const yOffset = typeof data?.labelOffset === 'number' ? data.labelOffset : 0;

  return (
    <>
      <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} />
      {label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY + yOffset}px)`,
              pointerEvents: "all", // ✨ FIX: This property makes the div clickable.
            }}
            className="nodrag nopan"
          >
            {/* The label is now a clickable button */}
            <button
              onClick={() => {
                // When clicked, this bolds the corresponding edge
                setEdges((es) =>
                  es.map((e) => {
                    if (e.id === id) {
                      return { ...e, style: { stroke: "#1e293b", strokeWidth: 3 }, animated: true };
                    }
                    // Reset other edges to their default style
                    return { ...e, style: { stroke: "#94a3b8", strokeWidth: 1.5 }, animated: false };
                  })
                );
              }}
              style={{
                background: "#f1f5f9",
                padding: "2px 8px",
                borderRadius: "4px",
                fontSize: 11,
                fontWeight: 500,
                color: "#1e293b",
                border: "1px solid #e2e8f0",
                cursor: "pointer",
              }}
            >
              {label}
            </button>
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}