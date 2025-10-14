"use client";

import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react";

export default function BilateralEdge(props: EdgeProps) {
  const {
    id,
    sourceX, sourceY, targetX, targetY,
    sourcePosition, targetPosition,
    style, label, data,
  } = props;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition,
  });

  const isBelow = data?.labelSide === "below";
  const yShift = isBelow ? 12 : -12; 

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={style} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, -50%)`,
            left: labelX,
            top: labelY,
            pointerEvents: "none",
            fontWeight: 500,
            fontSize: 12,
            opacity: 0.7,
            zIndex: 2,
          }}
        >
          ⇄
        </div>
      </EdgeLabelRenderer>

      <EdgeLabelRenderer>
        <div
          style={{
            position: "absolute",
            transform: `translate(-50%, calc(-50% + ${yShift}px))`,
            left: labelX,
            top: labelY,
            pointerEvents: "all",
          }}
        >
          <span
            style={{
              background: "white",
              border: "1px solid #e5e7eb",
              borderRadius: 6,
              padding: "4px 6px",
              fontSize: 12,
              fontWeight: 500,
              boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
              whiteSpace: "nowrap",
            }}
            title={String(label ?? "")}
          >
            {label}
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
