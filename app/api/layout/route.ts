import { NextRequest, NextResponse } from "next/server";
import {
  arrangeGraph,
  calculateLayoutMetrics,
  type Graph,
  type LayoutOptions,
} from "@/core/graph-layout.service";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { graph, options } = body as {
      graph: Graph;
      options?: LayoutOptions;
    };

    if (!graph || !graph.nodes || !graph.edges) {
      return NextResponse.json(
        { error: "Invalid graph data. Expected { nodes: [], edges: [] }" },
        { status: 400 }
      );
    }

    const layouted = await arrangeGraph(graph, options);

    const metrics = calculateLayoutMetrics(layouted);

    return NextResponse.json({
      layouted,
      metrics,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Layout computation error:", error);
    return NextResponse.json(
      {
        error: "Failed to compute layout",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
