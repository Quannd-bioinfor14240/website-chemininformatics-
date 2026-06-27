# analysis.R - Core bioinformatics analysis functions
# Vietnamese Ginseng Network Pharmacology R Service
#
# FLAME attribution:
# The gProfiler/STRING workflow below is adapted from the open-source
# PavlopoulosLab/Flame project, especially:
#   - functions/enrichment/gprofiler.R
#   - functions/enrichment/general.R
#   - functions/stringNetwork.R
# FLAME is licensed under GPL-3.0. Keep this notice when redistributing
# modified versions that reuse this analysis approach.

configure_r_user_libs <- function() {
  userlib <- Sys.getenv("R_LIBS_USER", unset = "")
  if (!nzchar(userlib)) {
    local_app <- Sys.getenv("LOCALAPPDATA", unset = "")
    if (nzchar(local_app)) {
      minor <- strsplit(R.version$minor, ".", fixed = TRUE)[[1]][1]
      userlib <- file.path(local_app, "R", "win-library", paste(R.version$major, minor, sep = "."))
    } else {
      # Fallback cho Linux/macOS giống như install_packages.R
      userlib <- file.path(
        path.expand("~"),
        "R",
        paste0(R.version$platform, "-library"),
        paste(R.version$major, strsplit(R.version$minor, ".", fixed = TRUE)[[1]][1], sep = ".")
      )
    }
  }
  if (nzchar(userlib) && dir.exists(userlib)) {
    .libPaths(unique(c(normalizePath(userlib, winslash = "/", mustWork = FALSE), .libPaths())))
  }
}

configure_r_user_libs()

`%||%` <- function(x, y) {
  if (is.null(x) || length(x) == 0) y else x
}

env_number <- function(name, default, min_value = -Inf, max_value = Inf) {
  value <- suppressWarnings(as.numeric(Sys.getenv(name, unset = "")))
  if (length(value) != 1 || is.na(value) || value < min_value || value > max_value) {
    return(default)
  }
  value
}

require_package <- function(package) {
  if (!requireNamespace(package, quietly = TRUE)) {
    stop(sprintf(
      "Missing R package '%s'. Run: Rscript install_packages.R",
      package
    ))
  }
}

analysis_cache <- new.env(parent = emptyenv())

analysis_cache_key <- function(gene_list, pvalue_cutoff, engine) {
  paste(
    tolower(engine),
    format(pvalue_cutoff, scientific = FALSE, trim = TRUE),
    paste(sort(unique(gene_list)), collapse = ","),
    sep = "|"
  )
}

analysis_cache_get <- function(key) {
  if (!exists(key, envir = analysis_cache, inherits = FALSE)) {
    return(NULL)
  }

  entry <- get(key, envir = analysis_cache, inherits = FALSE)
  ttl <- env_number("R_ANALYSIS_CACHE_TTL", 900, min_value = 0)
  if (ttl == 0 || difftime(Sys.time(), entry$created_at, units = "secs") > ttl) {
    rm(list = key, envir = analysis_cache)
    return(NULL)
  }

  result <- entry$result
  if (is.null(result$meta)) result$meta <- list()
  result$meta$cache_hit <- TRUE
  result
}

analysis_cache_set <- function(key, result) {
  max_entries <- as.integer(env_number(
    "R_ANALYSIS_CACHE_MAX_ENTRIES",
    64,
    min_value = 1,
    max_value = 1000
  ))

  if (length(ls(analysis_cache, all.names = TRUE)) >= max_entries) {
    keys <- ls(analysis_cache, all.names = TRUE)
    created <- vapply(
      keys,
      function(item) as.numeric(get(item, envir = analysis_cache)$created_at),
      numeric(1)
    )
    rm(list = keys[[which.min(created)]], envir = analysis_cache)
  }

  assign(
    key,
    list(created_at = Sys.time(), result = result),
    envir = analysis_cache
  )
  invisible(result)
}

analysis_result_cacheable <- function(result) {
  if (!isTRUE(result$success)) return(FALSE)
  if (identical(result$network$status, "error")) return(FALSE)

  statuses <- vapply(
    result$enrichment %||% list(),
    function(item) as.character(item$status %||% "error")[[1]],
    character(1)
  )
  length(statuses) == 0 || !all(statuses == "error")
}

