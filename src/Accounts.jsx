import React, { useState, useEffect, lazy, Suspense } from "react";
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  setPersistence,
  browserSessionPersistence,
  browserLocalPersistence,
  sendPasswordResetEmail,
  updateProfile,
} from "firebase/auth";
import { profiles } from "./firebase";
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
  const [users, setUsers] = useState([undefined, undefined]),
    [selected, select] = useState(() =>
      Number(sessionStorage.getItem("replog-selected")) === 1 ? 1 : 0,
    ),
    [mode, setMode] = useState(null),
    [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, say] = useState("");
  const change = (m) => {
    setMode(m);
    say("");
  };
  useEffect(() => {
    const stops = profiles.map(({ auth }, index) =>
      onAuthStateChanged(auth, (u) => {
        setUsers((previous) =>
          previous.map((old, i) => (i === index ? u : old)),
        );
      }),
    );
    return () => stops.forEach((stop) => stop());
  }, []);
  const index = users[selected] ? selected : 1 - selected;
  const user = users[index];
  const other = users[1 - index];
  const target = user ? 1 - index : 0;
  function switchTo(next) {
    sessionStorage.setItem("replog-selected", String(next));
    select(next);
    change(null);
    setEmail("");
  }
  useEffect(() => {
    if (!busy && users.every(Boolean)) change(null);
  }, [users, busy]);
  const create = mode === "create",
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
    const { auth, key } = profiles[target];
    await run(async () => {
      if (reset) {
        await sendPasswordResetEmail(auth, address);
        return say("Nếu tài khoản tồn tại, hãy mở Gmail để đặt lại mật khẩu.");
      }
      if (users.some((u) => u?.email?.toLowerCase() === address))
        return say("Hồ sơ này đã đăng nhập. Hãy dùng Gmail khác.");
      if (auth.currentUser) return say("Hồ sơ này đang được sử dụng.");
      const remember = form.has("remember");
      if (!remember) localStorage.removeItem(key);
      else localStorage.setItem(key, "yes");
      await setPersistence(
        auth,
        remember ? browserLocalPersistence : browserSessionPersistence,
      );
      const login = create
        ? createUserWithEmailAndPassword
        : signInWithEmailAndPassword;
      const { user: u } = await login(auth, address, form.get("password"));

      switchTo(target);
      if (create) {
        await updateProfile(u, { displayName: form.get("name").trim() });
      }
    });
  }
  const loading = <main className="wrap narrow">Đang mở nhật ký…</main>;
  if (users.includes(undefined) || (busy && !mode)) return loading;
  return (
    <>
      {user ? (
        <Suspense fallback={loading}>
          <Journal
            key={user.uid}
            {...{ App, Sheet, user, other }}
            profile={profiles[index]}
            addProfile={() => {
              setEmail("");
              change("login");
            }}
            switchProfile={() => {
              if (
                other &&
                profiles[1 - index].auth.currentUser?.uid === other.uid
              )
                switchTo(1 - index);
            }}
          />
        </Suspense>
      ) : (
        <Guest App={App} openAccount={() => change("login")} />
      )}
      {mode && (
        <Sheet
          title={user && mode === "login" ? "Thêm hồ sơ" : titles[mode]}
          close={() => {
            if (!busy) change(null);
          }}
        >
          <div className="account">
            <form onSubmit={submit}>
              <p>
                {reset
                  ? "Nhập Gmail đã đăng ký để nhận liên kết đặt lại mật khẩu."
                  : user
                    ? "Đăng nhập bằng Gmail khác để chuyển nhanh giữa hai hồ sơ trên máy này."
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
                      Dùng Gmail của bạn để có thể đặt lại mật khẩu. Chọn mật
                      khẩu riêng cho RepLog.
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
            {notice && <p role="status">{notice}</p>}
          </div>
        </Sheet>
      )}
    </>
  );
}
