"use client";

import HierarchicalGraph from "../components/HierarchicalGraph";
import { convertDataToGraphNodesAndEdges } from "../core/data/data-converter";

const {
  graphNodes,
  graphEdges,
  c1Output,
  c2Subcategories,
  c2Relationships,
  crossC1C2Relationships,
} = convertDataToGraphNodesAndEdges();

export default function App() {
  return (
	<HierarchicalGraph
	  graphNodes={graphNodes}
	  graphEdges={graphEdges}
	  c1Output={c1Output}
	  c2Subcategories={c2Subcategories}
	  c2Relationships={c2Relationships}
	  crossC1C2Relationships={crossC1C2Relationships}
	/>
  );
}