standard_empty <- function(message) {
  list(status = "empty", message = message, results = list())
}

standard_error <- function(message) {
  list(status = "error", message = message, results = list())
}

clean_gene_list <- function(gene_list) {
  genes <- unique(trimws(toupper(as.character(unlist(gene_list)))))
  genes <- genes[nzchar(genes) & !is.na(genes)]
  genes
}

max_gene_count <- function() {
  as.integer(env_number(
    "R_MAX_GENES",
    500,
    min_value = 1,
    max_value = 5000
  ))
}

normalize_pvalue <- function(value, default = 0.05) {
  value <- suppressWarnings(as.numeric(value))
  if (length(value) != 1 || is.na(value) || value <= 0 || value > 1) {
    return(default)
  }
  value
}

split_gene_hits <- function(value) {
  if (is.null(value) || length(value) == 0 || all(is.na(value))) {
    return(character(0))
  }
  if (is.list(value)) {
    value <- unlist(value, use.names = FALSE)
  }
  hits <- unlist(strsplit(as.character(value), "[,;/ ]+"))
  unique(hits[nzchar(hits)])
}

rows_to_records <- function(df) {
  if (is.null(df) || nrow(df) == 0) {
    return(list())
  }

  records <- vector("list", nrow(df))
  for (i in seq_len(nrow(df))) {
    row <- df[i, , drop = FALSE]
    genes <- split_gene_hits(row$genes)
    records[[i]] <- list(
      id = as.character(row$id),
      description = as.character(row$description),
      p_value = suppressWarnings(as.numeric(row$p_value)),
      p_adjust = suppressWarnings(as.numeric(row$p_adjust)),
      gene_count = suppressWarnings(as.integer(row$gene_count)),
      genes = as.list(genes),
      source = as.character(row$source %||% "")
    )
    if ("term_size" %in% names(row)) {
      records[[i]]$term_size <- suppressWarnings(as.integer(row$term_size))
    }
  }
  records
}

standard_enrichment_from_df <- function(df, message_prefix = "Found") {
  if (is.null(df) || nrow(df) == 0) {
    return(standard_empty("Khong co term dat nguong"))
  }

  list(
    status = "ok",
    message = sprintf("%s %d term dat nguong.", message_prefix, nrow(df)),
    results = rows_to_records(df)
  )
}

# ---------------------------------------------------------------------
# Existing clusterProfiler engine
# ---------------------------------------------------------------------

format_clusterprofiler_result <- function(df) {
  if (is.null(df) || nrow(df) == 0) {
    return(data.frame())
  }

  data.frame(
    id = as.character(df$ID),
    description = as.character(df$Description),
    p_value = suppressWarnings(as.numeric(df$pvalue)),
    p_adjust = suppressWarnings(as.numeric(df$p.adjust)),
    gene_count = suppressWarnings(as.integer(df$Count)),
    genes = as.character(df$geneID),
    source = "",
    stringsAsFactors = FALSE
  )
}

run_enrichment_analysis <- function(analysis_func, pvalue_cutoff = 0.05) {
  tryCatch({
    result <- analysis_func()
    df <- format_clusterprofiler_result(as.data.frame(result))
    df <- df[!is.na(df$p_adjust) & df$p_adjust <= pvalue_cutoff, , drop = FALSE]
    standard_enrichment_from_df(df)
  }, error = function(e) {
    standard_error(sprintf("Phan tich gap loi: %s", as.character(e$message)))
  })
}

run_go <- function(gene_list, ont = "BP", pvalue_cutoff = 0.05) {
  gene_list <- clean_gene_list(gene_list)
  pvalue_cutoff <- normalize_pvalue(pvalue_cutoff)
  ont <- toupper(as.character(ont %||% "BP")[[1]])
  if (!ont %in% c("BP", "CC", "MF", "ALL")) {
    return(standard_error("GO ontology must be BP, CC, MF, or ALL"))
  }

  run_enrichment_analysis(function() {
    require_package("clusterProfiler")
    require_package("org.Hs.eg.db")
    clusterProfiler::enrichGO(
      gene = gene_list,
      OrgDb = org.Hs.eg.db::org.Hs.eg.db,
      keyType = "SYMBOL",
      ont = ont,
      pAdjustMethod = "BH",
      pvalueCutoff = pvalue_cutoff,
      qvalueCutoff = 0.2,
      readable = TRUE
    )
  }, pvalue_cutoff)
}

