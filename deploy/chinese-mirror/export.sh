#!/bin/sh
set -eu
root=/home/huxentech.com/public_html
lock=/home/huxentech.com/github-deploy/site-publish.lock
case "${SSH_ORIGINAL_COMMAND:-}" in
  manifest) cd "$root"; exec flock -s "$lock" sh -c 'find zh assets media -type f -printf "%p %s %T@\n" | LC_ALL=C sort | sha256sum' ;;
  archive) exec flock -s "$lock" tar -czf - -C "$root" zh assets media ;;
  *) exit 1 ;;
esac
