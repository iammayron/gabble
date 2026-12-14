import type { ForgeConfig } from "@electron-forge/shared-types";
import { VitePlugin } from "@electron-forge/plugin-vite";
import { execSync } from "child_process";
import path from "path";

const isDev = process.env.NODE_ENV !== "production";
const canSign = !!(process.env.APPLE_ID && process.env.APPLE_PASSWORD && process.env.APPLE_TEAM_ID);

const config: ForgeConfig = {
  electronArgs: isDev ? ["--remote-debugging-port=9222"] : [],
  packagerConfig: {
    name: "Gabble",
    executableName: "gabble",
    icon: "./resources/icons/icon",
    appBundleId: "com.mayron.gabble",
    asar: true,
    darwinDarkModeSupport: true,
    osxUniversal: {
      mergeASARs: true,
    },
    ...(canSign && {
      osxSign: {},
      osxNotarize: {
        appleId: process.env.APPLE_ID!,
        appleIdPassword: process.env.APPLE_PASSWORD!,
        teamId: process.env.APPLE_TEAM_ID!,
      },
    }),
  },
  hooks: {
    postPackage: async (_config, packageResult) => {
      if (process.platform !== "darwin") return;
      for (const outputPath of packageResult.outputPaths) {
        const plistPath = path.join(outputPath, "Gabble.app", "Contents", "Info.plist");
        execSync(`plutil -replace CFBundleDisplayName -string Gabble "${plistPath}"`);
        execSync(
          `plutil -replace NSCameraUsageDescription -string "Gabble uses the camera for Google Meet calls in Chat." "${plistPath}"`
        );
        execSync(
          `plutil -replace NSMicrophoneUsageDescription -string "Gabble uses the microphone for Google Meet calls in Chat." "${plistPath}"`
        );
        // Editing Info.plist breaks Electron's signature. Unsigned builds get an ad hoc
        // re-sign, or macOS refuses to run the GPU helper and Chat renders on the CPU.
        if (!canSign) {
          execSync(`codesign --force --deep --sign - "${path.join(outputPath, "Gabble.app")}"`);
        }
      }
    },
  },
  makers: [
    {
      name: "@electron-forge/maker-zip",
      platforms: ["darwin"],
    },
    {
      name: "@electron-forge/maker-dmg",
      config: {
        format: "ULFO",
      },
    },
    {
      name: "@electron-forge/maker-squirrel",
      platforms: ["win32"],
      config: {
        name: "Gabble",
        setupIcon: "./resources/icons/icon.ico",
        iconUrl: "https://raw.githubusercontent.com/iammayron/gabble/main/resources/icons/icon.ico",
      },
    },
  ],
  publishers: [
    {
      name: "@electron-forge/publisher-github",
      config: {
        repository: { owner: "iammayron", name: "gabble" },
        draft: true,
        prerelease: false,
      },
    },
  ],
  plugins: [
    new VitePlugin({
      build: [
        {
          entry: "src/main/index.ts",
          config: "vite.main.config.ts",
          target: "main",
        },
        {
          entry: "src/preload/index.ts",
          config: "vite.preload.config.ts",
          target: "preload",
        },
      ],
      renderer: [],
    }),
  ],
};

export default config;
