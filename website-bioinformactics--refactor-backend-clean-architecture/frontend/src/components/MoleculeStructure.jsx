import { useEffect, useState, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '/api';

export default function MoleculeStructure({ smiles, cid, compoundId, width = 300, height = 300, className = '' }) {
  const [svgContent, setSvgContent] = useState('');
  const [status, setStatus] = useState('loading');
  const renderId = useRef(0);

  useEffect(() => {
    if (!smiles && !compoundId) {
      setStatus('error');
      setSvgContent('');
      return;
    }

    let cancelled = false;
    const id = ++renderId.current;
    setStatus('loading');

    const fetchSvg = async () => {
      try {
        const params = new URLSearchParams();
        if (smiles) params.set('smiles', smiles);
        params.set('width', width);
        params.set('height', height);
        const target = compoundId || '_';
        const url = `${API}/presets/${encodeURIComponent(target)}/svg?${params.toString()}`;

        const res = await fetch(url);
        if (!res.ok) throw new Error('Structure unavailable');
        const text = await res.text();
        if (!text.includes('<svg')) throw new Error('Invalid SVG');

        if (cancelled || id !== renderId.current) return;
        setSvgContent(text);
        setStatus('ok');
      } catch (e) {
        if (!cancelled && id === renderId.current) {
          setStatus('error');
        }
      }
    };

    fetchSvg();

    return () => {
      cancelled = true;
    };
  }, [smiles, compoundId, width, height]);

  if (status === 'loading') {
    return (
      <div className={`flex flex-col items-center justify-center space-y-3 ${className}`} style={{ width, height }}>
        <RefreshCw className="w-8 h-8 animate-spin text-slate-300" />
      </div>
    );
  }

  if (status === 'error' || !svgContent) {
    return (
      <div className={`flex flex-col items-center justify-center text-center gap-1 text-[11px] font-mono text-muted-data/60 ${className}`} style={{ width, height }}>
        <span>⚠︎ Structure unavailable</span>
        <span className="text-[9px] break-all px-2 line-clamp-2">{smiles}</span>
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{ width, height }}
      role="img"
      aria-label="2D chemical structure"
      dangerouslySetInnerHTML={{ __html: svgContent }}
    />
  );
}
