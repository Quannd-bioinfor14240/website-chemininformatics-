# Vietnamese Ginseng R Bioinformatics Service

Plumber microservice for enrichment analysis and STRING protein-protein
interaction networks.

## Quick start

From `r_service/`:

```powershell
Rscript install_packages.R
Rscript run.R
```

The API listens on `http://localhost:8787` by default. Swagger documentation is
available at `http://localhost:8787/__docs__/`.

For the lighter default `gprofiler` engine only:

```powershell
$env:R_INSTALL_OPTIONAL = "false"
Rscript install_packages.R
```

The optional installation adds `clusterProfiler`, `org.Hs.eg.db`, `ReactomePA`,
and `STRINGdb`.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | Bind address |
| `PORT` | `8787` | HTTP port |
| `CORS_ALLOWED_ORIGIN` | `http://localhost:3000` | Allowed browser origin |
| `R_ANALYSIS_ENGINE` | `gprofiler` | Default analysis engine |
| `R_ANALYSIS_CACHE_TTL` | `900` | Cache lifetime in seconds; `0` disables it |
| `R_ANALYSIS_CACHE_MAX_ENTRIES` | `64` | Maximum in-memory result count |
| `R_MAX_GENES` | `500` | Maximum genes accepted per request |
| `R_STRING_MAX_GENES` | `500` | Maximum genes sent to STRING |
| `R_EXTERNAL_API_TIMEOUT` | `45` | External API timeout in seconds |

## Endpoints

- `GET /health` - lightweight liveness check
- `GET /ready` - required package readiness check
- `POST /analyze` - g:Profiler/clusterProfiler enrichment plus STRING PPI
- `POST /go` - GO enrichment with clusterProfiler
- `POST /kegg` - KEGG enrichment with clusterProfiler
- `POST /enrichment-network` - Cytoscape pathway-overlap network
- `POST /statistics` - descriptive statistics
- `POST /descriptors` - lightweight SMILES passthrough endpoint

Example:

```bash
curl -X POST http://localhost:8787/analyze \
  -H "Content-Type: application/json" \
  -d '{"targets":["TNF","EGFR","PIK3CA"],"engine":"gprofiler","pvalue":0.05}'
```

## Checks

The unit tests do not call external services:

```powershell
Rscript tests/test_analysis.R
```

## Attribution and license note

The g:Profiler/STRING workflow in `analysis.R` is adapted from
[PavlopoulosLab/Flame](https://github.com/PavlopoulosLab/Flame). The upstream
repository is distributed under GNU GPL v3. See [NOTICE.md](NOTICE.md) before
redistributing this service.
