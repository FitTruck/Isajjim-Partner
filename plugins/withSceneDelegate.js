const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');

const scene = readFileSync(join(__dirname, 'SceneDelegate.swift'), 'utf8').trimEnd();
const startWindow = /#if os\(iOS\) \|\| os\(tvOS\)\s+window = UIWindow\(frame: UIScreen\.main\.bounds\)\s+factory\.startReactNative\([^#]+#endif\s*/;

// SDK 54는 AppDelegate에서 창을 만든다. 시뮬레이터와 단말 모두 장면이 연결될 때 한 번만 시작한다.
module.exports = function withSceneDelegate(config) {
  config = withInfoPlist(config, mod => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [{
          UISceneConfigurationName: 'Default Configuration',
          UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
        }],
      },
    };
    return mod;
  });

  return withAppDelegate(config, mod => {
    const { contents, language } = mod.modResults;
    const source = contents.split('\n// @generated isajjim-scene\n')[0];
    if (language !== 'swift' || (!startWindow.test(source) && source === contents)) {
      throw new Error('Expo의 iOS 창 초기화 코드가 변경됐습니다. SceneDelegate 설정을 확인해 주세요.');
    }
    mod.modResults.contents = source.replace(startWindow, '    ').trimEnd() +
      '\n\n// @generated isajjim-scene\n' + scene + '\n';
    return mod;
  });
};
