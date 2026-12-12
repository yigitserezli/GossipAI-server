#!/bin/sh
# Release image bookkeeping for this compose project's own built services.
#
#   snapshot      before `docker compose build`: tag each running service image
#                 as <repo>:previous (the rollback image) and remember the image
#                 that used to be :previous.
#   wait-healthy  after `docker compose up -d`: wait until every service container
#                 is running and answers its health probe; exit non-zero if not.
#   cleanup       after wait-healthy: remove this project's old images, keeping
#                 the running image and the :previous rollback image.
#
# It never prunes globally, never force-removes, and never removes an image that
# any container (running or stopped) still uses.
set -eu

SERVICES="${RELEASE_SERVICES:-backend web}"
STATE_DIR="${RELEASE_STATE_DIR:-.release}"
HEALTH_TIMEOUT="${RELEASE_HEALTH_TIMEOUT:-120}"

log() { printf '[release-images] %s\n' "$*"; }

container_of() {
  docker compose ps -a -q "$1" 2>/dev/null | head -n 1
}

# Image name the service container was created from, without its tag.
repo_of() {
  ref="$(docker inspect --format '{{.Config.Image}}' "$1")"
  case "$ref" in
    *@*) ref="${ref%%@*}" ;;
  esac
  last="${ref##*/}"
  case "$last" in
    *:*) ref="${ref%:*}" ;;
  esac
  printf '%s' "$ref"
}

image_id() {
  docker image inspect --format '{{.Id}}' "$1" 2>/dev/null || true
}

# Health probe run inside the service container with its own Node runtime.
probe_url() {
  case "$1" in
    backend) printf 'http://127.0.0.1:%s/api/health' '${PORT:-4321}' ;;
    web) printf 'http://127.0.0.1:%s/' '${PORT:-3000}' ;;
    *) printf '' ;;
  esac
}

probe() {
  url="$(probe_url "$1")"
  [ -n "$url" ] || return 0
  docker compose exec -T "$1" sh -c "node -e \"fetch('$url').then(r => process.exit(r.status < 500 ? 0 : 1), () => process.exit(1))\"" >/dev/null 2>&1
}

snapshot() {
  mkdir -p "$STATE_DIR"
  for svc in $SERVICES; do
    if [ -f "$STATE_DIR/$svc" ]; then
      # The last release never passed wait-healthy, so what runs now is not a
      # known-good image: keep the existing :previous as the rollback image.
      log "$svc: last release was not confirmed healthy, keeping the existing :previous"
      continue
    fi
    cid="$(container_of "$svc")"
    if [ -z "$cid" ]; then
      log "$svc: no existing container, nothing to keep for rollback"
      continue
    fi
    repo="$(repo_of "$cid")"
    running="$(docker inspect --format '{{.Image}}' "$cid")"
    old_previous="$(image_id "$repo:previous")"
    printf '%s\n%s\n' "$repo" "$old_previous" > "$STATE_DIR/$svc"
    docker tag "$running" "$repo:previous"
    log "$svc: tagged running image $running as $repo:previous"
  done
}

wait_healthy() {
  waited=0
  while :; do
    pending=""
    for svc in $SERVICES; do
      cid="$(container_of "$svc")"
      state="$( [ -n "$cid" ] && docker inspect --format '{{.State.Running}} {{.State.Restarting}}' "$cid" 2>/dev/null || echo 'false false')"
      if [ "$state" != "true false" ] || ! probe "$svc"; then
        pending="$pending $svc"
      fi
    done
    if [ -z "$pending" ]; then
      log "all services healthy:$(printf ' %s' $SERVICES)"
      return 0
    fi
    if [ "$waited" -ge "$HEALTH_TIMEOUT" ]; then
      log "not healthy after ${HEALTH_TIMEOUT}s:$pending; keeping every image"
      return 1
    fi
    sleep 5
    waited=$((waited + 5))
  done
}

cleanup() {
  in_use="$(docker ps -a -q | xargs -r docker inspect --format '{{.Image}}' | sort -u)"
  for svc in $SERVICES; do
    cid="$(container_of "$svc")"
    if [ -z "$cid" ]; then
      log "$svc: no container, skipping cleanup"
      continue
    fi
    repo="$(repo_of "$cid")"
    current="$(docker inspect --format '{{.Image}}' "$cid")"
    previous="$(image_id "$repo:previous")"
    old_previous=""
    if [ -f "$STATE_DIR/$svc" ]; then
      old_previous="$(sed -n 2p "$STATE_DIR/$svc")"
    fi

    project="$(docker inspect --format '{{index .Config.Labels "com.docker.compose.project"}}' "$cid")"

    # This repo's own tagged images; the rollback image this release replaced
    # (now untagged, so it no longer shows up under the repo name); and untagged
    # images that compose built for this project's service in earlier releases.
    candidates="$( {
      docker image ls --no-trunc -q "$repo"
      [ -n "$old_previous" ] && echo "$old_previous"
      if [ -n "$project" ]; then
        docker image ls --no-trunc -q --filter dangling=true \
          --filter "label=com.docker.compose.project=$project" \
          --filter "label=com.docker.compose.service=$svc"
      fi
    } | sort -u)"
    for id in $candidates; do
      if [ "$id" = "$current" ] || [ "$id" = "$previous" ]; then
        continue
      fi
      if printf '%s\n' "$in_use" | grep -qx "$id"; then
        log "$svc: keeping $id, a container still uses it"
        continue
      fi
      if docker rmi "$id" >/dev/null 2>&1; then
        log "$svc: removed old image $id"
      else
        log "$svc: could not remove $id (still referenced), left in place"
      fi
    done
    rm -f "$STATE_DIR/$svc"
  done
}

case "${1:-}" in
  snapshot) snapshot ;;
  wait-healthy) wait_healthy ;;
  cleanup) cleanup ;;
  *)
    echo "usage: $0 snapshot|wait-healthy|cleanup" >&2
    exit 2
    ;;
esac
