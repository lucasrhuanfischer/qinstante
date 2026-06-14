#!/usr/bin/env bash
# PostToolUse hook: formata o arquivo que o Claude acabou de editar.
#
# Este repo usa ESLint 8 + Prettier (NÃO Biome). O ESLint estende
# `plugin:prettier/recommended`, então `eslint --fix` já aplica a formatação do
# Prettier nos arquivos .ts — é exatamente o que o lint-staged (.lintstagedrc.json)
# roda no pre-commit, porém aqui só no arquivo recém-editado (evita rodar no repo todo).
#
# Lê o JSON do evento no stdin, extrai tool_input.file_path e formata se for um
# arquivo suportado. Nunca bloqueia o fluxo: sai com 0 mesmo em falha.

set -u

input="$(cat)"

# Extrai o file_path do JSON sem depender de jq (node é garantido neste repo).
file="$(printf '%s' "$input" | node -e "
let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  try {
    const json = JSON.parse(raw);
    process.stdout.write(json.tool_input?.file_path ?? '');
  } catch {
    process.stdout.write('');
  }
});
" 2>/dev/null)"

[ -z "$file" ] && exit 0
[ -f "$file" ] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

case "$file" in
  # TS/JS: ESLint corrige + formata (Prettier roda via plugin).
  *.ts | *.tsx | *.mts | *.cts | *.js | *.jsx | *.mjs | *.cjs)
    pnpm exec eslint --fix "$file" >/dev/null 2>&1
    ;;
  # JSON/CSS/MD/YAML: só Prettier. (.prisma se formata com `pnpm exec prisma format`, não aqui.)
  *.json | *.jsonc | *.css | *.scss | *.md | *.mdx | *.yml | *.yaml)
    pnpm exec prettier --write "$file" >/dev/null 2>&1
    ;;
  *) ;;
esac

exit 0
