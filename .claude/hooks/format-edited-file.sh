#!/usr/bin/env bash
# PostToolUse hook: formata o arquivo que o Claude acabou de editar.
#
# Monorepo: descobre a app dona do arquivo (apps/api ou apps/web) e roda o
# ESLint/Prettier DAQUELA app (cada uma tem sua config: API = ESLint 8 com
# plugin prettier; Web = ESLint 9 + Prettier). Espelha o lint-staged do
# pre-commit, mas só no arquivo editado. Nunca bloqueia: sai com 0 sempre.

set -u

input="$(cat)"

file="$(printf '%s' "$input" | node -e "
let raw = '';
process.stdin.on('data', (c) => { raw += c; });
process.stdin.on('end', () => {
  try { process.stdout.write(JSON.parse(raw).tool_input?.file_path ?? ''); }
  catch { process.stdout.write(''); }
});
" 2>/dev/null)"

[ -z "$file" ] && exit 0
[ -f "$file" ] || exit 0

root="${CLAUDE_PROJECT_DIR:-$(pwd)}"
case "$file" in
  /*) abs="$file" ;;
  *) abs="$root/$file" ;;
esac

case "$abs" in
  "$root"/apps/api/*) app="api" ;;
  "$root"/apps/web/*) app="web" ;;
  *) app="" ;;
esac

if [ -n "$app" ]; then
  cd "$root/apps/$app" || exit 0
else
  cd "$root" || exit 0
fi

case "$abs" in
  *.ts | *.tsx | *.mts | *.cts | *.js | *.jsx | *.mjs | *.cjs)
    [ -n "$app" ] || exit 0
    pnpm exec eslint --fix "$abs" >/dev/null 2>&1
    [ "$app" = "web" ] && pnpm exec prettier --write "$abs" >/dev/null 2>&1
    ;;
  *.json | *.jsonc | *.css | *.scss | *.md | *.mdx | *.yml | *.yaml)
    if [ -n "$app" ]; then pnpm exec prettier --write "$abs" >/dev/null 2>&1; fi
    ;;
  *) ;;
esac

exit 0
