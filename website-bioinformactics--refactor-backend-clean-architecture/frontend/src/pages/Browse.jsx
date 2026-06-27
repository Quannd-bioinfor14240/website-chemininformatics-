import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import {
  Activity,
  Database,
  Dna,
  FlaskConical,
  Network,
  Search,
  Target,
} from 'lucide-react';
import MoleculeStructure from '../components/MoleculeStructure.jsx';
const API = import.meta.env.VITE_API_URL || '/api';

const TABS = [
  { id: 'major-compounds', label: 'Major Compounds', path: '/browse', icon: FlaskConical },
  { id: 'bioactivities', label: 'Bioactivities', path: '/browse/bioactivities', icon: Activity },
  { id: 'protein-targets', label: 'Protein Targets', path: '/browse/protein-targets', icon: Dna },
  { id: 'docking', label: 'Docking', path: '/browse/docking', icon: Target },
  { id: 'target-mappings', label: 'Target Mappings', path: '/browse/target-mappings', icon: Network },
];

const DOCKING_DATA = [
  { id: 'DOCK-001', compound: 'Ginsenoside Rb1', target: 'PI3K alpha', pdb: '4JPS', energy: -9.8, method: 'AutoDock Vina' },
  { id: 'DOCK-002', compound: 'Ginsenoside Rg1', target: 'Endothelial NOS', pdb: '3NOS', energy: -8.9, method: 'AutoDock Vina' },
  { id: 'DOCK-003', compound: 'Majonoside R2', target: 'Caspase-3', pdb: '1PAU', energy: -10.4, method: 'AutoDock Vina' },
  { id: 'DOCK-004', compound: 'Ginsenoside Rd', target: 'EGFR', pdb: '1M17', energy: -9.2, method: 'AutoDock Vina' },
  { id: 'DOCK-005', compound: 'Vina-ginsenoside R1', target: 'MAPK1', pdb: '4ZZN', energy: -8.7, method: 'AutoDock Vina' },
  { id: 'DOCK-006', compound: 'Quercetin', target: 'PDE4D', pdb: '1MKD', energy: -7.9, method: 'AutoDock Vina' },
  { id: 'DOCK-007', compound: 'Majonoside R2', target: 'Acetylcholinesterase', pdb: '4EY7', energy: -10.1, method: 'AutoDock Vina' },
];

async function fetchJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const normalize = (value) => String(value || '').toLowerCase();
const matches = (row, query) => Object.values(row).some((value) => normalize(value).includes(normalize(query)));
const rowBg = (index) => (index % 2 === 0 ? 'bg-white' : 'bg-gray-50/65');

function TableHeader({ children, center = false }) {
  return (
    <th className={`whitespace-nowrap border-b border-primary/8 bg-mist/70 px-4 py-3 text-xs font-extrabold uppercase tracking-wide text-primary ${
      center ? 'text-center' : 'text-left'
    }`}>
      {children}
    </th>
  );
}

function TableShell({ children, empty, loading }) {
  return (
    <div className="surface-panel overflow-hidden">
      <div className="overflow-x-auto">{children}</div>
      {loading && (
        <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-muted-data">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-secondary border-t-transparent" />
          Loading database records...
        </div>
      )}
      {!loading && empty && (
        <div className="flex min-h-48 flex-col items-center justify-center px-6 text-center">
          <Database className="h-7 w-7 text-muted-data/45" />
          <p className="mt-3 text-sm font-semibold text-slate-text">No matching records</p>
          <p className="mt-1 text-xs text-muted-data">Try another keyword or compound identifier.</p>
        </div>
      )}
    </div>
  );
}