run_kegg <- function(gene_list, pvalue_cutoff = 0.05) {
  gene_list <- clean_gene_list(gene_list)
  pvalue_cutoff <- normalize_pvalue(pvalue_cutoff)

  run_enrichment_analysis(function() {
    require_package("clusterProfiler")
    require_package("org.Hs.eg.db")
    gene_entrez <- clusterProfiler::bitr(
      gene_list,
      fromType = "SYMBOL",
      toType = "ENTREZID",
      OrgDb = org.Hs.eg.db::org.Hs.eg.db
    )
    if (nrow(gene_entrez) == 0) stop("Cannot map gene symbols to Entrez IDs")
    clusterProfiler::enrichKEGG(
      gene = gene_entrez$ENTREZID,
      organism = "hsa",
      pAdjustMethod = "BH",
      pvalueCutoff = pvalue_cutoff
    )
  }, pvalue_cutoff)
}

run_reactome <- function(gene_list, pvalue_cutoff = 0.05) {
  gene_list <- clean_gene_list(gene_list)
  pvalue_cutoff <- normalize_pvalue(pvalue_cutoff)

  run_enrichment_analysis(function() {
    require_package("ReactomePA")
    require_package("clusterProfiler")
    require_package("org.Hs.eg.db")
    gene_entrez <- clusterProfiler::bitr(
      gene_list,
      fromType = "SYMBOL",
      toType = "ENTREZID",
      OrgDb = org.Hs.eg.db::org.Hs.eg.db
    )
    if (nrow(gene_entrez) == 0) stop("Cannot map gene symbols to Entrez IDs")
    ReactomePA::enrichPathway(
      gene = gene_entrez$ENTREZID,
      organism = "human",
      pAdjustMethod = "BH",
      pvalueCutoff = pvalue_cutoff
    )
  }, pvalue_cutoff)
}

# ---------------------------------------------------------------------
# FLAME-inspired gProfiler engine
# ---------------------------------------------------------------------

gprofiler_source_groups <- list(
  go_bp = "GO:BP",
  go_cc = "GO:CC",
  go_mf = "GO:MF",
  kegg = "KEGG",
  reactome = "REAC"
)

normalize_gprofiler_df <- function(gost_result) {
  if (is.null(gost_result) || is.null(gost_result$result) || nrow(gost_result$result) == 0) {
    return(data.frame())
  }

  result <- gost_result$result
  data.frame(
    id = as.character(result$term_id),
    description = as.character(result$term_name),
    p_value = suppressWarnings(as.numeric(result$p_value)),
    p_adjust = suppressWarnings(as.numeric(result$p_value)),
    gene_count = suppressWarnings(as.integer(result$intersection_size)),
    genes = vapply(result$intersection, function(x) paste(split_gene_hits(x), collapse = ","), character(1)),
    source = as.character(result$source),
    term_size = suppressWarnings(as.integer(result$term_size)),
    query_size = suppressWarnings(as.integer(result$query_size)),
    stringsAsFactors = FALSE
  )
}

run_gprofiler_enrichment <- function(gene_list, pvalue_cutoff = 0.05, organism = "hsapiens") {
  tryCatch({
    require_package("gprofiler2")
    gost_result <- gprofiler2::gost(
      query = gene_list,
      organism = organism,
      significant = TRUE,
      evcodes = TRUE,
      user_threshold = pvalue_cutoff,
      correction_method = "g_SCS",
      sources = unname(unlist(gprofiler_source_groups)),
      domain_scope = "annotated"
    )

    normalized <- normalize_gprofiler_df(gost_result)
    enrichment <- list()
    for (group_name in names(gprofiler_source_groups)) {
      source_code <- gprofiler_source_groups[[group_name]]
      group_df <- normalized[normalized$source == source_code, , drop = FALSE]
      enrichment[[group_name]] <- standard_enrichment_from_df(group_df, "gProfiler found")
    }

    enrichment
  }, error = function(e) {
    message <- sprintf("gProfiler analysis failed: %s", as.character(e$message))
    list(
      go_bp = standard_error(message),
      go_cc = standard_error(message),
      go_mf = standard_error(message),
      kegg = standard_error(message),
      reactome = standard_error(message)
    )
  })
}

