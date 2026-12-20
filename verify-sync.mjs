import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
const email = "replog" + Date.now() + "@gmail.com",
  password = crypto.randomUUID();
const origin = "http://127.0.0.1:43188/";
const emulator = "http://127.0.0.1:9099";
const errors = [];
const button = (p, name) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function device() {
  const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
  page.setDefaultTimeout(8500);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
  await page.goto(origin);
  assert(
    await page.evaluate(async () => (await import("/src/firebase.js")).demo),
  );
  return page;
}
async function login(p, register) {
  await button(p, "Tài khoản");
  if (register) {
    await button(p, "Tạo tài khoản");
    await p.getByLabel("Tên hiển thị").fill("Demo");
    await p.getByRole("checkbox").check();
  }
  await p.getByLabel("Gmail", { exact: true }).fill(email);
  await p.locator("input[type=password]").fill(password);
  await button(p, register ? "Tạo tài khoản" : "Đăng nhập");
}
async function api(method, body) {
  const res = await fetch(
    emulator +
      "/identitytoolkit.googleapis.com/v1/accounts:" +
      method +
      "?key=demo-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
  );
  assert(res.ok, method);
  return res.json();
}
async function verify(address) {
  const { oobCodes } = await (
    await fetch(emulator + "/emulator/v1/projects/demo-replog/oobCodes")
  ).json();
  const code = oobCodes.find((c) => c.email === address);
  assert(code);
  await api("update", { oobCode: code.oobCode });
}
try {
  const a = await device();
  await a.locator(".plan").first().click();
  await button(a, "Bắt đầu tập");
  await button(a, "Xong set 1");
  await button(a, "Hoàn thành");
  await button(a, "Lưu buổi tập");
  await login(a, true);
  await a.getByText(/Đã gửi email/).waitFor();
  const creds = { email, password, returnSecureToken: true };
  const unverified = await api("signInWithPassword", creds);
  const path =
    "http://127.0.0.1:8086/v1/projects/demo-replog/databases/(default)/documents/users/" +
    unverified.localId +
    "/journal";
  const access = async (token) =>
    (
      await fetch(path, {
        headers: token ? { authorization: "Bearer " + token } : {},
      })
    ).status;
  assert.equal(await access(), 403);
  assert.equal(await access(unverified.idToken), 403);
  await verify(email);
  await button(a, "Tôi đã xác minh");
  await a.getByText("Demo", { exact: true }).waitFor();
  await button(a, "Tài khoản");
  await a.getByText(/Đã đồng bộ · 0 buổi tập/).waitFor();
  await button(a, "Nhập vào tài khoản");
  await a.getByText(/Đã đồng bộ · 1 buổi tập/).waitFor();
  await button(a, "Đóng");
  await a.reload();
  await a.getByText("Demo", { exact: true }).waitFor();
  const b = await device();
  await login(b, false);
  await b.getByText("Demo", { exact: true }).waitFor();
  await a.locator(".plan").first().click();
  await button(a, "Bắt đầu tập");
  await button(a, "Xong set 1");
  await b.reload();
  await b.waitForSelector(".done");
  await button(b, "Xong set 2");
  await a.locator(".done").nth(1).waitFor();
  await button(b, "Hoàn thành");
  await button(b, "Lưu buổi tập");
  await button(a, "Tài khoản");
  await a.getByText(/Đã đồng bộ · 2 buổi tập/).waitFor();
  await button(a, "Đóng");
  await button(b, "Tài khoản");
  await button(b, "Đăng xuất");
  await b.getByText("Đăng nhập", { exact: true }).waitFor();
  assert.equal(await b.evaluate(() => localStorage.getItem("replog-v1")), null);
  const other = { ...creds, email: "other" + email };
  const second = await api("signUp", other);
  await api("sendOobCode", {
    idToken: second.idToken,
    requestType: "VERIFY_EMAIL",
  });
  await verify(other.email);
  assert.equal(
    await access((await api("signInWithPassword", other)).idToken),
    403,
  );
  assert.equal(
    await access((await api("signInWithPassword", creds)).idToken),
    200,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS registration, verification, session reload, live sets, history, logout, access isolation",
  );
} finally {
  console.log(errors);
  await browser.close();
}
