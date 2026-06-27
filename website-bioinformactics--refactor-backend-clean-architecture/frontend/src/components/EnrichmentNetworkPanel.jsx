import { useEffect, useMemo, useRef, useState } from 'react';
import cytoscape from 'cytoscape';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

const DEFAULT_TABS = [
  { id: 'go_bp', label: 'GO - Biological Process' },
  { id: 'go_cc', label: 'GO - Cellular Component' },
  { id: 'go_mf', label: 'GO - Molecular Function' },
  { id: 'kegg', label: 'KEGG Pathways' },
];

const truncateLabel = (label, maxLength = 36) => (
  label.length > maxLength ? `${label.slice(0, maxLength - 3)}...` : label
);

const EmptyState = ({ error = false, message }) => (
  <div
    className={`min-h-[280px] flex flex-col items-center justify-center gap-3 rounded-lg border p-6 text-center ${
      error
        ? 'border-red-200 bg-red-50 text-red-800'
        : 'border-slate-200 bg-slate-50 text-slate-700'
    }`}
  >
    <div className={`flex h-11 w-11 items-center justify-center rounded-full ${
      error ? 'bg-red-100' : 'bg-slate-200'
    }`}>
      {error ? <XCircle className="h-6 w-6" /> : <AlertTriangle className="h-6 w-6" />}
    </div>
    <p className="max-w-md text-sm font-medium">{message}</p>
  </div>
);

function NetworkLegend({ minGenes, maxGenes, minLogp, maxLogp }) {
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-10 grid gap-2 rounded-md border border-slate-200 bg-white/95 px-3 py-2 text-[10px] text-slate-600 shadow-sm backdrop-blur-sm sm:grid-cols-3 sm:items-center sm:gap-4">
      <div>
        <div className="mb-1 font-semibold text-slate-700">Significance (-log10 p)</div>
        <div className="h-2 w-28 rounded-sm bg-gradient-to-r from-blue-200 to-blue-900" />
        <div className="mt-0.5 flex justify-between font-mono">
          <span>{minLogp.toFixed(1)}</span>
          <span>{maxLogp.toFixed(1)}</span>
        </div>
      </div>

      <div>
        <div className="mb-1 font-semibold text-slate-700">Pathway genes</div>
        <div className="flex h-7 items-end gap-3">
          <span className="h-3 w-3 rounded-full border border-blue-300 bg-blue-500" />
          <span className="h-6 w-6 rounded-full border border-blue-300 bg-blue-700" />
        </div>
        <div className="flex w-12 justify-between font-mono">
          <span>{minGenes}</span>
          <span>{maxGenes}</span>
        </div>
      </div>

      <div>
        <div className="mb-1 font-semibold text-slate-700">Pathway overlap</div>
        <div className="space-y-1.5 pt-1">
          <div className="h-px w-16 bg-slate-400" />
          <div className="h-1 w-16 rounded-full bg-slate-500" />
        </div>
        <div className="mt-1 text-slate-500">thicker = stronger</div>
      </div>
    </div>
  );
}

