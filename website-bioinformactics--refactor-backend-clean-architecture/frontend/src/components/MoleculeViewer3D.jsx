import { useEffect, useRef, memo } from 'react';

const API = import.meta.env.VITE_API_URL || '/api';

/**
 * 3-D molecule viewer powered by 3Dmol.js.
 *
 * Pipeline:  backend SDF proxy  →  3Dmol (render).
 *
 * The SDF is fetched from the backend endpoint `/api/presets/:id/sdf`, which
 * talks to PubChem server-side and validates/normalises the record with RDKit
 * (also server-side) before returning it. The viewer stays light — no chemistry
 * library is bundled here; it only renders the SDF it receives.
 *
 * Source resolution order:
 *   1. `sdf` prop      — inline SDF/MOL text
 *   2. `pdbId` prop    — 3Dmol's built-in PDB downloader
 *   3. backend proxy   — `/api/presets/:compoundId/sdf?cid=&smiles=`
 *
 * The molecule is shown in **ball-and-stick** style by default.
 */
function MoleculeViewer3D({
  smiles,
  cid,
  sdf,
  pdbId,
  compoundId,
  width = '100%',
  height = 400,
  style3d = 'ball-stick',
  backgroundColor = '#000000',
}) {
  const containerRef = useRef(null);
  const viewerRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!containerRef.current) return;

      const $3Dmol = await import('3dmol');
      if (cancelled) return;

      const lib = $3Dmol.createViewer ? $3Dmol : ($3Dmol.default || $3Dmol);
      if (!lib.createViewer) {
        console.error("3Dmol library loaded but createViewer was not found.", $3Dmol);
        return;
      }

      if (viewerRef.current) {
        try {
          viewerRef.current.clear();
        } catch {
          /* viewer may already be disposed */
        }
      }
      containerRef.current.innerHTML = '';

      let viewer;
      try {
        viewer = lib.createViewer(containerRef.current, {
          backgroundColor,
          antialias: true,
        });
        if (!viewer) throw new Error("Failed to create viewer instance");
      } catch (e) {
        console.error("WebGL failed:", e);
        containerRef.current.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; text-align: center; color: #64748b; font-family: sans-serif; font-size: 13px;">
            <p style="font-weight: bold; color: #dc2626; margin: 0 0 8px 0; font-size: 14px;">WebGL Blocked or Unsupported</p>
            <p style="margin: 0; max-width: 320px; line-height: 1.6;">Your browser's shields (e.g. Brave Shields fingerprinting protection) or settings are blocking WebGL. Please allow WebGL or turn off Shields for this site to view the 3D model.</p>
          </div>
        `;
        return;
      }
      viewerRef.current = viewer;

      const applyStyle = () => {
        const styles = {
          stick: { stick: { radius: 0.15, colorscheme: 'Jmol' } },
          'ball-stick': { 
            stick: { radius: 0.15, colorscheme: 'Jmol' }, 
            sphere: { scale: 0.3, colorscheme: 'Jmol' } 
          },
          sphere: { sphere: { scale: 0.3, colorscheme: 'Jmol' } },
          cartoon: { cartoon: { color: 'spectrum' } },
          line: { line: { colorscheme: 'Jmol' } },
        };
        viewer.setStyle({}, styles[style3d] || styles['ball-stick']);
        viewer.zoomTo();
        viewer.render();
      };

      // Hand an SDF/MOL record to 3Dmol. The backend already validates the
      // geometry with RDKit, so we render it as-is.
      const renderRecord = (record) => {
        if (!record) return false;
        viewer.addModel(record, 'sdf');
        applyStyle();
        return true;
      };

      // 1. Inline SDF/MOL prop
      if (sdf && renderRecord(sdf)) return;

      // 2. PDB ID — 3Dmol's built-in downloader
      if (pdbId) {
        lib.download(`pdb:${pdbId}`, viewer, {}, () => {
          if (!cancelled) applyStyle();
        });
        return;
      }

      // 3. Backend SDF proxy — fetches from PubChem server-side
      if (compoundId || cid || smiles) {
        try {
          const params = new URLSearchParams();
          if (cid) params.set('cid', cid);
          if (smiles) params.set('smiles', smiles);
          const id = compoundId || '_';
          const url = `${API}/presets/${encodeURIComponent(id)}/sdf?${params.toString()}`;

          const res = await fetch(url);
          if (res.ok && !cancelled) {
            const sdfText = (await res.text()).trim();
            if (sdfText && renderRecord(sdfText)) return;
          }
        } catch (e) {
          console.error('Backend SDF fetch failed:', e);
        }
      }

      // Nothing renderable
      if (!cancelled && containerRef.current) {
        containerRef.current.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:center;height:100%;padding:20px;text-align:center;color:#64748b;font-family:sans-serif;font-size:13px;">
            <p style="margin:0;max-width:320px;line-height:1.6;">3D structure unavailable for this compound.</p>
          </div>
        `;
      }
    })();

    return () => {
      cancelled = true;
      if (viewerRef.current) {
        try {
          viewerRef.current.clear();
        } catch {
          /* ignore */
        }
        viewerRef.current = null;
      }
    };
  }, [smiles, cid, sdf, pdbId, compoundId, style3d, backgroundColor]);

  return (
    <div
      ref={containerRef}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: typeof height === 'number' ? `${height}px` : height,
        position: 'relative',
        borderRadius: '8px',
        overflow: 'hidden',
      }}
    />
  );
}

export default memo(MoleculeViewer3D);