count_gprofiler_mapped_genes <- function(gene_list, organism = "hsapiens") {
  tryCatch({
    require_package("gprofiler2")
    converted <- gprofiler2::gconvert(
      gene_list,
      organism = organism,
      target = "ENSG",
      mthreshold = 1,
      filter_na = TRUE
    )
    length(unique(converted$input))
  }, error = function(e) {
    length(gene_list)
  })
}

# ---------------------------------------------------------------------
# PPI network
# ---------------------------------------------------------------------

empty_network <- function(message = "Khong co PPI network tu STRING") {
  list(status = "empty", message = message, nodes = list(), edges = list(), hub_genes = list())
}

error_network <- function(message) {
  list(status = "error", message = message, nodes = list(), edges = list(), hub_genes = list())
}

network_from_edges <- function(edge_df, score_column = "combined_score") {
  if (is.null(edge_df) || nrow(edge_df) == 0) {
    return(empty_network())
  }

  require_package("igraph")
  edge_df$preferredName_A <- as.character(edge_df$preferredName_A)
  edge_df$preferredName_B <- as.character(edge_df$preferredName_B)
  edge_df <- edge_df[
    nzchar(edge_df$preferredName_A) &
      nzchar(edge_df$preferredName_B) &
      !is.na(edge_df$preferredName_A) &
      !is.na(edge_df$preferredName_B) &
      edge_df$preferredName_A != edge_df$preferredName_B,
    ,
    drop = FALSE
  ]
  edge_df <- edge_df[!duplicated(t(apply(
    edge_df[, c("preferredName_A", "preferredName_B"), drop = FALSE],
    1,
    sort
  ))), , drop = FALSE]
  if (nrow(edge_df) == 0) {
    return(empty_network())
  }

  genes <- unique(c(as.character(edge_df$preferredName_A), as.character(edge_df$preferredName_B)))
  genes <- genes[nzchar(genes) & !is.na(genes)]
  if (length(genes) == 0) {
    return(empty_network())
  }

  graph <- igraph::graph_from_data_frame(
    edge_df[, c("preferredName_A", "preferredName_B"), drop = FALSE],
    directed = FALSE
  )
  degrees <- igraph::degree(graph)
  sorted_degrees <- sort(degrees, decreasing = TRUE)
  n_hub <- min(length(sorted_degrees), max(5, ceiling(length(sorted_degrees) * 0.25)))
  hub_ids <- names(sorted_degrees)[seq_len(n_hub)]

  nodes <- lapply(names(degrees), function(gene) {
    list(data = list(
      id = gene,
      label = gene,
      type = "gene",
      nodeType = "gene",
      degree = unname(as.integer(degrees[[gene]])),
      is_hub = gene %in% hub_ids
    ))
  })

  edges <- lapply(seq_len(nrow(edge_df)), function(i) {
    row <- edge_df[i, , drop = FALSE]
    raw_score <- suppressWarnings(as.numeric(row[[score_column]]))
    if (is.na(raw_score)) raw_score <- NA_real_
    cytoscape_score <- raw_score
    if (!is.na(cytoscape_score) && cytoscape_score <= 1) {
      cytoscape_score <- cytoscape_score * 1000
    }
    source <- as.character(row$preferredName_A)
    target <- as.character(row$preferredName_B)
    list(data = list(
      id = paste(source, target, sep = "_"),
      source = source,
      target = target,
      score = cytoscape_score,
      string_score = raw_score,
      edgeType = "ppi"
    ))
  })

  hub_genes <- lapply(seq_along(hub_ids), function(i) {
    gene <- hub_ids[[i]]
    list(gene = gene, degree = unname(as.integer(sorted_degrees[[gene]])), rank = i)
  })

  list(
    status = "ok",
    message = sprintf("Tim thay %d tuong tac giua %d gene.", length(edges), length(nodes)),
    nodes = nodes,
    edges = edges,
    hub_genes = hub_genes
  )
}

