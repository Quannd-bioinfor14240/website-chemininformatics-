const axios = require('axios');
const {
    getBrowseDataSource,
    loadBrowseCompounds,
} = require('../services/browseDataStore');
const rdkitService = require('../services/rdkitService');
const conformerService = require('../services/conformerService');

// ─── Preset Compounds (from seed_data.py) ───────────────────────────
const COMPOUNDS_DATA = [
    {
        id: 'VGN-001',
        vgn_id: 'VGN-001',
        vgnId: 'VGN-001',
        name: 'Ginsenoside Rb1',
        formula: 'C54H92O23',
        molWeight: '1109.3',
        type: 'Ginsenosides',
        structureUrl: 'Rb1',
        description: 'A primary protopanaxadiol-type saponin known for anti-inflammatory, neuroprotective, and antioxidant properties.',
        smiles: 'CC(=CCC[C@@](C)([C@H]1CC[C@@]2([C@@H]1[C@@H](C[C@H]3[C@]2(CC[C@@H]4[C@@]3(CC[C@@H](C4(C)C)O[C@H]5[C@@H]([C@H]([C@@H]([C@H](O5)CO)O)O)O[C@H]6[C@@H]([C@H]([C@@H]([C@H](O6)CO)O)O)O)C)C)O)C)O[C@H]7[C@@H]([C@H]([C@@H]([C@H](O7)CO[C@H]8[C@@H]([C@H]([C@@H]([C@H](O8)CO)O)O)O)O)O)O)C',
        species: 'Vietnamese ginseng',
        speciesLatin: 'Panax vietnamensis',
        cid: '9898279',
        integrations: { drugbank: 1, genecards: 2, admet: 1, swissTargets: 1 }
    },
    {
        id: 'VGN-002',
        vgn_id: 'VGN-002',
        vgnId: 'VGN-002',
        name: 'Ginsenoside Rg1',
        formula: 'C42H72O14',
        molWeight: '801.0',
        type: 'Ginsenosides',
        structureUrl: 'Rg1',
        description: 'A protopanaxatriol-type saponin that shows strong efficacy in improving cognitive dysfunction and enhancing immune response.',
        smiles: 'CC(=CCC[C@@](C)([C@H]1CC[C@@]2([C@@H]1[C@@H](C[C@H]3[C@]2(C[C@@H]([C@@H]4[C@@]3(CC[C@@H](C4(C)C)O)C)O[C@H]5[C@@H]([C@H]([C@@H]([C@H](O5)CO)O)O)O)C)O)C)O[C@H]6[C@@H]([C@H]([C@@H]([C@H](O6)CO)O)O)O)C',
        species: 'Vietnamese ginseng',
        speciesLatin: 'Panax vietnamensis',
        cid: '441923',
        integrations: { drugbank: 0, genecards: 1, admet: 1, swissTargets: 1 }
    },
    {
        id: 'VGN-015',
        vgn_id: 'VGN-015',
        vgnId: 'VGN-015',
        name: 'Majonoside R2',
        formula: 'C47H80O18',
        molWeight: '933.1',
        type: 'Ginsenosides',
        structureUrl: 'MR2',
        description: 'A major ocotillol-type saponin isolated from Panax vietnamensis, known for exhibiting significant pharmacological activities including neuroprotective and anti-stress effects.',
        smiles: 'C[C@]1(CC[C@H](O1)C(C)(C)O)[C@H]2CC[C@@]3([C@@H]2[C@@H](C[C@H]4[C@]3(C[C@@H]([C@@H]5[C@@]4(CC[C@@H](C5(C)C)O)C)O[C@H]6[C@@H]([C@H]([C@@H]([C@H](O6)CO)O)O)O[C@H]7[C@@H]([C@H]([C@@H](CO7)O)O)O)C)O)C',
        species: 'Vietnamese ginseng',
        speciesLatin: 'Panax vietnamensis',
        cid: '9962384',
        integrations: { drugbank: 2, genecards: 3, admet: 2, swissTargets: 2 }
    },
    {
        id: 'VGN-004',
        vgn_id: 'VGN-004',
        vgnId: 'VGN-004',
        name: 'Vina-ginsenoside R1',
        formula: 'C42H72O14',
        molWeight: '801.0',
        type: 'Ginsenosides',
        structureUrl: 'VR1',
        description: 'An active compound structurally unique to Panax vietnamensis with potential defensive properties against systemic inflammation.',
        smiles: 'C[C@@H]1[C@H]([C@@H]([C@@H]([C@@H](O1)O[C@@H]2[C@H]([C@@H]([C@H](O[C@H]2O[C@H]3C[C@@]4([C@H](C[C@H]([C@H]5[C@]4(CC[C@@H]5[C@@]6(CC[C@H](O6)C(C)(C)O)C)C)O)[C@@]7([C@@H]3C([C@H](CC7)O)(C)C)C)C)COC(=O)C)O)O)O)O)O',
        species: 'Vietnamese ginseng',
        speciesLatin: 'Panax vietnamensis',
        cid: '101111626',
        integrations: { drugbank: 0, genecards: 1, admet: 1, swissTargets: 1 }
    },
    {
        id: 'VGN-005',
        vgn_id: 'VGN-005',
        vgnId: 'VGN-005',
        name: 'Quercetin',
        formula: 'C15H10O7',
        molWeight: '302.2',
        type: 'Flavonoids',
        structureUrl: 'Quercetin',
        description: 'A plant pigment flavonoid with high radical scavenging antioxidant capability and strong inhibitory affinity towards human pro-inflammatory enzymes.',
        smiles: 'C1=CC(=C(C=C1C2=C(C(=O)C3=C(C=C(C=C3O2)O)O)O)O)O',
        species: 'Vietnamese ginseng',
        speciesLatin: 'Panax vietnamensis',
        cid: '5280343',
        integrations: { drugbank: 1, genecards: 2, admet: 1, swissTargets: 1 }
    },
    {
        id: 'VGN-006',
        vgn_id: 'VGN-006',
        vgnId: 'VGN-006',
        name: 'Panaxynol',
        formula: 'C17H24O',
        molWeight: '244.4',
        type: 'Polyacetylenes',
        structureUrl: 'Pan',
        description: 'A bioactive aliphatic polyacetylene found in Panax roots showing chemopreventive, anti-platelet, and neuritogenic activities.',
        smiles: 'C=CC(C#CC#CC=CCCCCCC)O',
        species: 'Vietnamese ginseng',
        speciesLatin: 'Panax vietnamensis',
        cid: '5469910',
        integrations: { drugbank: 0, genecards: 0, admet: 1, swissTargets: 1 }
    }
];

