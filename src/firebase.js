import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  browserSessionPersistence,
  browserLocalPersistence,
  connectAuthEmulator,
} from "firebase/auth";

export const demo =
  import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === "true";
const app = initializeApp(
  demo
    ? { projectId: "demo-replog", apiKey: "demo-key", appId: "demo-replog" }
    : {
        projectId: "gym-tracker-ca1d2",
        appId: "1:759487551506:web:a642477399fa68c9ac60cb",
        apiKey: "AIzaSyBpRJGUgGZ45x15MPfwTL7JgOQrVjW6Vq4",
        authDomain: "gym-tracker-ca1d2.firebaseapp.com",
      },
);

// Keep the default app and storage key so existing sessions survive the update.
function profile(app, key) {
  const remembered = () => {
    try {
      return localStorage.getItem(key) === "yes";
    } catch {
      return false;
    }
  };
  const auth = initializeAuth(app, {
    persistence: remembered()
      ? browserLocalPersistence
      : browserSessionPersistence,
  });
  auth.languageCode = "vi";
  if (demo)
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
  return { app, auth, key, remembered };
}
export const profiles = [
  profile(app, "replog-personal"),
  profile(initializeApp(app.options, "second"), "replog-personal-2"),
];
