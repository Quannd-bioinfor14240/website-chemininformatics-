// Server-side RDKit (WASM) running on Node.js.
//
// Moving RDKit to the backend keeps the heavy ~7 MB WASM out of the browser
// bundle: the front-end now just fetches ready-made SVG / SDF over HTTP.
//
// RDKit is initialised once and reused. Results are memoised in small in-memory
// LRU-ish caches so list views (e.g. Browse) that render many structures don't
// recompute the same molecule repeatedly.

const initRDKitModule = require('@rdkit/rdkit');

let rdkitPromise = null;

function getRDKit() {
  if (!rdkitPromise) {
    rdkitPromise = initRDKitModule();
  }
  return rdkitPromise;
}

// --- tiny bounded cache -----------------------------------------------------
function createCache(max = 500) {
  const map = new Map();
  return {
    get(key) {
      if (!map.has(key)) return undefined;
      const val = map.get(key);
      map.delete(key); // refresh recency
      map.set(key, val);
      return val;
    },
    set(key, val) {
      if (map.has(key)) map.delete(key);
      map.set(key, val);
      if (map.size > max) map.delete(map.keys().next().value);
    },
  };
}

const svgCache = createCache();
const sdfCache = createCache();

/**
 * Render a 2-D SVG depiction from a SMILES string.
 * Returns '' when the SMILES is empty or invalid.
 */
async function smilesToSvg(smiles, width = 300, height = 300) {
  const clean = String(smiles || '').trim();
  if (!clean) return '';

  const key = `${clean}|${width}x${height}`;
  const cached = svgCache.get(key);
  if (cached !== undefined) return cached;

  const RDKit = await getRDKit();
  const mol = RDKit.get_mol(clean);
  if (!mol || (typeof mol.is_valid === 'function' && !mol.is_valid())) {
    mol?.delete?.();
    svgCache.set(key, '');
    return '';
  }

  try {
    const details = JSON.stringify({
      width,
      height,
      bondLineWidth: 1.4,
      addAtomIndices: false,
      addBondIndices: false,
    });
    const svg = mol.get_svg_with_highlights
      ? mol.get_svg_with_highlights(details)
      : mol.get_svg();
    svgCache.set(key, svg);
    return svg;
  } finally {
    mol.delete();
  }
}

/**
 * Validate / normalise an SDF (or MOL) block with RDKit, preserving explicit
 * hydrogens and 3-D coordinates. Returns a clean molblock, or '' on failure.
 */
async function processSdf(sdf) {
  const clean = String(sdf || '').trim();
  if (!clean) return '';

  const cached = sdfCache.get(clean);
  if (cached !== undefined) return cached;

  const RDKit = await getRDKit();
  let mol;
  try {
    // removeHs:false keeps PubChem's explicit hydrogens and their 3-D positions.
    mol = RDKit.get_mol(clean, JSON.stringify({ removeHs: false, sanitize: true }));
  } catch {
    try {
      mol = RDKit.get_mol(clean);
    } catch {
      mol = null;
    }
  }
  if (!mol || (typeof mol.is_valid === 'function' && !mol.is_valid())) {
    mol?.delete?.();
    sdfCache.set(clean, '');
    return '';
  }

  try {
    let molBlock = '';
    if (typeof mol.get_molblock === 'function') molBlock = mol.get_molblock();
    else if (typeof mol.get_v3Kmolblock === 'function') molBlock = mol.get_v3Kmolblock();
    sdfCache.set(clean, molBlock);
    return molBlock;
  } finally {
    mol.delete();
  }
}

module.exports = { getRDKit, smilesToSvg, processSdf };
