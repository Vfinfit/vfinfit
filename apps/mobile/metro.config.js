const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// Native build output churns constantly while Gradle/Xcode run. Metro's file
// watcher crawls it and crashes with ENOENT when a temp dir (e.g.
// android/.gradle/build-attribution) is deleted mid-crawl, killing the bundler
// mid-build. None of it is ever imported by JS, so keep it out of the haste map.
const nativeBuildDirs = [
  path.resolve(__dirname, "android/.gradle"),
  path.resolve(__dirname, "android/build"),
  path.resolve(__dirname, "android/app/build"),
  path.resolve(__dirname, "android/.cxx"),
  path.resolve(__dirname, "ios/build"),
  path.resolve(__dirname, "ios/Pods"),
];

const escapeForRegExp = (p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

config.resolver.blockList = [
  ...(Array.isArray(config.resolver.blockList)
    ? config.resolver.blockList
    : config.resolver.blockList
      ? [config.resolver.blockList]
      : []),
  ...nativeBuildDirs.map((dir) => new RegExp(`^${escapeForRegExp(dir)}[\\\\/].*`)),
];

module.exports = withNativeWind(config, { input: "./global.css" });