run_ppi_network_string_api <- function(gene_list, species = 9606, required_score = 400,
                                       network_type = "functional", network_flavor = "confidence") {
  tryCatch({
    require_package("httr")
    require_package("jsonlite")

    genes <- clean_gene_list(gene_list)
    if (length(genes) == 0) {
      return(empty_network("No genes provided for STRING network"))
    }

    timeout_seconds <- env_number(
      "R_EXTERNAL_API_TIMEOUT",
      45,
      min_value = 1,
      max_value = 300
    )
    id_response <- httr::RETRY(
      "POST",
      "https://string-db.org/api/json/get_string_ids",
      body = list(identifiers = paste(genes, collapse = "%0d"), species = species),
      encode = "form",
      httr::timeout(timeout_seconds),
      httr::user_agent("VietnameseGinseng-RService/2.1"),
      times = 3,
      pause_min = 0.5,
      pause_cap = 4,
      quiet = TRUE
    )
    if (httr::status_code(id_response) >= 400) {
      stop(sprintf("STRING get_string_ids HTTP %s", httr::status_code(id_response)))
    }

    mapped <- jsonlite::fromJSON(rawToChar(httr::content(id_response, "raw")))
    if (is.null(mapped) || nrow(mapped) == 0 || !"stringId" %in% names(mapped)) {
      return(empty_network("STRING khong map duoc gene nao"))
    }

    string_ids <- unique(mapped$stringId)
    string_ids <- string_ids[nzchar(string_ids)]
    if (length(string_ids) == 0) {
      return(empty_network("STRING khong map duoc gene nao"))
    }
    max_string_genes <- as.integer(env_number(
      "R_STRING_MAX_GENES",
      500,
      min_value = 1,
      max_value = 2000
    ))
    if (length(string_ids) > max_string_genes) {
      string_ids <- string_ids[seq_len(max_string_genes)]
    }

    network_response <- httr::RETRY(
      "POST",
      "https://string-db.org/api/tsv/network",
      body = list(
        identifiers = paste(string_ids, collapse = "%0d"),
        species = species,
        network_type = network_type,
        network_flavor = network_flavor,
        required_score = required_score,
        caller_identity = "VietnameseGinsengAI-RService"
      ),
      encode = "form",
      httr::timeout(timeout_seconds),
      httr::user_agent("VietnameseGinseng-RService/2.1"),
      times = 3,
      pause_min = 0.5,
      pause_cap = 4,
      quiet = TRUE
    )
    if (httr::status_code(network_response) >= 400) {
      stop(sprintf("STRING network HTTP %s", httr::status_code(network_response)))
    }

    tsv <- rawToChar(httr::content(network_response, "raw"))
    if (!nzchar(trimws(tsv)) || grepl("^Error", tsv)) {
      return(empty_network())
    }

    edge_df <- read.delim(text = tsv, stringsAsFactors = FALSE)
    required_cols <- c("preferredName_A", "preferredName_B", "score")
    if (!all(required_cols %in% names(edge_df))) {
      return(empty_network("STRING response khong co cot network can thiet"))
    }
    network_from_edges(edge_df, score_column = "score")
  }, error = function(e) {
    error_network(sprintf("STRING API analysis failed: %s", as.character(e$message)))
  })
}

run_ppi_network <- function(gene_list, species = 9606, score_threshold = 400) {
  tryCatch({
    require_package("STRINGdb")
    cache_dir <- file.path(getwd(), "stringdb_cache")
    dir.create(cache_dir, recursive = TRUE, showWarnings = FALSE)
    string_db <- STRINGdb::STRINGdb$new(
      version = "11.5",
      species = species,
      score_threshold = score_threshold,
      input_directory = cache_dir
    )

    mapped <- string_db$map(data.frame(gene = gene_list), "gene", removeUnmappedRows = TRUE)
    if (nrow(mapped) == 0) {
      return(empty_network("Khong tim thay tuong tac PPI giua cac gene nay."))
    }

    interactions <- string_db$get_interactions(mapped$STRING_id)
    if (nrow(interactions) == 0) {
      return(empty_network("Khong tim thay tuong tac PPI giua cac gene nay."))
    }

    node_map <- setNames(mapped$gene, mapped$STRING_id)
    edge_df <- data.frame(
      preferredName_A = node_map[interactions$from],
      preferredName_B = node_map[interactions$to],
      combined_score = suppressWarnings(as.numeric(interactions$combined_score)),
      stringsAsFactors = FALSE
    )
    edge_df <- edge_df[!is.na(edge_df$preferredName_A) & !is.na(edge_df$preferredName_B), , drop = FALSE]
    network_from_edges(edge_df, score_column = "combined_score")
  }, error = function(e) {
    error_network(sprintf("PPI network analysis failed: %s", as.character(e$message)))
  })
}