function NetworkTooltip({ tooltip }) {
  if (!tooltip) return null;

  const { type, data } = tooltip;
  return (
    <div className="pointer-events-none absolute right-3 top-3 z-20 w-[min(290px,calc(100%-24px))] rounded-md border border-slate-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur-sm">
      {type === 'node' ? (
        <>
          <div className="font-semibold leading-snug text-slate-900">{data.fullLabel}</div>
          <div className="mt-1 font-mono text-[10px] text-slate-500">{data.id}</div>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px]">
            <dt className="text-slate-500">p-value</dt>
            <dd className="text-right font-mono font-semibold text-slate-800">
              {Number(data.pvalue).toExponential(2)}
            </dd>
            <dt className="text-slate-500">-log10(p)</dt>
            <dd className="text-right font-mono font-semibold text-slate-800">
              {Number(data.logp).toFixed(3)}
            </dd>
            <dt className="text-slate-500">Genes</dt>
            <dd className="text-right font-mono font-semibold text-slate-800">{data.nGenes}</dd>
            {data.strongestOverlap != null && (
              <>
                <dt className="text-slate-500">Max overlap</dt>
                <dd className="text-right font-mono font-semibold text-slate-800">
                  {(Number(data.strongestOverlap) * 100).toFixed(0)}%
                </dd>
              </>
            )}
          </dl>
        </>
      ) : (
        <>
          <div className="font-semibold leading-snug text-slate-900">
            {data.sourceLabel} <span className="text-slate-400">to</span> {data.targetLabel}
          </div>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px]">
            <dt className="text-slate-500">Overlap</dt>
            <dd className="text-right font-mono font-semibold text-slate-800">
              {(Number(data.overlap) * 100).toFixed(1)}%
            </dd>
            <dt className="text-slate-500">Shared genes</dt>
            <dd className="text-right font-mono font-semibold text-slate-800">{data.shared}</dd>
          </dl>
        </>
      )}
    </div>
  );
}

