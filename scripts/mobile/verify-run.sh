#!/usr/bin/env bash
set -euo pipefail

[[ "$SOURCE_RUN_ID" =~ ^[1-9][0-9]*$ ]] || { echo 'Expected a numeric GitHub Run ID' >&2; exit 2; }
[[ "$GITHUB_REF" == refs/heads/main ]] || { echo 'Deploy from main only' >&2; exit 2; }

run="$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$SOURCE_RUN_ID")"
if ! jq -e --arg repo "$GITHUB_REPOSITORY" --arg run "$SOURCE_RUN_ID" '
    (.id | tostring) == $run and .head_repository.full_name == $repo and .head_branch == "main" and
    .path == ".github/workflows/ios-build.yml" and .event == "workflow_dispatch" and
    .status == "completed" and .conclusion == "success" and
    (.run_attempt | tostring | test("^[1-9][0-9]*$")) and (.head_sha | test("^[a-f0-9]{40}$"))
  ' <<< "$run" >/dev/null; then
  echo "Select a successful iOS release build from this repository on main" >&2
  exit 1
fi

attempt="$(jq -r .run_attempt <<< "$run")"
sha="$(jq -r .head_sha <<< "$run")"
artifact="ios-release-$SOURCE_RUN_ID-$attempt"
artifacts="$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$SOURCE_RUN_ID/artifacts?name=$artifact")"
if ! artifact_id="$(jq -er --arg name "$artifact" --arg run "$SOURCE_RUN_ID" --arg sha "$sha" '
    def positive_integer: type == "number" and . > 0 and . == floor;
    select(.total_count == 1 and (.artifacts | type == "array" and length == 1))
    | .artifacts[0]
    | select(.name == $name and .expired == false and
             (.id | positive_integer) and (.size_in_bytes | positive_integer) and
             (.workflow_run.id | tostring) == $run and .workflow_run.head_sha == $sha and
             (.digest | test("^sha256:[0-9a-f]{64}$")))
    | .id
  ' <<< "$artifacts")" || [[ ! "$artifact_id" =~ ^[1-9][0-9]*$ ]]; then
  echo "Expected one valid, unexpired release artifact $artifact. Check the build mode and attempt." >&2
  exit 1
fi

echo "artifact_id=$artifact_id" >> "$GITHUB_OUTPUT"
echo "Source run $SOURCE_RUN_ID (attempt $attempt), commit $sha" >> "$GITHUB_STEP_SUMMARY"
