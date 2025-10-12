import React from 'react';
import { BaseEdge, EdgeLabelRenderer, getBezierPath } from '@xyflow/react';

interface BidirectionalEdgeProps {
  id: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: any;
  targetPosition: any;
  data: {
    label: string;
    bidirectionalLabel?: string;
  };
  markerEnd?: string;
  markerStart?: string;
  style?: React.CSSProperties;
}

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
}: BidirectionalEdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  // Offset labels horizontally and slightly vertically to prevent overlap
  const horizontalOffset = 80; // Increased horizontal separation to prevent overlap
  const verticalOffset = 20;   // Increased vertical offset for better separation

  return (
    <>
      {/* Render the curved edge */}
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
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'none',
            zIndex: 9999,
          }}
        >
          {/* First label - offset to the LEFT and slightly UP */}
          <div
            style={{
              position: 'absolute',
              left: `-${horizontalOffset}px`,
              top: `-${verticalOffset}px`,
              background: 'rgba(255, 255, 255, 0.95)',
              padding: '6px 10px',
              borderRadius: '6px',
              fontSize: 12,
              fontWeight: 500,
              border: '1px solid #e5e7eb',
              boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
              whiteSpace: 'nowrap',
              pointerEvents: 'auto',
            }}
            className="nodrag nopan"
          >
            {data.label}
          </div>

          {/* Second label (bidirectional) - offset to the RIGHT and slightly DOWN */}
          {data.bidirectionalLabel && (
            <div
              style={{
                position: 'absolute',
                left: `${horizontalOffset}px`,
                top: `${verticalOffset}px`,
                background: 'rgba(255, 255, 255, 0.95)',
                padding: '6px 10px',
                borderRadius: '6px',
                fontSize: 12,
                fontWeight: 500,
                border: '1px solid #e5e7eb',
                boxShadow: '0 2px 4px rgba(0,0,0,0.15)',
                whiteSpace: 'nowrap',
                pointerEvents: 'auto',
              }}
              className="nodrag nopan"
            >
              {data.bidirectionalLabel}
            </div>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}