jest.mock('expo/config-plugins', () => ({
  withPodfile: (config, apply) => apply(config),
}));

const withPodDeploymentTarget = require('../withPodDeploymentTarget');
const { plugins } = require('../../app.json').expo;

const template = `target 'app' do
  use_expo_modules!

  post_install do |installer|
    react_native_post_install(installer)
  end
end
`;

function generate(contents) {
  return withPodDeploymentTarget({ modResults: { contents } }).modResults.contents;
}

test('GoogleUtilities에만 모듈 헤더를 지정하고 재생성해도 선언이 늘지 않는다', () => {
  const result = generate(template);
  expect(result.match(/pod 'GoogleUtilities'/g)).toHaveLength(1);
  expect(result).toContain("target 'app' do\n  use_expo_modules!\n  pod 'GoogleUtilities', :modular_headers => true");
  expect(result).not.toContain('use_modular_headers!');
  expect(result).toContain('IPHONEOS_DEPLOYMENT_TARGET');
  expect(result).toContain('react_native_post_install(installer)');
  expect(generate(result)).toBe(result);
});

test('다른 타깃의 선언은 그대로 두고 app에 별도로 추가한다', () => {
  const other = "target 'other' do\n  pod 'GoogleUtilities'\nend\n";
  expect(generate(template + other)).toBe(generate(template) + other);
});

test('Expo 설정에서 같은 pod를 추가로 등록하지 않는다', () => {
  expect(plugins).toContain('./plugins/withPodDeploymentTarget');
  const properties = plugins.find(entry => entry[0] === 'expo-build-properties');
  const extraPods = properties?.[1].ios?.extraPods ?? [];
  expect(extraPods.some(pod => pod.name === 'GoogleUtilities')).toBe(false);
});

test('app 타깃의 Expo 연결 지점이 없으면 생성을 중단한다', () => {
  expect(() => generate(template.replace('use_expo_modules!', ''))).toThrow(/use_expo_modules!/);
});

test('모듈 헤더가 없는 기존 선언을 중복 추가하지 않는다', () => {
  const conflict = template.replace('use_expo_modules!', "use_expo_modules!\n  pod 'GoogleUtilities'");
  expect(() => generate(conflict)).toThrow(/GoogleUtilities/);
});
