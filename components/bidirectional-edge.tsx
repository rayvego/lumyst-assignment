'use client';

import { BaseEdge, EdgeLabelRenderer, getBezierPath } from '@xyflow/react';
import type { EdgeProps } from '@xyflow/react';
import React from 'react'; 

export function BidirectionalEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
  markerStart,
  style,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  // Ensure we have a valid label
  const edgeLabel = data?.label ? String(data.label) : '';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={style}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            fontSize: 12,
            fontWeight: 500,
            background: 'white',
            padding: '2px 6px',
            borderRadius: '3px',
            border: '1px solid #ccc',
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          {edgeLabel}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

// Export edge types separately
export const edgeTypes = {
  bidirectional: BidirectionalEdge,
};