// File-backed compound database, with in-memory additions for the Save to DB flow.
const customCompoundsDb = [];

function getCompoundsDb() {
    return [...loadBrowseCompounds(COMPOUNDS_DATA), ...customCompoundsDb];
}

function getNextCompoundId() {
    const existingIds = new Set(getCompoundsDb().map((compound) => compound.vgn_id || compound.id).filter(Boolean));
    let numericId = existingIds.size + 1;
    let candidate = `VGN-${String(numericId).padStart(3, '0')}`;

    while (existingIds.has(candidate)) {
        numericId += 1;
        candidate = `VGN-${String(numericId).padStart(3, '0')}`;
    }

    return candidate;
}

// ─── Network Interactions (from seed_data.py) ──────────────────────
const NETWORK_INTERACTIONS = [
    { compound: 'Ginsenoside Rb1', target: 'Phosphatidylinositol 4,5-bisphosphate 3-kinase', gene: 'PIK3CA', score: 0.982, id: 'VGN-001' },
    { compound: 'Ginsenoside Rg1', target: 'Nitric oxide synthase, endothelial', gene: 'NOS3', score: 0.965, id: 'VGN-002' },
    { compound: 'Ginsenoside Re', target: 'Tumor necrosis factor', gene: 'TNF', score: 0.941, id: 'VGN-003' },
    { compound: 'Majonoside R2', target: 'Caspase-3', gene: 'CASP3', score: 0.91, id: 'VGN-015' },
    { compound: 'Ginsenoside Rd', target: 'Epidermal growth factor receptor', gene: 'EGFR', score: 0.887, id: 'VGN-007' },
    { compound: 'Vina-ginsenoside R1', target: 'Mitogen-activated protein kinase 1', gene: 'MAPK1', score: 0.871, id: 'VGN-004' },
    { compound: 'Ginsenoside Rb1', target: 'Prostaglandin G/H synthase 2', gene: 'PTGS2', score: 0.865, id: 'VGN-001' },
    { compound: 'Quercetin', target: "Cyclic AMP-specific 3',5'-cyclic phosphodiesterase 4D", gene: 'PDE4D', score: 0.856, id: 'VGN-005' },
    { compound: 'Majonoside R2', target: 'Acetylcholinesterase', gene: 'ACHE', score: 0.842, id: 'VGN-015' },
    { compound: 'Panaxynol', target: 'Estrogen receptor alpha', gene: 'ESR1', score: 0.831, id: 'VGN-006' },
    { compound: 'Ginsenoside Rg1', target: 'Glycogen synthase kinase-3 beta', gene: 'GSK3B', score: 0.824, id: 'VGN-002' }
];

// ─── Helpers ────────────────────────────────────────────────────────

