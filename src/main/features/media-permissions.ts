import { desktopCapturer, session } from "electron";

// Chat's Meet mini player (iframe name=pip_frame on meet.google.com/call) needs
// camera/mic (`media`) and screen share (`display-capture`). getDisplayMedia
// fails in Electron unless a display-media handler is set.
export function setupMediaPermissions(): void {
  const ses = session.defaultSession;

  ses.setPermissionCheckHandler((_contents, permission) => permission !== "fileSystem");
  ses.setPermissionRequestHandler((_contents, permission, callback) => {
    callback(permission !== "fileSystem");
  });

  // macOS 15+: native picker (handler is skipped). Elsewhere: share the first screen.
  ses.setDisplayMediaRequestHandler(
    async (request, callback) => {
      const sources = await desktopCapturer.getSources({
        types: ["screen", "window"],
        thumbnailSize: { width: 0, height: 0 },
      });
      const screen = sources.find((source) => source.id.startsWith("screen:")) ?? sources[0];
      if (!screen) {
        callback({});
        return;
      }
      callback({
        video: screen,
        ...(request.audioRequested ? { audio: "loopback" as const } : {}),
      });
    },
    { useSystemPicker: true }
  );
}
