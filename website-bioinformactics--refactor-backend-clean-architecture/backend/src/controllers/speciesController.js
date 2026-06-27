const fs = require('fs');
const path = require('path');
const readline = require('readline');

// Path to the TSV file in the backend root
const TSV_FILE_PATH = path.join(__dirname, '../../species_data.tsv');

exports.getSpeciesData = async (req, res) => {
    try {
        if (!fs.existsSync(TSV_FILE_PATH)) {
            return res.status(404).json({ error: 'Species data file not found' });
        }

        const results = [];
        const fileStream = fs.createReadStream(TSV_FILE_PATH);

        const rl = readline.createInterface({
            input: fileStream,
            crlfDelay: Infinity
        });

        const headers = ['species', 'speciesLatin', 'name', 'smiles'];

        for await (const line of rl) {
            const columns = line.split('\t');
            if (columns.length === 0 || !columns[0].trim()) continue;

            const row = {};
            columns.forEach((col, index) => {
                if (headers[index]) {
                    row[headers[index]] = col.trim();
                }
            });
            results.push(row);
        }

        res.json({
            count: results.length,
            results: results
        });

    } catch (error) {
        console.error('Error reading TSV:', error);
        res.status(500).json({ error: 'Internal server error while reading TSV file' });
    }
};
