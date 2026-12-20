import { initializeApp } from "firebase/app";
import {
  initializeAuth,
  browserSessionPersistence,
  browserLocalPersistence,
  connectAuthEmulator,
} from "firebase/auth";

export const demo =
  import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === "true";
export const app = initializeApp(
  demo
    ? { projectId: "demo-replog", apiKey: "demo-key", appId: "demo-replog" }
    : {
        projectId: "gym-tracker-ca1d2",
        appId: "1:759487551506:web:a642477399fa68c9ac60cb",
        apiKey: "AIzaSyBpRJGUgGZ45x15MPfwTL7JgOQrVjW6Vq4",
        authDomain: "gym-tracker-ca1d2.firebaseapp.com",
      },
);
export function personalDevice() {
  try {
    return localStorage.getItem("replog-personal") === "yes";
  } catch {
    return false;
  }
}
export const auth = initializeAuth(app, {
  persistence: personalDevice()
    ? browserLocalPersistence
    : browserSessionPersistence,
});
auth.languageCode = "vi";
if (demo)
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
