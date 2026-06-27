import { useEffect, useRef, memo, useState } from 'react';
import cytoscape from 'cytoscape';

/**
 * NetworkGraph — Interactive network graph using Cytoscape.js
 *
 * Props:
 *  - elements: array of cytoscape element objects [{data: {id, label, ...}, position?}, ...]
 *  - layout: string ('cose' | 'circle' | 'grid' | 'breadthfirst' | 'concentric' | 'preset', default 'cose')
 *  - width: string (default '100%')
 *  - height: number|string (default 500)
 *  - onNodeClick: function(nodeData) — called when a node is clicked
 *  - onEdgeClick: function(edgeData) — called when an edge is clicked
 *  - stylesheet: array — custom cytoscape stylesheet (optional)
 *  - selectedNodeId: string — highlight a specific node
 */
function NetworkGraph({
  elements = [],
  layout = 'cose',
  width = '100%',
  height = 500,
  onNodeClick,
  onEdgeClick,
  stylesheet,
  selectedNodeId,
}) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const [hoveredNode, setHoveredNode] = useState(null);

  // Default stylesheet for pharma network
  const defaultStylesheet = [
    {
      selector: 'node[type="compound"], node[nodeType="compound"]',
      style: {
        'background-color': '#2E90FF',
        label: 'data(label)',
        color: '#FFFFFF',
        'text-outline-color': '#1a1f2e',
        'text-outline-width': 2,
        'font-size': '11px',
        'font-weight': 'bold',
        'font-family': 'Inter, sans-serif',
        width: 35,
        height: 35,
        'border-width': 2,
        'border-color': '#FFFFFF',
        'text-valign': 'bottom',
        'text-margin-y': 8,
        'transition-property': 'background-color, width, height, border-color',
        'transition-duration': '0.25s',
      },
    },
    {
      selector: 'node[type="target"], node[nodeType="target"]',
      style: {
        'background-color': '#FF9F43',
        label: 'data(label)',
        color: '#FFFFFF',
        'text-outline-color': '#1a1f2e',
        'text-outline-width': 2,
        'font-size': '10px',
        'font-family': 'Inter, sans-serif',
        width: 28,
        height: 28,
        shape: 'diamond',
        'border-width': 2,
        'border-color': '#FFFFFF',
        'text-valign': 'bottom',
        'text-margin-y': 8,
        'transition-property': 'background-color, width, height, border-color',
        'transition-duration': '0.25s',
      },
    },
    {
      selector: 'node[id="Majonoside R2"]',
      style: {
        'background-color': '#2ECC71',
        width: 45,
        height: 45,
        'font-size': '12px',
        'border-color': '#FFDF00',
        'border-width': 3,
      },
    },
    {
      selector: 'node[type="pathway"], node[nodeType="pathway"]',
      style: {
        'background-color': '#A855F7',
        label: 'data(label)',
        color: '#FFFFFF',
        'text-outline-color': '#1a1f2e',
        'text-outline-width': 2,
        'font-size': '9px',
        'font-family': 'Inter, sans-serif',
        width: 24,
        height: 24,
        shape: 'hexagon',
        'border-width': 2,
        'border-color': '#C084FC',
        'text-valign': 'bottom',
        'text-margin-y': 8,
        'transition-property': 'background-color, width, height, border-color',
        'transition-duration': '0.25s',
      },
    },
    {
      selector: 'node[is_hub]',
      style: {
        'background-color': '#EF4444',
        width: 40,
        height: 40,
        'border-width': 4,
        'border-color': '#FCA5A5',
        'font-size': '11px',
        'font-weight': 'bold',
      },
    },
    {
      selector: 'node[nodeType="gene"]',
      style: {
        'background-color': '#FF9F43',
        label: 'data(label)',
        color: '#FFFFFF',
        'text-outline-color': '#1a1f2e',
        'text-outline-width': 2,
        'font-size': '10px',
        'font-family': 'Inter, sans-serif',
        width: 28,
        height: 28,
        shape: 'ellipse',
        'border-width': 2,
        'border-color': '#FFFFFF',
        'text-valign': 'bottom',
        'text-margin-y': 8,
        'transition-property': 'background-color, width, height, border-color',
        'transition-duration': '0.25s',
      },
    },
    {
      selector: 'edge',
      style: {
        width: 'mapData(score, 0, 1000, 1, 4)',
        'line-color': 'rgba(46, 144, 255, 0.4)',
        'curve-style': 'bezier',
        'target-arrow-shape': 'none',
        'transition-property': 'line-color, width, opacity',
        'transition-duration': '0.25s',
        opacity: 0.6,
      },
    },
    {
      selector: 'node:selected, node.highlighted',
      style: {
        'border-color': '#FFDF00',
        'border-width': 4,
        width: 45,
        height: 45,
      },
    },
    {
      selector: 'edge.highlighted',
      style: {
        'line-color': '#2E90FF',
        width: 3,
        opacity: 1,
      },
    },
    {
      selector: 'node.faded',
      style: {
        opacity: 0.25,
      },
    },
    {
      selector: 'edge.faded',
      style: {
        opacity: 0.08,
      },
    },
  ];

  useEffect(() => {
    if (!containerRef.current || elements.length === 0) return;

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: stylesheet || defaultStylesheet,
      layout: {
        name: layout,
        animate: true,
        animationDuration: 500,
        fit: true,
        padding: 40,
        ...(layout === 'cose'
          ? {
              idealEdgeLength: 120,
              nodeOverlap: 30,
              nodeRepulsion: () => 8000,
              gravity: 0.25,
            }
          : {}),
      },
      minZoom: 0.3,
      maxZoom: 3,
      wheelSensitivity: 0.3,
    });

    cyRef.current = cy;

    // Node click handler
    cy.on('tap', 'node', (evt) => {
      const node = evt.target;
      if (onNodeClick) onNodeClick(node.data());

      // Highlight connected elements
      cy.elements().removeClass('highlighted faded');
      const connected = node.connectedEdges().connectedNodes();
      node.addClass('highlighted');
      node.connectedEdges().addClass('highlighted');
      connected.addClass('highlighted');
      cy.elements()
        .not(node)
        .not(node.connectedEdges())
        .not(connected)
        .addClass('faded');
    });

    // Edge click handler
    cy.on('tap', 'edge', (evt) => {
      if (onEdgeClick) onEdgeClick(evt.target.data());
    });

    // Click background to reset
    cy.on('tap', (evt) => {
      if (evt.target === cy) {
        cy.elements().removeClass('highlighted faded');
      }
    });

    // Hover effects
    cy.on('mouseover', 'node', (evt) => {
      containerRef.current.style.cursor = 'pointer';
      setHoveredNode(evt.target.data());
    });
    cy.on('mouseout', 'node', () => {
      containerRef.current.style.cursor = 'default';
      setHoveredNode(null);
    });

    return () => {
      cy.destroy();
      cyRef.current = null;
    };
  }, [elements, layout]); // eslint-disable-line react-hooks/exhaustive-deps

  // Highlight selected node from external prop
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.elements().removeClass('highlighted faded');
    if (selectedNodeId) {
      const node = cy.getElementById(selectedNodeId);
      if (node.length) {
        node.addClass('highlighted');
        node.connectedEdges().addClass('highlighted');
        node.connectedEdges().connectedNodes().addClass('highlighted');
        cy.elements()
          .not(node)
          .not(node.connectedEdges())
          .not(node.connectedEdges().connectedNodes())
          .addClass('faded');
      }
    }
  }, [selectedNodeId]);

  return (
    <div style={{ position: 'relative' }}>
      <div
        ref={containerRef}
        style={{
          width: typeof width === 'number' ? `${width}px` : width,
          height: typeof height === 'number' ? `${height}px` : height,
          borderRadius: '8px',
          overflow: 'hidden',
          background: '#1a1f2e',
        }}
      />
      {/* Tooltip */}
      {hoveredNode && (
        <div
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            background: 'rgba(255,255,255,0.95)',
            backdropFilter: 'blur(8px)',
            borderRadius: '8px',
            padding: '10px 14px',
            fontSize: '12px',
            fontFamily: 'Inter, sans-serif',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 10,
            maxWidth: 220,
          }}
        >
          <div style={{ fontWeight: 700, color: '#0a2540', marginBottom: 4 }}>
            {hoveredNode.fullLabel || hoveredNode.label || hoveredNode.id}
          </div>
          <div style={{ color: '#6b7280', fontSize: 11 }}>
            {hoveredNode.type === 'compound' && '🧬 Compound'}
            {hoveredNode.type === 'target' && '🎯 Target protein'}
            {hoveredNode.type === 'pathway' && '🔬 Signaling Pathway'}
          </div>
          {hoveredNode.pvalue != null && (
            <div style={{ color: '#374151', fontSize: 11, marginTop: 4 }}>
              p-value: {Number(hoveredNode.pvalue).toExponential(2)}
            </div>
          )}
          {hoveredNode.nGenes != null && (
            <div style={{ color: '#374151', fontSize: 11 }}>
              Genes: {hoveredNode.nGenes}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default memo(NetworkGraph);