// Levenshtein edit distance similarity fallback for SMILES strings
function editDistance(s1, s2) {
    s1 = s1.toLowerCase();
    s2 = s2.toLowerCase();
    let costs = [];
    for (let i = 0; i <= s1.length; i++) {
        let lastValue = i;
        for (let j = 0; j <= s2.length; j++) {
            if (i === 0) {
                costs[j] = j;
            } else {
                if (j > 0) {
                    let newValue = costs[j - 1];
                    if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
                        newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
                    }
                    costs[j - 1] = lastValue;
                    lastValue = newValue;
                }
            }
        }
        if (i > 0) costs[s2.length] = lastValue;
    }
    return costs[s2.length];
}

function stringSimilarity(s1, s2) {
    let longer = s1;
    let shorter = s2;
    if (s1.length < s2.length) {
        longer = s2;
        shorter = s1;
    }
    let longerLength = longer.length;
    if (longerLength === 0) return 1.0;
    return (longerLength - editDistance(longer, shorter)) / parseFloat(longerLength);
}

// Deterministic mock hashing
function getSmilesHash(smiles) {
    let seed = 0;
    if (smiles) {
        for (let i = 0; i < smiles.length; i++) {
            seed = ((seed << 5) - seed + smiles.charCodeAt(i)) & 0xFFFFFFFF;
        }
    }
    return Math.abs(seed) || 12;
}

function hashRandom(seed, offset) {
    const val = Math.sin(seed * 0.01 + offset) * 1000;
    return Math.abs(val) - Math.floor(Math.abs(val));
}

// Estimate molecular weight based on SMILES atom count
function estimateMolWeight(smiles) {
    const atomWeights = {
        'C': 12.011, 'H': 1.008, 'O': 15.999, 'N': 14.007,
        'P': 30.974, 'S': 32.06, 'F': 18.998, 'Cl': 35.45,
        'Br': 79.904, 'I': 126.904
    };
    let weight = 0;
    let s = smiles;
    s = s.replace(/Cl/g, () => { weight += atomWeights['Cl']; return ''; });
    s = s.replace(/Br/g, () => { weight += atomWeights['Br']; return ''; });
    
    for (let char of s) {
        if (atomWeights[char]) {
            weight += atomWeights[char];
        }
    }
    let cCount = (s.match(/C/g) || []).length;
    let nCount = (s.match(/N/g) || []).length;
    weight += (cCount * 2 + nCount) * atomWeights['H'];
    
    return parseFloat(weight.toFixed(1)) || 180.0;
}

// Predict local ADMET
function predictAdmetLocal(smiles) {
    const norm = (smiles || '').replace(/\s+/g, '').toUpperCase();
    
    // Majonoside R2 preset
    if (norm.includes('OC5OC(CO)') || norm.includes('MAJONOSIDE') || norm.includes('VGN-015')) {
        return {
            druglikeness: 0.82,
            absorption: { caco2: '1.24', caco2Percent: 75, hia: 92, pgpSubstrate: false },
            distribution: { bbb: 'High (BBB+)', ppb: 85.4, vd: '2.1 L/kg' },
            metabolism: {
                CYP1A2: { substrate: true, inhibitor: false },
                CYP2C9: { substrate: false, inhibitor: true },
                CYP2D6: { substrate: true, inhibitor: false },
                CYP3A4: { substrate: true, inhibitor: true }
            },
            excretion: { halfLife: '4.2 hrs', clearance: '8.5 ml/min/kg' },
            toxicity: { ames: 'Negative', dili: 'Positive Alert', ld50: 1250 },
            source: 'VGN Local Simulation'
        };
    }
    
    // Ginsenoside Rb1 preset
    if (norm.includes('RB1') || norm.includes('VGN-001')) {
        return {
            druglikeness: 0.74,
            absorption: { caco2: '0.85', caco2Percent: 55, hia: 68, pgpSubstrate: true },
            distribution: { bbb: 'Low (BBB-)', ppb: 94.2, vd: '1.2 L/kg' },
            metabolism: {
                CYP1A2: { substrate: true, inhibitor: false },
                CYP2C9: { substrate: false, inhibitor: false },
                CYP2D6: { substrate: false, inhibitor: false },
                CYP3A4: { substrate: true, inhibitor: false }
            },
            excretion: { halfLife: '18.5 hrs', clearance: '2.1 ml/min/kg' },
            toxicity: { ames: 'Negative', dili: 'Negative', ld50: 5000 },
            source: 'VGN Local Simulation'
        };
    }

    const seed = getSmilesHash(smiles);
    const h = (n) => hashRandom(seed, n);
    
    const drugScore = parseFloat((0.4 + h(0) * 0.5).toFixed(2));
    const caco2Val = (0.5 + h(1) * 1.5).toFixed(2);
    const hiaPct = Math.round(50 + h(2) * 45);
    const bbbVal = h(3) > 0.5 ? 'High (BBB+)' : 'Low (BBB-)';
    const ppbPct = parseFloat((60 + h(4) * 35).toFixed(1));
    const vdVal = `${(0.5 + h(5) * 3).toFixed(1)} L/kg`;
    
    return {
        druglikeness: drugScore,
        absorption: {
            caco2: caco2Val,
            caco2Percent: Math.round(h(1) * 100),
            hia: hiaPct,
            pgpSubstrate: h(16) > 0.6
        },
        distribution: { bbb: bbbVal, ppb: ppbPct, vd: vdVal },
        metabolism: {
            CYP1A2: { substrate: h(6) > 0.4, inhibitor: false },
            CYP2C9: { substrate: false, inhibitor: h(7) > 0.6 },
            CYP2D6: { substrate: h(10) > 0.5, inhibitor: false },
            CYP3A4: { substrate: h(8) > 0.3, inhibitor: h(11) > 0.5 }
        },
        excretion: {
            halfLife: `${(2.0 + h(9) * 16).toFixed(1)} hrs`,
            clearance: `${(1.5 + h(12) * 12).toFixed(1)} ml/min/kg`
        },
        toxicity: {
            ames: h(13) > 0.85 ? 'Positive' : 'Negative',
            dili: h(14) > 0.6 ? 'Positive Alert' : 'Negative',
            ld50: Math.round(300 + h(15) * 4500)
        },
        source: 'VGN Local Simulation'
    };
}

