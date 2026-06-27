// PubChem JSON Parser for 2D and 3D rendering

// Elements mapping from atomic number to symbol
const ELEMENTS = {
  1: 'H', 6: 'C', 7: 'N', 8: 'O', 9: 'F', 15: 'P', 16: 'S', 17: 'Cl', 35: 'Br', 53: 'I'
};

export function parsePubChemJson(jsonStr) {
  let data;
  try {
    data = typeof jsonStr === 'string' ? JSON.parse(jsonStr) : jsonStr;
  } catch (e) {
    return null;
  }

  if (!data || !data.PC_Compounds || data.PC_Compounds.length === 0) return null;
  const comp = data.PC_Compounds[0];

  const aids = comp.atoms?.aid || [];
  const elements = comp.atoms?.element || [];
  
  const aid1 = comp.bonds?.aid1 || [];
  const aid2 = comp.bonds?.aid2 || [];
  const orders = comp.bonds?.order || [];

  const coords = comp.coords?.[0]?.conformers?.[0] || {};
  const xs = coords.x || [];
  const ys = coords.y || [];
  const zs = coords.z || []; // Might be undefined if only 2D

  // Build atoms array
  const atoms = [];
  const aidToIndex = {};
  
  for (let i = 0; i < aids.length; i++) {
    aidToIndex[aids[i]] = i;
    atoms.push({
      elem: ELEMENTS[elements[i]] || 'C',
      x: xs[i] || 0,
      y: ys[i] || 0,
      z: zs[i] || 0,
      bonds: [],
      bondOrders: []
    });
  }

  // Build bonds
  const bonds = [];
  for (let i = 0; i < aid1.length; i++) {
    const idx1 = aidToIndex[aid1[i]];
    const idx2 = aidToIndex[aid2[i]];
    const order = orders[i] || 1;
    
    bonds.push({
      source: idx1,
      target: idx2,
      order: order
    });

    atoms[idx1].bonds.push(idx2);
    atoms[idx1].bondOrders.push(order);
    atoms[idx2].bonds.push(idx1);
    atoms[idx2].bondOrders.push(order);
  }

  return { atoms, bonds };
}

export function generateSdfFromJson(parsedData) {
  if (!parsedData) return '';
  const { atoms, bonds } = parsedData;

  let sdf = "PubChem JSON converted\n  3Dmol.js\n\n";
  
  const numAtoms = atoms.length.toString().padStart(3, ' ');
  const numBonds = bonds.length.toString().padStart(3, ' ');
  sdf += `${numAtoms}${numBonds}  0  0  0  0  0  0  0  0999 V2000\n`;

  for (const atom of atoms) {
    const x = atom.x.toFixed(4).padStart(10, ' ');
    const y = atom.y.toFixed(4).padStart(10, ' ');
    const z = atom.z.toFixed(4).padStart(10, ' ');
    const sym = atom.elem.padEnd(3, ' ');
    sdf += `${x}${y}${z} ${sym} 0  0  0  0  0  0  0  0  0  0  0  0\n`;
  }

  for (const bond of bonds) {
    const src = (bond.source + 1).toString().padStart(3, ' ');
    const tgt = (bond.target + 1).toString().padStart(3, ' ');
    const ord = bond.order.toString().padStart(3, ' ');
    sdf += `${src}${tgt}${ord}  0  0  0  0\n`;
  }

  sdf += "M  END\n$$$$\n";
  return sdf;
}

export function generateSvgFromJson(parsedData, width = 250, height = 180) {
  if (!parsedData) return '';
  const { atoms, bonds } = parsedData;

  if (atoms.length === 0) return '';

  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;

  for (const a of atoms) {
    if (a.x < minX) minX = a.x;
    if (a.x > maxX) maxX = a.x;
    if (a.y < minY) minY = a.y;
    if (a.y > maxY) maxY = a.y;
  }

  const padding = 20;
  const drawWidth = width - padding * 2;
  const drawHeight = height - padding * 2;
  const dataWidth = Math.max(maxX - minX, 0.1);
  const dataHeight = Math.max(maxY - minY, 0.1);

  const scale = Math.min(drawWidth / dataWidth, drawHeight / dataHeight);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  const toX = (x) => width / 2 + (x - cx) * scale;
  const toY = (y) => height / 2 - (y - cy) * scale; // Invert Y

  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;

  for (const bond of bonds) {
    const a1 = atoms[bond.source];
    const a2 = atoms[bond.target];
    const x1 = toX(a1.x), y1 = toY(a1.y);
    const x2 = toX(a2.x), y2 = toY(a2.y);
    
    // Draw bond (simple single/double rendering)
    if (bond.order > 1) {
      svg += `<line x1="${x1 - 2}" y1="${y1 - 2}" x2="${x2 - 2}" y2="${y2 - 2}" stroke="#334155" stroke-width="1.5" />`;
      svg += `<line x1="${x1 + 2}" y1="${y1 + 2}" x2="${x2 + 2}" y2="${y2 + 2}" stroke="#334155" stroke-width="1.5" />`;
    } else {
      svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#334155" stroke-width="1.5" />`;
    }
  }

  const colors = { O: '#ef4444', N: '#3b82f6', S: '#eab308', Cl: '#22c55e' };
  
  for (const a of atoms) {
    if (a.elem !== 'C') {
      const x = toX(a.x);
      const y = toY(a.y);
      const color = colors[a.elem] || '#64748b';
      // Draw a white circle to cover bonds underneath
      svg += `<circle cx="${x}" cy="${y}" r="8" fill="white" />`;
      svg += `<text x="${x}" y="${y + 4}" font-family="sans-serif" font-size="12" font-weight="bold" fill="${color}" text-anchor="middle">${a.elem}</text>`;
    }
  }

  svg += '</svg>';
  return svg;
}
