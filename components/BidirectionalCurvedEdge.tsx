import { EdgeProps, getBezierPath } from '@xyflow/react';
import React from 'react';

/**
 * Custom edge for bidirectional edges: draws two parallel curves with offset labels.
 * Keeps labels always visible and non-overlapping.
 */
export function BidirectionalCurvedEdge({ id, sourceX, sourceY, targetX, targetY, label, data, markerEnd, style }: EdgeProps) {
  // Offset for parallel curves
  const offset = 18;
  // Determine direction for offset (to avoid overlap)
  const isReverse = data?.isReverse;
  const labelYOffset = isReverse ? -offset : offset;

  // Calculate control points for Bezier curve with offset
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    curvature: 0.5,
  });

  // Offset label position for bidirectional edges
  const labelPosY = labelY + labelYOffset;

  return (
    <g>
      <path
        id={id}
        style={style}
        className="react-flow__edge-path"
        d={edgePath}
        markerEnd={markerEnd}
      />
      {label && (
        <foreignObject
          width={120}
          height={32}
          x={labelX - 60}
          y={labelPosY - 16}
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: 6,
              padding: '2px 8px',
              fontWeight: 500,
              fontSize: 13,
              color: '#222',
              boxShadow: '0 1px 4px #0001',
              whiteSpace: 'nowrap',
              textAlign: 'center',
              border: '1px solid #eee',
              userSelect: 'none',
            }}
          >
            {label}
          </div>
        </foreignObject>
      )}
    </g>
  );
}
