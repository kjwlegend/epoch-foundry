#!/usr/bin/env bash
set -euo pipefail

candidate=${1:?candidate config path is required}
target=${2:?target config path is required}
container=${3:?OpenResty container name is required}
backup="${target}.previous"

test -s "$candidate"

had_target=0
if [[ -f "$target" ]]; then
  had_target=1
  cp -p "$target" "$backup"
fi

install -m 0644 "$candidate" "$target"

if ! docker exec "$container" openresty -t; then
  if [[ "$had_target" == "1" ]]; then
    mv -f "$backup" "$target"
  else
    rm -f "$target"
  fi
  docker exec "$container" openresty -t
  exit 1
fi

docker exec "$container" openresty -s reload
rm -f "$candidate"