function VeinGraph({ nodes, edges }) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);
  const [tooltip, setTooltip] = useState(null);

  const metrics = useMemo(() => {
    const geneCounts = nodes.map((node) => Number(node.nGenes) || 1);
    const logpValues = nodes.map((node) => Number(node.logp) || 0);
    const minGenes = Math.min(...geneCounts);
    const maxGenes = Math.max(...geneCounts);
    const minLogp = Math.min(...logpValues);
    const maxLogp = Math.max(...logpValues);

    return {
      minGenes,
      maxGenes,
      minLogp,
      maxLogp,
      geneScaleMax: maxGenes === minGenes ? minGenes + 1 : maxGenes,
      logpScaleMax: maxLogp === minLogp ? minLogp + 1 : maxLogp,
    };
  }, [nodes]);

  const elements = useMemo(() => {
    const labels = new Map(nodes.map((node) => [node.id, node.label || node.id]));
    const strongestOverlap = new Map();

    edges.forEach((edge) => {
      const value = Number(edge.overlap) || 0;
      strongestOverlap.set(edge.source, Math.max(strongestOverlap.get(edge.source) || 0, value));
      strongestOverlap.set(edge.target, Math.max(strongestOverlap.get(edge.target) || 0, value));
    });

    return [
      ...nodes.map((node) => {
        const fullLabel = node.label || node.id || '';
        return {
          group: 'nodes',
          data: {
            ...node,
            nGenes: Number(node.nGenes) || 1,
            logp: Number(node.logp) || 0,
            pvalue: Number(node.pvalue),
            fullLabel,
            displayLabel: truncateLabel(fullLabel),
            strongestOverlap: strongestOverlap.get(node.id),
          },
        };
      }),
      ...edges.map((edge, index) => ({
        group: 'edges',
        data: {
          ...edge,
          id: edge.id || `${edge.source}-${edge.target}-${index}`,
          overlap: Number(edge.overlap) || 0,
          shared: Number(edge.shared) || 0,
          sourceLabel: labels.get(edge.source) || edge.source,
          targetLabel: labels.get(edge.target) || edge.target,
        },
      })),
    ];
  }, [edges, nodes]);

  const stylesheet = useMemo(() => [
    {
      selector: 'node',
      style: {
        'background-color': `mapData(logp, ${metrics.minLogp}, ${metrics.logpScaleMax}, #bfdbfe, #1e3a8a)`,
        width: `mapData(nGenes, ${metrics.minGenes}, ${metrics.geneScaleMax}, 34, 78)`,
        height: `mapData(nGenes, ${metrics.minGenes}, ${metrics.geneScaleMax}, 34, 78)`,
        shape: 'ellipse',
        label: 'data(displayLabel)',
        color: '#0f172a',
        'font-size': '10px',
        'font-weight': 600,
        'font-family': 'Inter, sans-serif',
        'text-wrap': 'wrap',
        'text-max-width': 130,
        'text-valign': 'bottom',
        'text-margin-y': 8,
        'text-background-color': '#f8fafc',
        'text-background-opacity': 0.9,
        'text-background-padding': 2,
        'text-background-shape': 'roundrectangle',
        'border-width': 2,
        'border-color': '#eff6ff',
        'transition-property': 'background-color, border-color, border-width, opacity',
        'transition-duration': '180ms',
      },
    },
    {
      selector: 'edge',
      style: {
        width: 'mapData(overlap, 0, 1, 0.8, 5.5)',
        'line-color': '#64748b',
        'curve-style': 'bezier',
        'line-cap': 'round',
        opacity: 0.32,
        'transition-property': 'line-color, width, opacity',
        'transition-duration': '180ms',
      },
    },
    {
      selector: 'node:selected, node.highlighted',
      style: {
        'border-color': '#0891b2',
        'border-width': 4,
        'overlay-color': '#06b6d4',
        'overlay-opacity': 0.08,
      },
    },
    {
      selector: 'edge.highlighted, edge.hovered, edge:active',
      style: {
        'line-color': '#2563eb',
        opacity: 0.9,
      },
    },
    { selector: 'node.faded', style: { opacity: 0.22 } },
    { selector: 'edge.faded', style: { opacity: 0.05 } },
  ], [metrics]);

  useEffect(() => {
    if (!containerRef.current || !elements.length) return undefined;

    const cy = cytoscape({
      container: containerRef.current,
      elements,
      style: stylesheet,
      layout: {
        name: 'cose',
        animate: false,
        fit: true,
        padding: 64,
        idealEdgeLength: 150,
        nodeOverlap: 48,
        nodeRepulsion: () => 12000,
        gravity: 0.12,
        componentSpacing: 120,
        nestingFactor: 1.2,
        numIter: 250,
      },
      minZoom: 0.25,
      maxZoom: 3,
      wheelSensitivity: 0.25,
      boxSelectionEnabled: false,
      autoungrabify: false,
    });

    cyRef.current = cy;

    const clearHighlight = () => {
      cy.elements().removeClass('highlighted faded');
    };

    cy.on('tap', 'node', (event) => {
      const node = event.target;
      const edgesForNode = node.connectedEdges();
      const neighbors = edgesForNode.connectedNodes();
      clearHighlight();
      node.addClass('highlighted');
      edgesForNode.addClass('highlighted');
      neighbors.addClass('highlighted');
      cy.elements().not(node).not(edgesForNode).not(neighbors).addClass('faded');
    });

    cy.on('tap', (event) => {
      if (event.target === cy) clearHighlight();
    });

    cy.on('mouseover', 'node', (event) => {
      containerRef.current.style.cursor = 'grab';
      setTooltip({ type: 'node', data: event.target.data() });
    });
    cy.on('mouseout', 'node', () => {
      containerRef.current.style.cursor = 'default';
      setTooltip(null);
    });
    cy.on('mouseover', 'edge', (event) => {
      containerRef.current.style.cursor = 'pointer';
      event.target.addClass('hovered');
      setTooltip({ type: 'edge', data: event.target.data() });
    });
    cy.on('mouseout', 'edge', (event) => {
      containerRef.current.style.cursor = 'default';
      event.target.removeClass('hovered');
      setTooltip(null);
    });

    let resizeFrame;
    const resizeGraph = () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        cy.resize();
        cy.fit(undefined, 56);
      });
    };
    const resizeObserver = new ResizeObserver(resizeGraph);
    resizeObserver.observe(containerRef.current);

    return () => {
      cancelAnimationFrame(resizeFrame);
      resizeObserver.disconnect();
      cy.destroy();
      cyRef.current = null;
    };
  }, [elements, stylesheet]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-slate-50 shadow-inner">
      <div ref={containerRef} className="h-[440px] w-full lg:h-[520px]" />
      <NetworkLegend {...metrics} />
      <NetworkTooltip tooltip={tooltip} />
    </div>
  );
}