# ---------------------------------------------------------------------
# Full analysis wrappers
# ---------------------------------------------------------------------

run_full_omics_analysis_gprofiler <- function(gene_list, pvalue_cutoff = 0.05) {
  gene_list <- clean_gene_list(gene_list)
  pvalue_cutoff <- normalize_pvalue(pvalue_cutoff)
  n_genes_input <- length(gene_list)
  n_genes_mapped <- count_gprofiler_mapped_genes(gene_list)

  enrichment <- run_gprofiler_enrichment(gene_list, pvalue_cutoff = pvalue_cutoff)
  ppi_network <- run_ppi_network_string_api(gene_list)

  list(
    success = TRUE,
    source = "demo",
    engine = "gprofiler",
    meta = list(
      n_genes_input = n_genes_input,
      n_genes_mapped = n_genes_mapped,
      pvalue_cutoff = pvalue_cutoff,
      organism = "hsapiens",
      cache_hit = FALSE
    ),
    enrichment = enrichment,
    network = ppi_network,
    cytoscape = list(nodes = ppi_network$nodes, edges = ppi_network$edges)
  )
}

run_full_omics_analysis_clusterprofiler <- function(gene_list, pvalue_cutoff = 0.05) {
  gene_list <- clean_gene_list(gene_list)
  pvalue_cutoff <- normalize_pvalue(pvalue_cutoff)
  n_genes_input <- length(gene_list)
  mapped_genes <- tryCatch({
    require_package("org.Hs.eg.db")
    require_package("clusterProfiler")
    clusterProfiler::bitr(
      gene_list,
      fromType = "SYMBOL",
      toType = "ENTREZID",
      OrgDb = org.Hs.eg.db::org.Hs.eg.db
    )$SYMBOL
  }, error = function(e) character(0))
  n_genes_mapped <- length(unique(mapped_genes))

  go_bp <- run_go(gene_list, ont = "BP", pvalue_cutoff)
  go_cc <- run_go(gene_list, ont = "CC", pvalue_cutoff)
  go_mf <- run_go(gene_list, ont = "MF", pvalue_cutoff)
  kegg <- run_kegg(gene_list, pvalue_cutoff)
  reactome <- run_reactome(gene_list, pvalue_cutoff)
  ppi_network <- run_ppi_network_string_api(gene_list)

  list(
    success = TRUE,
    source = "demo",
    engine = "clusterprofiler",
    meta = list(
      n_genes_input = n_genes_input,
      n_genes_mapped = n_genes_mapped,
      pvalue_cutoff = pvalue_cutoff,
      organism = "human",
      cache_hit = FALSE
    ),
    enrichment = list(
      go_bp = go_bp,
      go_cc = go_cc,
      go_mf = go_mf,
      kegg = kegg,
      reactome = reactome
    ),
    network = ppi_network,
    cytoscape = list(nodes = ppi_network$nodes, edges = ppi_network$edges)
  )
}

run_full_omics_analysis <- function(gene_list, pvalue_cutoff = 0.05, engine = "gprofiler") {
  engine <- tolower(as.character(engine %||% "gprofiler")[[1]])
  if (!engine %in% c("gprofiler", "clusterprofiler")) {
    engine <- "gprofiler"
  }

  gene_list <- clean_gene_list(gene_list)
  pvalue_cutoff <- normalize_pvalue(pvalue_cutoff)
  if (length(gene_list) == 0) {
    return(list(success = FALSE, error = "No valid genes provided"))
  }
  if (length(gene_list) > max_gene_count()) {
    return(list(
      success = FALSE,
      error = sprintf("Too many genes; maximum is %d", max_gene_count())
    ))
  }

  key <- analysis_cache_key(gene_list, pvalue_cutoff, engine)
  cached <- analysis_cache_get(key)
  if (!is.null(cached)) {
    return(cached)
  }

  result <- if (engine == "clusterprofiler") {
    run_full_omics_analysis_clusterprofiler(gene_list, pvalue_cutoff)
  } else {
    run_full_omics_analysis_gprofiler(gene_list, pvalue_cutoff)
  }

  if (analysis_result_cacheable(result)) {
    analysis_cache_set(key, result)
  }
  result
}

