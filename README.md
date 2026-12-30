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
