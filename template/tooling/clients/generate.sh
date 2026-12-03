#!/usr/bin/env bash
# Generates an API client in another language from the committed OpenAPI spec.
#   tooling/clients/generate.sh <generator> [version]
#   tooling/clients/generate.sh csharp v1      # .NET services
#   tooling/clients/generate.sh python v1      # data and testing teams
# Uses the partner spec (routes marked visibility: 'partner'). Set SPEC=all for every
# route. Output goes to tooling/clients/out/ (gitignored); CI publishes it to JFrog.
set -euo pipefail

generator=${1:?usage: generate.sh <generator> [version], e.g. csharp v1}
version=${2:-v1}
case "${SPEC:-partner}" in
  partner) spec="packages/contract/openapi/${version}.partner.json" ;;
  all) spec="packages/contract/openapi/${version}.json" ;;
  *) echo "SPEC must be partner or all" >&2; exit 1 ;;
esac
image=${OPENAPI_GENERATOR_IMAGE:-jfrog.lic.co.nz/docker-remote-docker-hub/openapitools/openapi-generator-cli:v7.17.0}

cd "$(dirname "$0")/../.."
[ -f "$spec" ] || { echo "$spec not found; run pnpm contract:openapi first" >&2; exit 1; }

docker run --rm --user "$(id -u):$(id -g)" -v "$PWD:/local" -w /local "$image" generate \
  -i "/local/$spec" \
  -g "$generator" \
  -o "/local/tooling/clients/out/${generator}-${version}"
