#!/bin/sh

set -e -x -u

podman run \
    --interactive \
    --tty \
    --rm \
    --volume "${PWD}:/srv/jekyll" \
    --publish 0.0.0.0:4000:4000 \
    --publish 0.0.0.0:35729:35729 \
    docker.io/jekyll/jekyll:pages \
    bundle exec jekyll serve --host 0.0.0.0 --livereload