# Legacy endpoints
run_go_enrichment <- function(gene_list, ont = "BP", pvalue_cutoff = 0.05) {
  result <- run_go(gene_list, ont, pvalue_cutoff)
  list(success = result$status != "error", results = result$results, message = result$message)
}

run_kegg_enrichment <- function(gene_list, organism = "hsa", pvalue_cutoff = 0.05) {
  result <- run_kegg(gene_list, pvalue_cutoff)
  list(success = result$status != "error", results = result$results, message = result$message)
}

build_cytoscape_network <- function(enrichment_results, gene_list = NULL,
                                    analysis_type = "GO", overlap_threshold = 0.2) {
  records <- if (!is.null(enrichment_results$results)) enrichment_results$results else enrichment_results
  if (is.null(records) || length(records) == 0) {
    return(list(nodes = list(), edges = list()))
  }
  gene_sets <- lapply(records, function(r) {
    g <- r$genes
    if (is.list(g)) g <- unlist(g, use.names = FALSE)
    unique(toupper(as.character(g)))
  })
  n <- length(records)
  nodes <- lapply(seq_len(n), function(i) {
    r <- records[[i]]
    pval <- suppressWarnings(as.numeric(r$p_value))
    if (is.na(pval) || pval <= 0) pval <- 1e-300
    list(
      id = as.character(r$id),
      label = as.character(if (!is.null(r$description)) r$description else r$id),
      nGenes = suppressWarnings(as.integer(r$gene_count)),
      pvalue = suppressWarnings(as.numeric(r$p_value)),
      logp = round(-log10(pval), 3),
      nodeType = "pathway"
    )
  })
  edges <- list()
  if (n >= 2) {
    for (i in seq_len(n - 1)) {
      gi <- gene_sets[[i]]
      if (length(gi) == 0) next
      for (j in (i + 1):n) {
        gj <- gene_sets[[j]]
        if (length(gj) == 0) next
        shared <- length(intersect(gi, gj))
        if (shared == 0) next
        overlap <- shared / min(length(gi), length(gj))
        if (overlap >= overlap_threshold && shared >= 2) {
          edges[[length(edges) + 1]] <- list(
            source = as.character(records[[i]]$id),
            target = as.character(records[[j]]$id),
            overlap = round(overlap, 3),
            shared = shared
          )
        }
      }
    }
  }
  list(nodes = nodes, edges = edges)
}

# ---------------------------------------------------------------------
# Network-pharmacology Venn sets
# ---------------------------------------------------------------------
# Builds the gene sets used by the front-end Venn panels:
#   compound / target / disease  -> taken from the bio-format input payload
#   pathway                      -> genes appearing in enriched pathways (computed here)
build_venn_sets <- function(venn_input, enrichment, fallback_genes = NULL) {
  if (!is.list(venn_input)) venn_input <- list()

  compound <- clean_gene_list(venn_input$compound %||% fallback_genes)
  target <- clean_gene_list(venn_input$target %||% fallback_genes)
  disease <- clean_gene_list(venn_input$disease)

  pick <- enrichment$kegg %||% enrichment$go_bp
  pathway <- character(0)
  if (!is.null(pick) && !is.null(pick$results) && length(pick$results) > 0) {
    for (term in pick$results) {
      genes <- term$genes
      if (is.list(genes)) genes <- unlist(genes, use.names = FALSE)
      pathway <- c(pathway, toupper(trimws(as.character(genes))))
    }
  }
  pathway <- unique(pathway[nzchar(pathway) & !is.na(pathway)])

  list(
    compound = as.list(compound),
    target = as.list(target),
    disease = as.list(disease),
    pathway = as.list(pathway)
  )
}

compute_descriptors <- function(smiles_list) {
  lapply(smiles_list, function(smi) list(smiles = smi))
}

compute_statistics <- function(values, group_labels = NULL) {
  list(n = length(values), mean = mean(values, na.rm = TRUE))
}

message("analysis.R loaded")
