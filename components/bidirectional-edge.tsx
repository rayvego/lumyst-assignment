"use client";

import { BaseEdge, EdgeLabelRenderer, EdgeProps, getBezierPath } from '@xyflow/react';

/**
 * Custom edge file to handle the bidirectional edges.
 * This ensures that bidirectional edges don't overlap and their labels remain visible
 */
export function BidirectionalEdge({
	id,
	sourceX,
	sourceY,
	targetX,
	targetY,
	sourcePosition,
	targetPosition,
	style = {},
	label,
	labelStyle,
	labelBgStyle,
	labelBgPadding,
	data,
	markerEnd,
}: EdgeProps) {
    // Get the path offset from data if this is a bidirectional edge
    const rawPathOffset: unknown = (data as any)?.pathOffset;
    const pathOffset: number = typeof rawPathOffset === 'number' ? rawPathOffset : 0;
    const isPrimary: boolean = Boolean((data as any)?.isPrimary);
    const bringToFront: boolean = Boolean((data as any)?.bringToFront);
    const pairKey: string | undefined = (data as any)?.pairKey;
    const labelLength: number = typeof (data as any)?.labelLength === 'number' ? (data as any)?.labelLength : String(label ?? '').length;

	// Calculate the bezier path with offset for bidirectional edges
	const [edgePath, labelX, labelY] = getBezierPath({
		sourceX,
		sourceY,
		sourcePosition,
		targetX,
		targetY,
		targetPosition,
		curvature: pathOffset !== 0 ? 0.25 : 0.2, // Slightly more curvature for bidirectional
	});

	// Apply offset to the path by manipulating the control points
	let finalPath = edgePath;

	// Pre-compute perpendicular unit vector for path (used for path and label offsets)
	const dx = targetX - sourceX;
	const dy = targetY - sourceY;
	const distance = Math.sqrt(dx * dx + dy * dy);
	const perpUx = distance > 0 ? -dy / distance : 0; // unit perpendicular x
	const perpUy = distance > 0 ? dx / distance : 0;  // unit perpendicular y

	if (pathOffset !== 0) {
		// For bidirectional edges, we need to offset the curve control points
		const offsetX = perpUx * pathOffset;
		const offsetY = perpUy * pathOffset;

		// Parse the path and apply offset to control points
		const pathParts = edgePath.split(' ');
		if (pathParts.length >= 7) {
			// Bezier curve format: M x1,y1 C cx1,cy1 cx2,cy2 x2,y2
			// Offset the control points
			const cx1 = parseFloat(pathParts[2].split(',')[0]) + offsetX;
			const cy1 = parseFloat(pathParts[2].split(',')[1]) + offsetY;
			const cx2 = parseFloat(pathParts[3].split(',')[0]) + offsetX;
			const cy2 = parseFloat(pathParts[3].split(',')[1]) + offsetY;
			
			finalPath = `M ${pathParts[1]} C ${cx1},${cy1} ${cx2},${cy2} ${pathParts[4]}`;
		}
	}

	const isBidirectional = data?.isBidirectional || false;

    const labelSeparationScale = 1.2;
    const labelExtraGap = 6;
    let labelShiftMagnitude = Math.abs(pathOffset) * labelSeparationScale + (pathOffset !== 0 ? labelExtraGap : 0);

    // --- Collision-aware adjustment ---
    // Estimate label box width based on characters and padding (rough but fast)
    const approxCharWidth = 7; // px per char at ~12px font
    const paddingX = Array.isArray(labelBgPadding) ? labelBgPadding[0] : 8;
    const estimatedLabelWidth = labelLength * approxCharWidth + 2 * paddingX;
    const estimatedLabelHeight = 20; // approximate single-line height including vertical padding

    // For secondary edge in a bidirectional pair, push label a bit further to avoid collision
    if (pathOffset !== 0 && !isPrimary) {
        labelShiftMagnitude += Math.max(estimatedLabelHeight, 12);
    }

    // Collision checks with counterpart label in the same pair and with nearby nodes
    const g: any = (typeof window !== 'undefined') ? window : {};
    g.__edgeLabelRects = g.__edgeLabelRects || new Map<string, { x: number; y: number; w: number; h: number; length: number; }>();
    g.__pairToEdge = g.__pairToEdge || new Map<string, { edgeId: string; rect: { x: number; y: number; w: number; h: number; length: number; } }>();

    // compute initial offsets and label center
    let labelOffsetX = perpUx * (pathOffset >= 0 ? labelShiftMagnitude : -labelShiftMagnitude);
    let labelOffsetY = perpUy * (pathOffset >= 0 ? labelShiftMagnitude : -labelShiftMagnitude);
    let centerX = labelX + labelOffsetX;
    let centerY = labelY + labelOffsetY;
    let rect = { x: centerX - estimatedLabelWidth / 2, y: centerY - estimatedLabelHeight / 2, w: estimatedLabelWidth, h: estimatedLabelHeight, length: labelLength };

    // helper funtion to test overlap of two rects
    const overlaps = (a: {x:number;y:number;w:number;h:number}, b: {x:number;y:number;w:number;h:number}) => {
        return !(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    };

    // 1) If counterpart in same pair exists and overlaps this one, push the longer one further
    if (pairKey) {
        const existing = g.__pairToEdge.get(pairKey);
        if (existing) {
            if (overlaps(rect, existing.rect)) {
                if (rect.length >= existing.rect.length) {
                    // push this one further down along perpendicular
                    const extra = estimatedLabelHeight + 8;
                    labelShiftMagnitude += extra;
                    labelOffsetX = perpUx * (pathOffset >= 0 ? labelShiftMagnitude : -labelShiftMagnitude);
                    labelOffsetY = perpUy * (pathOffset >= 0 ? labelShiftMagnitude : -labelShiftMagnitude);
                    centerX = labelX + labelOffsetX;
                    centerY = labelY + labelOffsetY;
                    rect = { x: centerX - estimatedLabelWidth / 2, y: centerY - estimatedLabelHeight / 2, w: estimatedLabelWidth, h: estimatedLabelHeight, length: labelLength };
                }
            }
        }
    }

    // 2) If label overlaps approximate source/target node rectangles, push it further down
    // approximate node sizes (consistent with dagre layout parameters)
    const approxNodeHalfW = 75; // 150 / 2
    const approxNodeHalfH = 25; // 50 / 2
    const srcNodeRect = { x: sourceX - approxNodeHalfW, y: sourceY - approxNodeHalfH, w: approxNodeHalfW * 2, h: approxNodeHalfH * 2 };
    const tgtNodeRect = { x: targetX - approxNodeHalfW, y: targetY - approxNodeHalfH, w: approxNodeHalfW * 2, h: approxNodeHalfH * 2 };
    if (overlaps(rect, srcNodeRect) || overlaps(rect, tgtNodeRect)) {
        const extra = estimatedLabelHeight + 8;
        labelShiftMagnitude += extra;
        labelOffsetX = perpUx * (pathOffset >= 0 ? labelShiftMagnitude : -labelShiftMagnitude);
        labelOffsetY = perpUy * (pathOffset >= 0 ? labelShiftMagnitude : -labelShiftMagnitude);
        centerX = labelX + labelOffsetX;
        centerY = labelY + labelOffsetY;
        rect = { x: centerX - estimatedLabelWidth / 2, y: centerY - estimatedLabelHeight / 2, w: estimatedLabelWidth, h: estimatedLabelHeight, length: labelLength };
    }

    // publish this label rectangle for other edge in the pair
    if (pairKey) {
        g.__pairToEdge.set(pairKey, { edgeId: String((data as any)?.id || ''), rect });
    }

	return (
		<>
			{/* The edge path */}
			<BaseEdge id={id} path={finalPath} style={style} markerEnd={markerEnd} />
			
			{/* The edge label with background */}
			<EdgeLabelRenderer>
                <div
					style={{
						position: 'absolute',
                        transform: `translate(-50%, -50%) translate(${labelX + labelOffsetX}px,${labelY + labelOffsetY}px)`,
						pointerEvents: 'all',
                        zIndex: bringToFront ? 5 : 1,
					}}
					className="nodrag nopan"
				>
					<div
						onClick={(e) => {
							e.stopPropagation();
							// notify app to highlight this edge
							const ev = new CustomEvent('edge-label-click', { detail: { edgeId: id } });
							window.dispatchEvent(ev);
						}}
                        style={{
                            background: (labelBgStyle as any)?.fill || '#ffffff',
                            padding: Array.isArray(labelBgPadding)
                                ? `${labelBgPadding[1]}px ${labelBgPadding[0]}px`
                                : '6px 8px',
                            borderRadius: (labelBgStyle as any)?.borderRadius ?? 4,
                            border: `${(labelBgStyle as any)?.strokeWidth || 1}px solid ${(labelBgStyle as any)?.stroke || '#e5e7eb'}`,
                            fontSize: (labelStyle as any)?.fontSize || '12px',
                            fontWeight: (labelStyle as any)?.fontWeight || '600',
                            color: (labelStyle as any)?.fill || '#1f2937',
                            boxShadow: isBidirectional 
                                ? '0 2px 8px rgba(59, 130, 246, 0.2)' 
                                : '0 1px 4px rgba(0, 0, 0, 0.1)',
                            whiteSpace: 'nowrap',
                            opacity: (labelBgStyle as any)?.fillOpacity || 0.95,
							cursor: 'pointer',
                        }}
                    >
						{label}
						{isBidirectional && (
							<span
								style={{
									marginLeft: '6px',
									fontSize: '10px',
									color: '#3b82f6',
									fontWeight: 'bold',
								}}
								title="Bidirectional relationship"
							>
								⇄
							</span>
						)}
					</div>
				</div>
			</EdgeLabelRenderer>
		</>
	);
}

