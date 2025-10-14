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
  const yShift = isBelow ? 14 : -14;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const strokeColor = (style as any)?.stroke ?? "#374151";

  const angleDeg =
    (Math.atan2(targetY - sourceY, targetX - sourceX) * 180) / Math.PI;

  return (
    <>
      <BaseEdge id={id} path={edgePath} style={{ ...style, strokeWidth: 2 }} />

      <EdgeLabelRenderer>
        <div
        style={{
            position: "absolute",
            left: labelX,
            top: labelY,
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
            zIndex: 2,
        }}
        >
        <span
            style={{
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "white",
            borderRadius: 8,
            padding: "0px 0px",
            boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
            }}
        >
            <svg
            width="11"
            height="11"
            viewBox="0 0 12 12"
            style={{ transform: `rotate(${angleDeg}deg)`}}
            >
            <path
                d="M1 6 H8"
                stroke={strokeColor}
                strokeWidth="1.8"
                strokeLinecap="round"
            />
            <path
                d="M6 3 L9 6 L6 9"
                fill="none"
                stroke={strokeColor}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            </svg>
            <svg
            width="11"
            height="11"
            viewBox="0 0 12 12"
            style={{ transform: `rotate(${angleDeg + 180}deg)`}}
            >
            <path
                d="M1 6 H8"
                stroke={strokeColor}
                strokeWidth="1.8"
                strokeLinecap="round"
            />
            <path
                d="M6 3 L9 6 L6 9"
                fill="none"
                stroke={strokeColor}
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            </svg>
        </span>
        </div>

        {/* offset label above/below */}
        <div
          style={{
            position: "absolute",
            left: labelX,
            top: labelY,
            transform: `translate(-50%, calc(-50% + ${yShift}px))`,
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
