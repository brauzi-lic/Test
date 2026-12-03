# ECS (Fargate) image for the API. Build the bundle first, from the repo root:
#   pnpm --filter @minda/api build
#   docker build -t minda-api apps/api
# The bundle is self-contained, so the image needs no install step and no registry
# credentials. Pin NODE_IMAGE by digest in CI.
ARG NODE_IMAGE=jfrog.lic.co.nz/docker-remote-docker-hub-hardened/node:24-debian13
FROM ${NODE_IMAGE}

WORKDIR /app
COPY dist/ ./

ENV NODE_ENV=production PORT=3000
EXPOSE 3000

# Datadog later: install dd-trace into the image and set
#   NODE_OPTIONS="--import dd-trace/initialize.mjs" DD_TRACE_ENABLED=true
# (docs/architecture/observability.md). No code change is needed.
CMD ["node", "--enable-source-maps", "node.mjs"]
