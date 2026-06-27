import { useState, useMemo, lazy, Suspense } from 'react';
import { Activity, Loader2, AlertTriangle, XCircle, CheckCircle2, ExternalLink } from 'lucide-react';
import VennDiagram from '../components/VennDiagram.jsx';

const NetworkGraph = lazy(() => import('../components/NetworkGraph.jsx'));
const PlotlyChart = lazy(() => import('../components/VGNPlotly.jsx'));
const EnrichmentNetworkPanel = lazy(() => import('../components/EnrichmentNetworkPanel.jsx'));

const API = import.meta.env.VITE_API_URL || '/api';

const DEMO_GENES = ['TNF', 'EGFR', 'PIK3CA', 'NOS3', 'CASP3', 'MAPK1', 'PTGS2', 'PDE4D', 'ACHE', 'ESR1', 'GSK3B'];

// Demo bio-format input sent to the R microservice for the Venn analysis.
// Stands in for an uploaded gene-list file (compound targets / screened targets /
// disease-associated genes); R adds the `pathway` set from its enrichment.
const DEMO_VENN_INPUT = {
  compound: ['TNF', 'EGFR', 'PIK3CA', 'MAPK1', 'PTGS2', 'ACHE', 'GSK3B'],
  target: ['EGFR', 'PIK3CA', 'MAPK1', 'NOS3', 'CASP3', 'ESR1', 'GSK3B'],
  disease: ['TNF', 'PIK3CA', 'MAPK1', 'PTGS2', 'PDE4D', 'CASP3', 'NOS3'],
};

const ENRICHMENT_TYPES = [
  { id: 'go_bp', label: 'GO - Biological Process' },
  { id: 'go_cc', label: 'GO - Cellular Component' },
  { id: 'go_mf', label: 'GO - Molecular Function' },
  { id: 'kegg', label: 'KEGG Pathways' },
];

const EMPTY_TERM_MESSAGE = 'Không có term đạt ngưỡng';
const EMPTY_NETWORK_MESSAGE = 'Không có PPI network từ STRING';

const UNIPROT_BY_GENE = {
  TNF: 'P01375',
  EGFR: 'P00533',
  PIK3CA: 'P42336',
  NOS3: 'P29474',
  CASP3: 'P42574',
  MAPK1: 'P28482',
  PTGS2: 'P35354',
  PDE4D: 'Q08499',
  ACHE: 'P22303',
  ESR1: 'P03372',
  GSK3B: 'P49841',
};

const getProteinLinks = (gene) => {
  const symbol = String(gene || '').trim().toUpperCase();
  if (!symbol) return null;

  const uniprotId = UNIPROT_BY_GENE[symbol];
  return {
    gene: symbol,
    genecards: `https://www.genecards.org/cgi-bin/carddisp.pl?gene=${symbol}`,
    uniprot: uniprotId
      ? `https://www.uniprot.org/uniprotkb/${uniprotId}`
      : `https://www.uniprot.org/uniprotkb?query=${symbol}+AND+organism_id:9606`,
    ncbi: `https://www.ncbi.nlm.nih.gov/gene/?term=${symbol}[sym]+AND+human[orgn]`,
    string: `https://string-db.org/cgi/network.pl?identifier=${symbol}`,
    drugbank: `https://go.drugbank.com/unearth/q?searcher=drugs&query=${symbol}`,
  };
};

const extractGenesFromResult = (result) => {
  const genes = Array.isArray(result?.meta?.genes) ? result.meta.genes : [];
  if (genes.length) {
    return [...new Set(genes.map((gene) => String(gene).trim().toUpperCase()).filter(Boolean))].sort();
  }

  const nodes = Array.isArray(result?.network?.nodes) ? result.network.nodes : [];
  const fromNodes = nodes
    .map((node) => node?.data?.id || node?.data?.label || node?.id || node?.label)
    .filter(Boolean)
    .map((gene) => String(gene).trim().toUpperCase());

  return [...new Set(fromNodes)].sort();
};

const StatusBadge = ({ status }) => {
  const colors = {
    ok: 'bg-green-100 text-green-800 border-green-200',
    empty: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    error: 'bg-red-100 text-red-800 border-red-200',
  };
  const icons = {
    ok: <CheckCircle2 className="h-3 w-3" />,
    empty: <AlertTriangle className="h-3 w-3" />,
    error: <XCircle className="h-3 w-3" />,
  };
  const labels = {
    ok: 'Thành công',
    empty: 'Không có dữ liệu',
    error: 'Lỗi',
  };

  return (
    <span className={`flex items-center gap-1 px-2 py-1 rounded border text-xs font-medium ${colors[status] || 'bg-gray-100'}`}>
      {icons[status]}
      {labels[status] || status}
    </span>
  );
};

