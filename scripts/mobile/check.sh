#!/usr/bin/env bash
set -euo pipefail
for script in scripts/mobile/*.sh; do bash -n "$script"; done

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
export GITHUB_OUTPUT="$tmp/output" GITHUB_STEP_SUMMARY="$tmp/summary"
export GITHUB_REPOSITORY=FitTruck/Isajjim-Partner GITHUB_REF=refs/heads/main SOURCE_RUN_ID=321
export API_CALLS="$tmp/calls"
cat > "$tmp/gh" <<'MOCK'
#!/usr/bin/env bash
set -eu
echo "$*" >> "$API_CALLS"
[[ "$1" == api ]] || exit 2
case "$2" in
  "repos/$GITHUB_REPOSITORY/actions/runs/321") echo "$BUILD_RUN" ;;
  "repos/$GITHUB_REPOSITORY/actions/runs/321/artifacts?name=ios-release-321-2") echo "$ARTIFACTS" ;;
  *) exit 2 ;;
esac
MOCK
chmod +x "$tmp/gh"
export PATH="$tmp:$PATH"

export BUILD_RUN ARTIFACTS
BUILD_RUN='{
  "id":321, "head_repository":{"full_name":"FitTruck/Isajjim-Partner"},
  "head_branch":"main", "path":".github/workflows/ios-build.yml", "event":"workflow_dispatch",
  "status":"completed", "conclusion":"success", "run_attempt":2,
  "head_sha":"abcdeabcdeabcdeabcdeabcdeabcdeabcdeabcde"
}'
ARTIFACTS="$(jq '{
  total_count:1, artifacts:[{
    id:456, name:"ios-release-321-2", expired:false, size_in_bytes:1234,
    workflow_run:{id, head_sha}, digest:("sha256:" + ("a" * 64))
  }]
}' <<< "$BUILD_RUN")"

bash scripts/mobile/verify-run.sh
[[ "$(cat "$GITHUB_OUTPUT")" == artifact_id=456 ]]

expect_rejection() {
  local reason="$1"
  shift
  : > "$GITHUB_OUTPUT"
  : > "$API_CALLS"
  if env "$@" bash scripts/mobile/verify-run.sh > /dev/null 2>&1 || [[ -s "$GITHUB_OUTPUT" ]]; then
    echo "Expected rejection without an artifact ID for $reason" >&2
    exit 1
  fi
}

expect_rejection 'invalid run ID' SOURCE_RUN_ID='../'
[[ ! -s "$API_CALLS" ]]
expect_rejection 'wrong deployment branch' GITHUB_REF=refs/heads/other
[[ ! -s "$API_CALLS" ]]

for patch in '.id=322' '.head_repository.full_name="other/fork"' '.head_branch="other"' \
  '.path=".github/workflows/ios-deploy.yml"' '.event="push"' '.status="in_progress"' \
  '.conclusion="failure"' '.run_attempt=0' '.head_sha="bad"'; do
  invalid="$(jq "$patch" <<< "$BUILD_RUN")"
  expect_rejection "$patch" BUILD_RUN="$invalid"
  [[ "$(wc -l < "$API_CALLS")" -eq 1 ]]
done

for patch in '.total_count=0 | .artifacts=[]' '.total_count=2' '.artifacts += .artifacts' \
  '.artifacts[0].name="ios-preview-321-2"' '.artifacts[0].name="ios-release-321-1"' \
  '.artifacts[0].expired=true' '.artifacts[0].size_in_bytes=0' '.artifacts[0].id=0' \
  '.artifacts[0].workflow_run.id=322' '.artifacts[0].workflow_run.head_sha=("b" * 40)' \
  '.artifacts[0].digest="sha256:bad"'; do
  invalid="$(jq "$patch" <<< "$ARTIFACTS")"
  expect_rejection "$patch" ARTIFACTS="$invalid"
  [[ "$(wc -l < "$API_CALLS")" -eq 2 ]]
done

build_number() {
  GITHUB_RUN_NUMBER="$1" GITHUB_RUN_ATTEMPT="$2" MOBILE_BUILD_NUMBER="$3" \
    bash -c 'source scripts/mobile/common.sh release; echo "$MOBILE_BUILD_NUMBER"'
}
[[ "$(build_number 37 1 '')" == 38.1 ]]
[[ "$(build_number 37 2 '')" == 38.2 ]]
[[ "$(build_number 38 1 '')" == 39.1 ]]
[[ "$(build_number 37 2 77)" == 77 ]]
for invalid in 0 -1 38.2 2100000001; do
  if build_number 37 1 "$invalid" >/dev/null 2>&1; then exit 1; fi
done
if build_number 37 0 '' >/dev/null 2>&1; then exit 1; fi
if build_number 2100000000 1 '' >/dev/null 2>&1; then exit 1; fi
echo "iOS release artifact and build number checks passed"

if [[ "$OSTYPE" == darwin* ]]; then
  bash scripts/mobile/check-ios-entitlements.sh
fi
