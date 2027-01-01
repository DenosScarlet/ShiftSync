import test from "node:test";
import assert from "node:assert/strict";
import { shiftForm, shiftDates, onDate } from "./shifts.js";
import { buildPayload } from "./entryForm.js";

test("2/2 с указанного дня до конца високосного февраля", () => {
  assert.deepEqual(shiftDates("2028-02-24", "cycle"), [
    "2028-02-24",
    "2028-02-25",
    "2028-02-28",
    "2028-02-29",
  ]);
});
test("Ночная смена пересекает границу года и видна в обоих месяцах", () => {
  const row = shiftForm("2026-12-31", "20:00", "08:00");
  assert.equal(row.end, "2027-01-01T08:00");
  const { payload } = buildPayload(row);
  for (const date of ["2026-12-31", "2027-01-01"])
    assert.equal(onDate([payload], new Date(date + "T00:00")).length, 1);
});
test("Окончание в полночь не занимает следующий день", () => {
  const { payload } = buildPayload(shiftForm("2026-12-31", "20:00", "00:00"));
  assert.equal(onDate([payload], new Date("2027-01-01T00:00")).length, 0);
});
test("Повтор по выбранным дням начинается с ближайшего рабочего дня", () => {
  const days = [0, 2];
  const dates = shiftDates("2026-12-29", "weekly", days);
  assert.deepEqual(dates, ["2026-12-30"]);
  assert.deepEqual(
    buildPayload(shiftForm(dates[0], "09:00", "18:00", days)).payload.recurrence
      .byDay,
    ["MONDAY", "WEDNESDAY"],
  );
});
test("Если месяц заканчивается в выходные, серия начнётся в следующем", () => {
  assert.deepEqual(shiftDates("2027-01-31", "weekly", [0]), ["2027-02-01"]);
  assert.deepEqual(shiftDates("2027-01-31", "weekly", []), []);
});
