import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { ChevronRight, Download, ArrowRight, Table, Copy, Check, ShieldCheck, Award, RotateCcw } from 'lucide-react';
import MoleculeStructure from '../components/MoleculeStructure.jsx';

const MoleculeViewer3D = lazy(() => import('../components/MoleculeViewer3D.jsx'));
const API = import.meta.env.VITE_API_URL || '/api';

export default function MajonosideDetails() {
  const { compoundId } = useParams();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState('2d'); // '2d' | '3d'
  const [majonoside, setMajonoside] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API}/presets/${compoundId || 'VGN-015'}/`)
      .then((r) => r.json())
      .then((data) => setMajonoside(data))
      .catch(() => setMajonoside(null))
      .finally(() => setLoading(false));
  }, [compoundId]);

  const displayedProperties = useMemo(() => {
    if (majonoside && majonoside.properties && majonoside.properties.length > 0) {
      return majonoside.properties;
    }
    return [
      { name: 'XLogP3-AA', value: '0.8', source: 'Computed' },
      { name: 'Hydrogen Bond Donors', value: '8', source: 'PubChem' },
      { name: 'Hydrogen Bond Acceptors', value: '18', source: 'PubChem' },
      { name: 'Rotatable Bond Count', value: '9', source: 'Computed' },
      { name: 'Topological Polar Surface Area', value: '280 Å²', source: 'Computed' },
      { name: 'Complexity', value: '1520', source: 'High Complexity' },
      { name: 'Isotope Atom Count', value: '0', source: 'Standard' },
      { name: 'Defined Atom Stereocenter Count', value: '18', source: 'Chiral Centers' },
      { name: 'Undefined Atom Stereocenter Count', value: '0', source: 'Pure Diastereomer' },
      { name: 'Covalently-Bonded Unit Count', value: '1', source: 'Single component' },
    ];
  }, [majonoside]);

  const handleCopySmiles = () => {
    if (!majonoside) return;
    navigator.clipboard.writeText(majonoside.smiles).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportSDF = async () => {
    if (!majonoside) return;
    try {
      // Use backend SDF proxy instead of calling PubChem directly
      const id = compoundId || majonoside.id || 'VGN-015';
      const res = await fetch(`${API}/presets/${id}/sdf/`);
      if (!res.ok) throw new Error('SDF structure not available');

      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${majonoside.name.replace(/\s+/g, '_')}_3d.sdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      alert('Failed to export SDF structure: ' + error.message);
    }
  };

  if (loading || !majonoside) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-electric-blue border-t-transparent animate-spin" />
          <span className="font-mono text-xs text-muted-data">Loading compound details…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell py-2">
      {/* Breadcrumbs Navigation */}
      <nav className="flex items-center gap-2 font-sans text-xs text-muted-data">
        <Link to="/browse" className="hover:text-primary transition-colors">
          Browse
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="font-medium text-slate-text select-none">Compounds</span>
        <ChevronRight className="h-3 w-3" />
        <span className="text-primary font-bold">{majonoside.name}</span>
      </nav>

      {/* Header Banner */}
      <header className="surface-panel p-6 sm:p-7 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-electric-blue/5 rounded-full blur-[80px] pointer-events-none"></div>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative z-1">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="bg-primary/5 text-primary text-xs font-bold font-mono px-3 py-1 rounded-full border border-primary/10">
                VGN-ID: {majonoside.id}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-electric-blue bg-electric-blue/5 border border-electric-blue/15 px-2 py-0.5 rounded">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Structure
              </span>
            </div>
            <h1 className="font-sans text-3xl sm:text-4xl font-black text-primary tracking-tight">{majonoside.name}</h1>
            <p className="font-sans text-sm text-slate-text/80 max-w-2xl leading-relaxed">
              {majonoside.description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 w-full md:w-auto shrink-0">
            <button
              onClick={handleExportSDF}
              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-primary/15 bg-white px-4 py-2.5 text-xs font-semibold text-slate-text shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:bg-mist"
            >
              <Download className="h-4 w-4" />
              Export MOL
            </button>
            <a
              href={majonoside.cid ? `https://pubchem.ncbi.nlm.nih.gov/compound/${majonoside.cid}` : `https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(majonoside.name)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex min-h-11 items-center justify-center gap-2 rounded-xl bg-deep-forest px-5 py-2.5 text-xs font-bold text-white shadow transition-all duration-150 hover:-translate-y-0.5 hover:bg-primary"
            >
              View on PubChem
              <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Grid: Structure versus Properties */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: 2D Structure Drawing & Smiles */}
        <section className="col-span-1 lg:col-span-7 space-y-6">
          {/* structure visualizer box with 2D/3D toggle */}
          <div className="bg-white border border-gray-200/80 rounded-lg p-6 shadow-sm flex flex-col h-[420px]">
            <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
              <h2 className="font-sans text-base font-bold text-primary flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-electric-blue"></span>
                Molecular Structure
              </h2>
              <div className="flex bg-gray-100 rounded-lg p-0.5">
                <button
                  onClick={() => setViewMode('2d')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                    viewMode === '2d'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-slate-text/60 hover:text-slate-text'
                  }`}
                >
                  2D View
                </button>
                <button
                  onClick={() => setViewMode('3d')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1 ${
                    viewMode === '3d'
                      ? 'bg-white text-primary shadow-sm'
                      : 'text-slate-text/60 hover:text-slate-text'
                  }`}
                >
                  <RotateCcw className="h-3 w-3" />
                  3D View
                </button>
              </div>
            </div>
            <div className="flex-grow flex items-center justify-center bg-gray-50 border border-gray-100 rounded-lg relative overflow-hidden">
              {viewMode === '2d' ? (
                <MoleculeStructure compoundId={compoundId || majonoside.id} cid={majonoside.cid} smiles={majonoside.smiles} width={460} height={280} />
              ) : (
                <Suspense
                  fallback={
                    <div className="flex flex-col items-center gap-2">
                      <div className="h-6 w-6 rounded-full border-2 border-electric-blue border-t-transparent animate-spin" />
                      <span className="font-mono text-[11px] text-muted-data">Loading 3D viewer…</span>
                    </div>
                  }
                >
                  <MoleculeViewer3D
                    compoundId={compoundId || majonoside.id}
                    smiles={majonoside.smiles}
                    cid={majonoside.cid}
                    width="100%"
                    height="100%"
                    style3d="ball-stick"
                    backgroundColor="#000000"
                  />
                </Suspense>
              )}
            </div>
          </div>

          {/* Molecular properties codes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-200/80 p-4.5 rounded-lg shadow-sm">
              <h3 className="font-sans text-[11px] text-muted-data uppercase tracking-wider mb-0.5">
                Molecular Formula
              </h3>
              <p className="font-mono text-base font-bold text-slate-text">{majonoside.formula}</p>
            </div>
            <div className="bg-white border border-gray-200/80 p-4.5 rounded-lg shadow-sm">
              <h3 className="font-sans text-[11px] text-muted-data uppercase tracking-wider mb-0.5">
                Molecular Weight
              </h3>
              <p className="font-mono text-base font-bold text-slate-text">{majonoside.molWeight}</p>
            </div>

            <div className="sm:col-span-2 bg-white border border-gray-200/80 p-4 rounded-lg shadow-sm space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="font-sans text-[11px] text-muted-data uppercase tracking-wider">
                  Canonical SMILES
                </h3>
                <button
                  onClick={handleCopySmiles}
                  className="text-electric-blue hover:text-electric-blue/80 transition-colors flex items-center gap-1 text-xs"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-ginseng-leaf" />
                      <span className="text-ginseng-leaf font-bold">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <div className="bg-gray-50 border border-gray-100 p-3 rounded font-mono text-[11px] text-slate-text leading-relaxed break-all select-all">
                {majonoside.smiles}
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Key properties checklist */}
        <section className="col-span-1 lg:col-span-5 space-y-6">
          {/* Physicochemical details table */}
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm flex flex-col">
            <div className="bg-gray-50 p-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="font-sans text-sm font-bold text-primary flex items-center gap-2">
                <Table className="h-4 w-4 text-electric-blue" />
                Physicochemical Properties
              </h2>
              <span className="bg-gray-200/60 text-slate-text text-[10px] font-bold px-2 py-0.5 rounded">
                Ref: PubChem
              </span>
            </div>

            <div className="overflow-y-auto max-h-[360px] divide-y divide-gray-100 no-scrollbar">
              <table className="w-full text-left text-xs">
                <tbody>
                  {displayedProperties.map((prop, idx) => (
                    <tr key={idx} className="hover:bg-primary/5 transition-colors">
                      <td className="py-2.5 px-4 font-sans font-medium text-slate-text/80">{prop.name}</td>
                      <td className="py-2.5 px-4 font-mono font-bold text-primary text-right">{prop.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Natural Sources card */}
          <div className="bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 p-5 rounded-lg shadow-sm relative overflow-hidden">
            <div className="absolute top-0 right-0 h-16 w-16 bg-ginseng-leaf/10 rounded-bl-full pointer-events-none flex items-center justify-center">
              <Award className="h-6 w-6 text-ginseng-leaf" />
            </div>
            <h2 className="font-sans text-sm font-bold text-primary mb-3">Natural Sourcing Profile</h2>
            <div className="space-y-4">
              <p className="font-sans text-xs text-slate-text/80 leading-relaxed">
                <strong>{majonoside.name}</strong> is a major constituent isolated from{' '}
                <em>{majonoside.speciesLatin || 'Panax vietnamensis'}</em>, serving as a key biomarker for
                verification and validation:
              </p>
              <div className="flex items-center gap-3 bg-white border border-primary/10 p-3 rounded shadow-inner">
                <span className="text-xl">🌿</span>
                <div>
                  <h4 className="font-sans text-xs font-bold italic text-deep-forest">
                    {majonoside.speciesLatin || 'Panax vietnamensis'}
                  </h4>
                  <p className="font-sans text-[10px] text-muted-data">
                    {majonoside.species || 'Vietnamese ginseng'}
                  </p>
                </div>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-primary/70 uppercase tracking-wider block">
                  Plant Part Sources:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <span className="bg-white/80 border border-primary/10 px-2 py-0.5 rounded-md text-[10px] font-semibold text-slate-text/90">
                    Rhizomes
                  </span>
                  <span className="bg-white/80 border border-primary/10 px-2 py-0.5 rounded-md text-[10px] font-semibold text-slate-text/90">
                    Roots
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Navigation flow triggers */}
      <div className="flex items-center justify-between border-t border-gray-100 pt-6">
        <Link
          to="/browse"
          className="text-xs font-bold font-sans text-primary border border-gray-200 bg-white hover:bg-gray-50 px-4 py-2 rounded shadow-sm hover:text-electric-blue transition-colors"
        >
          ← Back to Browse List
        </Link>
        <button
          onClick={() => navigate('/admet')}
          className="bg-electric-blue hover:bg-electric-blue/90 text-white font-sans font-semibold text-xs px-4 py-2 rounded shadow-sm active:scale-95 transition-all flex items-center gap-1.5"
        >
          Check ADMET prediction →
        </button>
      </div>
    </div>
  );
}