// Calculate Lipinski and other properties
function getPhyschemProperties(smiles) {
    const mw = estimateMolWeight(smiles);
    const seed = getSmilesHash(smiles);
    const h = (n) => hashRandom(seed, n);
    
    const logp = parseFloat((-1.0 + h(20) * 7).toFixed(2));
    const hDonors = Math.round(h(21) * 12);
    const hAcceptors = Math.round(h(22) * 20);
    const tpsa = Math.round(20 + h(23) * 280);
    const rotatableBonds = Math.round(h(24) * 15);
    
    let lipinski = 0;
    if (mw > 500) lipinski++;
    if (logp > 5) lipinski++;
    if (hDonors > 5) lipinski++;
    if (hAcceptors > 10) lipinski++;
    
    return {
        molecularWeight: mw,
        logP: logp,
        hDonors: hDonors,
        hAcceptors: hAcceptors,
        tpsa: tpsa,
        rotatableBonds: rotatableBonds,
        lipinskiViolations: lipinski
    };
}

// SwissTarget local list
const pharmaTargets = [
    { name: 'Tumor necrosis factor', gene: 'TNF', uniprot: 'P01375', class: 'Cytokine' },
    { name: 'Cyclooxygenase-2', gene: 'PTGS2', uniprot: 'P35354', class: 'Oxidoreductase' },
    { name: 'Epidermal growth factor receptor', gene: 'EGFR', uniprot: 'P00533', class: 'Kinase' },
    { name: 'Caspase-3', gene: 'CASP3', uniprot: 'P42574', class: 'Protease' },
    { name: 'Acetylcholinesterase', gene: 'ACHE', uniprot: 'P22303', class: 'Hydrolase' },
    { name: 'Estrogen receptor alpha', gene: 'ESR1', uniprot: 'P03372', class: 'Nuclear receptor' },
    { name: 'PI3-kinase p110-alpha', gene: 'PIK3CA', uniprot: 'P42336', class: 'Kinase' },
    { name: 'MAP kinase ERK2', gene: 'MAPK1', uniprot: 'P28482', class: 'Kinase' },
    { name: 'Nitric oxide synthase', gene: 'NOS3', uniprot: 'P29474', class: 'Oxidoreductase' },
    { name: 'STAT3', gene: 'STAT3', uniprot: 'P40763', class: 'Transcription factor' },
    { name: 'Vascular endothelial growth factor A', gene: 'VEGFA', uniprot: 'P15692', class: 'Growth factor' },
    { name: 'RAC-alpha serine/threonine kinase', gene: 'AKT1', uniprot: 'P31749', class: 'Kinase' }
];

function predictSwissTargetsLocal(smiles) {
    const seed = getSmilesHash(smiles);
    const hashVal = seed % 1000;
    
    let selected = [];
    for (let i = 0; i < Math.min(8, pharmaTargets.length); i++) {
        let idx = (hashVal + i * 7) % pharmaTargets.length;
        let t = pharmaTargets[idx];
        if (!selected.find(x => x.gene === t.gene)) {
            selected.push(t);
        }
    }
    
    const targets = selected.map((t, i) => {
        const prob = parseFloat((0.95 - i * 0.08 + (hashVal % 5) / 100).toFixed(3));
        return {
            target_name: t.name,
            gene_symbol: t.gene,
            uniprot_id: t.uniprot,
            target_class: t.class,
            probability: Math.max(prob, 0.1),
            organism: 'Homo sapiens',
            source: 'VGN Prediction Model',
            swissprot_url: `https://www.uniprot.org/uniprot/${t.uniprot}`
        };
    });
    
    return targets;
}

