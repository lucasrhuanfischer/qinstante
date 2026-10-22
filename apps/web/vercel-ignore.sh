#!/usr/bin/env bash
# Ignored Build Step da Vercel (rodado em apps/web).
# exit 0 = pula o build · exit 1 = faz o build.
# Compara com o último commit implantado (VERCEL_GIT_PREVIOUS_SHA), não só com HEAD^:
# assim um push que muda só a API não builda a web, mas nada da web fica sem deploy.
PREV="${VERCEL_GIT_PREVIOUS_SHA:-}"

if [ -z "$PREV" ] || ! git cat-file -e "${PREV}^{commit}" 2>/dev/null; then
  echo "Sem deploy anterior conhecido neste repositório → build"
  exit 1
fi

# Documentação (CLAUDE.md, README.md…) não vai para o build, então não dispara deploy.
if git diff --quiet "$PREV" HEAD -- . ':(exclude)*.md' ':(exclude)**/*.md' \
  ../../package.json ../../pnpm-lock.yaml ../../pnpm-workspace.yaml ../../packages; then
  echo "Nada mudou em apps/web desde $PREV → pulando build"
  exit 0
fi

echo "apps/web mudou desde $PREV → build"
exit 1
