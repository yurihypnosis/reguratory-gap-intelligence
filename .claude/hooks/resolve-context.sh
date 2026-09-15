#!/usr/bin/env bash
# 最小スケルトン: docs/00_INDEX.md を読み込み、関連しそうなパスを出力する。
# 実際の照合ロジック（トピック抽出・スコアリング等）の精緻化はスコープ外（TBD）。
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
INDEX_FILE="${REPO_ROOT}/docs/00_INDEX.md"

if [ ! -f "${INDEX_FILE}" ]; then
  echo "docs/00_INDEX.md not found; no context to resolve." >&2
  exit 0
fi

# TBD: 現状は00_INDEX.mdの内容をそのまま出力するのみ。
# 将来的にはプロンプト内容とのマッチングでパスを絞り込む想定。
cat "${INDEX_FILE}"
