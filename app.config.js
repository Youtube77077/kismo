module.exports = ({ config }) => ({
  ...config,
  version: process.env.APP_VERSION || config.version,
  ios: { ...config.ios, buildNumber: process.env.APP_BUILD || '1' },
});
