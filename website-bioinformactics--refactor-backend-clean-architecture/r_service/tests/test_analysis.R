args <- commandArgs(trailingOnly = FALSE)
file_arg <- grep("^--file=", args, value = TRUE)
test_dir <- if (length(file_arg) > 0) {
  dirname(normalizePath(sub("^--file=", "", file_arg[[1]]), mustWork = TRUE))
} else {
  normalizePath(getwd(), mustWork = TRUE)
}
service_dir <- normalizePath(file.path(test_dir, ".."), mustWork = TRUE)

Sys.setenv(
  R_MAX_GENES = "3",
  R_ANALYSIS_CACHE_TTL = "900",
  R_ANALYSIS_CACHE_MAX_ENTRIES = "2"
)
source(file.path(service_dir, "analysis.R"))

stopifnot(identical(
  clean_gene_list(c(" tnf ", "EGFR", "tnf", "", NA, "PIK3CA", "CASP3")),
  c("TNF", "EGFR", "PIK3CA", "CASP3")
))
stopifnot(max_gene_count() == 3)
stopifnot(identical(normalize_pvalue("0.01"), 0.01))
stopifnot(identical(normalize_pvalue("invalid"), 0.05))
stopifnot(identical(normalize_pvalue(2), 0.05))

records <- rows_to_records(data.frame(
  id = "GO:0001",
  description = "example",
  p_value = 1e-4,
  p_adjust = 2e-4,
  gene_count = 2L,
  genes = "TNF/EGFR",
  source = "GO:BP",
  stringsAsFactors = FALSE
))
stopifnot(length(records) == 1)
stopifnot(identical(unlist(records[[1]]$genes), c("TNF", "EGFR")))

network <- build_cytoscape_network(list(
  list(id = "A", description = "Term A", p_value = 0.001, gene_count = 3, genes = c("TNF", "EGFR", "PIK3CA")),
  list(id = "B", description = "Term B", p_value = 0.002, gene_count = 3, genes = c("TNF", "EGFR", "CASP3"))
), overlap_threshold = 0.5)
stopifnot(length(network$nodes) == 2)
stopifnot(length(network$edges) == 1)
stopifnot(network$edges[[1]]$shared == 2)

key <- analysis_cache_key(c("TNF", "EGFR"), 0.05, "gprofiler")
fake_result <- list(success = TRUE, meta = list(cache_hit = FALSE))
analysis_cache_set(key, fake_result)
cached <- analysis_cache_get(key)
stopifnot(isTRUE(cached$meta$cache_hit))

stopifnot(analysis_result_cacheable(list(
  success = TRUE,
  network = list(status = "ok"),
  enrichment = list(go_bp = list(status = "ok"))
)))
stopifnot(!analysis_result_cacheable(list(
  success = TRUE,
  network = list(status = "error"),
  enrichment = list(go_bp = list(status = "ok"))
)))
stopifnot(!analysis_result_cacheable(list(
  success = TRUE,
  network = list(status = "ok"),
  enrichment = list(go_bp = list(status = "error"))
)))

too_many <- run_full_omics_analysis(c("TNF", "EGFR", "PIK3CA", "CASP3"))
stopifnot(identical(too_many$success, FALSE))
stopifnot(grepl("maximum is 3", too_many$error, fixed = TRUE))

cat("All R service unit tests passed.\n")
