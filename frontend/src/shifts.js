import { addDays, dayKey } from "./time.js";
import { emptyForm, WEEKDAYS } from "./entryForm.js";

export function shiftDates(anchor, mode, days) {
  const start = new Date(anchor + "T12:00");
  const result = [];
  for (let i = 0; i < 31; i++) {
    const d = addDays(start, i);
    if (
      d.getMonth() !== start.getMonth() &&
      (mode === "cycle" || result.length || i >= 7)
    )
      break;
    if (mode === "cycle" ? i % 4 < 2 : days.includes((d.getDay() + 6) % 7))
      result.push(dayKey(d));
  }
  return result;
}

export function shiftForm(date, from, to, weeklyDays) {
  const overnight = to < from;
  const end = overnight ? dayKey(addDays(new Date(date + "T12:00"), 1)) : date;
  return {
    ...emptyForm(),
    title: "Работа",
    start: date + "T" + from,
    end: end + "T" + to,
    repeat: weeklyDays ? "WEEKLY" : "NONE",
    byDay: weeklyDays?.map((i) => WEEKDAYS[i][0]) || [],
  };
}

export function onDate(items, date) {
  const next = addDays(date, 1);
  return items.filter(
    (o) => new Date(o.startsAt) < next && new Date(o.endsAt) > date,
  );
}
