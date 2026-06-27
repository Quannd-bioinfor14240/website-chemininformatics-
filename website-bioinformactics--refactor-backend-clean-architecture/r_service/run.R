script_path <- grep(
  "^--file=",
  commandArgs(trailingOnly = FALSE),
  value = TRUE
)
service_dir <- if (length(script_path) > 0) {
  dirname(normalizePath(sub("^--file=", "", script_path[[1]]), mustWork = TRUE))
} else {
  normalizePath(getwd(), mustWork = TRUE)
}

configure_r_user_libs <- function() {
  userlib <- Sys.getenv("R_LIBS_USER", unset = "")
  if (!nzchar(userlib)) {
    local_app <- Sys.getenv("LOCALAPPDATA", unset = "")
    if (nzchar(local_app)) {
      minor <- strsplit(R.version$minor, ".", fixed = TRUE)[[1]][1]
      userlib <- file.path(
        local_app,
        "R",
        "win-library",
        paste(R.version$major, minor, sep = ".")
      )
    }
  }
  if (nzchar(userlib) && dir.exists(userlib)) {
    .libPaths(unique(c(
      normalizePath(userlib, winslash = "/", mustWork = FALSE),
      .libPaths()
    )))
  }
}

env_integer <- function(name, default, min_value, max_value) {
  value <- suppressWarnings(as.integer(Sys.getenv(name, unset = "")))
  if (length(value) != 1 || is.na(value) || value < min_value || value > max_value) {
    return(default)
  }
  value
}

configure_r_user_libs()
if (!requireNamespace("plumber", quietly = TRUE)) {
  stop("Missing R package 'plumber'. Run: Rscript install_packages.R")
}

Sys.setenv(VGN_R_SERVICE_DIR = service_dir)
host <- Sys.getenv("HOST", unset = "0.0.0.0")
port <- env_integer("PORT", 8787L, 1L, 65535L)

api <- plumber::plumb(file.path(service_dir, "plumber.R"))
api$setErrorHandler(function(req, res, err) {
  error_message <- conditionMessage(err)
  invalid_json <- grepl(
    "json|lexical error|parse error",
    error_message,
    ignore.case = TRUE
  )
  message(sprintf(
    "[%s] %s %s: %s",
    format(Sys.time(), tz = "UTC", usetz = TRUE),
    req$REQUEST_METHOD,
    req$PATH_INFO,
    error_message
  ))
  res$status <- if (invalid_json) 400 else 500
  list(
    success = FALSE,
    error = if (invalid_json) "Invalid JSON body" else "Internal R service error"
  )
})

cat(sprintf("VGN R Service 2.1.0 listening on http://%s:%d\n", host, port))
cat(sprintf("Swagger UI: http://127.0.0.1:%d/__docs__/\n", port))
api$run(host = host, port = port, swagger = TRUE)
