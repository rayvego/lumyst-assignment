// app/page.tsx
"use client";

import { 
  addEdge, 
  applyEdgeChanges, 
  applyNodeChanges, 
  ReactFlow,
  Background,
  Controls,
  Node,
  Edge,
  Panel,
  useViewport,
  BackgroundVariant
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useState, useEffect } from "react";
import { convertDataToGraphNodesAndEdges } from "../core/data/data-converter";
import { ReactFlowEnhancedService } from "../core/react-flow-enhanced.service";
import { nodeTypes } from "../components/react-flow-nodes";
import { edgeTypes } from "../components/bidirectional-edge";

const reactFlowService = new ReactFlowEnhancedService();

const {
  graphNodes,
  graphEdges,
  c1Output,
  c2Subcategories,
  c2Relationships,
  crossC1C2Relationships
} = convertDataToGraphNodesAndEdges();

// Zoom level component
function ZoomLevelIndicator() {
  const { zoom } = useViewport();
  return (
    <div className="bg-white/90 backdrop-blur-sm p-3 rounded-lg shadow-lg border border-gray-200">
      <div className="text-sm font-medium text-gray-700">Zoom Level</div>
      <div className="text-lg font-bold text-blue-600">{(zoom * 100).toFixed(0)}%</div>
    </div>
  );
}

export default function App() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [layoutStrategy, setLayoutStrategy] = useState<'radial' | 'hierarchical' | 'force-directed' | 'circular'>('radial');
  const [isLoading, setIsLoading] = useState(false);

  // Initialize layout on component mount
  useEffect(() => {
    const { nodes: initialNodes, edges: initialEdges } = reactFlowService.convertToEnhancedReactFlowData(
      graphNodes,
      graphEdges,
      c1Output,
      c2Subcategories,
      c2Relationships,
      crossC1C2Relationships,
      { layoutStrategy: 'radial' }
    );
    setNodes(initialNodes as Node[]);
    setEdges(initialEdges as Edge[]);
  }, []);

  const onNodesChange = useCallback(
    (changes: any) => setNodes((nodesSnapshot) => applyNodeChanges(changes, nodesSnapshot)),
    [],
  );
  const onEdgesChange = useCallback(
    (changes: any) => setEdges((edgesSnapshot) => applyEdgeChanges(changes, edgesSnapshot)),
    [],
  );
  const onConnect = useCallback(
    (params: any) => setEdges((edgesSnapshot) => addEdge(params, edgesSnapshot)),
    [],
  );

  const applyNewLayout = useCallback(async (strategy: 'radial' | 'hierarchical' | 'force-directed' | 'circular') => {
    if (isLoading) return;
    
    setIsLoading(true);
    setLayoutStrategy(strategy);
    
    // Simulate processing time for better UX
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const { nodes: newNodes, edges: newEdges } = reactFlowService.convertToEnhancedReactFlowData(
      graphNodes,
      graphEdges,
      c1Output,
      c2Subcategories,
      c2Relationships,
      crossC1C2Relationships,
      { layoutStrategy: strategy }
    );

    setNodes(newNodes as Node[]);
    setEdges(newEdges as Edge[]);
    setIsLoading(false);
  }, [isLoading]);

  return (
    <div style={{ width: "100vw", height: "100vh", background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)" }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
        minZoom={0.05}
        maxZoom={2}
        style={{ background: 'transparent' }}
      >
        <Background 
          variant={BackgroundVariant.Dots}
          gap={20} 
          size={1} 
          color="#E5E7EB" 
        />
        <Controls 
          className="bg-white/80 backdrop-blur-sm"
          position="bottom-right"
        />
        
        {/* Professional Layout Controls */}
        <Panel position="top-right" className="bg-white/90 backdrop-blur-sm p-6 rounded-xl shadow-2xl border border-gray-200 max-w-sm">
          <div className="space-y-4">
            <div className="text-center">
              <h2 className="text-xl font-bold text-gray-800 mb-1">Graph Layout</h2>
              <p className="text-sm text-gray-600">Choose a layout strategy</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => applyNewLayout('radial')}
                disabled={isLoading}
                className={`p-3 rounded-lg transition-all duration-200 ${
                  layoutStrategy === 'radial' 
                    ? 'bg-blue-500 text-white shadow-lg scale-105' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-102'
                } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="text-xs font-semibold">Radial</div>
                <div className="text-xs opacity-90">Best for clusters</div>
              </button>
              
              <button
                onClick={() => applyNewLayout('hierarchical')}
                disabled={isLoading}
                className={`p-3 rounded-lg transition-all duration-200 ${
                  layoutStrategy === 'hierarchical' 
                    ? 'bg-green-500 text-white shadow-lg scale-105' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-102'
                } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="text-xs font-semibold">Hierarchical</div>
                <div className="text-xs opacity-90">Tree structure</div>
              </button>
              
              <button
                onClick={() => applyNewLayout('force-directed')}
                disabled={isLoading}
                className={`p-3 rounded-lg transition-all duration-200 ${
                  layoutStrategy === 'force-directed' 
                    ? 'bg-purple-500 text-white shadow-lg scale-105' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-102'
                } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="text-xs font-semibold">Force Directed</div>
                <div className="text-xs opacity-90">Natural spacing</div>
              </button>
              
              <button
                onClick={() => applyNewLayout('circular')}
                disabled={isLoading}
                className={`p-3 rounded-lg transition-all duration-200 ${
                  layoutStrategy === 'circular' 
                    ? 'bg-orange-500 text-white shadow-lg scale-105' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-102'
                } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="text-xs font-semibold">Circular</div>
                <div className="text-xs opacity-90">Even distribution</div>
              </button>
            </div>

            {/* Status Indicator */}
            <div className="pt-3 border-t border-gray-200">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600">Current:</span>
                <span className={`font-semibold capitalize ${
                  layoutStrategy === 'radial' ? 'text-blue-600' :
                  layoutStrategy === 'hierarchical' ? 'text-green-600' :
                  layoutStrategy === 'force-directed' ? 'text-purple-600' : 'text-orange-600'
                }`}>
                  {layoutStrategy}
                </span>
              </div>
              {isLoading && (
                <div className="mt-2 flex items-center space-x-2 text-blue-600">
                  <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm">Applying layout...</span>
                </div>
              )}
            </div>
          </div>
        </Panel>

        {/* Zoom Indicator */}
        <Panel position="bottom-left">
          <ZoomLevelIndicator />
        </Panel>

        {/* Graph Info Panel */}
        <Panel position="top-left" className="bg-white/90 backdrop-blur-sm p-4 rounded-lg shadow-lg border border-gray-200">
          <div className="space-y-2">
            <h3 className="font-semibold text-gray-800">Graph Overview</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <div>Nodes: {graphNodes.length}</div>
              <div>Categories: {c1Output.length}</div>
              <div>Subcategories: {c2Subcategories.length}</div>
            </div>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}