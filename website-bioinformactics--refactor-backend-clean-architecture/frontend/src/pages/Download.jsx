import { useState } from 'react';
import { Activity, Check, Copy, Database, Dna, Download, Network, Target } from 'lucide-react';

const files = [
  {
    title: 'Major Compounds',
    description: 'Curated Vietnamese ginseng compounds with structures and molecular identifiers.',
    format: 'SDF + CSV',
    size: '46.4 MB',
    icon: Database,
  },
  {
    title: 'Bioactivities',
    description: 'Bioassay outcomes, activity values, assay types, and PubChem identifiers.',
    format: 'CSV',
    size: '12.8 MB',
    icon: Activity,
  },
  {
    title: 'Protein Targets',
    description: 'Protein names, gene symbols, target accessions, and linked compounds.',
    format: 'CSV',
    size: '8.6 MB',
    icon: Dna,
  },
  {
    title: 'Docking',
    description: 'Docking poses, PDB identifiers, methods, and binding energy results.',
    format: 'ZIP',
    size: '82.4 MB',
    icon: Target,
  },
  {
    title: 'Target Mappings',
    description: 'Compound–gene–protein mappings with confidence scores.',
    format: 'TSV',
    size: '4.5 MB',
    icon: Network,
  },
];

const citationText =
  'VGN AI Lab (2026). Vietnamese Ginseng Ethnobotanical Database & AI Lab (v2.1.0) [Dataset]. https://vgn-ai.org/dataset';

const API = import.meta.env.VITE_API_URL || '/api';

export default function DownloadPage() {
  const [copied, setCopied] = useState(false);

  const handleDownload = (title) => {
    const apiMap = {
      'Major Compounds': 'compounds',
      'Bioactivities': 'bioactivities',
      'Protein Targets': 'targets',
      'Docking': 'docking',
      'Target Mappings': 'mappings',
    };
    const slug = apiMap[title];
    if (slug) {
      window.open(`${API}/download/${slug}/`, '_blank');
    } else {
      alert(`Simulating file download of: ${title}`);
    }
  };

  const handleCopyCitation = () => {
    navigator.clipboard.writeText(citationText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="page-shell py-2">
      <div className="page-heading">
        <span className="eyebrow">Open research assets</span>
        <h1>Downloads</h1>
        <p>
          Download the same five research datasets available in the Browse Database workspace.
        </p>
      </div>

      <div className="surface-panel overflow-hidden">
        <div className="divide-y divide-gray-100">
          {files.map((file) => {
            const Icon = file.icon;
            return (
              <div
                key={file.title}
                className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-mist/55 sm:px-6"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mist text-secondary">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h2 className="font-sans text-sm font-bold text-slate-text">{file.title}</h2>
                    <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-data">{file.description}</p>
                    <p className="font-mono text-[11px] text-muted-data mt-0.5">
                      {file.format} · {file.size}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownload(file.title)}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-primary/15 bg-white px-3.5 py-2 text-xs font-bold text-primary transition-all hover:-translate-y-0.5 hover:bg-mist"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <section className="surface-panel bg-mist/60 p-5 sm:p-6">
        <h2 className="font-sans text-sm font-bold text-deep-forest mb-3">Citation</h2>
        <div className="bg-white p-3 rounded border border-gray-200 flex justify-between items-center gap-4 font-mono text-[11px] text-slate-text">
          <code className="select-all break-all">{citationText}</code>
          <button
            type="button"
            onClick={handleCopyCitation}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted-data transition-colors hover:bg-mist hover:text-electric-blue"
            title="Copy to clipboard"
            aria-label="Copy citation"
          >
            {copied ? <Check className="h-4 w-4 text-ginseng-leaf" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </section>
    </div>
  );
}