export default function EnrichmentNetworkPanel({
  enrichmentByType,
  tabs = DEFAULT_TABS,
  overlap = 0.2,
  maxNodes = 25,
}) {
  const [activeTab, setActiveTab] = useState('go_bp');
  const activeEnrichment = enrichmentByType?.[activeTab];
  const error = activeEnrichment?.status === 'error'
    ? activeEnrichment.message || 'Không thể tạo enrichment network.'
    : null;

  const { nodes, edges, totalPathways } = useMemo(() => {
    const records = Array.isArray(enrichmentByType?.[activeTab]?.results)
      ? enrichmentByType[activeTab].results
      : [];
    const topRecords = [...records]
      .sort((a, b) => {
        const pvalueA = Number(a.p_value);
        const pvalueB = Number(b.p_value);
        return (Number.isFinite(pvalueA) ? pvalueA : 1) - (Number.isFinite(pvalueB) ? pvalueB : 1);
      })
      .slice(0, maxNodes);

    const pathways = topRecords.map((record) => {
      const genes = new Set(
        (Array.isArray(record.genes) ? record.genes : [])
          .map((gene) => String(gene).trim().toUpperCase())
          .filter(Boolean),
      );
      const rawPvalue = Number(record.p_value);
      const pvalue = Number.isFinite(rawPvalue) ? rawPvalue : 1;

      return {
        genes,
        node: {
          id: record.id,
          label: record.description || record.id,
          nGenes: Number(record.gene_count) || genes.size,
          pvalue,
          logp: -Math.log10(Math.max(pvalue, 1e-300)),
          nodeType: 'pathway',
        },
      };
    }).filter(({ node }) => node.id);

    const networkEdges = [];
    for (let i = 0; i < pathways.length; i += 1) {
      for (let j = i + 1; j < pathways.length; j += 1) {
        const pathwayA = pathways[i];
        const pathwayB = pathways[j];
        const smallerSet = pathwayA.genes.size <= pathwayB.genes.size
          ? pathwayA.genes
          : pathwayB.genes;
        const largerSet = smallerSet === pathwayA.genes ? pathwayB.genes : pathwayA.genes;
        let shared = 0;

        smallerSet.forEach((gene) => {
          if (largerSet.has(gene)) shared += 1;
        });

        const minSize = Math.min(pathwayA.genes.size, pathwayB.genes.size);
        const overlapScore = minSize > 0 ? shared / minSize : 0;
        if (shared >= 2 && overlapScore >= overlap) {
          networkEdges.push({
            source: pathwayA.node.id,
            target: pathwayB.node.id,
            overlap: Math.round(overlapScore * 1000) / 1000,
            shared,
          });
        }
      }
    }

    return {
      nodes: pathways.map(({ node }) => node),
      edges: networkEdges,
      totalPathways: records.length,
    };
  }, [activeTab, enrichmentByType, maxNodes, overlap]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[42px] rounded-lg border px-3 py-2 text-center font-sans text-xs font-semibold leading-snug transition-all ${
              activeTab === tab.id
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm'
                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && <EmptyState error message={error} />}

      {!error && !nodes.length && (
        <EmptyState message={activeEnrichment?.message || 'Không có pathway đạt ngưỡng ý nghĩa.'} />
      )}

      {!error && nodes.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-800">Pathway similarity network</p>
              <p className="text-xs text-slate-500">
                {nodes.length} pathways, {edges.length} overlap connections
              </p>
              {totalPathways > nodes.length && (
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Showing top {nodes.length} of {totalPathways} pathways (by p-value)
                </p>
              )}
            </div>
            <span className="flex items-center gap-1 rounded border border-green-200 bg-green-100 px-2 py-1 text-xs font-medium text-green-800">
              <CheckCircle2 className="h-3 w-3" />
              Thành công
            </span>
          </div>

          <VeinGraph nodes={nodes} edges={edges} />

          {!edges.length && (
            <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Các pathway được hiển thị độc lập vì không có cặp nào overlap trên ngưỡng {overlap}.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
