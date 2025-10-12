import React from "react";
import {
  getBezierPath,
  EdgeLabelRenderer,
  BaseEdge,
  getEdgeCenter,
} from "reactflow";
import type { EdgeProps } from "reactflow";

/**
 * Custom edge component for rendering bidirectional and standard edges.
 */
const CustomBidirectionalEdge = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) => {
  // Handle non-bidirectional edges normally
  if (!data?.isBidirectional) {
    const [path] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    });
    const [edgeCenterX, edgeCenterY] = getEdgeCenter({
      sourceX,
      sourceY,
      targetX,
      targetY,
    });

    return (
      <>
        <BaseEdge id={id} path={path} style={{ stroke: "black", strokeWidth: 1 }} />
        <EdgeLabelRenderer>
          <div
            style={{
              transform: `translate(-50%, -50%) translate(${edgeCenterX}px,${edgeCenterY}px)`,
              pointerEvents: "all",
            }}
          >
            {data?.label}
          </div>
        </EdgeLabelRenderer>
      </>
    );
  }

  // Logic for bidirectional edges
  const offset = 10; // Visual separation between edges
  const isReverse = data.direction === "B_TO_A";

  // Compute the base Bezier path for the directed edge
  const [path] = getBezierPath({
    sourceX: isReverse ? targetX : sourceX,
    sourceY: isReverse ? targetY : sourceY,
    sourcePosition: isReverse ? targetPosition : sourcePosition,
    targetX: isReverse ? sourceX : targetX,
    targetY: isReverse ? sourceY : targetY,
    targetPosition: isReverse ? sourcePosition : targetPosition,
  });

  const [edgeCenterX, edgeCenterY] = getEdgeCenter({
    sourceX,
    sourceY,
    targetX,
    targetY,
  });

  // Calculate offset for curve separation
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const normalX = dy / dist;
  const normalY = -dx / dist;

  const [curvedPath] = getBezierPath({
    sourceX: sourceX + normalX * offset,
    sourceY: sourceY + normalY * offset,
    targetX: targetX + normalX * offset,
    targetY: targetY + normalY * offset,
    sourcePosition,
    targetPosition,
  });

  // Adjust label position (slide toward start node)
  const labelPosFactor = isReverse ? 0.6 : 0.4;
  const labelX = edgeCenterX + normalX * offset * 0.5;
  const labelY = edgeCenterY + normalY * offset * 0.5;

  const labelStyle = {
    fill: "#000",
    fontWeight: "500",
    transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
    pointerEvents: "all",
  } as React.CSSProperties;

  return (
    <>
      <BaseEdge
        id={id}
        path={curvedPath}
        style={{
          stroke: isReverse ? "blue" : "green",
          strokeWidth: 2,
        }}
      />
      <EdgeLabelRenderer>
        <div style={labelStyle}>{data?.label}</div>
      </EdgeLabelRenderer>
    </>
  );
};

export default CustomBidirectionalEdge;