const LoadingPanel = ({ message }) => (
  <div className="min-h-[260px] flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-gray-200 bg-gray-50 text-center">
    <Loader2 className="h-6 w-6 animate-spin text-secondary" />
    <p className="text-sm font-medium text-gray-700">{message}</p>
  </div>
);

const EmptyPanel = ({ message, type = 'warning' }) => {
  const isError = type === 'error';
  return (
    <div className={`${isError ? 'bg-red-50 border-red-200 text-red-800' : 'bg-yellow-50 border-yellow-200 text-yellow-800'} p-4 border rounded-lg text-center`}>
      {isError ? (
        <XCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
      ) : (
        <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
      )}
      <p className="text-sm">{message}</p>
    </div>
  );
};

const EnrichmentPanel = ({ data, type, loading }) => {
  const terms = useMemo(() => (Array.isArray(data?.results) ? data.results : []), [data]);

  const plotlyData = useMemo(() => {
    if (!terms.length) return [];
    const sorted = [...terms]
      .sort((a, b) => (a.p_value || 1) - (b.p_value || 1))
      .slice(0, 15);

    return [{
      type: 'bar',
      x: sorted.map((r) => -Math.log10(r.p_value || 0.000001)),
      y: sorted.map((r) => (r.description || '-').substring(0, 50)),
      orientation: 'h',
      marker: {
        color: sorted.map((_, i) => `rgba(56, 189, 248, ${0.9 - i * 0.02})`),
      },
      text: sorted.map((r) => r.gene_count || 0),
      textposition: 'auto',
      hovertemplate: '%{y}: %{x:.2f} (-log10 p-value)<br>Số gene: %{text}<extra></extra>',
    }];
  }, [terms]);

  const plotlyLayout = {
    margin: { t: 10, r: 20, b: 40, l: 200 },
    height: 300,
    yaxis: { autorange: 'reversed', tickfont: { size: 10 } },
  };

  if (data?.status === 'error') {
    return <EmptyPanel type="error" message={data.message || 'R service trả lỗi khi phân tích enrichment'} />;
  }

  if (!data || data.status === 'empty' || !terms.length) {
    return <EmptyPanel message={data?.message || EMPTY_TERM_MESSAGE} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-gray-900 text-sm">{ENRICHMENT_TYPES.find((t) => t.id === type)?.label}</h3>
        <StatusBadge status={data.status} />
      </div>

      <Suspense fallback={<div className="h-64 bg-gray-50 rounded-lg" />}>
        <PlotlyChart data={plotlyData} layout={plotlyLayout} config={{ displayModeBar: false }} />
      </Suspense>

      <div className="border border-gray-200 rounded-lg overflow-hidden max-h-64 overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 sticky top-0">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">ID</th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Description</th>
              <th className="px-4 py-2 text-center text-xs font-semibold text-gray-600">Số gene</th>
              <th className="px-4 py-2 text-right text-xs font-semibold text-gray-600">p-value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {terms.slice(0, 20).map((term, index) => (
              <tr key={`${term.id || term.description || 'term'}-${index}`} className="hover:bg-gray-50">
                <td className="px-4 py-2 text-xs font-mono text-gray-600">{term.id || '-'}</td>
                <td className="px-4 py-2 text-xs text-gray-700">{term.description || '-'}</td>
                <td className="px-4 py-2 text-xs text-center font-bold">{term.gene_count || '-'}</td>
                <td className="px-4 py-2 text-xs text-right font-mono text-purple-700">
                  {typeof term.p_value === 'number' ? term.p_value.toExponential(2) : '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const ProteinLinksPanel = ({ genes }) => {
  const proteins = useMemo(
    () => genes.map(getProteinLinks).filter(Boolean),
    [genes],
  );

  if (!proteins.length) {
    return <EmptyPanel message="Không có danh sách protein từ kết quả phân tích" />;
  }

  const LinkCell = ({ href, label }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:text-primary hover:underline"
    >
      {label}
      <ExternalLink className="h-3 w-3" />
    </a>
  );

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Protein</th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">GeneCards</th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">UniProt</th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">NCBI Gene</th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">STRING</th>
              <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">DrugBank</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {proteins.map((protein) => (
              <tr key={protein.gene} className="hover:bg-gray-50">
                <td className="px-4 py-2 text-xs font-mono font-bold text-slate-text">{protein.gene}</td>
                <td className="px-4 py-2">
                  <LinkCell href={protein.genecards} label="GeneCards" />
                </td>
                <td className="px-4 py-2">
                  <LinkCell href={protein.uniprot} label="UniProt" />
                </td>
                <td className="px-4 py-2">
                  <LinkCell href={protein.ncbi} label="NCBI" />
                </td>
                <td className="px-4 py-2">
                  <LinkCell href={protein.string} label="STRING" />
                </td>
                <td className="px-4 py-2">
                  <LinkCell href={protein.drugbank} label="DrugBank" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const NetworkPanel = ({ data, loading }) => {
  const nodes = Array.isArray(data?.nodes) ? data.nodes : [];
  const edges = Array.isArray(data?.edges) ? data.edges : [];

  if (loading) {
    return <LoadingPanel message="Đang dựng PPI network từ STRING" />;
  }

  if (data?.status === 'error') {
    return <EmptyPanel type="error" message={data.message || 'STRING trả lỗi khi tạo PPI network'} />;
  }

  if (!data || data.status === 'empty' || !nodes.length || !edges.length) {
    return <EmptyPanel message={data?.message || EMPTY_NETWORK_MESSAGE} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-gray-900 text-sm">PPI Network</h3>
        <StatusBadge status={data.status} />
      </div>

      <div className="flex flex-wrap gap-4 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-amber-400" />
          <span className="text-gray-700">Gene</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded-full bg-red-500 border-2 border-red-300" />
          <span className="text-gray-700">Hub gene</span>
        </div>
      </div>

      <Suspense fallback={<div className="h-96 bg-gray-50 rounded-lg" />}>
        <NetworkGraph
          elements={{ nodes, edges }}
          layout="cose"
          width="100%"
          height={380}
        />
      </Suspense>

      {data.hub_genes?.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <h4 className="font-semibold text-amber-800 text-xs mb-2">Hub genes (top {data.hub_genes.length})</h4>
          <div className="flex flex-wrap gap-2">
            {data.hub_genes.map((hub) => (
              <span key={hub.gene} className="bg-white border border-amber-300 rounded-full px-3 py-1 text-xs font-bold">
                {hub.gene} (degree: {hub.degree})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Network-pharmacology Venn: overlap of compound / target / disease / pathway gene sets.
// The gene sets come from the R microservice response (`result.venn`); pathway is
// computed by R from the enrichment, the other sets arrive as the bio-format input.
const VENN_SET_MAP = {
  compound: { label: 'Compound', color: '#2E90FF' },
  target: { label: 'Target', color: '#1D9E75' },
  disease: { label: 'Disease', color: '#E24B4A' },
  pathway: { label: 'Pathway', color: '#EF9F27' },
};

const VENN_PANELS = [
  {
    id: 'compound-target',
    title: 'Compound – Target',
    keys: ['compound', 'target'],
    note: 'Giao giữa target dự đoán của hợp chất và bộ target sàng lọc.',
  },
  {
    id: 'compound-target-disease',
    title: 'Compound – Target – Disease',
    keys: ['compound', 'target', 'disease'],
    note: 'Bổ sung gene liên quan bệnh để khoanh vùng target trị liệu tiềm năng.',
  },
  {
    id: 'compound-target-disease-pathway',
    title: 'Compound – Target – Disease – Pathway',
    keys: ['compound', 'target', 'disease', 'pathway'],
    note: 'Tích hợp thêm gene thuộc pathway làm giàu (R tính từ enrichment).',
  },
];

const buildVennSets = (venn, keys) => keys
  .map((key) => {
    const def = VENN_SET_MAP[key];
    const values = new Set(
      (Array.isArray(venn?.[key]) ? venn[key] : [])
        .map((gene) => String(gene).trim().toUpperCase())
        .filter(Boolean),
    );
    return { key, label: def.label, color: def.color, values };
  })
  .filter((set) => set.values.size > 0);

const VennPanel = ({ venn, keys, note }) => {
  const sets = useMemo(() => buildVennSets(venn, keys), [venn, keys]);

  if (sets.length < 2) {
    return <EmptyPanel message="Chưa đủ tập gene từ R service để dựng biểu đồ Venn này." />;
  }

  return (
    <div className="space-y-3">
      <p className="text-xs leading-5 text-muted-data">{note}</p>
      <VennDiagram sets={sets} />
    </div>
  );
};

export default function NetworkPharmacology() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('go_bp');
  const [resultsTab, setResultsTab] = useState('gene-analysis');

  const handleRunAnalysis = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API}/r/analyze/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets: DEMO_GENES, engine: 'gprofiler', venn_input: DEMO_VENN_INPUT }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setResult(data);
        setError(data.error || 'R service không trả về kết quả hợp lệ.');
        return;
      }

      setResult(data);
    } catch {
      setError('Không kết nối được máy chủ.');
    } finally {
      setLoading(false);
    }
  };

  const activeEnrichment = result?.enrichment?.[activeTab] || {
    status: 'empty',
    message: EMPTY_TERM_MESSAGE,
    results: [],
  };
  const hasAnalysisPayload = Boolean(result?.enrichment && result?.network);
  const analysisGenes = useMemo(() => {
    const genes = extractGenesFromResult(result);
    return genes.length ? genes : DEMO_GENES;
  }, [result]);

  return (
    <div className="page-shell py-2">
      <div className="page-heading">
        <span className="eyebrow">Bioinformatics analysis</span>
        <h1>Bioinformatics Analysis</h1>
        <p>
          Functional enrichment, STRING PPI network, gene-set overlap (Venn) and pathway-similarity analysis for Vietnamese Ginseng saponin targets.
        </p>
      </div>

      <div className="surface-panel flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-primary">Demo target set</p>
          <p className="mt-1 text-xs leading-5 text-muted-data">
            Analyze {DEMO_GENES.length} curated genes across enrichment and STRING interactions.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunAnalysis}
          disabled={loading}
          className={`min-h-12 rounded-xl px-6 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-all ${
            loading
              ? 'bg-gray-200 text-gray-500 cursor-wait'
              : 'bg-primary hover:-translate-y-0.5 hover:bg-deep-forest text-white shadow-md'
          }`}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang phân tích...
            </>
          ) : (
            <>
              <Activity className="h-4 w-4" />
              Chạy phân tích
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg flex items-center gap-2">
          <XCircle className="h-5 w-5 flex-shrink-0" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {hasAnalysisPayload && (
        <>
          <div className="inline-flex w-full gap-1 rounded-xl border border-primary/10 bg-white p-1 shadow-sm sm:w-auto">
            {[
              ['gene-analysis', 'Phân tích gen'],
              ['external-links', 'Liên kết ngoài'],
            ].map(([tab, label]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setResultsTab(tab)}
                className={`min-h-10 flex-1 whitespace-nowrap rounded-lg px-4 py-2 font-sans text-xs font-bold transition-all sm:flex-none ${
                  resultsTab === tab
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-slate-text/60 hover:bg-mist hover:text-primary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className={resultsTab === 'gene-analysis' ? 'space-y-6' : 'hidden'}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <div className="surface-panel h-full p-5">
                <h2 className="font-sans text-sm font-bold text-primary flex items-center gap-2 mb-4">
                  <Activity className="h-4.5 w-4.5 text-secondary" />
                  PANEL A - Enrichment
                </h2>

                <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-4 gap-2 mb-4">
                  {ENRICHMENT_TYPES.map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`min-h-[42px] rounded-lg border px-3 py-2 font-sans text-xs font-semibold leading-snug transition-all text-center ${
                        activeTab === tab.id
                          ? 'bg-mist text-primary border-secondary/30 shadow-sm'
                          : 'bg-white text-gray-600 border-gray-200 hover:text-gray-900 hover:border-gray-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <EnrichmentPanel data={activeEnrichment} type={activeTab} loading={loading} />
              </div>

              <div className="surface-panel h-full p-5">
                <h2 className="font-sans text-sm font-bold text-primary flex items-center gap-2 mb-4">
                  <Activity className="h-4.5 w-4.5 text-blue-600" />
                  PANEL B - PPI Network
                </h2>

                <NetworkPanel data={result?.network} loading={loading} />
              </div>
            </div>

            <div className="surface-panel p-5">
              <h2 className="font-sans text-sm font-bold text-primary flex items-center gap-2 mb-4">
                <Activity className="h-4.5 w-4.5 text-emerald-600" />
                Enrichment Network
              </h2>
              <Suspense fallback={<div className="h-[420px] rounded-lg bg-gray-50" />}>
                <EnrichmentNetworkPanel enrichmentByType={result.enrichment} tabs={ENRICHMENT_TYPES} />
              </Suspense>
            </div>

            <div className="space-y-4">
              <div>
                <h2 className="font-sans text-sm font-bold text-primary flex items-center gap-2">
                  <Activity className="h-4.5 w-4.5 text-purple-600" />
                  Venn — Network Pharmacology
                </h2>
                <p className="mt-1 font-sans text-xs text-muted-data">
                  Tập gene Compound / Target / Disease / Pathway do R microservice trả về qua HTTPS — mỗi mức là một panel riêng.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
                {VENN_PANELS.map((panel) => (
                  <div key={panel.id} className="surface-panel h-full p-5">
                    <h3 className="font-sans text-sm font-bold text-primary mb-3">{panel.title}</h3>
                    <VennPanel venn={result.venn} keys={panel.keys} note={panel.note} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={`${resultsTab === 'external-links' ? '' : 'hidden'} surface-panel p-5`}>
            <h2 className="font-sans text-sm font-bold text-primary flex items-center gap-2 mb-4">
              <ExternalLink className="h-4.5 w-4.5 text-emerald-600" />
              Protein Links
            </h2>
            <p className="font-sans text-xs text-muted-data mb-4">
              Liên kết tham chiếu ngoài cho từng protein target trong phân tích.
            </p>
            <ProteinLinksPanel genes={analysisGenes} />
          </div>
        </>
      )}
    </div>
  );
}
