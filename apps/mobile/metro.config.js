// Learn more: https://docs.expo.dev/guides/monorepos/
// Expo's default config, plus the ids that match an error report to its source map.
const { getSentryExpoConfig } = require("@sentry/react-native/metro");
const path = require("path");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "../..");

const config = getSentryExpoConfig(projectRoot, {
  // The app uses neither screen recordings nor Sentry's feedback form.
  includeWebReplay: false,
  includeWebFeedback: false,
});

// 1. Watch all files within the monorepo (so changes to packages/* are picked up)
config.watchFolders = [monorepoRoot];

// 2. Resolve modules from the app first, then the hoisted monorepo root
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(monorepoRoot, "node_modules"),
];

module.exports = config;
