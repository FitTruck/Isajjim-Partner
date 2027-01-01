const { IOSConfig, withEntitlementsPlist, withInfoPlist, withXcodeProject } = require('expo/config-plugins');

module.exports = function withIosBuild(config, { mode }) {
  config = withInfoPlist(config, mod => {
    mod.modResults.CFBundleShortVersionString = '$(MARKETING_VERSION)';
    mod.modResults.CFBundleVersion = '$(CURRENT_PROJECT_VERSION)';
    return mod;
  });

  if (mode !== 'release') return config;

  config = withEntitlementsPlist(config, mod => {
    mod.modResults['aps-environment'] = '$(ISAJJIM_APS_ENVIRONMENT)';
    return mod;
  });

  return withXcodeProject(config, mod => {
    const release = IOSConfig.Target.getXCBuildConfigurationFromPbxproj(mod.modResults, {
      targetName: 'app',
      buildConfiguration: 'Release',
    });
    if (!release) throw new Error('app 타깃의 Release 설정을 찾지 못했습니다.');
    Object.assign(release.buildSettings, {
      CODE_SIGN_STYLE: 'Manual',
      '"CODE_SIGN_IDENTITY[sdk=iphoneos*]"': '"Apple Distribution"',
      DEVELOPMENT_TEAM: '"$(ISAJJIM_TEAM)"',
      PROVISIONING_PROFILE_SPECIFIER: '"$(ISAJJIM_PROFILE)"',
    });
    return mod;
  });
};