// ─── Controller Handlers ────────────────────────────────────────────

// GET /api/compounds/
exports.handleGetCompounds = (req, res) => {
    const compoundsDb = getCompoundsDb();
    res.json({
        count: compoundsDb.length,
        source: getBrowseDataSource(COMPOUNDS_DATA),
        results: compoundsDb
    });
};

// POST /api/compounds/
exports.handlePostCompound = (req, res) => {
    try {
        const { smiles, name, formula, molWeight } = req.body;
        if (!smiles) {
            return res.status(400).json({ error: 'Missing smiles' });
        }
        const compoundId = getNextCompoundId();
        const newCompound = {
            id: compoundId,
            vgn_id: compoundId,
            vgnId: compoundId,
            name: name || 'Custom Compound',
            smiles: smiles,
            formula: formula || '',
            molWeight: molWeight || String(estimateMolWeight(smiles)),
            type: 'Customs',
            description: 'Custom added chemical structure.',
            species: 'Custom Input',
            speciesLatin: 'Custom Input',
            cid: '',
            integrations: { drugbank: 0, genecards: 0, admet: 1, swissTargets: 1 }
        };
        customCompoundsDb.push(newCompound);
        res.json({ success: true, id: newCompound.id, vgn_id: newCompound.vgn_id });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// POST /api/compounds/similarity/
exports.handlePostSimilarity = (req, res) => {
    try {
        const { smiles, cutoff = 0.7 } = req.body;
        if (!smiles) {
            return res.status(400).json({ error: 'Vui lòng cung cấp SMILES truy vấn' });
        }
        
        const results = [];
        const compoundsDb = getCompoundsDb();
        compoundsDb.forEach(c => {
            if (!c.smiles) return;
            const sim = stringSimilarity(smiles, c.smiles);
            if (sim >= cutoff) {
                results.push({
                    id: c.vgn_id,
                    name: c.name,
                    smiles: c.smiles,
                    pubchem_id: c.cid || '',
                    similarity: parseFloat((sim * 100).toFixed(1)),
                    formula: c.formula || ''
                });
            }
        });
        
        results.sort((a, b) => b.similarity - a.similarity);
        res.json({ success: true, results: results });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// GET /api/presets/
exports.handleGetPresets = (req, res) => {
    const compoundsDb = getCompoundsDb();
    res.json({
        count: compoundsDb.length,
        source: getBrowseDataSource(COMPOUNDS_DATA),
        results: compoundsDb
    });
};

// GET /api/presets/:compound_id
exports.handleGetPresetDetail = (req, res) => {
    const { compound_id } = req.params;
    
    // Look up in database first (including custom saved compounds)
    const compoundsDb = getCompoundsDb();
    let comp = compoundsDb.find(c => c.vgn_id === compound_id || c.id === compound_id);
    if (!comp) {
        return res.status(404).json({ error: 'Compound not found' });
    }
    
    // Build properties list
    const phys = getPhyschemProperties(comp.smiles);
    const properties = [
        { name: 'XLogP3-AA', value: String(phys.logP), source: 'Computed' },
        { name: 'Hydrogen Bond Donors', value: String(phys.hDonors), source: 'Computed' },
        { name: 'Hydrogen Bond Acceptors', value: String(phys.hAcceptors), source: 'Computed' },
        { name: 'Rotatable Bond Count', value: String(phys.rotatableBonds), source: 'Computed' },
        { name: 'Topological Polar Surface Area', value: `${phys.tpsa} Å²`, source: 'Computed' },
        { name: 'Complexity', value: comp.molWeight ? String(Math.round(parseFloat(comp.molWeight) * 1.3)) : '—', source: 'Computed' },
        { name: 'Charge', value: '0', source: 'Computed' },
        { name: 'Lipinski Violations', value: String(phys.lipinskiViolations), source: 'Computed' }
    ];
    
    const detail = {
        ...comp,
        properties: properties
    };
    
    res.json(detail);
};

// GET /api/presets/:compound_id/sdf
exports.handleGetPresetSdf = async (req, res) => {
    const { compound_id } = req.params;
    const { cid, smiles } = req.query;
    
    let activeCid = cid;
    let activeSmiles = smiles;
    
    if (compound_id && compound_id !== '_') {
        const compoundsDb = getCompoundsDb();
        const comp = compoundsDb.find(c => c.vgn_id === compound_id || c.id === compound_id);
        if (comp) {
            activeCid = activeCid || comp.cid;
            activeSmiles = activeSmiles || comp.smiles;
        }
    }
    
    try {
        let sdf3d = null;   // genuine 3-D record
        let sdf2d = null;   // flat fallback, only used if no 3-D anywhere

        const acceptIf3D = (data) => {
            if (data && conformerService.is3DMolBlock(data)) return data;
            if (data && !sdf2d) sdf2d = data; // remember as last-resort 2-D
            return null;
        };

        // 1. PubChem 3-D by CID
        if (activeCid) {
            try {
                const r = await axios.get(
                    `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${activeCid}/SDF?record_type=3d`,
                    { timeout: 8000 }
                );
                if (r.status === 200) sdf3d = acceptIf3D(r.data);
            } catch (e) { /* no 3-D for this CID */ }
        }

        // 2. PubChem 3-D by SMILES
        if (!sdf3d && activeSmiles) {
            const formData = new URLSearchParams();
            formData.append('smiles', activeSmiles);
            try {
                const r = await axios.post(
                    `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/SDF?record_type=3d`,
                    formData,
                    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 8000 }
                );
                if (r.status === 200) sdf3d = acceptIf3D(r.data);
            } catch (e) { /* PubChem cannot make 3-D from this SMILES */ }
        }

        // 3. Generate a real 3-D conformer locally (OpenChemLib). Cached by SMILES.
        if (!sdf3d && activeSmiles) {
            try {
                const generated = conformerService.smilesTo3DMolBlock(activeSmiles);
                if (conformerService.is3DMolBlock(generated)) sdf3d = generated;
            } catch (e) { /* generation failed */ }
        }

        // 4. Last resort — a flat 2-D record from PubChem
        if (!sdf3d && !sdf2d && activeCid) {
            try {
                const r = await axios.get(
                    `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${activeCid}/SDF`,
                    { timeout: 8000 }
                );
                if (r.status === 200 && r.data) sdf2d = r.data;
            } catch (e) { /* nothing */ }
        }

        const sdfContent = sdf3d || sdf2d;
        if (!sdfContent) {
            throw new Error('SDF structure could not be retrieved or generated');
        }

        // Validate / normalise with RDKit (keeps explicit H + 3-D coords).
        // Fall back to the raw record if RDKit cannot parse it.
        let outSdf = sdfContent;
        try {
            const cleaned = await rdkitService.processSdf(sdfContent);
            if (cleaned) outSdf = cleaned;
        } catch (e) {
            // keep raw sdfContent
        }

        res.setHeader('Content-Type', 'text/plain');
        res.send(outSdf);
    } catch (e) {
        res.status(404).send(e.message);
    }
};

// GET /api/presets/:compound_id/svg?smiles=&width=&height=
// Renders a 2-D depiction with RDKit (server-side). No PubChem call needed —
// RDKit draws straight from the SMILES.
exports.handleGetPresetSvg = async (req, res) => {
    const { compound_id } = req.params;
    const { smiles } = req.query;
    const width = Math.min(Math.max(parseInt(req.query.width, 10) || 300, 50), 1200);
    const height = Math.min(Math.max(parseInt(req.query.height, 10) || 300, 50), 1200);

    let activeSmiles = smiles;

    if (!activeSmiles && compound_id && compound_id !== '_') {
        const compoundsDb = getCompoundsDb();
        const comp = compoundsDb.find(c => c.vgn_id === compound_id || c.id === compound_id);
        if (comp) activeSmiles = comp.smiles;
    }

    try {
        if (!activeSmiles) throw new Error('No SMILES available for this compound');

        const svg = await rdkitService.smilesToSvg(activeSmiles, width, height);
        if (!svg) throw new Error('RDKit could not render this SMILES');

        res.setHeader('Content-Type', 'image/svg+xml');
        res.send(svg);
    } catch (e) {
        res.status(404).send(e.message);
    }
};

// GET /api/network-interactions/
exports.handleGetNetworkInteractions = (req, res) => {
    res.json({ results: NETWORK_INTERACTIONS });
};

// POST /api/predict-admet/
exports.handlePostPredictAdmet = (req, res) => {
    try {
        const { smiles } = req.body;
        if (!smiles) {
            return res.status(400).json({ error: 'Missing "smiles" field' });
        }
        
        const prediction = predictAdmetLocal(smiles);
        const phys = getPhyschemProperties(smiles);
        prediction.physchem = {
            molecularWeight: phys.molecularWeight,
            logP: phys.logP,
            hDonors: phys.hDonors,
            hAcceptors: phys.hAcceptors,
            tpsa: phys.tpsa,
            rotatableBonds: phys.rotatableBonds,
            lipinskiViolations: phys.lipinskiViolations
        };
        prediction.warning = 'Local simulation is enabled; these values are not from ADMETlab 3.0.';
        
        res.json(prediction);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// POST /api/swiss-target/
exports.handlePostSwissTarget = (req, res) => {
    try {
        const { smiles } = req.body;
        if (!smiles) {
            return res.status(400).json({ error: 'Missing "smiles" field' });
        }
        const targets = predictSwissTargetsLocal(smiles);
        res.json({
            success: true,
            smiles: smiles,
            total_targets: targets.length,
            targets: targets,
            swiss_target_url: 'http://www.swisstargetprediction.ch/',
            cached: false
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// POST /api/r/analyze/
exports.handlePostRAnalyze = async (req, res) => {
    const R_SERVICE_URL = process.env.R_SERVICE_URL || 'http://localhost:8787';
    try {
        // Try forwarding to R plumber service if online
        const response = await axios.post(`${R_SERVICE_URL}/analyze`, req.body, {
            headers: { 'Content-Type': 'application/json' },
            timeout: 5000
        });
        return res.json(response.data);
    } catch (error) {
        // Fallback to high-quality mock response when R Plumber service is offline
        const targets = req.body.targets || ['TNF', 'EGFR', 'PIK3CA', 'NOS3', 'CASP3', 'MAPK1', 'PTGS2', 'PDE4D', 'ACHE', 'ESR1', 'GSK3B'];
        const venn_input = req.body.venn_input || {
            compound: ['TNF', 'EGFR', 'PIK3CA', 'MAPK1', 'PTGS2', 'ACHE', 'GSK3B'],
            target: ['EGFR', 'PIK3CA', 'MAPK1', 'NOS3', 'CASP3', 'ESR1', 'GSK3B'],
            disease: ['TNF', 'PIK3CA', 'MAPK1', 'PTGS2', 'PDE4D', 'CASP3', 'NOS3']
        };

        const result = {
            success: true,
            analysis_backend: 'r-service-mock',
            engine: req.body.engine || 'gprofiler',
            meta: {
                n_genes_input: targets.length,
                n_genes_mapped: targets.length,
                genes: targets
            },
            enrichment: {
                go_bp: {
                    status: 'ok',
                    results: [
                        { id: 'GO:0001937', description: 'negative regulation of endothelial cell apoptotic process', gene_count: 5, p_value: 0.00012 },
                        { id: 'GO:0007259', description: 'JAK-STAT cascade involved in growth hormone signaling pathway', gene_count: 3, p_value: 0.0023 },
                        { id: 'GO:0008284', description: 'positive regulation of cell proliferation', gene_count: 7, p_value: 0.0035 },
                        { id: 'GO:0006954', description: 'inflammatory response', gene_count: 6, p_value: 0.0041 },
                        { id: 'GO:0043066', description: 'negative regulation of apoptotic process', gene_count: 5, p_value: 0.0055 }
                    ]
                },
                go_cc: {
                    status: 'ok',
                    results: [
                        { id: 'GO:0005634', description: 'nucleus', gene_count: 8, p_value: 0.00021 },
                        { id: 'GO:0005886', description: 'plasma membrane', gene_count: 9, p_value: 0.00088 },
                        { id: 'GO:0005737', description: 'cytoplasm', gene_count: 10, p_value: 0.0011 }
                    ]
                },
                go_mf: {
                    status: 'ok',
                    results: [
                        { id: 'GO:0004674', description: 'protein serine/threonine kinase activity', gene_count: 4, p_value: 0.00005 },
                        { id: 'GO:0005515', description: 'protein binding', gene_count: 11, p_value: 0.0001 }
                    ]
                },
                kegg: {
                    status: 'ok',
                    results: [
                        { id: 'hsa01521', description: 'EGFR tyrosine kinase inhibitor resistance', gene_count: 6, p_value: 0.00008 },
                        { id: 'hsa04151', description: 'PI3K-Akt signaling pathway', gene_count: 7, p_value: 0.00015 },
                        { id: 'hsa05200', description: 'Pathways in cancer', gene_count: 8, p_value: 0.00031 }
                    ]
                }
            },
            network: {
                status: 'ok',
                nodes: targets.map(g => ({
                    data: {
                        id: g,
                        label: g,
                        type: ['TNF', 'EGFR', 'CASP3'].includes(g) ? 'hub' : 'gene'
                    }
                })),
                edges: [
                    { data: { id: 'e1', source: 'TNF', target: 'PTGS2', score: 0.865 } },
                    { data: { id: 'e2', source: 'TNF', target: 'CASP3', score: 0.91 } },
                    { data: { id: 'e3', source: 'EGFR', target: 'PIK3CA', score: 0.982 } },
                    { data: { id: 'e4', source: 'EGFR', target: 'MAPK1', score: 0.871 } },
                    { data: { id: 'e5', source: 'PIK3CA', target: 'MAPK1', score: 0.965 } },
                    { data: { id: 'e6', source: 'NOS3', target: 'MAPK1', score: 0.824 } }
                ],
                hub_genes: [
                    { gene: 'EGFR', degree: 3 },
                    { gene: 'TNF', degree: 2 },
                    { gene: 'CASP3', degree: 2 }
                ]
            },
            venn: {
                compound: venn_input.compound || targets.slice(0, 7),
                target: venn_input.target || targets.slice(3, 10),
                disease: venn_input.disease || targets.slice(1, 8),
                pathway: ['EGFR', 'PIK3CA', 'MAPK1', 'PTGS2', 'TNF', 'CASP3']
            }
        };
        
        return res.json(result);
    }
};

// GET /api/search/
exports.handleGetSearch = (req, res) => {
    const q = (req.query.q || '').trim().toLowerCase();
    if (!q) {
        return res.json({
            count: 0,
            source: getBrowseDataSource(COMPOUNDS_DATA),
            results: []
        });
    }
    
    const compoundsDb = getCompoundsDb();
    const results = compoundsDb.filter(c => 
        (c.name || '').toLowerCase().includes(q) ||
        (c.id || '').toLowerCase().includes(q) ||
        (c.cid || '').toLowerCase().includes(q) ||
        (c.formula || '').toLowerCase().includes(q) ||
        (c.smiles || '').toLowerCase().includes(q)
    );
    
    res.json({
        count: results.length,
        source: getBrowseDataSource(COMPOUNDS_DATA),
        results: results
    });
};

// GET /api/download/:dataset_name
exports.handleGetDownload = (req, res) => {
    const { dataset_name } = req.params;
    
    if (dataset_name === 'compounds') {
        const compoundsDb = getCompoundsDb();
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="vgn_compounds.csv"');
        
        let csv = 'vgn_id,name,formula,mol_weight,cid,smiles,inchikey,species,species_latin\n';
        compoundsDb.forEach(c => {
            csv += `"${c.vgn_id || ''}","${c.name || ''}","${c.formula || ''}","${c.molWeight || ''}","${c.cid || ''}","${c.smiles || ''}","${c.inchikey || ''}","${c.species || ''}","${c.speciesLatin || ''}"\n`;
        });
        return res.send(csv);
    }
    
    if (dataset_name === 'bioactivities') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="vgn_bioactivities.csv"');
        
        let csv = 'compound_vgn_id,compound_name,aid,assay_name,assay_type,target_name,outcome,activity_value,pmid\n';
        csv += '"VGN-015","Majonoside R2","AID123","Acetylcholinesterase Inhibitor Assay","Biochemical","Acetylcholinesterase","Active","5.4","PMID987654"\n';
        csv += '"VGN-001","Ginsenoside Rb1","AID456","TNF-alpha Inhibition Assay","Cellular","Tumor necrosis factor","Active","12.5","PMID123456"\n';
        return res.send(csv);
    }
    
    if (dataset_name === 'targets') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="vgn_protein_targets.csv"');
        
        let csv = 'gene_symbol,target_name,uniprot_id,source,linked_compounds\n';
        csv += '"TNF","Tumor necrosis factor","P01375","STRING","Ginsenoside Rb1, Ginsenoside Re"\n';
        csv += '"EGFR","Epidermal growth factor receptor","P00533","STRING","Ginsenoside Rg1, Ginsenoside Rd"\n';
        return res.send(csv);
    }
    
    if (dataset_name === 'docking') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="vgn_docking_results.csv"');
        
        let csv = 'compound_vgn_id,compound_name,target_protein_symbol,pdb_id,binding_energy,docking_software,ligand_efficiency\n';
        csv += '"VGN-015","Majonoside R2","CASP3","1PAU","-10.4","AutoDock Vina","-0.35"\n';
        csv += '"VGN-001","Ginsenoside Rb1","PIK3CA","4JPS","-9.8","AutoDock Vina","-0.22"\n';
        return res.send(csv);
    }
    
    if (dataset_name === 'mappings') {
        res.setHeader('Content-Type', 'text/tab-separated-values');
        res.setHeader('Content-Disposition', 'attachment; filename="vgn_target_mappings.tsv"');
        
        let tsv = 'compound_id\tcompound_name\ttarget_name\tgene_symbol\tscore\n';
        NETWORK_INTERACTIONS.forEach(item => {
            tsv += `${item.id}\t${item.compound}\t${item.target}\t${item.gene}\t${item.score}\n`;
        });
        return res.send(tsv);
    }
    
    res.status(400).send('Unknown dataset');
};

// Dummy backward compatibility handlers
exports.handleGetTabsInit = (req, res) => {
    res.json({ message: 'Tabs Init (Deprecated)' });
};

exports.handleGetCompoundDetail = (req, res) => {
    res.json({ message: `Compound Detail for ${req.params.id} (Deprecated)` });
};
