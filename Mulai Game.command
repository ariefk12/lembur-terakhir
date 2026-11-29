#!/bin/zsh
cd "${0:A:h}"
if [[ ! -d node_modules ]]; then
  npm ci --ignore-scripts || exit 1
fi
npm run dev -- --host 127.0.0.1 --open
