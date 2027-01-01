#!/usr/bin/env bash
set -euo pipefail

root="$PWD/scripts/mobile"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cd "$work"
app=verify/Payload/Partner.app
mkdir -p scripts/mobile bin export "$app"
touch export/mock.ipa

# 실제 빌드와 서명 도구는 PATH에서 제외하고, plist 검증은 macOS 도구로 실행한다.
for tool in /bin/mkdir /bin/cp /usr/bin/plutil; do ln -s "$tool" bin/; done
ln -s "$root/common.sh" scripts/mobile/common.sh
cat > scripts/mobile/ios-signing.sh <<'MOCK'
tmp="$PWD"
team=TESTTEAM01
uuid=mock
node() { echo 1.0.0; }
xcodebuild() { :; }
ditto() { :; }
codesign() {
  case "$*" in
    "--verify --strict $tmp/verify/Payload/Partner.app") verified=yes ;;
    "-d --entitlements - --xml $tmp/verify/Payload/Partner.app")
      [[ "${verified:-}" == yes ]] || return 1
      printf '%s' "$MOCK_ENTITLEMENTS" ;;
    "-d --entitlements - $tmp/verify/Payload/Partner.app") echo '[Dict]' ;;
    *) return 1 ;;
  esac
}
MOCK

plutil -create xml1 "$app/Info.plist"
plutil -insert CFBundleIdentifier -string com.isajjim.partner "$app/Info.plist"
plutil -insert CFBundleShortVersionString -string 1.0.0 "$app/Info.plist"
plutil -insert CFBundleVersion -string 4.1 "$app/Info.plist"
plutil -create xml1 "$app/GoogleService-Info.plist"
plutil -insert BUNDLE_ID -string com.isajjim.partner "$app/GoogleService-Info.plist"

apple='<key>com.apple.developer.applesignin</key><array><string>Default</string></array>'
valid="<plist version=\"1.0\"><dict>
  <key>application-identifier</key><string>TESTTEAM01.com.isajjim.partner</string>
  <key>aps-environment</key><string>production</string>
  $apple
</dict></plist>"

check() {
  local label="$1" expected="$2" result=pass
  local output=dist/mobile/ios/release/isajjim-partner.ipa
  rm -f "$output"
  /usr/bin/env -i PATH="$PWD/bin" GITHUB_RUN_NUMBER=3 GITHUB_RUN_ATTEMPT=1 MOCK_ENTITLEMENTS="$3" \
    IOS_P12_BASE64=mock IOS_P12_PASSWORD=mock IOS_PROFILE_BASE64=mock \
    /bin/bash "$root/build-ios.sh" release >log 2>&1 || result=reject
  if [[ "$result" != "$expected" ]]; then
    echo "Failed: $label (expected $expected, got $result)" >&2
    cat log >&2
    exit 1
  fi
  if [[ "$result" == pass ]]; then
    [[ -f "$output" ]]
  else
    [[ ! -e "$output" ]]
    grep -q 'Unexpected app identifier, version or entitlements' log
  fi
  echo "OK: $label ($result)"
}

check 'valid XML' pass "$valid"
check 'human-readable output' reject '[Dict]'
check 'empty output' reject ''
check 'malformed XML' reject '<plist><dict>'
check 'wrong application identifier' reject "${valid/TESTTEAM01/OTHERTEAM1}"
check 'development APNs' reject "${valid/production/development}"
check 'missing Apple sign-in' reject "${valid/"$apple"/}"
