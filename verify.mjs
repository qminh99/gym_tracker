import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(3500);
  page.on("pageerror", (e) => console.error(e));
  await page.goto("http://127.0.0.1:43187/");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  for (const [width, height] of [
    [1280, 850],
    [812, 375],
    [768, 1024],
    [320, 640],
    [375, 812],
  ]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: "/tmp/rep" + width + ".png" });
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  const avatars = page.locator(".plans .avatar img");
  assert.deepEqual(
    await avatars.evaluateAll((images) =>
      images.map((img) => [img.alt, img.naturalWidth]),
    ),
    ["A", "B", "C"].map((id) => ["Buổi " + id, 724]),
  );
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const plan = async () => {
    await page.locator(".plan").first().click();
    await click("Bắt đầu tập");
  };
  await plan();
  await click("Lat pulldown set 1");
  const wheel = (label) =>
    page.getByRole("spinbutton", { name: label, exact: true });
  async function scroll(label, n) {
    await wheel(label).hover();
    await page.mouse.wheel(0, 44 * n);
  }
  async function expectValue(label, n) {
    await page
      .locator(
        '[role=spinbutton][aria-label="' +
          label +
          '"][aria-valuenow="' +
          n +
          '"]',
      )
      .waitFor();
  }
  await scroll("Kg", 42);
  await expectValue("Kg", 42);
  assert.equal(await page.getByRole("spinbutton").count(), 3);
  await click("Tăng Rep");
  await expectValue("Rep", 11);
  await page.screenshot({ path: "/tmp/wheel.png" });
  await click("Xong");
  await click("Xong set 1");
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForSelector(".done");
  await click("Thêm bài tập");
  await page.getByLabel("Tên bài", { exact: true }).fill("Custom row");
  await click("Thêm Custom row");
  await page.getByText("Custom row", { exact: true }).waitFor();
  await click("DB curl set 1");
  await click("Tăng Thập phân");
  await expectValue("Thập phân", 0.5);
  await click("Giảm Thập phân");
  await expectValue("Thập phân", 0);
  await click("Tăng Kg");
  await expectValue("Kg", 1);
  await click("Xong");
  await page.locator(".exercise").nth(5).locator(".tick").first().click();
  await page.locator(".cardio").click();
  await click("Hoàn thành");
  await click("Lưu buổi tập");
  await click("Tiến độ");
  await page.screenshot({ path: "/tmp/trend.png" });
  await page.getByLabel("Khoảng thời gian").selectOption("30");
  await page.locator(".metrics button").nth(1).click();
  assert.match(
    await page.locator(".metrics button").nth(1).innerText(),
    /474 kg/,
  );
  await page.locator(".dots button").click();
  await page.locator(".daylog").click();
  await click("Đóng");
  await click("Ba tháng trước");
  assert.equal(await page.locator(".dots button").count(), 0);
  await click("Ba tháng sau");
  await page.getByText("Mức tạ cao nhất · 42 kg").waitFor();
  await page.getByLabel("Bài tập", { exact: true }).selectOption("DB curl");
  await page.getByText("Mức tạ cao nhất · 1 kg").waitFor();
  await click("Tập luyện");
  await plan();
  assert.equal(
    await page.locator(".logset div button").first().innerText(),
    "42 × 11",
  );
  assert.equal(await page.locator(".exercise").count(), 7);
  await page.screenshot({ path: "/tmp/workout.png" });
  await click("Huỷ buổi tập");
  await click("Xoá và kết thúc");
  await click("Chỉnh sửa");
  await page.locator("dialog .entry").first().click();
  await page.getByLabel("Tên bài 1", { exact: true }).fill("Flat bench");
  await click("Lưu mẫu");
  await plan();
  await page.getByText("Flat bench", { exact: true }).waitFor();
  async function cancel() {
    await click("Huỷ buổi tập");
    await click("Xoá và kết thúc");
  }
  await cancel();
  await page.locator(".plan").nth(1).click();
  await click("Bắt đầu tập");
  assert.equal(await page.locator(".cardio").count(), 0);
  await click("Plank set 1");
  await expectValue("giây", 30);
  await click("Tăng giây");
  await expectValue("giây", 31);
  await click("Xong");
  await cancel();
  await page.locator(".plan").nth(2).click();
  await click("Bắt đầu tập");
  await click("Incline push-up set 1");
  await expectValue("Rep", 1);
  await click("Xong");
  assert.equal(await page.locator(".cardio").count(), 1);
  await cancel();
  const old = {
    plans: [],
    history: [
      {
        day: "2025-01-01",
        title: "Test",
        time: 1,
        items: [
          {
            name: "Lat Pulldown",
            sets: [{ kg: "32.5", reps: "9", done: true }],
          },
        ],
      },
    ],
    active: null,
  };
  await page.evaluate(
    (old) => localStorage.setItem("replog-v1", JSON.stringify(old)),
    old,
  );
  await page.reload();
  await plan();
  assert.equal(
    await page.locator(".logset div button").first().innerText(),
    "32.5 × 9",
  );
  await page.getByText("32.5 kg × 9", { exact: true }).waitFor();
  await click("Lat pulldown set 1");
  await expectValue("Kg", 32);
  await expectValue("Thập phân", 0.5);
  await click("Xong");
  assert.equal(await page.locator(".logset div button").first().innerText(), "32.5 × 9");
  await cancel();
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("replog-v1"));
    data.history = [];
    for (let i = 0; i < 180; i += i < 90 ? 3 : 5) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      data.history.push({
        ...data.plans[0],
        day: day.toLocaleDateString("sv-SE"),
        time: day.getTime(),
        seconds: 3600,
        items: [
          { name: "Lat pulldown", sets: [{ kg: 50, reps: 10, done: true }] },
        ],
      });
    }
    localStorage.setItem("replog-v1", JSON.stringify(data));
  });
  await page.reload();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.screenshot({ path: "/tmp/homedemo.png" });
  await click("Tiến độ");
  await page.screenshot({ path: "/tmp/demotrend.png" });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({ path: "/tmp/demomobile.png", fullPage: true });
  assert.match(await page.locator(".metrics button").first().innerText(), /30/);
  for (const width of [320, 375, 768, 880, 900, 1280]) {
    await page.setViewportSize({ width, height: 812 });
    assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  }
  await page.getByLabel("Khoảng thời gian").selectOption("365");
  await page.locator(".metrics button").last().click();
  assert.match(
    await page.locator(".metrics button").last().innerText(),
    /2.880 phút/,
  );
  console.log("PASS");
} finally {
  await browser.close();
}
