import React, { useState, useEffect, lazy, Suspense } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  setPersistence,
  browserSessionPersistence,
  browserLocalPersistence,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { auth } from "./firebase";
import { storage, readLocal } from "./local";
const Journal = lazy(() => import("./Journal"));

function Guest({ App, openAccount }) {
  const [data, set] = useState(readLocal);
  const [error, warn] = useState(data.readFailed);
  function patch(change) {
    const next = { ...data, ...change };
    set(next);
    if (data.readFailed) return;
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
    }
  }
  return <App {...{ data, patch, error, openAccount }} />;
}
const titles = {
  login: "Đăng nhập",
  create: "Tạo tài khoản",
  reset: "Quên mật khẩu",
  verify: "Xác minh Gmail",
};
const messages = {
  "auth/network-request-failed": "Hãy kiểm tra kết nối mạng và thử lại.",
  "auth/too-many-requests": "Thao tác quá nhiều lần. Vui lòng thử lại sau.",
  "auth/email-already-in-use": "Hãy thử đăng nhập hoặc đặt lại mật khẩu.",
  "auth/invalid-credential": "Gmail hoặc mật khẩu chưa đúng.",
  "auth/wrong-password": "Gmail hoặc mật khẩu chưa đúng.",
  "auth/user-not-found": "Gmail hoặc mật khẩu chưa đúng.",
};
export function Accounts({ App, Sheet }) {
  const [user, setUser] = useState(),
    [mode, setMode] = useState(null),
    [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, say] = useState("");
  const change = (m) => {
    setMode(m);
    say("");
  };
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        if (!u) setEmail("");
        change(u && !u.emailVerified ? "verify" : null);
      }),
    [],
  );
  const verify = mode === "verify",
    create = mode === "create",
    reset = mode === "reset";
  async function run(action) {
    setBusy(true);
    say("");
    try {
      await action();
    } catch (e) {
      say(messages[e.code] || "Không thể hoàn tất. Hãy thử lại sau.");
    } finally {
      setBusy(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const address = email.trim().toLowerCase();
    if (!/^[^@\s]+@gmail\.com$/.test(address))
      return say("Hãy dùng địa chỉ @gmail.com.");
    await run(async () => {
      if (reset) {
        await sendPasswordResetEmail(auth, address);
        return say("Nếu tài khoản tồn tại, hãy mở Gmail để đặt lại mật khẩu.");
      }
      const remember = form.has("remember");
      if (!remember) localStorage.removeItem("replog-personal");
      else localStorage.setItem("replog-personal", "yes");
      await setPersistence(
        auth,
        remember ? browserLocalPersistence : browserSessionPersistence,
      );
      const login = create
        ? createUserWithEmailAndPassword
        : signInWithEmailAndPassword;
      const { user: u } = await login(auth, address, form.get("password"));

      if (create) {
        await updateProfile(u, { displayName: form.get("name").trim() });
        await sendEmailVerification(u);
        say("Đã gửi email. Bạn có thể kiểm tra cả thư rác.");
      }
    });
  }
  const loading = <main className="wrap narrow">Đang mở nhật ký…</main>;
  if (user === undefined) return loading;
  if (user?.emailVerified && !verify)
    return (
      <Suspense fallback={loading}>
        <Journal key={user.uid} {...{ App, Sheet, user }} />
      </Suspense>
    );
  return (
    <>
      <Guest App={App} openAccount={() => change(user ? "verify" : "login")} />
      {mode && (
        <Sheet
          title={titles[mode]}
          close={() => {
            if (!busy) change(null);
          }}
        >
          <div className="account">
            {verify ? (
              <>
                <p>
                  Mở liên kết xác minh gửi tới <strong>{user.email}</strong>,
                  rồi quay lại đây để đồng bộ nhật ký. Trong lúc chờ, bạn vẫn có
                  thể tập ở chế độ khách.
                </p>
                <button
                  className="primary w-full"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await user.reload();
                      if (!user.emailVerified)
                        return say("Gmail chưa được xác minh.");
                      await user.getIdToken(true);
                      change(null);
                    })
                  }
                >
                  Tôi đã xác minh
                </button>
                <button
                  className="link"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await sendEmailVerification(user);
                      say("Đã gửi lại email xác minh.");
                    })
                  }
                >
                  Gửi lại email
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    run(() => {
                      localStorage.removeItem("replog-personal");
                      return signOut(auth);
                    })
                  }
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <form onSubmit={submit}>
                <p>
                  {reset
                    ? "Nhập Gmail đã đăng ký để nhận liên kết đặt lại mật khẩu."
                    : "Đồng bộ buổi tập, lịch sử và mẫu tập trên các thiết bị."}
                </p>
                {create && (
                  <label>
                    Tên hiển thị
                    <input
                      required
                      name="name"
                      maxLength={40}
                      autoComplete="nickname"
                    />
                  </label>
                )}
                <label>
                  Gmail
                  <input
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    placeholder="ban@gmail.com"
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </label>
                {!reset && (
                  <>
                    <label>
                      Mật khẩu RepLog
                      <input
                        key={mode}
                        type="password"
                        required
                        name="password"
                        minLength={create ? 8 : 1}
                        autoComplete={
                          create ? "new-password" : "current-password"
                        }
                        placeholder={create ? "Ít nhất 8 ký tự" : ""}
                      />
                    </label>
                    {create && (
                      <small>
                        Đặt mật khẩu riêng cho RepLog. Không nhập mật khẩu
                        Google.
                      </small>
                    )}
                    <label>
                      <input name="remember" type="checkbox" />
                      Ghi nhớ trên máy cá nhân
                    </label>
                    <small>
                      Trên máy mượn, bỏ chọn và đăng xuất khi tập xong.
                    </small>
                  </>
                )}
                <button className="primary w-full mt-5" disabled={busy}>
                  {busy ? "Đang xử lý…" : reset ? "Gửi liên kết" : titles[mode]}
                </button>
                <div className="row">
                  <button
                    type="button"
                    disabled={busy}
                    className="link"
                    onClick={() => change(create || reset ? "login" : "create")}
                  >
                    {create || reset ? "Quay lại đăng nhập" : "Tạo tài khoản"}
                  </button>
                  {mode === "login" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => change("reset")}
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
              </form>
            )}
            {notice && <p role="status">{notice}</p>}
          </div>
        </Sheet>
      )}
    </>
  );
}
