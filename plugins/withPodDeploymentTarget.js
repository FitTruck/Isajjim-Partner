const { withPodfile } = require('expo/config-plugins');

const APP_MODULES = /^target ['"]app['"] do\s+use_expo_modules!$/m;
const GOOGLE_UTILITIES = "  pod 'GoogleUtilities', :modular_headers => true";
const ANCHOR = 'post_install do |installer|\n';
// 오래된 라이브러리의 최소 iOS 버전은 최신 Xcode가 지원하지 않아 빌드가 멈춘다. 앱의 최소 버전으로 올린다.
const RAISE = `    app_target = podfile_properties['ios.deploymentTarget'] || '15.1'
    installer.pods_project.targets.each do |target|
      target.build_configurations.each do |config|
        current = config.build_settings['IPHONEOS_DEPLOYMENT_TARGET']
        config.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = app_target if current && Gem::Version.new(current) < Gem::Version.new(app_target)
      end
    end
`;

module.exports = config => withPodfile(config, ({ modResults, ...rest }) => {
  let { contents } = modResults;
  const start = contents.search(APP_MODULES);
  if (start < 0) throw new Error('Podfile의 app 타깃에서 use_expo_modules!를 찾지 못했습니다.');
  // 정적 라이브러리로 빌드하는 FirebaseCoreInternal이 GoogleUtilities의 모듈 맵을 사용한다.
  const [app] = contents.slice(start).split(/^end\b/m, 1);
  const existing = app.match(/^[ \t]*pod\s+['"]GoogleUtilities['"].*$/m);
  if (!existing) {
    contents = contents.replace(APP_MODULES, `$&\n${GOOGLE_UTILITIES}`);
  } else if (!/:modular_headers\s*=>\s*true\b/.test(existing[0])) {
    throw new Error('Podfile의 GoogleUtilities 선언에 modular_headers 설정이 필요합니다.');
  }
  if (!contents.includes(ANCHOR)) throw new Error('Podfile에서 post_install을 찾지 못했습니다.');
  const next = contents.includes(RAISE) ? contents : contents.replace(ANCHOR, ANCHOR + RAISE);
  return { ...rest, modResults: { ...modResults, contents: next } };
});
