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
  const zoomLevel = (zoom * 100).toFixed(0);
  
  return (
    <div className="bg-white/95 backdrop-blur-sm p-4 rounded-xl shadow-lg border border-gray-200/50">
      <div className="text-sm font-semibold text-gray-700 mb-1">View Level</div>
      <div className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${
          parseInt(zoomLevel) > 50 ? 'bg-green-500' : 
          parseInt(zoomLevel) > 20 ? 'bg-yellow-500' : 'bg-red-500'
        }`}></div>
        <div className="text-lg font-bold text-gray-800">{zoomLevel}%</div>
      </div>
      <div className="text-xs text-gray-500 mt-2">
        {parseInt(zoomLevel) > 70 ? 'Detailed View' : 
         parseInt(zoomLevel) > 30 ? 'Overview' : 'Bird\'s Eye View'}
      </div>
    </div>
  );
}

export default function App() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [layoutStrategy, setLayoutStrategy] = useState<'radial' | 'hierarchical' | 'force-directed' | 'circular' | 'tree'>('radial');
  const [isLoading, setIsLoading] = useState(false);
  const [graphStats, setGraphStats] = useState({
    totalNodes: 0,
    totalEdges: 0,
    categories: 0,
    subcategories: 0
  });

  // Initialize layout on component mount
  useEffect(() => {
    const initializeGraph = async () => {
      setIsLoading(true);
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
      setGraphStats({
        totalNodes: graphNodes.length,
        totalEdges: graphEdges.length + c2Relationships.length + crossC1C2Relationships.length,
        categories: c1Output.length,
        subcategories: c2Subcategories.length
      });
      setIsLoading(false);
    };

    initializeGraph();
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

  const applyNewLayout = useCallback(async (strategy: 'radial' | 'hierarchical' | 'force-directed' | 'circular' | 'tree') => {
    if (isLoading) return;
    
    setIsLoading(true);
    setLayoutStrategy(strategy);
    
    // Simulate processing time for better UX
    await new Promise(resolve => setTimeout(resolve, 400));
    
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

  const getLayoutDescription = () => {
    switch (layoutStrategy) {
      case 'radial': return 'Best for understanding cluster relationships and hierarchies';
      case 'hierarchical': return 'Traditional tree structure with clear parent-child relationships';
      case 'force-directed': return 'Natural spacing using physics simulation for complex networks';
      case 'circular': return 'Even distribution around center, good for modular structures';
      case 'tree': return 'Wide tree layout optimized for deep hierarchies';
      default: return 'Choose a layout strategy to organize your graph';
    }
  };

  return (
    <div style={{ 
      width: "100vw", 
      height: "100vh", 
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      fontFamily: 'system-ui, -apple-system, sans-serif'
    }}>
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
        maxZoom={4}
        style={{ background: 'transparent' }}
        proOptions={{ hideAttribution: true }}
      >
        <Background 
          variant={BackgroundVariant.Dots}
          gap={30} 
          size={1.5} 
          color="rgba(255, 255, 255, 0.1)" 
        />
        <Controls 
          className="bg-white/90 backdrop-blur-sm rounded-lg border border-gray-200/50"
          position="bottom-right"
          showInteractive={false}
        />
        
        {/* Professional Layout Controls */}
        <Panel position="top-right" className="bg-white/95 backdrop-blur-sm p-6 rounded-2xl shadow-2xl border border-gray-200/50 max-w-md">
          <div className="space-y-5">
            <div className="text-center">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent mb-2">
                Graph Layout
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                {getLayoutDescription()}
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'radial', label: 'Radial', color: 'blue', desc: 'Cluster View' },
                { key: 'hierarchical', label: 'Hierarchical', color: 'green', desc: 'Tree Structure' },
                { key: 'force-directed', label: 'Force Directed', color: 'purple', desc: 'Natural Spacing' },
                { key: 'circular', label: 'Circular', color: 'orange', desc: 'Modular' },
                { key: 'tree', label: 'Tree', color: 'indigo', desc: 'Wide Layout' },
              ].map(({ key, label, color, desc }) => (
                <button
                  key={key}
                  onClick={() => applyNewLayout(key as any)}
                  disabled={isLoading}
                  className={`
                    p-4 rounded-xl transition-all duration-300 transform
                    ${layoutStrategy === key 
                      ? `bg-${color}-500 text-white shadow-lg scale-105 ring-2 ring-${color}-300` 
                      : 'bg-white text-gray-700 hover:bg-gray-50 hover:scale-102 border border-gray-200'
                    }
                    ${isLoading ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-md'}
                  `}
                >
                  <div className="text-sm font-semibold">{label}</div>
                  <div className="text-xs opacity-90 mt-1">{desc}</div>
                </button>
              ))}
            </div>

            {/* Status Indicator */}
            <div className="pt-4 border-t border-gray-200/50">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 font-medium">Current Layout:</span>
                <span className={`font-bold capitalize ${
                  layoutStrategy === 'radial' ? 'text-blue-600' :
                  layoutStrategy === 'hierarchical' ? 'text-green-600' :
                  layoutStrategy === 'force-directed' ? 'text-purple-600' :
                  layoutStrategy === 'circular' ? 'text-orange-600' : 'text-indigo-600'
                }`}>
                  {layoutStrategy}
                </span>
              </div>
              {isLoading && (
                <div className="mt-3 flex items-center justify-center space-x-3 bg-blue-50/80 rounded-lg p-3">
                  <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  <span className="text-sm font-medium text-blue-700">Applying layout...</span>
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
        <Panel position="top-left" className="bg-white/95 backdrop-blur-sm p-5 rounded-xl shadow-lg border border-gray-200/50">
          <div className="space-y-4">
            <h3 className="font-bold text-gray-800 text-lg">Codebase Overview</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="text-center p-3 bg-blue-50/50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{graphStats.totalNodes}</div>
                <div className="text-gray-600 text-xs font-medium">Total Nodes</div>
              </div>
              <div className="text-center p-3 bg-green-50/50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{graphStats.totalEdges}</div>
                <div className="text-gray-600 text-xs font-medium">Relationships</div>
              </div>
              <div className="text-center p-3 bg-purple-50/50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">{graphStats.categories}</div>
                <div className="text-gray-600 text-xs font-medium">Categories</div>
              </div>
              <div className="text-center p-3 bg-pink-50/50 rounded-lg">
                <div className="text-2xl font-bold text-pink-600">{graphStats.subcategories}</div>
                <div className="text-gray-600 text-xs font-medium">Subcategories</div>
              </div>
            </div>
          </div>
        </Panel>

        {/* Loading Overlay */}
        {isLoading && (
          <div className="absolute inset-0 bg-black/10 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white/95 rounded-2xl p-8 shadow-2xl border border-gray-200/50 text-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <div className="text-lg font-semibold text-gray-800">Optimizing Layout</div>
              <div className="text-sm text-gray-600 mt-2">Applying {layoutStrategy} strategy...</div>
            </div>
          </div>
        )}
      </ReactFlow>
    </div>
  );
}