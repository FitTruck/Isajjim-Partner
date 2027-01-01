# 이사찜 파트너스

이사업체가 견적 요청을 받고, 견적을 보내고, 예약된 이사와 정산을 관리하는 앱입니다. Expo 54, React Native, TypeScript를 씁니다.

- API 명세: [Isajjim-Backend/docs/partner-app.md](https://github.com/FitTruck/Isajjim-Backend/blob/dev/docs/partner-app.md)
- 고객 앱: [Isajjim-Frontend](https://github.com/FitTruck/Isajjim-Frontend)

## 실행

```bash
npm install
npm run ios        # iOS 시뮬레이터
npm run android    # Android 에뮬레이터
npm run web        # http://localhost:8081
```

`ios/`와 `android/`는 `app.json`으로 만들어지며 커밋하지 않습니다.
기존 iOS 프로젝트가 있다면 `npx expo prebuild --platform ios`를 실행해 장면 초기화 설정을 반영하세요.

서버 주소는 `EXPO_PUBLIC_BACKEND_DOMAIN`으로 바꿉니다. 정하지 않으면 앱은 배포 서버, 웹은 `http://localhost:8080`에 연결합니다. 백엔드가 웹 접속을 허용하는 주소는 `http://localhost:8081`입니다.

### 모의 서버로 로컬 오류 재현하기

의존성을 설치한 뒤 터미널 두 개에서 실행하세요. 실제 계정이나 개인정보는 사용하지 마세요.

```bash
npm run mock      # 첫 번째 터미널에서 http://127.0.0.1:8170 실행
npm run dev:mock  # 두 번째 터미널에서 http://localhost:8171 열기
```

Mac에서 파일 감시 한도 오류(`EMFILE`)가 나면 `CI=1 npm run dev:mock`으로 실행하세요. 이때는 코드를 바꾼 뒤 개발 서버를 다시 시작해야 합니다.

iOS 시뮬레이터에서는 두 번째 명령 대신 `EXPO_PUBLIC_BACKEND_DOMAIN=http://127.0.0.1:8170 npm run ios -- --port 8171`로 앱을 빌드하세요. 네이버나 Google을 선택하면 승인된 테스트 업체로 로그인합니다. 카카오는 실제 카카오 로그인을 열기 때문에 모의 서버에서 쓸 수 없습니다.

다음 명령으로 상태를 바꾼 뒤 화면을 새로고침하세요. 웹과 시뮬레이터는 서버가 실행되는 동안 같은 데이터를 씁니다.

```bash
curl 'http://127.0.0.1:8170/__set?app=REJECTED'  # NONE, PENDING, REJECTED, APPROVED 중 하나로 초기화
curl 'http://127.0.0.1:8170/__set?account=0'     # 정산 계좌 없이 견적 보내기
curl 'http://127.0.0.1:8170/__set?empty=1&delay=800'  # 빈 목록과 응답 지연(밀리초)
curl 'http://127.0.0.1:8170/__set?push=hello'    # 첫 번째 채팅방에 고객 메시지 보내기
curl 'http://127.0.0.1:8170/__log'               # 변경 요청 기록을 읽고 비우기
```

포트를 바꿀 때는 두 터미널에서 같은 `MOCK_PORT`와 `MOCK_WEB_PORT`를 설정하세요. 서버를 다시 시작하면 테스트 데이터가 초기화됩니다.

모의 서버 시나리오는 로컬에서 오류를 재현할 때만 씁니다. 아래 명령은 모의 서버와 Expo 웹을 자동으로 띄우므로 위에서 실행한 두 서버를 먼저 종료하세요.

```bash
npx playwright install chromium  # 처음 한 번
npm run test:e2e
```

## 검사

```bash
npm run typecheck
npm test
```

`main`으로 보내는 PR에서는 문서만 바뀐 경우를 제외하고 타입 검사, 단위 테스트와 [공용 E2E](https://github.com/FitTruck/isajjim-e2e/blob/main/.github/workflows/e2e.yml)를 실행합니다. 공용 E2E는 PR의 최신 커밋으로 파트너 웹을 빌드합니다. GitHub Actions에서 수동으로 실행하면 선택한 커밋을 씁니다.

공용 E2E는 고객 웹과 파트너 웹을 실제 백엔드에 연결해 다음 흐름을 확인합니다.

- 업체 신청과 서류 저장, 관리자 승인, 로그아웃을 확인합니다.
- 업체가 보낸 견적을 고객 API로 선택한 뒤 예약을 취소하고 고객 개인정보가 가려지는지 확인합니다.

파트너 시나리오만 실행하려면 [isajjim-e2e 실행 안내](https://github.com/FitTruck/isajjim-e2e#실행)에 따라 환경을 준비한 뒤 `isajjim-e2e` 폴더에서 실행하세요.

```bash
npm run e2e -- tests/partner-application.spec.ts tests/partner-web.spec.ts
```

## 구조

| 폴더 | 내용 |
| --- | --- |
| `src/types` | 서버 응답과 화면 이동 타입 |
| `src/domain` | 견적 상태, 금액, 날짜처럼 화면과 무관한 규칙과 테스트 |
| `src/api` | 서버 요청과 채팅 소켓 |
| `src/auth` | 토큰 저장과 갱신, 로그인 뒤 이동 |
| `src/hooks` | 불러오기, 쪽 목록, 버튼 요청 |
| `src/ui` | 화면이 함께 쓰는 부품 |
| `src/screens` | 화면 |

서버는 값이 `null`인 필드를 응답에서 빼고, 시각은 시간대 없는 한국 시간으로 보냅니다. 시각은 `src/domain/format.ts`의 `parseTime`으로 읽습니다.

## 푸시 알림

Firebase에 `com.isajjim.partner` 앱을 등록하고 설정 파일 두 개(`GoogleService-Info.plist`, `google-services.json`)를 이 폴더에 넣어야 푸시가 옵니다. 파일이 있으면 `app.config.js`가 자동으로 연결하며, 넣은 뒤에는 `npx expo prebuild`를 다시 실행하세요. iOS는 Firebase에 APNs 키도 등록해야 합니다. 설정 파일은 커밋하지 않습니다. 연결하지 않아도 나머지 기능은 동작합니다.

## iOS 빌드와 TestFlight 배포

GitHub Actions에서 두 워크플로를 각각 수동으로 실행합니다. 빌드 러너는 `xcode-27`, 배포 러너는 `macos-26-intel`입니다. 빌드는 Node.js 22로 검사한 뒤 Expo prebuild와 CocoaPods로 iOS 프로젝트를 생성합니다. 로컬 `ios/`는 커밋하지 않습니다.

1. **iOS · Build**에서 브랜치와 모드를 선택합니다. 기본값 `preview`는 Firebase 설정이나 서명 없이 시뮬레이터 ZIP을 만듭니다. `release`는 `main`에서만 실행하며 서명된 IPA를 만듭니다.
2. 앱 버전은 `app.json`의 `expo.version`입니다. 자동 빌드 번호는 GitHub 실행 번호에 1을 더한 뒤 시도 번호를 점으로 연결합니다. 예를 들어 실행 37의 첫 빌드는 `38.1`, 재시도는 `38.2`입니다. `build_number`에 양의 정수를 지정하면 재시도에도 그 값이 유지됩니다. App Store Connect에 이미 업로드한 번호라면 더 큰 번호로 새 실행을 시작하세요. 큰 번호를 수동 지정한 뒤에는 자동 번호가 이를 넘어섰는지도 확인하세요.
3. **iOS · Deploy to TestFlight**에서 `main`을 선택하고 성공한 Release의 요약에 표시된 Run ID를 입력합니다. 산출물은 14일간 보관됩니다. 마지막 시도에 일치하는 유효한 Release 산출물이 하나일 때만 해당 ID로 다운로드하고 무결성을 검사합니다. 같은 IPA를 다시 배포해도 빌드 번호는 바뀌지 않습니다. Apple의 처리 완료 여부는 App Store Connect에서 확인합니다.

CocoaPods와 네이티브 컴파일 결과는 GitHub 캐시에 저장해 다시 씁니다. 캐시는 브랜치와 모드(preview, release)마다 따로 쌓입니다. 그래서 각각의 첫 빌드와, 네이티브 패키지나 Xcode가 바뀐 뒤 첫 빌드, 캐시가 지워진 뒤 첫 빌드는 더 오래 걸립니다. 캐시가 의심되면 저장소의 Actions > Caches에서 `ios-`로 시작하는 항목을 지우고 다시 빌드하세요.

PR 검사와 iOS 빌드에서 `bash scripts/mobile/check.sh`를 실행합니다. 이 검사는 모의 GitHub API 응답으로 배포 대상 검증과 빌드 번호 규칙을 확인합니다. 서명이나 실제 업로드는 하지 않습니다.

### GitHub Environments

| 환경 | 필요한 설정 |
| --- | --- |
| `mobile-preview` | 비밀값 없음 |
| `ios-signing` | Apple Distribution 인증서와 개인 키를 포함한 P12의 `IOS_P12_BASE64`, 암호 `IOS_P12_PASSWORD`, App Store Connect 프로파일의 `IOS_PROFILE_BASE64`, 파트너 Firebase plist의 `IOS_GOOGLE_SERVICE_INFO_BASE64` |
| `testflight` | 업로드 권한이 있는 App Store Connect API 키의 `ASC_ISSUER_ID`, `ASC_KEY_ID`, `ASC_PRIVATE_KEY`(원본 p8 텍스트) |

서명과 배포 환경의 허용 브랜치를 GitHub에서도 `main`으로 제한하세요. 러너는 작업마다 격리된 환경을 사용하세요. Apple Developer와 App Store Connect의 앱 식별자는 `com.isajjim.partner`입니다. 프로파일에는 프로덕션 푸시와 Apple 로그인 권한이 필요합니다. 푸시 수신에는 Firebase의 APNs 연동도 필요합니다.
