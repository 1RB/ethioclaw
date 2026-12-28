#!/usr/bin/env bash
# Keeps the worker at the version the app runs. cron starts it every minute, and
# nearly always there is nothing to do.
#   worker/update.sh             brings it up to date
#   worker/update.sh --install   does that and lets cron do it from then on
set -euo pipefail

home="$HOME/ethioclaw-worker"
next="$home.next"
old="$home.old"
mirror="$home.git"
broken="$home.broken"
repository="${ETHIOCLAW_REPOSITORY:-https://github.com/1RB/ethioclaw.git}"
# Runs may take an hour. Past this an update doesn't wait for them any longer.
patience_minutes=65
retry_minutes=60

cd "$(dirname "$0")/.."
if [ "$PWD" != "$home" ]; then
  echo "The worker has to be in $home, not in $PWD." >&2
  exit 1
fi
if [ ! -f worker/worker.env ]; then
  echo "Fill in $home/worker/worker.env first, see worker.env.example." >&2
  exit 1
fi

exec 9>"$home.lock"
flock -n 9 || exit 0

say() { echo "$(date '+%F %T') $*"; }
setting() { sed -n "s/^$1=//p" worker/worker.env | tail -n 1 | tr -d "\"'\r"; }
compose() { docker compose --env-file worker.env "$@" 9>&-; }

if [ "${1:-}" = "--install" ]; then
  # The first part is for a server that went down right between two renames.
  line="* * * * * [ -d $home ] || mv $old $home; $home/worker/update.sh >>$home.log 2>&1"
  # Read in full first, so that no other job in there can get lost.
  if ! jobs="$(crontab -l 2>&1)"; then
    case "$jobs" in
      *"no crontab"*) jobs="" ;;
      *) echo "cron's jobs couldn't be read: $jobs" >&2 && exit 1 ;;
    esac
  fi
  others="$(grep -vF "$home/worker/update.sh" <<<"$jobs" || true)"
  printf '%s\n' ${others:+"$others"} "$line" | crontab -
  say "cron keeps it up to date from now on, see $home.log"
fi

app="$(setting NEXT_PUBLIC_APP_URL)"
port="$(setting WORKER_PORT)"
secret="$(setting CRON_SECRET)"

# The secret goes in through a pipe, where no list of processes shows it.
status() {
  printf 'header = "Authorization: Bearer %s"\n' "$secret" |
    curl --silent --fail --max-time 20 --config - "$1/api/worker/status"
}
worker_status() { status "http://127.0.0.1:${port:-3410}"; }

# Said once an hour, or at once while someone sets it up.
no_version() {
  if [ "${1:-}" = "--install" ] || [ ! -f "$home.silent" ] ||
    [ -n "$(find "$home.silent" -mmin "+$retry_minutes")" ]; then
    say "$app didn't say which version it runs. If that goes on, check NEXT_PUBLIC_APP_URL and CRON_SECRET."
    touch "$home.silent"
  fi
  [ "${1:-}" != "--install" ] || exit 1
  exit 0
}

# The app can be busy with an update of its own. Then the next minute will do.
answer="$(status "$app")" || no_version "$@"
wanted="$(sed -nE 's/.*"commit":"([0-9a-f]{40})".*/\1/p' <<<"$answer")"
[ -n "$wanted" ] || no_version "$@"
[ "$wanted" != "$(cat .version 2>/dev/null || true)" ] || exit 0

# One that didn't work isn't tried again every minute.
if [ "$(cat "$broken" 2>/dev/null || true)" = "$wanted" ] &&
  [ -z "$(find "$broken" -mmin "+$retry_minutes")" ]; then
  exit 0
fi

give_up() {
  say "$1 It is tried again in $retry_minutes minutes."
  echo "$wanted" >"$broken"
  exit 1
}

say "updating to $wanted"
[ -d "$mirror" ] || git init --quiet --bare "$mirror"
git -C "$mirror" fetch --quiet "$repository" +main:main 9>&- ||
  give_up "The code couldn't be fetched."
# GitHub also hands out commits that only a stranger's copy has.
git -C "$mirror" merge-base --is-ancestor "$wanted" main 2>/dev/null ||
  give_up "$wanted isn't on main."

# A fresh copy each time, so that deleted files don't stay behind.
rm -rf "$next"
mkdir "$next"
git -C "$mirror" archive "$wanted" | tar xf - -C "$next"
cp -p worker/worker.env "$next/worker/worker.env"

# ":previous" is what last ran well, to go back to. A build takes the name without
# it, so it only moves once a version has proven itself.
images=(ethioclaw-worker ethioclaw-worker-browser ethioclaw-worker-egress)
has_image() { docker image inspect "$1" >/dev/null 2>&1; }
keep_images() {
  for image in "${images[@]}"; do
    if has_image "$image"; then docker tag "$image" "$image:previous"; fi
  done
}
go_back_to_images() {
  for image in "${images[@]}"; do
    if has_image "$image:previous"; then docker tag "$image:previous" "$image"; fi
  done
}
has_image ethioclaw-worker:previous || keep_images

# Nothing that runs is touched until the build is done. The older builder, since
# the newer one refuses host networking without extra rights. The first stage gets
# a name, or cleaning up would take what the next build can use again.
if ! (
  cd "$next"
  export DOCKER_BUILDKIT=0
  docker build --quiet --force-rm --network host --file worker/Dockerfile --target build \
    --build-arg "NEXT_PUBLIC_APP_URL=$app" --tag ethioclaw-worker:build . 9>&- &&
    cd worker && compose build --quiet
); then
  go_back_to_images
  rm -rf "$next"
  give_up "The build failed, so nothing has changed."
fi

# An update ends runs early, so it waits for them, if the worker is there at all.
for ((minute = 0; minute < patience_minutes; minute++)); do
  # One request without an answer doesn't mean that it does nothing.
  running="$(worker_status || { sleep 10 && worker_status; } || { sleep 10 && worker_status; } || true)"
  grep -qE '"runs":[1-9]' <<<"$running" || break
  [ "$minute" -gt 0 ] || say "waiting for what it is doing"
  sleep 60
done

start() {
  (
    cd "$home/worker"
    compose up -d --remove-orphans &&
      # Compose only sees the name of this file, not that it changed.
      { cmp -s browser/seccomp.json "$1/worker/browser/seccomp.json" ||
        compose up -d --force-recreate --no-deps browser; }
  )
}
is_up() {
  for ((attempt = 0; attempt < 30; attempt++)); do
    if worker_status >/dev/null; then return 0; fi
    sleep 3
  done
  return 1
}

# It may have been edited in the meantime.
cp -p worker/worker.env "$next/worker/worker.env"

cd "$HOME"
rm -rf "$old"
mv "$home" "$old"
mv "$next" "$home"
if start "$old" && is_up; then
  # Not before, so that an update that was cut short is done again.
  echo "$wanted" >"$home/.version"
  rm -f "$broken" "$home.silent"
  keep_images
  # Only what earlier builds of these images left. Others on this server stay.
  docker image prune --force --filter label=et.claw.worker >/dev/null
  say "done"
  exit 0
fi

(cd "$home/worker" && compose logs --tail 30 worker) || true
rm -rf "$next"
mv "$home" "$next"
mv "$old" "$home"
go_back_to_images
start "$next" || true
rm -rf "$next"
give_up "The new version didn't start, so the one before runs again."
