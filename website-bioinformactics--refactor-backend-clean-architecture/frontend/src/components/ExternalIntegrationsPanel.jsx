import { useState } from 'react';
import { Crosshair, FlaskConical } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '/api';
const QUERCETIN_SMILES = 'C1=CC(=C(C=C1C2=C(C(=O)C3=C(C=C(C=C3O2)O)O)O)O)O';

export default function ExternalIntegrationsPanel({
  initialSmiles = QUERCETIN_SMILES,
  onSwissNetworkChange = null,
}) {
  const [smiles, setSmiles] = useState(initialSmiles);
  const [swiss, setSwiss] = useState({ loading: false, data: null, error: null });

  const runSwiss = async () => {
    const s = smiles.trim();
    if (!s) return;
    setSwiss({ loading: true, data: null, error: null });
    try {
      const res = await fetch(`${API}/swiss-target/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ smiles: s }),
      });
      const data = await res.json();
      setSwiss({
        loading: false,
        data,
        error: data.success ? null : (data.error || 'Prediction failed'),
      });
    } catch {
      setSwiss({ loading: false, data: null, error: 'Request failed. Is the backend running?' });
    }
  };

  const addSwissToNetwork = () => {
    const targets = swiss.data?.targets || [];
    if (targets.length === 0 || !onSwissNetworkChange) return;
    const queryId = 'Query Molecule';
    const nodesOut = [{ data: { id: queryId, label: 'Query Molecule', type: 'compound' } }];
    const edgesOut = [];

    targets.slice(0, 10).forEach((t, i) => {
      const gene = t.gene_symbol || t.gene || t.target_name;
      if (!gene) return;
      nodesOut.push({ data: { id: gene, label: gene, type: 'target' } });
      edgesOut.push({
        data: {
          id: `swiss-edge-${i}`,
          source: queryId,
          target: gene,
          weight: Math.max((t.probability || 0.5) * 3, 1),
          score: t.probability || 0.5,
        },
      });
    });

    onSwissNetworkChange({ nodes: nodesOut, edges: edgesOut });
  };

  return (
    <section className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-emerald-50 to-sky-50 p-4 border-b border-gray-200">
        <h2 className="font-sans text-sm font-bold text-primary">
          SwissTargetPrediction
        </h2>
        <p className="text-[11px] text-muted-data mt-0.5 leading-relaxed">
          {onSwissNetworkChange
            ? 'Predict compound-target candidates from a SMILES string and add the top targets to the network graph.'
            : 'Predict compound-target candidates from a SMILES string through the SwissTargetPrediction workflow.'}
        </p>
      </div>

      <div className="p-5 space-y-5">
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-1.5">
          <label className="font-sans text-xs font-semibold text-slate-text flex items-center gap-1">
            <FlaskConical className="h-3.5 w-3.5" /> Molecule SMILES
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={smiles}
              onChange={(e) => setSmiles(e.target.value)}
              placeholder="Paste a canonical SMILES string..."
              className="flex-1 min-w-[240px] text-xs font-mono bg-white border border-gray-200 rounded p-2.5 outline-none focus:border-electric-blue"
            />
            <button
              type="button"
              onClick={() => setSmiles(QUERCETIN_SMILES)}
              className="text-[11px] font-semibold text-electric-blue hover:underline whitespace-nowrap"
            >
              Load example (Quercetin)
            </button>
          </div>
        </div>

        <div className="border border-emerald-200/70 rounded-lg overflow-hidden">
          <div className="bg-emerald-50/70 px-4 py-2.5 border-b border-emerald-200/70 flex items-center justify-between">
            <h3 className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <Crosshair className="h-4 w-4" /> SwissTargetPrediction
            </h3>
            <button
              type="button"
              onClick={runSwiss}
              disabled={swiss.loading}
              className={`px-3 py-1.5 rounded text-[11px] font-bold flex items-center gap-1.5 transition-all ${
                swiss.loading ? 'bg-gray-200 text-gray-500 cursor-wait' : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm'
              }`}
            >
              {swiss.loading ? (
                <>
                  <div className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  Predicting...
                </>
              ) : (
                'Predict Targets'
              )}
            </button>
          </div>
          <div className="p-4 text-xs">
            {swiss.error && <p className="text-red-500">{swiss.error}</p>}
            {swiss.data?.targets?.length > 0 && (
              <>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] text-muted-data">
                    {swiss.data.total_targets} candidate targets
                    {swiss.data.cached && <span className="ml-1 text-emerald-600">(cached)</span>}
                  </p>
                  {onSwissNetworkChange && (
                    <button type="button" onClick={addSwissToNetwork} className="text-[11px] font-bold text-emerald-700 hover:underline">
                      Add to network graph
                    </button>
                  )}
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-gray-50">
                  {swiss.data.targets.slice(0, 12).map((t, i) => (
                    <div key={i} className="flex items-center justify-between py-1">
                      <span className="text-slate-text/90 truncate pr-2">
                        <span className="font-mono font-bold text-emerald-700">{t.gene_symbol || t.gene || '-'}</span>
                        <span className="text-muted-data"> - {t.target_name}</span>
                      </span>
                      <span className="font-mono font-bold text-emerald-600 whitespace-nowrap">
                        {Number(t.probability).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
            {!swiss.data && !swiss.error && !swiss.loading && (
              <p className="text-muted-data">Predict targets through ChEMBL similarity and the local model.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
