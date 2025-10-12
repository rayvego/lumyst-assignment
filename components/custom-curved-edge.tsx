import React, { memo } from "react";
import type { EdgeProps } from "@xyflow/react";


function getControlPointsForCurve(x1: number, y1: number, x2: number, y2: number) {
  // A stable cubic bezier control point heuristic (keeps curve look similar to typical graph layout)
  const dx = x2 - x1;
  const dy = y2 - y1;
  const cx1 = x1 + dx * 0.25 - dy * 0.12;
  const cy1 = y1 + dy * 0.25 + dx * 0.12;
  const cx2 = x1 + dx * 0.75 - dy * 0.12;
  const cy2 = y1 + dy * 0.75 + dx * 0.12;
  return { cx1, cy1, cx2, cy2 };
}

function cubicPoint(t: number, p0: number[], p1: number[], p2: number[], p3: number[]) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  const x =
    p0[0] * (mt2 * mt) +
    3 * p1[0] * (mt2 * t) +
    3 * p2[0] * (mt * t2) +
    p3[0] * (t * t2);
  const y =
    p0[1] * (mt2 * mt) +
    3 * p1[1] * (mt2 * t) +
    3 * p2[1] * (mt * t2) +
    p3[1] * (t * t2);
  return [x, y];
}

export const CustomCurvedEdge = memo(function CustomCurvedEdge(props: EdgeProps) {
  const { id, sourceX, sourceY, targetX, targetY, label, data, style: incomingStyle } = props;

  // If this edge is a marked duplicate of a bidirectional pair, don't render it.
  if (data?.hiddenDuplicate) return null;

  if (sourceX == null || sourceY == null || targetX == null || targetY == null) return null;

  const { cx1, cy1, cx2, cy2 } = getControlPointsForCurve(sourceX, sourceY, targetX, targetY);
  const d = `M ${sourceX},${sourceY} C ${cx1},${cy1} ${cx2},${cy2} ${targetX},${targetY}`;

  // midpoint on the cubic curve at t=0.5 (keeps label placement same as original)
  const p0 = [sourceX, sourceY];
  const p1 = [cx1, cy1];
  const p2 = [cx2, cy2];
  const p3 = [targetX, targetY];
  const mid = cubicPoint(0.5, p0, p1, p2, p3);
  const midX = mid[0];
  const midY = mid[1];

  // respect incoming style
  const stroke = (incomingStyle && (incomingStyle as any).stroke) || "#374151";
  const strokeDasharray = (incomingStyle && (incomingStyle as any).strokeDasharray) || undefined;
  const strokeWidth = (incomingStyle && (incomingStyle as any).strokeWidth) || 1;

  return (
    <g data-edge-id={id}>
      <path
        d={d}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeDasharray={strokeDasharray}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {label && (
        <g transform={`translate(${midX}, ${midY})`} style={{ pointerEvents: "none" }}>
          <rect
            x={-8}
            y={-12}
            rx={6}
            ry={6}
            width={Math.max(24, String(label).length * 6) + 16}
            height={18}
            fill="#ffffff"
            stroke="#e5e7eb"
            strokeWidth={0.6}
          />
          <text
            x={(Math.max(24, String(label).length * 6) + 16) / 2 - 8}
            y={-1}
            textAnchor="middle"
            alignmentBaseline="middle"
            style={{ fontSize: 12, fill: "#111827", fontWeight: 500, userSelect: "none" }}
          >
            {label}
          </text>
        </g>
      )}
    </g>
  );
});
