#!/usr/bin/env bash
# GitHub Pages 배포: 테스트 → /tmt_training/ 경로로 빌드 → dist를 gh-pages 브랜치에 올린다.
# 사용: npm run deploy
set -euo pipefail
cd "$(dirname "$0")/.."

REMOTE_URL="$(git remote get-url origin)"
REPO="$(basename -s .git "$REMOTE_URL")"

npm test
BASE_PATH="/$REPO/" npm run build
touch dist/.nojekyll

cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git commit -q -m "배포 $(git -C .. rev-parse --short HEAD)"
git push -f "$REMOTE_URL" gh-pages
rm -rf .git
echo "배포했어요: https://$(echo "$REMOTE_URL" | sed -E 's#.*github.com[:/]([^/]+)/.*#\1#').github.io/$REPO/"
