const { withPodfile } = require('expo/config-plugins');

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
  const { contents } = modResults;
  if (!contents.includes(ANCHOR)) throw new Error('Podfile에서 post_install을 찾지 못했습니다.');
  const next = contents.includes(RAISE) ? contents : contents.replace(ANCHOR, ANCHOR + RAISE);
  return { ...rest, modResults: { ...modResults, contents: next } };
});
