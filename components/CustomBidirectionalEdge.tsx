import React from 'react';
import { EdgeProps, getBezierPath, EdgeLabelRenderer, BaseEdge } from '@xyflow/react';

interface CustomEdgeData {
  label?: string;
  isBidirectional?: boolean;
  offsetDirection?: 'positive' | 'negative';
}

export function CustomBidirectionalEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  markerEnd,
  style,
}: EdgeProps<CustomEdgeData>) {
  // Increased offset for better separation
  const offset = data?.isBidirectional ? 35 : 0;
  const direction = data?.offsetDirection === 'negative' ? -1 : 1;

  // Calculate the perpendicular offset
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  
  // Avoid division by zero for nodes at same position
  if (distance === 0) {
    return null;
  }
  
  // Normalized perpendicular vector
  const perpX = -dy / distance;
  const perpY = dx / distance;

  // Apply offset to create parallel curves
  const offsetSourceX = sourceX + perpX * offset * direction;
  const offsetSourceY = sourceY + perpY * offset * direction;
  const offsetTargetX = targetX + perpX * offset * direction;
  const offsetTargetY = targetY + perpY * offset * direction;

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX: offsetSourceX,
    sourceY: offsetSourceY,
    sourcePosition,
    targetX: offsetTargetX,
    targetY: offsetTargetY,
    targetPosition,
    curvature: 0.25,
  });

  // Increased label offset for better separation - critical for non-overlapping labels
  const labelOffsetMultiplier = data?.isBidirectional ? 25 : 10;
  const labelOffsetX = perpX * (offset * direction + labelOffsetMultiplier);
  const labelOffsetY = perpY * (offset * direction + labelOffsetMultiplier);

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={style}
      />
      {data?.label && (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX + labelOffsetX}px, ${labelY + labelOffsetY}px)`,
              background: 'white',
              padding: '5px 10px',
              borderRadius: '4px',
              fontSize: '11px',
              fontWeight: 500,
              border: '1px solid #d1d5db',
              pointerEvents: 'all',
              whiteSpace: 'nowrap',
              boxShadow: '0 2px 4px rgba(0, 0, 0, 0.15)',
              zIndex: 1000,
              maxWidth: '200px',
              textAlign: 'center',
            }}
            className="nodrag nopan"
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}