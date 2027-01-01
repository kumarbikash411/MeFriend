const { withProjectBuildGradle } = require('@expo/config-plugins');

const marker = '// MeFriend: exclude Agora screen-sharing';
const exclusion = `
${marker}
allprojects {
  configurations.configureEach {
    exclude group: "io.agora.rtc", module: "full-screen-sharing"
  }
}
`;

module.exports = function withAgoraScreenSharingExcluded(config) {
  return withProjectBuildGradle(config, (projectConfig) => {
    if (!projectConfig.modResults.contents.includes(marker)) {
      projectConfig.modResults.contents += "\n" + exclusion + "\n";
    }
    return projectConfig;
  });
};
