import ExpoModulesCore
import FirebaseCore
import FirebaseMessaging

public class FcmTokenModule: Module {
  public func definition() -> ModuleDefinition {
    Name("FcmToken")

    AsyncFunction("fromApnsToken") { (hex: String) async throws -> String in
      guard let apnsToken = Data(hexString: hex) else { throw InvalidApnsTokenException() }
      // 설정 파일 없이 configure를 부르면 앱이 종료된다.
      guard Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil else {
        throw FirebaseNotConfiguredException()
      }
      return try await Self.token(for: apnsToken)
    }
  }

  @MainActor
  private static func token(for apnsToken: Data) async throws -> String {
    if FirebaseApp.app() == nil { FirebaseApp.configure() }
    let messaging = Messaging.messaging()
    messaging.apnsToken = apnsToken
    return try await messaging.token()
  }
}

private final class InvalidApnsTokenException: Exception {
  override var reason: String { "APNs 토큰이 16진수 문자열이 아닙니다." }
}

private final class FirebaseNotConfiguredException: Exception {
  override var reason: String { "GoogleService-Info.plist가 앱에 없습니다." }
}

private extension Data {
  init?(hexString: String) {
    let digits = hexString.compactMap(\.hexDigitValue)
    guard !digits.isEmpty, digits.count == hexString.count, digits.count.isMultiple(of: 2) else { return nil }
    self.init(stride(from: 0, to: digits.count, by: 2).map { UInt8(digits[$0] * 16 + digits[$0 + 1]) })
  }
}
