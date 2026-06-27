import { Link } from 'react-router-dom';
import { ArrowUpRight, Database, Leaf, Mail } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-8 w-full bg-deep-forest text-lab-white">
      <div className="h-1 bg-gradient-to-r from-ginseng-gold via-ginseng-leaf to-electric-blue" />
      <div className="max-w-[1360px] mx-auto px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid gap-9 lg:grid-cols-[1.1fr_0.7fr_0.9fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/8">
                <Leaf className="h-5 w-5 fill-ginseng-leaf text-ginseng-leaf" />
              </span>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-white">VGN Database</h2>
                <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-white/45">
                  Computational Pharmacology Lab
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-md text-xs leading-6 text-white/58">
              A connected research environment for Vietnamese ginseng compounds, pharmacological
              predictions, and biological target networks.
            </p>
          </div>

          <div>
            <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ginseng-leaf">
              Research
            </h3>
            <nav className="mt-4 grid gap-3 text-xs text-white/62" aria-label="Footer navigation">
              <Link to="/browse" className="transition-colors hover:text-white">Browse compounds</Link>
              <Link to="/admet" className="transition-colors hover:text-white">ADMET prediction</Link>
              <Link to="/network-pharmacology" className="transition-colors hover:text-white">
                Network pharmacology
              </Link>
              <Link to="/download" className="transition-colors hover:text-white">Download datasets</Link>
            </nav>
          </div>

          <div>
            <h3 className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ginseng-leaf">
              Cite &amp; connect
            </h3>
            <p className="mt-4 rounded-xl border border-white/8 bg-black/12 p-3 font-mono text-[10px] leading-5 text-white/48">
              VGN AI Lab (2026). Vietnamese Ginseng Ethnobotanical Database &amp; AI Lab (v2.1.0).
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                to="/background"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-white/70 transition-colors hover:bg-white/8 hover:text-white"
              >
                <Database className="h-3.5 w-3.5" />
                About
              </Link>
              <a
                href="mailto:support@vgn-ai.org"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[11px] font-bold text-white/70 transition-colors hover:bg-white/8 hover:text-white"
              >
                <Mail className="h-3.5 w-3.5" />
                Contact
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col gap-2 border-t border-white/8 pt-5 text-[10px] text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 VGN Computational Pharmacology Lab.</p>
          <p>Built for transparent, research-oriented exploration.</p>
        </div>
      </div>
    </footer>
  );
}
