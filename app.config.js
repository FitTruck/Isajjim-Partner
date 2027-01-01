const { existsSync } = require('fs');
const { join } = require('path');

// Firebase 설정 파일은 커밋하지 않으므로, 이 폴더에 받아 둔 사람의 빌드에만 연결한다.
const ifPresent = name => existsSync(join(__dirname, name)) ? { googleServicesFile: `./${name}` } : {};

const mode = process.env.ISAJJIM_IOS_BUILD;

module.exports = ({ config }) => ({
  ...config,
  plugins: mode
    ? [['./plugins/withIosBuild', { mode }], ...(config.plugins ?? [])]
    : config.plugins,
  ios: { ...config.ios, ...ifPresent('GoogleService-Info.plist') },
  android: { ...config.android, ...ifPresent('google-services.json') },
});
