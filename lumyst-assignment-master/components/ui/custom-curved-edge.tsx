// In app/components/ui/custom-curved-edge.tsx

import { BaseEdge, EdgeLabelRenderer, EdgeProps, getBezierPath } from '@xyflow/react';
import React from 'react';

export default function CustomCurvedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  label,
  markerEnd,
}: EdgeProps) {
  // 1. This function generates the SVG path for a standard curved (Bezier) line.
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  // 2. This logic dynamically calculates an offset to prevent overlaps.
  let labelOffsetX = 0;
  let labelOffsetY = 0;
  const dx = Math.abs(targetX - sourceX);
  const dy = Math.abs(targetY - sourceY);

  if (dx < dy) { // If the edge is mostly vertical...
    labelOffsetX = 15; // ...shift the label horizontally to the side.
  } else { // If the edge is mostly horizontal...
    labelOffsetY = -15; // ...shift the label vertically above the line.
  }

  return (
    <>
      <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} />
      {label && ( // Only render a label if one exists
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              // Apply the dynamic offset to the calculated label position
              transform: `translate(-50%, -50%) translate(${labelX + labelOffsetX}px, ${labelY + labelOffsetY}px)`,
              background: '#f1f5f9',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: 11,
              fontWeight: 500,
              color: '#1e293b',
              border: '1px solid #e2e8f0',
            }}
            className="nodrag nopan" // Prevents the label from interfering with graph interaction
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}