function SearchBar({ value, onChange, onSubmit, placeholder, loading, buttonLabel = 'Search' }) {
  return (
    <div className="surface-panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-data" />
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => event.key === 'Enter' && onSubmit?.()}
          placeholder={placeholder}
          className="min-h-12 w-full rounded-xl border border-primary/10 bg-background py-3 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-muted-data/65 focus:border-secondary focus:ring-2 focus:ring-secondary/15"
        />
      </div>
      {onSubmit && (
        <button
          type="button"
          onClick={onSubmit}
          disabled={loading || !value.trim()}
          className="min-h-12 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-deep-forest disabled:opacity-50"
        >
          {loading ? 'Loading...' : buttonLabel}
        </button>
      )}
    </div>
  );
}

export default function Browse() {
  const navigate = useNavigate();
  const location = useLocation();

  const [compounds, setCompounds] = useState([]);
  const [compoundSource, setCompoundSource] = useState(null);
  const [interactions, setInteractions] = useState([]);
  const [compoundQuery, setCompoundQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [bioactivityQuery, setBioactivityQuery] = useState('Majonoside R2');
  const [filterQuery, setFilterQuery] = useState('');
  const [bioactivities, setBioactivities] = useState([]);
  
  const [similarityCutoff, setSimilarityCutoff] = useState(0.7);

  const [loadingCompounds, setLoadingCompounds] = useState(true);
  const [loadingBioactivities, setLoadingBioactivities] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const activeTab = useMemo(() => {
    return TABS.find((tab) => tab.path === location.pathname)?.id || 'major-compounds';
  }, [location.pathname]);

  useEffect(() => {
    Promise.all([
      fetchJSON(`${API}/compounds/`),
      fetchJSON(`${API}/network-interactions/`),
    ])
      .then(([compoundData, interactionData]) => {
        setCompounds(compoundData.results || []);
        setCompoundSource(compoundData.source || null);
        setCurrentPage(1);
        setInteractions(interactionData.results || []);
      })
      .catch(() => setError('Could not load database records. Check that the API server is running.'))
      .finally(() => setLoadingCompounds(false));
  }, []);

  useEffect(() => {
    setFilterQuery('');
    setError('');
  }, [activeTab]);

  const saveCompound = async (compound) => {
    setSaving(true);
    try {
      const res = await fetch(`${API}/compounds/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(compound)
      });
      if (res.ok) {
        alert('Saved to Database successfully!');
      } else {
        alert('Failed to save to Database.');
      }
    } catch (e) {
      alert('Error saving to Database.');
    } finally {
      setSaving(false);
    }
  };

  const searchCompounds = async () => {
    const query = compoundQuery.trim();
    if (!query) {
      setLoadingCompounds(true);
      setError('');
      try {
        const data = await fetchJSON(`${API}/compounds/`);
        setCompounds(data.results || []);
        setCompoundSource(data.source || null);
        setCurrentPage(1);
      } catch {
        setError('Could not reload the major compound database.');
      } finally {
        setLoadingCompounds(false);
      }
      return;
    }

    setLoadingCompounds(true);
    setError('');

    let customCompound = null;
    try {
      let similarData = null;
      try {
        const simRes = await fetch(`${API}/compounds/similarity/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ smiles: query, cutoff: similarityCutoff })
        });
        
        if (simRes.ok) {
          similarData = await simRes.json();
          customCompound = {
              id: 'custom-' + Date.now(),
              isCustom: true,
              name: 'Custom SMILES (Input)',
              smiles: query,
              formula: '—',
              molWeight: null,
          };
        }
      } catch (e) {
        console.warn("Similarity search or SMILES validation failed", e);
      }

      const data = await fetchJSON(`${API}/search/?q=${encodeURIComponent(query)}`);
      if (data?.source) setCompoundSource(data.source);
      
      let finalResults = [];

      if (customCompound) {
          finalResults.push(customCompound);
      }

      if (similarData && similarData.success && similarData.results) {
          const mappedSimilar = similarData.results.map(r => ({
              ...r,
              id: r.id,
              name: r.name,
              cid: r.pubchem_id,
              formula: r.formula,
              smiles: r.smiles,
              isSimilar: true,
              similarityScore: r.similarity
          }));
          finalResults = [...finalResults, ...mappedSimilar];
      }
      
      if (data && data.results) {
          finalResults = [...finalResults, ...data.results];
      }
      
      setCompounds(finalResults);
      setCurrentPage(1);
    } catch {
      setError('Could not search major compounds.');
    } finally {
      setLoadingCompounds(false);
    }
  };

  const searchBioactivities = async () => {
    const query = bioactivityQuery.trim();
    if (!query) return;
    setLoadingBioactivities(true);
    setError('');
    try {
      const data = await fetchJSON(`${API}/bioactivities/?q=${encodeURIComponent(query)}`);
      setBioactivities(data.results || []);
      if (data.error) setError(data.error);
    } catch {
      setError('Could not load bioactivity records for this compound.');
    } finally {
      setLoadingBioactivities(false);
    }
  };


  const proteinTargets = useMemo(() => {
    const grouped = new Map();
    interactions.forEach((item) => {
      const current = grouped.get(item.gene) || {
        gene: item.gene,
        target: item.target,
        compounds: [],
        bestScore: 0,
      };
      if (!current.compounds.includes(item.compound)) current.compounds.push(item.compound);
      current.bestScore = Math.max(current.bestScore, Number(item.score) || 0);
      grouped.set(item.gene, current);
    });
    return [...grouped.values()];
  }, [interactions]);

  const filteredTargets = proteinTargets.filter((row) => matches(row, filterQuery));
  const filteredDocking = DOCKING_DATA.filter((row) => matches(row, filterQuery));
  const filteredMappings = interactions.filter((row) => matches(row, filterQuery));

  const activeMeta = TABS.find((tab) => tab.id === activeTab) || TABS[0];
  const compoundSourceLabel = compoundSource?.fileName ? ` from ${compoundSource.fileName}` : '';

  const totalPages = Math.ceil(compounds.length / itemsPerPage);
  const paginatedCompounds = compounds.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="page-shell py-2">
      <div className="page-heading">
        <span className="eyebrow">Vietnamese ginseng database</span>
        <h1>Browse Database</h1>
        <p>
          Explore major compounds, biological activities, protein targets, docking results, and
          compound-target mappings.
        </p>
      </div>

      <nav aria-label="Database categories" className="overflow-x-auto pb-1">
        <div className="inline-flex min-w-full gap-1 rounded-2xl border border-primary/10 bg-white p-1.5 shadow-sm lg:min-w-0">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigate(tab.path)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-slate-text/62 hover:bg-mist hover:text-primary'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-secondary">
              Current dataset
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-primary">{activeMeta.label}</h2>
          </div>
          <p className="text-xs text-muted-data">
            {activeTab === 'major-compounds' && `${compounds.length} compound records${compoundSourceLabel}`}
            {activeTab === 'bioactivities' && `${bioactivities.length} assay records`}
            {activeTab === 'protein-targets' && `${proteinTargets.length} protein targets`}
            {activeTab === 'docking' && `${DOCKING_DATA.length} docking results`}
            {activeTab === 'target-mappings' && `${interactions.length} target mappings`}
          </p>
        </div>

        {error && (
          <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {activeTab === 'major-compounds' && (
          <div className="space-y-4">
            <div className="surface-panel flex flex-col gap-4 p-4">
              <SearchBar
                value={compoundQuery}
                onChange={setCompoundQuery}
                onSubmit={searchCompounds}
                loading={loadingCompounds}
                placeholder="Search by compound name, CID, InChIKey, or SMILES..."
                buttonLabel="Search compounds"
              />
              {totalPages > 1 && (
                <div className="mt-2 flex w-full gap-2 border-t border-primary/10 pt-4">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold transition-all ${
                        currentPage === i + 1
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-mist text-primary hover:bg-primary/20'
                      }`}
                    >
                      Tab {i + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <TableShell empty={!paginatedCompounds.length} loading={loadingCompounds}>
              {!!paginatedCompounds.length && (
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <TableHeader>Major compound</TableHeader>
                      <TableHeader center>PubChem CID</TableHeader>
                      <TableHeader center>Structure</TableHeader>
                      <TableHeader>Formula</TableHeader>
                      <TableHeader>Molecular weight</TableHeader>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedCompounds.map((compound, index) => (
                      <tr key={compound.id || compound.cid || index} className={`${rowBg(index)} hover:bg-mist/60`} style={{height: "100px"}}>
                        <td className="border-b border-primary/6 px-4 py-3">
                          <div className="flex flex-col items-start gap-1">
                            <p className="text-sm font-bold text-primary">
                              {compound.isCustom ? (
                                <span>{compound.name}</span>
                              ) : (
                                <Link
                                  to={`/compound/${compound.vgn_id || compound.vgnId || compound.id}`}
                                  className="hover:underline hover:text-electric-blue transition-colors"
                                >
                                  {compound.name || compound.iupacName}
                                </Link>
                              )}
                            </p>
                            {compound.isSimilar && (
                               <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-600 border border-emerald-200">
                                 Tương đồng {compound.similarityScore}%
                               </span>
                            )}
                          </div>
                          <p className="mt-1 max-w-xs truncate font-mono text-[10px] text-muted-data">
                            {compound.inchikey || compound.speciesLatin || 'Panax vietnamensis'}
                          </p>
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-center font-mono text-xs text-secondary">
                          {compound.cid || '—'}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3">
                          <div className="mx-auto flex h-[96px] w-[132px] items-center justify-center overflow-hidden rounded-xl border border-primary/10 bg-white p-1 shadow-inner">
                            <MoleculeStructure
                              smiles={compound.smiles}
                              width={124}
                              height={88}
                              className="[&>svg]:h-full [&>svg]:w-full"
                            />
                          </div>
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 font-mono text-xs font-bold text-slate-text">
                          {compound.formula || '—'}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 font-mono text-xs text-slate-text">
                          {compound.molWeight ? `${compound.molWeight} g/mol` : '—'}
                          {compound.isCustom && (
                            <button
                              onClick={() => saveCompound(compound)}
                              disabled={saving}
                              className="ml-4 rounded-lg bg-emerald-500 px-3 py-1.5 text-white text-[10px] font-bold shadow-sm hover:bg-emerald-600 transition-colors"
                            >
                              {saving ? 'Saving...' : 'Save to DB'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </TableShell>
          </div>
        )}

        {activeTab === 'bioactivities' && (
          <div className="space-y-4">
            <SearchBar
              value={bioactivityQuery}
              onChange={setBioactivityQuery}
              onSubmit={searchBioactivities}
              loading={loadingBioactivities}
              placeholder="Enter a compound name or PubChem CID..."
              buttonLabel="Load bioactivities"
            />
            <TableShell empty={!bioactivities.length} loading={loadingBioactivities}>
              {!!bioactivities.length && (
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <TableHeader>Assay</TableHeader>
                      <TableHeader>Biological target</TableHeader>
                      <TableHeader>Outcome</TableHeader>
                      <TableHeader>Activity</TableHeader>
                      <TableHeader center>AID</TableHeader>
                    </tr>
                  </thead>
                  <tbody>
                    {bioactivities.map((activity, index) => (
                      <tr key={`${activity.aid}-${index}`} className={`${rowBg(index)} hover:bg-mist/60`}>
                        <td className="max-w-sm border-b border-primary/6 px-4 py-3 text-xs font-semibold text-slate-text">
                          {activity.assayName}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-xs text-slate-text">
                          {activity.targetName}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-ginseng-leaf-dark">
                            {activity.outcome}
                          </span>
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 font-mono text-xs text-slate-text">
                          {activity.activityName || '—'} {activity.activityValue || ''}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-center font-mono text-xs text-secondary">
                          {activity.aid || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </TableShell>
          </div>
        )}

        {activeTab === 'protein-targets' && (
          <div className="space-y-4">
            <SearchBar
              value={filterQuery}
              onChange={setFilterQuery}
              placeholder="Filter by target name, gene symbol, or compound..."
            />
            <TableShell empty={!filteredTargets.length}>
              {!!filteredTargets.length && (
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <TableHeader>Gene symbol</TableHeader>
                      <TableHeader>Protein target</TableHeader>
                      <TableHeader>Mapped compounds</TableHeader>
                      <TableHeader center>Best score</TableHeader>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTargets.map((target, index) => (
                      <tr key={target.gene} className={`${rowBg(index)} hover:bg-mist/60`}>
                        <td className="border-b border-primary/6 px-4 py-3 font-mono text-xs font-extrabold text-secondary">
                          {target.gene}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-xs font-semibold text-slate-text">
                          {target.target}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-xs text-muted-data">
                          {target.compounds.join(', ')}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-center font-mono text-xs font-bold text-primary">
                          {target.bestScore.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </TableShell>
          </div>
        )}

        {activeTab === 'docking' && (
          <div className="space-y-4">
            <SearchBar
              value={filterQuery}
              onChange={setFilterQuery}
              placeholder="Filter by compound, protein target, or PDB ID..."
            />
            <TableShell empty={!filteredDocking.length}>
              {!!filteredDocking.length && (
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <TableHeader>Docking ID</TableHeader>
                      <TableHeader>Compound</TableHeader>
                      <TableHeader>Protein target</TableHeader>
                      <TableHeader center>PDB ID</TableHeader>
                      <TableHeader center>Binding energy</TableHeader>
                      <TableHeader>Method</TableHeader>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDocking.map((record, index) => (
                      <tr key={record.id} className={`${rowBg(index)} hover:bg-mist/60`}>
                        <td className="border-b border-primary/6 px-4 py-3 font-mono text-xs font-bold text-secondary">
                          {record.id}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-xs font-semibold text-slate-text">
                          {record.compound}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-xs text-slate-text">{record.target}</td>
                        <td className="border-b border-primary/6 px-4 py-3 text-center font-mono text-xs">{record.pdb}</td>
                        <td className="border-b border-primary/6 px-4 py-3 text-center font-mono text-xs font-extrabold text-ginseng-leaf-dark">
                          {record.energy.toFixed(1)} kcal/mol
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-xs text-muted-data">{record.method}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </TableShell>
          </div>
        )}

        {activeTab === 'target-mappings' && (
          <div className="space-y-4">
            <SearchBar
              value={filterQuery}
              onChange={setFilterQuery}
              placeholder="Filter compound-target mappings..."
            />
            <TableShell empty={!filteredMappings.length}>
              {!!filteredMappings.length && (
                <table className="w-full border-collapse">
                  <thead>
                    <tr>
                      <TableHeader>VGN ID</TableHeader>
                      <TableHeader>Compound</TableHeader>
                      <TableHeader>Gene</TableHeader>
                      <TableHeader>Mapped target</TableHeader>
                      <TableHeader center>Confidence</TableHeader>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMappings.map((mapping, index) => (
                      <tr key={`${mapping.id}-${mapping.gene}-${index}`} className={`${rowBg(index)} hover:bg-mist/60`}>
                        <td className="border-b border-primary/6 px-4 py-3 font-mono text-xs font-bold text-secondary">
                          {mapping.id}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-xs font-semibold text-slate-text">
                          {mapping.compound}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 font-mono text-xs font-extrabold text-primary">
                          {mapping.gene}
                        </td>
                        <td className="border-b border-primary/6 px-4 py-3 text-xs text-slate-text">{mapping.target}</td>
                        <td className="border-b border-primary/6 px-4 py-3 text-center font-mono text-xs font-bold text-ginseng-leaf-dark">
                          {(Number(mapping.score) * 100).toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </TableShell>
          </div>
        )}
      </section>
    </div>
  );
}
