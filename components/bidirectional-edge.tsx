import React from 'react';
import { BaseEdge, EdgeProps, getStraightPath, EdgeLabelRenderer } from '@xyflow/react';

export const BidirectionalEdge = (props: EdgeProps<any>) => {
  const {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    style = {},
    markerEnd,
    label,
    labelStyle = {},
    labelShowBg = false,
    labelBgStyle = {},
    labelBgPadding = [8, 4],
    labelBgBorderRadius = 4,
    data,
  } = props;
  // Calculate the straight path between source and target
  const [edgePath, labelX, labelY] = getStraightPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
  });

  // Get edge configuration from data
  const { isFirstEdge = false, edgeIndex = 0, totalEdges = 2 } = data || {};
  
  // Calculate offset for bidirectional edges to separate them
  const offsetDistance = 30; // Distance between the two edges
  const curveIntensity = 0.4; // How much the curve bends
  
  // Calculate perpendicular offset
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const length = Math.sqrt(dx * dx + dy * dy);
  
  // Handle case where nodes are at the same position
  if (length === 0) {
    return null;
  }
  
  const perpX = -dy / length;
  const perpY = dx / length;
  
  // Apply offset based on edge index and direction
  let offsetX = 0;
  let offsetY = 0;
  
  if (totalEdges === 2) {
    // For bidirectional pairs, offset perpendicular to the main path
    const offset = isFirstEdge ? offsetDistance / 2 : -offsetDistance / 2;
    offsetX = perpX * offset;
    offsetY = perpY * offset;
  }

  // Create a more pronounced curved path for better separation
  const midX = (sourceX + targetX) / 2;
  const midY = (sourceY + targetY) / 2;
  
  // Add curve control points with offset
  const controlOffset = length * curveIntensity;
  const controlX = midX + perpX * controlOffset + offsetX * 2;
  const controlY = midY + perpY * controlOffset + offsetY * 2;
  
  const curvedPath = `M ${sourceX + offsetX} ${sourceY + offsetY} Q ${controlX} ${controlY} ${targetX + offsetX} ${targetY + offsetY}`;

  // Calculate label position with offset and slight adjustment for better visibility
  const labelOffsetX = offsetX + perpX * (isFirstEdge ? 8 : -8);
  const labelOffsetY = offsetY + perpY * (isFirstEdge ? 8 : -8);

  return (
    <>
      <BaseEdge
        id={id}
        path={curvedPath}
        markerEnd={markerEnd}
        style={style}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX + labelOffsetX}px,${labelY + labelOffsetY}px)`,
            fontSize: 11,
            fontWeight: 500,
            pointerEvents: 'all',
            ...labelStyle,
            ...(labelShowBg && {
              background: labelBgStyle.background || 'rgba(255, 255, 255, 0.95)',
              padding: `${labelBgPadding[1]}px ${labelBgPadding[0]}px`,
              borderRadius: labelBgBorderRadius,
              border: '1px solid rgba(0, 0, 0, 0.1)',
            }),
          }}
          className="nodrag nopan"
        >
          {label}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};