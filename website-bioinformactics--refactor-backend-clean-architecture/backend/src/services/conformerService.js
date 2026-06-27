// Server-side 3-D conformer generation with OpenChemLib (pure JS, runs on Node).
//
// Many compounds (large saponins like the majonosides) have NO precomputed 3-D
// record on PubChem — PUG-REST returns 404 for `record_type=3d`. For those we
// build a genuine 3-D conformer locally instead of falling back to a flat 2-D
// depiction.
//
// Conformer generation for big molecules is slow (~10 s+), so every result is
// cached by SMILES. The first request for a compound pays the cost; the rest
// are instant.

const OCL = require('openchemlib');

let resourcesReady = false;
function ensureResources() {
  if (!resourcesReady) {
    // Registers OpenChemLib's torsion-rule database (needed by the generator).
    OCL.Resources.registerFromNodejs();
    resourcesReady = true;
  }
}

const cache = new Map();

/**
 * Returns true if a MOL/SDF block carries real 3-D coordinates (any non-zero
 * z), false when it is a flat 2-D depiction.
 */
function is3DMolBlock(molBlock) {
  if (!molBlock) return false;
  const lines = String(molBlock).split('\n');
  for (const line of lines) {
    // Atom lines: "xxxx.xxxx yyyy.yyyy zzzz.zzzz EL ..."
    const m = line.match(/^\s*(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)\s+[A-Z]/);
    if (m && Math.abs(parseFloat(m[3])) > 1e-3) return true;
  }
  return false;
}

/**
 * Generate a 3-D MOL block (with explicit hydrogens) from a SMILES string.
 * Returns '' when the SMILES is empty or a conformer cannot be produced.
 */
function smilesTo3DMolBlock(smiles) {
  const clean = String(smiles || '').trim();
  if (!clean) return '';

  if (cache.has(clean)) return cache.get(clean);

  ensureResources();

  let molBlock = '';
  try {
    const mol = OCL.Molecule.fromSmiles(clean);
    if (mol && mol.getAllAtoms() > 0) {
      const generator = new OCL.ConformerGenerator(Date.now() & 0x7fffffff);
      const conformer = generator.getOneConformerAsMolecule(mol);
      if (conformer) molBlock = conformer.toMolfile();
    }
  } catch {
    molBlock = '';
  }

  cache.set(clean, molBlock);
  return molBlock;
}

module.exports = { smilesTo3DMolBlock, is3DMolBlock };
