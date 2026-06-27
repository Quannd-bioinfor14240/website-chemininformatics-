import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Leaf, Mail, Menu, X } from 'lucide-react';

const menuItems = [
  { label: 'Home', to: '/' },
  { label: 'Browse', to: '/browse', matchPaths: ['/browse'] },
  { label: 'Prediction', to: '/admet', matchPaths: ['/admet', '/admet/swiss'] },
  { label: 'Bioinformatics', to: '/network-pharmacology' },
  { label: 'Download', to: '/download' },
  { label: 'About', to: '/background' },
];

export default function Navbar() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (item) => {
    if (item.matchPaths) return item.matchPaths.some((p) => location.pathname.startsWith(p));
    return location.pathname === item.to;
  };

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [mobileOpen]);

  return (
    <nav className="fixed inset-x-0 top-0 z-100 border-b border-primary/10 bg-white/88 backdrop-blur-xl">
      <div className="h-1 bg-gradient-to-r from-ginseng-gold via-ginseng-leaf to-electric-blue" />

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-17 hidden xl:flex items-center gap-7">
        <Link to="/" className="flex items-center gap-3 group shrink-0 mr-auto" aria-label="VGN Database home">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center text-white shadow-[0_8px_22px_rgba(18,60,50,0.2)] group-hover:-translate-y-0.5 transition-transform duration-200">
            <Leaf className="h-5 w-5 fill-ginseng-leaf text-ginseng-leaf" />
          </div>
          <div>
            <span className="block font-sans text-[17px] leading-none font-extrabold text-primary tracking-tight">
              VGN Database
            </span>
            <span className="block mt-1 font-mono text-[9px] uppercase tracking-[0.17em] text-muted-data">
              Panax vietnamensis
            </span>
          </div>
        </Link>

        <div className="flex items-center rounded-full border border-primary/8 bg-primary/[0.035] p-1">
          {menuItems.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              aria-current={isActive(item) ? 'page' : undefined}
              className={`rounded-full px-3.5 py-2 font-sans text-[13px] font-semibold whitespace-nowrap transition-all duration-200 ${
                isActive(item)
                  ? 'bg-white text-primary shadow-sm'
                  : 'text-slate-text/65 hover:text-primary hover:bg-white/65'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <a
          href="mailto:support@vgn-ai.org"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-deep-forest hover:shadow-md"
        >
          Contact
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="xl:hidden max-w-[1360px] mx-auto px-4 sm:px-6 h-17 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group" aria-label="VGN Database home">
          <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
            <Leaf className="h-4.5 w-4.5 fill-ginseng-leaf text-ginseng-leaf" />
          </div>
          <span className="font-sans text-base font-extrabold text-primary tracking-tight">
            VGN Database
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-primary/10 bg-white text-primary shadow-sm transition-colors hover:bg-mist"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div id="mobile-navigation" className="xl:hidden border-t border-primary/10 bg-white/97 shadow-xl">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4">
            <div className="grid grid-cols-2 gap-2">
            {menuItems.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                aria-current={isActive(item) ? 'page' : undefined}
                className={`font-sans text-sm font-semibold px-3.5 py-3 rounded-xl transition-colors ${
                  isActive(item)
                    ? 'text-primary bg-mist'
                    : 'text-slate-text/70 hover:bg-gray-50 hover:text-primary'
                }`}
              >
                {item.label}
              </Link>
            ))}
            </div>
            <a
              href="mailto:support@vgn-ai.org"
              className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white"
            >
              <Mail className="h-4 w-4" />
              Contact the research team
            </a>
          </div>
        </div>
      )}
    </nav>
  );
}
