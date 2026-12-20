import React, { useState, useEffect } from "react";
import { signOut, updateProfile } from "firebase/auth";
import {
  initializeFirestore,
  terminate,
  clearIndexedDbPersistence,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  collection,
  onSnapshot,
  writeBatch,
  doc,
  connectFirestoreEmulator,
} from "firebase/firestore";
import { app, auth, demo, personalDevice } from "./firebase";
import { defaults } from "./data";
import { readLocal, importLocal } from "./local";

function openJournal(uid) {
  const personal = personalDevice();
  const db = initializeFirestore(app, {
    localCache: personal
      ? persistentLocalCache({ tabManager: persistentMultipleTabManager() })
      : memoryLocalCache(),
  });
  if (demo) connectFirestoreEmulator(db, "127.0.0.1", 8086);
  return collection(db, "users", uid, "journal");
}

function unpack(snapshot) {
  const data = { ...defaults, history: [] };
  snapshot.forEach((record) => {
    const value = JSON.parse(record.data().value);
    if (record.id.startsWith("session-")) data.history.push(value);
    else if (["plans", "active"].includes(record.id)) data[record.id] = value;
  });
  data.history.sort((a, b) => b.day.localeCompare(a.day) || b.time - a.time);
  return data;
}

// Write only changed records. Finishing a workout and removing its draft are atomic.
async function save(ref, before, after) {
  const batch = writeBatch(ref.firestore);
  function put(id, value) {
    batch.set(doc(ref, id), { value: JSON.stringify(value) });
  }
  if (before.active !== after.active) {
    if (after.active) put("active", after.active);
    else batch.delete(doc(ref, "active"));
  }
  if (before.plans !== after.plans) put("plans", after.plans);
  if (before.history !== after.history) {
    const existing = new Set(before.history.map((s) => s.time));
    for (const s of after.history)
      if (!existing.delete(s.time)) put("session-" + s.time, s);
    for (const id of existing) batch.delete(doc(ref, "session-" + id));
  }
  await batch.commit();
}

export default function Journal({ user, App, Sheet }) {
  const [ref] = useState(() => openJournal(user.uid));
  const [data, set] = useState(null),
    [pending, wait] = useState(false),
    [offline, cache] = useState(false);
  const [error, warn] = useState(""),
    [open, show] = useState(false),
    [name, rename] = useState(user.displayName || "");
  const [notice, say] = useState("");
  useEffect(
    () =>
      onSnapshot(
        ref,
        { includeMetadataChanges: true },
        (snapshot) => {
          const { fromCache, hasPendingWrites } = snapshot.metadata;
          wait(hasPendingWrites);
          cache(fromCache);
          if (snapshot.empty && fromCache && !hasPendingWrites) {
            set((old) => (old ? unpack(snapshot) : null));
            return;
          }
          try {
            set(unpack(snapshot));
          } catch {
            warn("Không đọc được nhật ký. Hãy tải lại trang.");
          }
        },
        () => warn("Không thể kết nối nhật ký. Hãy đăng nhập lại."),
      ),
    [ref],
  );
  useEffect(() => {
    if (!pending) return;
    function protect(e) {
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [pending]);
  async function logout() {
    if (
      pending &&
      !window.confirm("Thay đổi chưa đồng bộ có thể bị mất. Vẫn đăng xuất?")
    )
      return;
    const clear = personalDevice();
    localStorage.removeItem("replog-personal");
    await signOut(auth);
    if (clear) {
      try {
        await terminate(ref.firestore);
        await clearIndexedDbPersistence(ref.firestore);
      } catch {
        // Another personal tab can still be using the cache.
      }
    }
    location.reload();
  }
  function patch(change) {
    const next = { ...data, ...change };
    set(next);
    wait(true);
    warn("");
    save(ref, data, next).catch(() => {
      wait(false);
      warn("Không lưu được thay đổi vừa rồi. Hãy kiểm tra lại nhật ký.");
    });
  }
  const status = pending
    ? "Chưa đồng bộ · Giữ trang mở đến khi có mạng"
    : offline
      ? "Đang dùng bản lưu trên máy"
      : "Đã đồng bộ";
  if (!data)
    return (
      <main className="wrap narrow">
        <p>
          {error ||
            (offline
              ? "Đang kết nối. Cần có mạng để tải nhật ký."
              : "Đang mở nhật ký…")}
        </p>
        <button onClick={logout}>Đăng xuất</button>
      </main>
    );
  const local = open ? readLocal() : null;
  const merged = local && !local.readFailed ? importLocal(data, local) : null;
  const canImport =
    merged &&
    (merged.history.length > data.history.length ||
      merged.active !== data.active ||
      JSON.stringify(merged.plans) !== JSON.stringify(data.plans));
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {(pending || offline) && (
        <div className="sync-note" role="status">
          {status}
        </div>
      )}
      <App
        data={data}
        patch={patch}
        account={user.displayName || user.email.split("@")[0]}
        openAccount={() => {
          show(true);
          say("");
        }}
      />
      {open && (
        <Sheet title="Tài khoản" close={() => show(false)}>
          <div className="account">
            <strong>{user.email}</strong>
            <p>
              {status} · {data.history.length} buổi tập
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await updateProfile(user, { displayName: name.trim() });
                  say("Đã lưu tên.");
                } catch {
                  say("Không lưu được tên. Hãy thử lại.");
                }
              }}
            >
              <label>
                Tên hiển thị
                <input
                  maxLength={40}
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              <button
                className="link"
                disabled={!name.trim() || name.trim() === user.displayName}
              >
                Lưu tên
              </button>
            </form>
            {canImport && (
              <>
                <h3>Nhật ký khách trên máy</h3>
                <p>
                  Chỉ nhập nếu đây là dữ liệu của bạn. Sẽ thêm{" "}
                  {merged.history.length - data.history.length} buổi đã lưu
                  {merged.active !== data.active ? " và buổi đang tập" : ""}.
                  Giữ nguyên bản trên máy và các buổi đã có trong tài khoản. Mẫu
                  tập chỉ nhập khi tài khoản trống.
                </p>
                <button
                  disabled={pending || offline}
                  className="primary w-full"
                  onClick={() => {
                    patch(merged);
                    say(
                      "Đã thêm vào nhật ký. Kiểm tra trạng thái đồng bộ trước khi đóng.",
                    );
                  }}
                >
                  Nhập vào tài khoản
                </button>
              </>
            )}
            {notice && <p role="status">{notice}</p>}
            <button className="danger w-full mt-5" onClick={logout}>
              Đăng xuất
            </button>
          </div>
        </Sheet>
      )}
    </>
  );
}
