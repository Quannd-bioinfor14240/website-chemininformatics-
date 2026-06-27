import { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Play, RefreshCw, AlertTriangle, XCircle } from 'lucide-react';

const VGNChart = lazy(() => import('../components/VGNChart.jsx'));
const ExternalIntegrationsPanel = lazy(() => import('../components/ExternalIntegrationsPanel.jsx'));

const API = import.meta.env.VITE_API_URL || '/api';

// Helper to format values: show N/A if null/undefined
const formatValue = (value, unit = '') => {
  if (value === null || value === undefined || value === 'N/A') {
    return 'N/A';
  }
  return `${value}${unit}`;
};

const formatRawValue = (value) => {
  if (value === null || value === undefined) return 'N/A';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

export default function ADMETPrediction() {
  const navigate = useNavigate();
  const location = useLocation();

  const [presets, setPresets] = useState([]);
  const [presetsLoading, setPresetsLoading] = useState(true);
  const [selectedPresetId, setSelectedPresetId] = useState('VGN-015');
  const preset = presets.find((c) => c.id === selectedPresetId) || presets[0];

  const [smilesInput, setSmilesInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentResult, setCurrentResult] = useState(null);
  const [smilesError, setSmilesError] = useState(null);

  useEffect(() => {
    fetch(`${API}/presets/`)
      .then((r) => r.json())
      .then((data) => setPresets(data.results || []))
      .catch(() => setPresets([]))
      .finally(() => setPresetsLoading(false));
  }, []);

  useEffect(() => {
    if (preset && !smilesInput) {
      setSmilesInput(preset.smiles);
      runPrediction(preset.smiles);
    }
  }, [preset]); // eslint-disable-line react-hooks/exhaustive-deps

  const runPrediction = async (smiles) => {
    if (!smiles.trim()) {
      setSmilesError('Vui lòng nhập chuỗi SMILES');
      return;
    }
    setSmilesError(null);
    setLoading(true);

    try {
      const response = await fetch(`${API}/predict-admet/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smiles }),
      });
      const data = await response.json();
      setCurrentResult(response.ok ? data : {
        ...data,
        error: data.error || `ADMET request failed (${response.status})`,
      });
    } catch (error) {
      setCurrentResult({
        error: 'Không thể kết nối đến máy chủ',
        source: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePresetSelect = (id) => {
    setSelectedPresetId(id);
    const target = presets.find((c) => c.id === id);
    if (target) {
      setSmilesInput(target.smiles);
      runPrediction(target.smiles);
    }
  };

  const activeTab = location.pathname === '/admet/swiss' ? 'swiss' : 'admet';

  const handleTabChange = (tab) => {
    navigate(tab === 'admet' ? '/admet' : '/admet/swiss');
  };

  const rawPredictionEntries = Object.entries(currentResult?.rawPredictions || {});

  if (presetsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-electric-blue border-t-transparent animate-spin" />
          <span className="font-mono text-xs text-muted-data">Loading…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell py-2">
      <div className="space-y-5">
        <div className="page-heading">
          <span className="eyebrow">Computational workspace</span>
          <h1>Prediction Tool</h1>
          <p>
            ADMET profiling and target screening for Vietnamese Ginseng compounds.
          </p>
        </div>

        <div className="inline-flex w-full gap-1 rounded-xl border border-primary/10 bg-white p-1 shadow-sm sm:w-auto">
          {[
            ['admet', 'ADMET Prediction'],
            ['swiss', 'SwissTargetPrediction'],
          ].map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => handleTabChange(tab)}
              className={`min-h-10 flex-1 whitespace-nowrap rounded-lg px-4 py-2 font-sans text-xs font-bold transition-all sm:flex-none ${
                activeTab === tab
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-slate-text/60 hover:bg-mist hover:text-primary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'admet' && (
        <div className="space-y-6">
          {/* Warning/Error banners */}
          {currentResult?.error && (
            <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center gap-3">
              <XCircle className="h-5 w-5 flex-shrink-0" />
              <span className="font-medium flex-1">{currentResult.error}</span>
              <button
                type="button"
                onClick={() => runPrediction(smilesInput)}
                disabled={loading || !smilesInput.trim()}
                className="flex-shrink-0 inline-flex items-center gap-1.5 border border-red-300 bg-white px-3 py-1.5 rounded text-xs font-bold hover:bg-red-100 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Retry
              </button>
            </div>
          )}
          {currentResult?.warning && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 flex-shrink-0" />
              <span className="font-medium">{currentResult.warning}</span>
            </div>
          )}
          {smilesError && (
            <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center gap-2">
              <XCircle className="h-5 w-5 flex-shrink-0" />
              <span className="font-medium">{smilesError}</span>
            </div>
          )}

          <section className="surface-panel space-y-4 p-5 sm:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_220px] gap-4">
              <div className="space-y-2">
                <label className="font-sans text-xs font-bold text-primary" htmlFor="admet-smiles">
                  SMILES
                </label>
                <textarea
                  id="admet-smiles"
                  value={smilesInput}
                  onChange={(e) => {
                    setSmilesInput(e.target.value);
                    setSmilesError(null);
                  }}
                  rows={3}
                  spellCheck="false"
                  placeholder="Paste a canonical SMILES string"
                  className="w-full resize-y rounded-xl border border-primary/10 bg-background p-3.5 font-mono text-xs leading-relaxed text-slate-text outline-none transition-all focus:border-electric-blue focus:ring-2 focus:ring-electric-blue/15"
                />
                <p className="text-[11px] leading-5 text-muted-data">
                  Use a canonical SMILES string or select a curated sample compound.
                </p>
              </div>

              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="font-sans text-xs font-bold text-primary">Sample compound</span>
                  <select
                    value={selectedPresetId}
                    onChange={(e) => handlePresetSelect(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-primary/10 bg-white p-2.5 font-sans text-xs text-slate-text outline-none"
                  >
                    {presets.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={() => runPrediction(smilesInput)}
                  disabled={loading || !smilesInput.trim()}
                  className={`min-h-11 w-full rounded-xl px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    loading || !smilesInput.trim()
                      ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                      : 'bg-primary hover:bg-deep-forest text-white shadow-sm'
                  }`}
                >
                  {loading ? (
                    <>
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      Running…
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-white" />
                      Run prediction
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>

          {currentResult && !currentResult.error && (
            <>
              {/* Physicochemical Properties Section (new) */}
              <section className="bg-white border border-gray-200/80 rounded-xl p-5 shadow-sm space-y-4">
                <h2 className="font-sans text-sm font-bold text-primary border-b border-gray-100 pb-2">Physicochemical Properties</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-muted-data uppercase tracking-wider font-semibold">Molar Weight</span>
                    <span className="font-mono font-bold text-primary">{formatValue(currentResult.physchem?.molecularWeight, ' g/mol')}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-muted-data uppercase tracking-wider font-semibold">LogP</span>
                    <span className="font-mono font-bold text-primary">{formatValue(currentResult.physchem?.logP)}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-muted-data uppercase tracking-wider font-semibold">TPSA</span>
                    <span className="font-mono font-bold text-primary">{formatValue(currentResult.physchem?.tpsa, ' A^2')}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-muted-data uppercase tracking-wider font-semibold">Lipinski Violations</span>
                    <span className={`font-mono font-bold ${(currentResult.physchem?.lipinskiViolations || 0) <= 1 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatValue(currentResult.physchem?.lipinskiViolations)}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-muted-data uppercase tracking-wider font-semibold">H Donors</span>
                    <span className="font-mono font-bold text-primary">{formatValue(currentResult.physchem?.hDonors)}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-muted-data uppercase tracking-wider font-semibold">H Acceptors</span>
                    <span className="font-mono font-bold text-primary">{formatValue(currentResult.physchem?.hAcceptors)}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] text-muted-data uppercase tracking-wider font-semibold">Rotatable Bonds</span>
                    <span className="font-mono font-bold text-primary">{formatValue(currentResult.physchem?.rotatableBonds)}</span>
                  </div>
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                  <h2 className="font-sans text-sm font-bold text-primary mb-3 flex items-center justify-between">
                    Druglikeness (QED)
                    <span className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">
                      {currentResult.source}
                    </span>
                  </h2>
                  <div className="flex items-end gap-2 mb-4">
                    <span className="font-sans text-4xl font-black text-electric-blue leading-none">
                      {formatValue(currentResult.druglikeness, 0)}
                    </span>
                    <span className="font-sans text-sm text-gray-400 mb-1">/ 1.0</span>
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className={`px-2 py-0.5 rounded font-semibold ${
                      (currentResult.physchem?.lipinskiViolations || 0) <= 1
                        ? 'bg-ginseng-leaf/10 text-ginseng-leaf-dark'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      Rule of 5: {(currentResult.physchem?.lipinskiViolations || 0) <= 1 ? 'Pass' : 'Fail'}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                  <h2 className="font-sans text-sm font-bold text-primary mb-3">ADMET Profile</h2>
                  <Suspense fallback={<div className="h-52 flex items-center justify-center"><div className="h-5 w-5 rounded-full border-2 border-electric-blue border-t-transparent animate-spin" /></div>}>
                    <VGNChart
                      type="radar"
                      height={220}
                      data={{
                        labels: ['Absorption', 'Distribution', 'Metabolism', 'Excretion', 'Toxicity'],
                        datasets: [{
                          label: 'ADMET Score',
                          data: [
                            currentResult.absorption?.hia ? Math.max(0, Math.min(100, currentResult.absorption.hia)) : 0,
                            currentResult.distribution?.ppb ? Math.max(0, Math.min(100, currentResult.distribution.ppb)) : 0,
                            Object.values(currentResult.metabolism || {}).filter((v) => v?.substrate).length * 25,
                            Math.min((parseFloat(currentResult.excretion?.halfLife) || 0) / 20 * 100, 100),
                            Math.min((currentResult.toxicity?.ld50 || 0) / 50, 100),
                          ],
                          backgroundColor: 'rgba(46,144,255,0.15)',
                          borderColor: '#2E90FF',
                          pointBackgroundColor: '#2E90FF',
                          pointBorderColor: '#fff',
                          pointRadius: 4,
                        }],
                      }}
                      options={{
                        scales: {
                          r: {
                            beginAtZero: true,
                            max: 100,
                            ticks: { display: false },
                            grid: { color: 'rgba(0,0,0,0.06)' },
                            pointLabels: { font: { size: 10, family: 'Inter' }, color: '#475569' },
                          },
                        },
                      }}
                    />
                  </Suspense>
                </div>
              </div>

              <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm space-y-3">
                  <h3 className="font-sans text-sm font-bold text-primary border-b border-gray-100 pb-2">Absorption</h3>
                  <div className="space-y-2 text-xs">
                    <Row label="Caco-2" value={formatValue(currentResult.absorption?.caco2, ' log cm/s')} />
                    <Row label="HIA" value={formatValue(currentResult.absorption?.hia, '%')} />
                    <Row label="P-gp substrate" value={
                      currentResult.absorption?.pgpSubstrate === null ? 'N/A' :
                      currentResult.absorption?.pgpSubstrate ? 'Yes' : 'No'
                    } />
                  </div>
                </div>

                <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm space-y-3">
                  <h3 className="font-sans text-sm font-bold text-primary border-b border-gray-100 pb-2">Distribution</h3>
                  <div className="space-y-2 text-xs">
                    <Row label="BBB" value={formatValue(currentResult.distribution?.bbb)} />
                    <Row label="PPB" value={formatValue(currentResult.distribution?.ppb, '%')} />
                    <Row label="log VDss" value={formatValue(currentResult.distribution?.vd)} />
                  </div>
                </div>

                <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm space-y-3">
                  <h3 className="font-sans text-sm font-bold text-primary border-b border-gray-100 pb-2">Metabolism</h3>
                  <div className="space-y-1 text-xs">
                    {Object.entries(currentResult.metabolism || {}).map(([iso, v]) => (
                      <div key={iso} className="flex justify-between gap-2 border-b border-gray-50 py-1">
                        <span className="font-semibold text-slate-text">{iso}</span>
                        <span className="font-mono text-muted-data">
                          {v?.substrate === null ? '–' : v?.substrate ? 'S' : '–'} /
                          {v?.inhibitor === null ? '–' : v?.inhibitor ? 'I' : '–'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm space-y-3">
                  <h3 className="font-sans text-sm font-bold text-primary border-b border-gray-100 pb-2">Excretion</h3>
                  <div className="space-y-2 text-xs">
                    <Row label="t0.5" value={formatValue(currentResult.excretion?.halfLife)} />
                    <Row label="Plasma clearance" value={formatValue(currentResult.excretion?.clearance)} />
                  </div>
                </div>

                <div className="bg-white border border-gray-200 p-4 rounded-xl shadow-sm space-y-3 md:col-span-2 xl:col-span-1">
                  <h3 className="font-sans text-sm font-bold text-primary border-b border-gray-100 pb-2">Toxicity</h3>
                  <div className="space-y-2 text-xs">
                    <Row label="Ames" value={formatValue(currentResult.toxicity?.ames)} />
                    <Row label="DILI" value={formatValue(currentResult.toxicity?.dili)} />
                    <Row label="LD50 oral" value={formatValue(currentResult.toxicity?.ld50)} />
                  </div>
                </div>
              </section>

              {rawPredictionEntries.length > 0 && (
                <section className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                  <details>
                    <summary className="cursor-pointer font-sans text-sm font-bold text-primary">
                      ADMETlab 3.0 raw predictions ({rawPredictionEntries.length} endpoints)
                    </summary>
                    <div className="mt-4 max-h-96 overflow-auto border border-gray-100 rounded">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-gray-50 text-left text-muted-data">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Endpoint</th>
                            <th className="px-3 py-2 font-semibold">Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rawPredictionEntries.map(([key, value]) => (
                            <tr key={key} className="border-t border-gray-100">
                              <td className="px-3 py-2 font-mono text-slate-text">{key}</td>
                              <td className="px-3 py-2 font-mono font-semibold text-primary">
                                {formatRawValue(value)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {activeTab === 'swiss' && (
        <Suspense fallback={<div className="h-40 flex items-center justify-center"><div className="h-6 w-6 rounded-full border-2 border-electric-blue border-t-transparent animate-spin" /></div>}>
          <ExternalIntegrationsPanel />
        </Suspense>
      )}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-slate-text/80">{label}</span>
      <span className="font-mono font-semibold text-primary text-right">{value}</span>
    </div>
  );
}
