# VGN R Bioinformatics Service - plumber microservice
# Build: docker build -t vgn-r-service .
# Heavy Bioconductor engine is optional (off by default): --build-arg R_INSTALL_OPTIONAL=true

FROM rocker/r-ver:4.4.2

# System libraries needed by curl/openssl/xml based R packages (gprofiler2, httr, igraph)
RUN apt-get update && apt-get install -y --no-install-recommends \
        libcurl4-openssl-dev \
        libssl-dev \
        libxml2-dev \
        zlib1g-dev \
        libpng-dev \
        libgit2-dev \
        curl \
    && rm -rf /var/lib/apt/lists/*

# Install R packages into the default site-library so run.R and install_packages.R agree.
ENV R_LIBS_USER=/usr/local/lib/R/site-library

WORKDIR /app

# Install dependencies first for better build-cache reuse.
COPY install_packages.R ./
ARG R_INSTALL_OPTIONAL=false
ENV R_INSTALL_OPTIONAL=${R_INSTALL_OPTIONAL}
RUN Rscript install_packages.R

# Copy the rest of the service source.
COPY . .

ENV HOST=0.0.0.0 \
    PORT=8787

EXPOSE 8787

# Liveness probe hits the plumber /health endpoint.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=5 \
    CMD curl -fsS "http://127.0.0.1:${PORT}/health" || exit 1

CMD ["Rscript", "run.R"]
