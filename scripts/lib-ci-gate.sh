#!/bin/bash
# Gerbang CI untuk deploy.sh: commit hanya boleh dipasang bila workflow ci.yml di GitHub selesai dan sukses untuk commit
# itu. Memakai API publik GitHub (repositori publik), jadi server tidak perlu gh maupun token. Gagal menghubungi GitHub
# dianggap belum lulus. Darurat: SKIP_CI_CHECK=1 ./deploy.sh
#
# Pemakaian (dari folder aplikasi):  . scripts/lib-ci-gate.sh; require_ci_success <sha lengkap>
require_ci_success() {
  local sha="$1" repo body status conclusion
  if [ "${SKIP_CI_CHECK:-0}" = "1" ]; then
    echo "⚠️ SKIP_CI_CHECK=1: pemeriksaan CI untuk ${sha:0:8} dilewati."
    return 0
  fi

  repo=$(git remote get-url origin | sed -E 's#^(https://github\.com/|git@github\.com:)##; s#\.git$##')
  body=$(curl -fsS -m 20 -H "Accept: application/vnd.github+json" \
    "${CI_STATUS_API:-https://api.github.com}/repos/$repo/actions/workflows/ci.yml/runs?head_sha=$sha&per_page=1" 2>&1)
  if [ $? -ne 0 ]; then
    echo "❌ Status CI untuk ${sha:0:8} tidak dapat dibaca dari GitHub: ${body:0:200}"
    return 1
  fi

  status=$(printf '%s' "$body" | grep -m1 -oE '"status": *"[a-z_]+"' | cut -d'"' -f4)
  conclusion=$(printf '%s' "$body" | grep -m1 -oE '"conclusion": *("[a-z_]+"|null)' | sed -E 's/.*: *"?([a-z_]+)"?/\1/')
  if [ "$status" = "completed" ] && [ "$conclusion" = "success" ]; then
    echo "✅ CI lulus untuk ${sha:0:8}."
    return 0
  fi
  echo "❌ CI belum lulus untuk ${sha:0:8} (status: ${status:-tidak ada run}, hasil: ${conclusion:-tidak ada})."
  return 1
}
