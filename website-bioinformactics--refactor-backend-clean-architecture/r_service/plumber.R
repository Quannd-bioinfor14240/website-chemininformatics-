service_dir <- Sys.getenv("VGN_R_SERVICE_DIR", unset = getwd())
source(file.path(service_dir, "analysis.R"), local = TRUE)

service_version <- "2.1.0"

request_body <- function(req) {
  if (is.list(req$body)) req$body else list()
}

request_genes <- function(body) {
  clean_gene_list(body$genes %||% body$targets)
}

validate_genes <- function(genes, res) {
  if (length(genes) == 0) {
    return(bad_request(res, "No valid genes provided"))
  }
  if (length(genes) > max_gene_count()) {
    return(bad_request(
      res,
      sprintf("Too many genes; maximum is %d", max_gene_count())
    ))
  }
  NULL
}

bad_request <- function(res, message) {
  res$status <- 400
  list(success = FALSE, error = message)
}

normalize_overlap <- function(value, default = 0.2) {
  value <- suppressWarnings(as.numeric(value))
  if (length(value) != 1 || is.na(value) || value < 0 || value > 1) {
    return(default)
  }
  value
}

#* CORS and preflight handling.
#* @filter cors
function(req, res) {
  allowed_origin <- Sys.getenv(
    "CORS_ALLOWED_ORIGIN",
    unset = "http://localhost:3000"
  )
  res$setHeader("Access-Control-Allow-Origin", allowed_origin)
  res$setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
  res$setHeader("Access-Control-Allow-Headers", "Content-Type")
  res$setHeader("Vary", "Origin")

  if (identical(req$REQUEST_METHOD, "OPTIONS")) {
    res$status <- 204
    return("")
  }
  plumber::forward()
}

#* Fast liveness check.
#* @serializer unboxedJSON
#* @get /health
function() {
  list(
    status = "ok",
    service = "Vietnamese Ginseng R Bioinformatics Service",
    version = service_version,
    r_version = paste(R.version$major, R.version$minor, sep = "."),
    timestamp = format(Sys.time(), tz = "UTC", usetz = TRUE)
  )
}

#* Dependency readiness check.
#* @serializer unboxedJSON
#* @get /ready
function(res) {
  core_packages <- c("plumber", "jsonlite", "gprofiler2", "httr", "igraph")
  installed <- vapply(core_packages, requireNamespace, logical(1), quietly = TRUE)
  ready <- all(installed)
  if (!ready) res$status <- 503

  list(
    status = if (ready) "ready" else "not_ready",
    packages = as.list(installed)
  )
}

#* GO enrichment via clusterProfiler.
#* @parser json
#* @serializer unboxedJSON
#* @post /go
function(req, res, ...) {
  body <- request_body(req)
  genes <- request_genes(body)
  validation_error <- validate_genes(genes, res)
  if (!is.null(validation_error)) return(validation_error)

  result <- run_go(
    genes,
    ont = body$ont %||% "BP",
    pvalue_cutoff = normalize_pvalue(body$pvalue %||% 0.05)
  )
  list(
    success = result$status != "error",
    results = result$results,
    message = result$message
  )
}

#* KEGG enrichment via clusterProfiler.
#* @parser json
#* @serializer unboxedJSON
#* @post /kegg
function(req, res, ...) {
  body <- request_body(req)
  genes <- request_genes(body)
  validation_error <- validate_genes(genes, res)
  if (!is.null(validation_error)) return(validation_error)

  result <- run_kegg(
    genes,
    pvalue_cutoff = normalize_pvalue(body$pvalue %||% 0.05)
  )
  list(
    success = result$status != "error",
    results = result$results,
    message = result$message
  )
}

#* Lightweight SMILES passthrough descriptor endpoint.
#* @parser json
#* @serializer unboxedJSON
#* @post /descriptors
function(req, res, ...) {
  body <- request_body(req)
  smiles <- trimws(as.character(unlist(body$smiles)))
  smiles <- smiles[nzchar(smiles) & !is.na(smiles)]
  if (length(smiles) == 0) {
    return(bad_request(res, "No valid SMILES provided"))
  }

  list(success = TRUE, results = compute_descriptors(smiles))
}

#* Descriptive statistics.
#* @parser json
#* @serializer unboxedJSON
#* @post /statistics
function(req, res, ...) {
  body <- request_body(req)
  values <- suppressWarnings(as.numeric(unlist(body$values)))
  if (length(values) == 0 || all(is.na(values))) {
    return(bad_request(res, "No numeric values provided"))
  }

  list(
    success = TRUE,
    results = compute_statistics(values, body$groups)
  )
}

#* Full enrichment and STRING PPI analysis.
#* @parser json
#* @serializer unboxedJSON
#* @post /analyze
function(req, res, ...) {
  body <- request_body(req)
  targets <- request_genes(body)
  engine <- tolower(as.character(
    body$engine %||%
      body$analysis_engine %||%
      Sys.getenv("R_ANALYSIS_ENGINE", "gprofiler")
  )[[1]])

  validation_error <- validate_genes(targets, res)
  if (!is.null(validation_error)) return(validation_error)
  if (!engine %in% c("gprofiler", "clusterprofiler")) {
    return(bad_request(res, "Engine must be gprofiler or clusterprofiler"))
  }

  result <- run_full_omics_analysis(
    targets,
    pvalue_cutoff = normalize_pvalue(body$pvalue %||% 0.05),
    engine = engine
  )

  if (isTRUE(result$success)) {
    result$venn <- build_venn_sets(body$venn_input, result$enrichment, fallback_genes = targets)
  }

  result
}

#* Build a Cytoscape pathway-overlap network.
#* @parser json
#* @serializer unboxedJSON
#* @post /enrichment-network
function(req, res, ...) {
  body <- request_body(req)
  genes <- request_genes(body)
  validation_error <- validate_genes(genes, res)
  if (!is.null(validation_error)) return(validation_error)

  type <- toupper(as.character(body$type %||% "BP")[[1]])
  if (!type %in% c("BP", "CC", "MF", "ALL", "KEGG")) {
    return(bad_request(res, "Type must be BP, CC, MF, ALL, or KEGG"))
  }

  cutoff <- normalize_pvalue(body$pvalue %||% 0.05)
  threshold <- normalize_overlap(body$overlap %||% 0.2)
  result <- if (type == "KEGG") {
    run_kegg(genes, pvalue_cutoff = cutoff)
  } else {
    run_go(genes, ont = type, pvalue_cutoff = cutoff)
  }

  if (is.null(result$results) || length(result$results) == 0) {
    return(list(
      success = FALSE,
      message = result$message %||% "Khong co term dat nguong",
      nodes = list(),
      edges = list()
    ))
  }

  network <- build_cytoscape_network(
    result$results,
    gene_list = genes,
    analysis_type = type,
    overlap_threshold = threshold
  )
  list(
    success = TRUE,
    message = result$message,
    nodes = network$nodes,
    edges = network$edges
  )
}
