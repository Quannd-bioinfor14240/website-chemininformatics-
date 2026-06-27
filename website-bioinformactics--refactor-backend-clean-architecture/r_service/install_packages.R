configure_user_library <- function() {
  userlib <- Sys.getenv("R_LIBS_USER", unset = "")
  if (!nzchar(userlib)) {
    userlib <- file.path(
      path.expand("~"),
      "R",
      paste0(
        R.version$platform,
        "-library"
      ),
      paste(R.version$major, strsplit(R.version$minor, ".", fixed = TRUE)[[1]][1], sep = ".")
    )
  }
  dir.create(userlib, recursive = TRUE, showWarnings = FALSE)
  .libPaths(unique(c(normalizePath(userlib, winslash = "/", mustWork = FALSE), .libPaths())))
  userlib
}

install_cran <- function(packages, library_path) {
  missing <- packages[!vapply(packages, requireNamespace, logical(1), quietly = TRUE)]
  if (length(missing) > 0) {
    message("Installing CRAN packages: ", paste(missing, collapse = ", "))
    install.packages(
      missing,
      repos = "https://cloud.r-project.org",
      lib = library_path,
      dependencies = NA
    )
  }
}

install_bioc <- function(packages, library_path) {
  missing <- packages[!vapply(packages, requireNamespace, logical(1), quietly = TRUE)]
  if (length(missing) == 0) return(invisible(NULL))

  install_cran("BiocManager", library_path)
  message("Installing Bioconductor packages: ", paste(missing, collapse = ", "))
  BiocManager::install(
    missing,
    ask = FALSE,
    update = FALSE,
    lib = library_path
  )
}

library_path <- configure_user_library()
core_packages <- c("plumber", "jsonlite", "gprofiler2", "httr", "igraph")
optional_bioc_packages <- c(
  "clusterProfiler",
  "org.Hs.eg.db",
  "ReactomePA",
  "STRINGdb"
)

install_cran(core_packages, library_path)

install_optional <- tolower(Sys.getenv("R_INSTALL_OPTIONAL", unset = "true"))
if (install_optional %in% c("1", "true", "yes")) {
  install_bioc(optional_bioc_packages, library_path)
} else {
  message("Skipping optional clusterProfiler engine dependencies.")
}

required <- core_packages
if (install_optional %in% c("1", "true", "yes")) {
  required <- c(required, optional_bioc_packages)
}
missing_after_install <- required[
  !vapply(required, requireNamespace, logical(1), quietly = TRUE)
]
if (length(missing_after_install) > 0) {
  stop("Package installation incomplete: ", paste(missing_after_install, collapse = ", "))
}

message("R service dependencies are ready in: ", library_path)
