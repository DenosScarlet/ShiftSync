import { chromium } from "playwright-core";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
if (process.env.SHIFTSYNC_TEST !== "1")
  throw Error(
    "Run only with an isolated TestShiftsyncApplication on port 18083",
  );
const browser = await chromium.launch({ channel: "chrome" });
const p = await browser.newPage();
p.setDefaultTimeout(5000);
p.on("pageerror", console.error);
p.on("response", (r) => {
  if (r.status() >= 400) console.log(r.status(), r.url());
});
const click = (s) => p.getByText(s, { exact: true }).first().click();
async function capture(name) {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({
    path: tmpdir() + "/ss-" + name + ".png",
    fullPage: true,
  });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    name,
  );
}
try {
  await p.goto("http://127.0.0.1:18083/");
  await p.locator(".auth").waitFor();
  await capture("login");
  await p.getByText(/Нет аккаунта/).click();
  await p.getByLabel("Имя").fill("Саша");
  await p.locator("[type=email]").fill("demo" + Date.now() + "@example.com");
  await p.locator("[type=password]").fill(crypto.randomUUID());
  await click("Зарегистрироваться");
  await p.locator(".date").first().click();
  await click("5/2");
  await capture("calendar");
  await click("Сохранить график");
  await p.locator(".event").first().waitFor();
  await p.setViewportSize({ width: 375, height: 812 });
  await capture("phone");
  await p.locator(".event").first().click();
  await p.locator("dialog").waitFor();
  await capture("editor");
  await p.keyboard.press("Escape");
  await click("2/2");
  await p.locator(".date").last().click();
  await click("20–08");
  await click("Добавить смены");
  await p.getByText("Расписание обновлено").waitFor();
  await p.getByLabel("Следующий месяц").click();
  await p.getByText("→ 08:00", { exact: false }).first().waitFor();
  await click("Группы");
  await p.getByPlaceholder("Название").fill("Друзья");
  await click("Создать");
  await click("Чат");
  await click("Когда свободны?");
  await p.locator(".chatSlots select").first().selectOption({ index: 1 });
  await p.locator(".slot").first().waitFor();
  await capture("chat");
  await click("В чат");
  await p.locator(".chat-status.ok").waitFor();
  await click("Отправить");
  await p.locator(".msg.mine").waitFor();
  console.log("ok");
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-350));
  throw e;
} finally {
  await browser.close();
}
