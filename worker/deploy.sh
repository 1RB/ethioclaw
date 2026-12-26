#!/usr/bin/env bash
# Puts the current commit on the server and restarts the worker.
#   worker/deploy.sh contabo        (any name or address that ssh knows)
set -euo pipefail

host="${1:?Usage: worker/deploy.sh <ssh host>}"
cd "$(dirname "$0")/.."

if ! git diff --quiet HEAD; then
  echo "Commit your changes first: only what is committed is sent." >&2
  exit 1
fi

git archive --format=tar.gz HEAD | ssh "$host" '
  set -e
  mkdir -p ~/ethioclaw-worker
  cd ~/ethioclaw-worker
  if [ ! -f worker/worker.env ]; then
    tar xzf -
    echo "Fill in ~/ethioclaw-worker/worker/worker.env first (see worker.env.example), then run this again." >&2
    exit 1
  fi
  # A fresh copy each time, so that deleted files do not stay behind.
  rm -rf ~/ethioclaw-worker.next
  mkdir ~/ethioclaw-worker.next
  tar xzf - -C ~/ethioclaw-worker.next
  cp -p worker/worker.env ~/ethioclaw-worker.next/worker/worker.env
  # First, so that a build that fails leaves everything as it was. The older
  # builder, since the newer one refuses host networking without extra rights.
  (cd ~/ethioclaw-worker.next/worker &&
    DOCKER_BUILDKIT=0 docker compose --env-file worker.env build)
  cd ~
  rm -rf ethioclaw-worker.old
  mv ethioclaw-worker ethioclaw-worker.old
  mv ethioclaw-worker.next ethioclaw-worker
  cd ethioclaw-worker/worker
  docker compose --env-file worker.env up -d --remove-orphans
  # Compose only sees the name of this file, not that it changed.
  cmp -s browser/seccomp.json ~/ethioclaw-worker.old/worker/browser/seccomp.json ||
    docker compose --env-file worker.env up -d --force-recreate --no-deps browser
  docker compose --env-file worker.env ps
'
