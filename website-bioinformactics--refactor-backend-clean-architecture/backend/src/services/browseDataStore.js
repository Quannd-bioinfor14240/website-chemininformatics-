const fs = require('fs');
const path = require('path');

const DEFAULT_DATA_FILE = path.join(__dirname, '../../species_data.tsv');
const DEFAULT_HEADERS = ['species', 'speciesLatin', 'name', 'smiles'];

const HEADER_ALIASES = {
  species: 'species',
  species_name: 'species',
  plant_species: 'species',
  species_latin: 'speciesLatin',
  latin_name: 'speciesLatin',
  scientific_name: 'speciesLatin',
  name: 'name',
  compound: 'name',
  compound_name: 'name',
  smiles: 'smiles',
  canonical_smiles: 'smiles',
  formula: 'formula',
  molecular_formula: 'formula',
  mol_weight: 'molWeight',
  molecular_weight: 'molWeight',
  mw: 'molWeight',
  cid: 'cid',
  pubchem_cid: 'cid',
  pubchem_id: 'cid',
  inchikey: 'inchikey',
  inchi_key: 'inchikey',
  id: 'vgn_id',
  vgn_id: 'vgn_id',
  vgnid: 'vgn_id',
  compound_id: 'vgn_id',
  type: 'type',
  class: 'type',
  description: 'description',
};

let cache = null;

function resolveDataFile() {
  const configuredPath = process.env.BROWSE_DATA_FILE;
  if (!configuredPath) return DEFAULT_DATA_FILE;
  return path.isAbsolute(configuredPath)
    ? configuredPath
    : path.resolve(process.cwd(), configuredPath);
}

function normalizeHeader(header) {
  const key = String(header || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return HEADER_ALIASES[key] || '';
}

function detectDelimiter(filePath, lines) {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === '.tsv') return '\t';
  if (extension === '.csv') return ',';

  const sample = lines.find((line) => line.trim()) || '';
  const tabs = (sample.match(/\t/g) || []).length;
  const commas = (sample.match(/,/g) || []).length;
  return tabs > commas ? '\t' : ',';
}

function parseDelimitedLine(line, delimiter) {
  const values = [];
  let value = '';
  let insideQuotes = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const nextChar = line[index + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        value += '"';
        index += 1;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === delimiter && !insideQuotes) {
      values.push(value.trim());
      value = '';
    } else {
      value += char;
    }
  }

  values.push(value.trim());
  return values;
}

function looksLikeHeader(cells) {
  return cells.some((cell) => Boolean(normalizeHeader(cell)));
}

function readDelimitedRows(filePath) {
  const content = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const lines = content.split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) {
    return { rows: [], delimiter: detectDelimiter(filePath, []), hasHeader: false };
  }

  const delimiter = detectDelimiter(filePath, lines);
  const firstRow = parseDelimitedLine(lines[0], delimiter);
  const hasHeader = looksLikeHeader(firstRow);
  const headers = hasHeader ? firstRow.map(normalizeHeader) : DEFAULT_HEADERS;
  const dataLines = hasHeader ? lines.slice(1) : lines;

  const rows = dataLines
    .map((line) => parseDelimitedLine(line, delimiter))
    .map((columns) => {
      const row = {};
      columns.forEach((column, index) => {
        const key = headers[index];
        if (key) row[key] = column;
      });
      return row;
    })
    .filter((row) => row.name || row.smiles);

  return { rows, delimiter, hasHeader };
}

function getCompoundId(compound) {
  return compound?.vgn_id || compound?.vgnId || compound?.id || '';
}

function buildCompoundsFromRows(rows, fallbackCompounds) {
  const knownByName = new Map(
    fallbackCompounds
      .filter((compound) => compound.name)
      .map((compound) => [compound.name.trim().toLowerCase(), compound])
  );
  const reservedIds = new Set(fallbackCompounds.map(getCompoundId).filter(Boolean));
  const assignedIds = new Set();
  let nextNumber = 1;

  const nextId = () => {
    let candidate = `VGN-${String(nextNumber).padStart(3, '0')}`;
    while (reservedIds.has(candidate) || assignedIds.has(candidate)) {
      nextNumber += 1;
      candidate = `VGN-${String(nextNumber).padStart(3, '0')}`;
    }
    assignedIds.add(candidate);
    nextNumber += 1;
    return candidate;
  };

  return rows.map((row) => {
    const name = row.name || 'Unnamed compound';
    const known = knownByName.get(name.trim().toLowerCase()) || {};
    let id = row.vgn_id || getCompoundId(known);

    if (!id || assignedIds.has(id)) {
      id = nextId();
    } else {
      assignedIds.add(id);
    }

    return {
      ...known,
      id,
      vgn_id: id,
      vgnId: id,
      name,
      smiles: row.smiles || known.smiles || '',
      formula: row.formula || known.formula || '',
      molWeight: row.molWeight || known.molWeight || '',
      cid: row.cid || known.cid || '',
      inchikey: row.inchikey || known.inchikey || '',
      type: row.type || known.type || 'Saponins',
      description:
        row.description ||
        known.description ||
        'Compound record loaded from the browse data file.',
      species: row.species || known.species || 'Vietnamese ginseng',
      speciesLatin: row.speciesLatin || known.speciesLatin || 'Panax vietnamensis',
      integrations: known.integrations || { drugbank: 0, genecards: 0, admet: 1, swissTargets: 1 },
      dataSource: 'file',
    };
  });
}

function fallbackSpeciesRows(fallbackCompounds) {
  return fallbackCompounds.map((compound) => ({
    species: compound.species || 'Vietnamese ginseng',
    speciesLatin: compound.speciesLatin || 'Panax vietnamensis',
    name: compound.name,
    smiles: compound.smiles,
  }));
}

function loadDataset(fallbackCompounds = []) {
  const filePath = resolveDataFile();
  const fallbackLength = fallbackCompounds.length;

  if (!fs.existsSync(filePath)) {
    return {
      compounds: fallbackCompounds,
      speciesRows: fallbackSpeciesRows(fallbackCompounds),
      source: {
        loadedFromFile: false,
        fileName: null,
        format: 'fallback',
        count: fallbackLength,
      },
    };
  }

  const stat = fs.statSync(filePath);
  if (
    cache &&
    cache.filePath === filePath &&
    cache.mtimeMs === stat.mtimeMs &&
    cache.fallbackLength === fallbackLength
  ) {
    return cache.dataset;
  }

  const { rows, delimiter, hasHeader } = readDelimitedRows(filePath);
  const compounds = buildCompoundsFromRows(rows, fallbackCompounds);
  const dataset = {
    compounds: compounds.length ? compounds : fallbackCompounds,
    speciesRows: rows.length ? rows : fallbackSpeciesRows(fallbackCompounds),
    source: {
      loadedFromFile: compounds.length > 0,
      fileName: path.basename(filePath),
      format: delimiter === '\t' ? 'tsv' : 'csv',
      hasHeader,
      count: compounds.length || fallbackLength,
    },
  };

  cache = {
    filePath,
    mtimeMs: stat.mtimeMs,
    fallbackLength,
    dataset,
  };

  return dataset;
}

function loadBrowseCompounds(fallbackCompounds = []) {
  return loadDataset(fallbackCompounds).compounds;
}

function loadSpeciesRows(fallbackCompounds = []) {
  return loadDataset(fallbackCompounds).speciesRows;
}

function getBrowseDataSource(fallbackCompounds = []) {
  return loadDataset(fallbackCompounds).source;
}

module.exports = {
  getBrowseDataSource,
  loadBrowseCompounds,
  loadSpeciesRows,
};
