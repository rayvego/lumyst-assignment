import React from "react";
import type { EdgeProps } from "@xyflow/react";

/* CHANGES START */

function cubicAt(t: number, p0: number, p1: number, p2: number, p3: number) {
  const mt = 1 - t;
  return (
    mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3
  );
}

function cubicDerivativeAt(t: number, p0: number, p1: number, p2: number, p3: number) {
  const mt = 1 - t;
  return (
    3 * mt * mt * (p1 - p0) + 6 * mt * t * (p2 - p1) + 3 * t * t * (p3 - p2)
  );
}

export default function CurvedBidirectionalEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  markerEnd,
  style,
  data,
  label,
  labelStyle,
}: EdgeProps) {
  
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  
  const curvature = 0.25;
  const cp1x = sourceX + dx * curvature;
  const cp1y = sourceY;
  const cp2x = targetX - dx * curvature;
  const cp2y = targetY;
  
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const nx = (dy / len) || 0; // normalized perpendicular (90deg)
  const ny = (-(dx / len)) || 0;
  
  const offsetUnits = (data?.offset ?? 0) as number;
  const offsetMagnitude = 18; // pixels per offset unit
  const offsetX = nx * offsetUnits * offsetMagnitude;
  const offsetY = ny * offsetUnits * offsetMagnitude;
  
  const adjCp1x = cp1x + offsetX;
  const adjCp1y = cp1y + offsetY;
  const adjCp2x = cp2x + offsetX;
  const adjCp2y = cp2y + offsetY;
  
  const d = `M ${sourceX + offsetX},${sourceY + offsetY} C ${adjCp1x},${adjCp1y} ${adjCp2x},${adjCp2y} ${targetX + offsetX},${targetY + offsetY}`;
  
  const t = 0.5;
  const lx = cubicAt(t, sourceX + offsetX, adjCp1x, adjCp2x, targetX + offsetX);
  const ly = cubicAt(t, sourceY + offsetY, adjCp1y, adjCp2y, targetY + offsetY);
  
  const tx = cubicDerivativeAt(t, sourceX + offsetX, adjCp1x, adjCp2x, targetX + offsetX);
  const ty = cubicDerivativeAt(t, sourceY + offsetY, adjCp1y, adjCp2y, targetY + offsetY);
  const tlen = Math.sqrt(tx * tx + ty * ty) || 1;
  const perpX = -ty / tlen;
  const perpY = tx / tlen;
  
  const labelOffset = 12 + Math.abs(offsetUnits) * 6;
  const labelX = lx + perpX * labelOffset;
  const labelY = ly + perpY * labelOffset;

  // Render
  return (
    <g className="rf-edge rf-edge-curved-bidirectional" id={id}>
      <path d={d} stroke={style?.stroke || "#374151"} strokeWidth={style?.strokeWidth || 1.5} fill="none" markerEnd={markerEnd} />

      {label && (
        <g transform={`translate(${labelX}, ${labelY})`} style={{ pointerEvents: "none" }}>
          <rect
            x={-6}
            y={-10}
            rx={6}
            ry={6}
            width={(String(label).length || 6) * 7}
            height={18}
            fill={(labelStyle && (labelStyle as any).bg) || "rgba(255,255,255,0.9)"}
            stroke="rgba(0,0,0,0.06)"
          />
          <text x={0} y={4} textAnchor="start" style={{ fontSize: 12, fill: (labelStyle && (labelStyle as any).fill) || "#000" }}>
            {label}
          </text>
        </g>
      )}
    </g>
  );
}

/* CHANGES END */
