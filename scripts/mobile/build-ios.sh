#!/usr/bin/env bash
set -euo pipefail
source scripts/mobile/common.sh
bundle_id=com.isajjim.partner
if [[ "$mode" == release ]]; then
  require_vars IOS_P12_BASE64 IOS_P12_PASSWORD IOS_PROFILE_BASE64
  source scripts/mobile/ios-signing.sh
fi

output="$PWD/dist/mobile/ios/$mode"
mkdir -p "$output"
version="$(node -p "require('./app.json').expo.version")"
build=(xcodebuild -workspace ios/app.xcworkspace -scheme app -configuration Release
       -derivedDataPath "$PWD/ios/build/DerivedData" "CURRENT_PROJECT_VERSION=$MOBILE_BUILD_NUMBER"
       "MARKETING_VERSION=$version")
if [[ "${USE_COMPILER_CACHE:-}" == 1 ]]; then
  build+=(COMPILATION_CACHE_ENABLE_CACHING=YES COMPILATION_CACHE_KEEP_CAS_DIRECTORY=YES COMPILATION_CACHE_LIMIT_SIZE=2G
          "COMPILATION_CACHE_CAS_PATH=$HOME/ios-compiler-cache")
fi

if [[ "$mode" == preview ]]; then
  "${build[@]}" -destination 'generic/platform=iOS Simulator' CODE_SIGNING_ALLOWED=NO build
  ditto -c -k --keepParent ios/build/DerivedData/Build/Products/Release-iphonesimulator/app.app \
    "$output/isajjim-partner-simulator.zip"
else
  "${build[@]}" -destination 'generic/platform=iOS' -archivePath "$tmp/app.xcarchive" \
    ISAJJIM_APS_ENVIRONMENT=production "ISAJJIM_TEAM=$team" "ISAJJIM_PROFILE=$uuid" archive
  xcodebuild -exportArchive -archivePath "$tmp/app.xcarchive" \
    -exportPath "$tmp/export" -exportOptionsPlist "$tmp/export.plist"
  ipa=("$tmp/export/"*.ipa)
  [[ ${#ipa[@]} == 1 && -f "${ipa[0]}" ]] || { echo "Expected a single IPA" >&2; exit 1; }

  ditto -x -k "${ipa[0]}" "$tmp/verify"
  apps=("$tmp/verify/Payload/"*.app)
  [[ ${#apps[@]} == 1 && -d "${apps[0]}" ]] || { echo "Expected a single app" >&2; exit 1; }
  codesign --verify --strict "${apps[0]}"
  [[ "$(plutil -extract BUNDLE_ID raw "${apps[0]}/GoogleService-Info.plist")" == "$bundle_id" ]] ||
    { echo "Missing or mismatched Firebase configuration in IPA" >&2; exit 1; }
  codesign -d --entitlements - --xml "${apps[0]}" > "$tmp/signed.plist"
  read_info() { /usr/libexec/PlistBuddy -c "Print :$1" "${apps[0]}/Info.plist"; }
  read_entitlement() { /usr/libexec/PlistBuddy -c "Print :$1" "$tmp/signed.plist"; }
  if [[ "$(read_info CFBundleIdentifier)" != "$bundle_id" ||
        "$(read_info CFBundleShortVersionString)" != "$version" ||
        "$(read_info CFBundleVersion)" != "$MOBILE_BUILD_NUMBER" ||
        "$(read_entitlement application-identifier)" != "$team.$bundle_id" ||
        "$(read_entitlement aps-environment)" != production ||
        "$(read_entitlement com.apple.developer.applesignin:0)" != Default ]]; then
    echo "Unexpected app identifier, version or entitlements in exported IPA" >&2
    exit 1
  fi
  cp "${ipa[0]}" "$output/isajjim-partner.ipa"
fi
echo "Build $MOBILE_BUILD_NUMBER ready in $output"
