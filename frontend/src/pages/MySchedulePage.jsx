import { useState, useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Repeat2,
  X,
  Trash2,
  Check,
} from "lucide-react";
import { request, errorText } from "../api";
import { dayKey, addDays, fmtTime, startOfWeek, fmtDayTitle } from "../time";
import { buildPayload, formFromEntry, WEEKDAYS } from "../entryForm";
import { shiftForm, shiftDates, onDate } from "../shifts";
import EntryForm from "../components/EntryForm";

const endpoint = "/api/schedule/entries";
const weekdays = [0, 1, 2, 3, 4];
const toggle = (list, key) =>
  list.includes(key) ? list.filter((x) => x !== key) : [...list, key];

function Modal({ close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <button className="close secondary" aria-label="Закрыть" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}

export default function MySchedulePage() {
  const today = dayKey(new Date());
  const [month, setMonth] = useState(today.slice(0, 7));
  const first = new Date(month + "-01T00:00");
  const next = new Date(first.getFullYear(), first.getMonth() + 1, 1);
  const [items, setItems] = useState(null);
  const [revision, refresh] = useState(0);
  const [types, setTypes] = useState([]);
  const [groups, setGroups] = useState([]);
  const [editor, setEditor] = useState(null);
  const [mode, setMode] = useState("dates");
  const [anchor, setAnchor] = useState(today);
  const [picked, setPicked] = useState([]);
  const [days, setDays] = useState(weekdays);
  const [from, setFrom] = useState("09:00");
  const [to, setTo] = useState("18:00");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadError, setLoadError] = useState("");
  const weekly = mode === "weekly";
  const dates =
    mode === "dates" ? [...picked].sort() : shiftDates(anchor, mode, days);

  useEffect(() => {
    let active = true;
    setItems(null);
    setLoadError("");
    const params = new URLSearchParams({
      from: first.toISOString(),
      to: next.toISOString(),
    });
    request(endpoint + "?" + params)
      .then((data) => active && setItems(data))
      .catch((e) => active && setLoadError(errorText(e)));
    return () => {
      active = false;
    };
  }, [month, revision]);
  useEffect(() => {
    request("/api/schedule/entry-types")
      .then(setTypes)
      .catch((e) => setError(errorText(e)));
    request("/api/groups")
      .then(setGroups)
      .catch((e) => setError(errorText(e)));
  }, []);

  function reset(value = month) {
    setMonth(value);
    setAnchor(today.startsWith(value) ? today : value + "-01");
    setMode("dates");
    setPicked([]);
    setError("");
    setNotice("");
  }
  function choose(key) {
    setNotice("");
    setError("");
    if (mode === "dates") setPicked(toggle(picked, key));
    else setAnchor(key);
  }
  function create(date) {
    setError("");
    setEditor({
      form: { ...shiftForm(date, from || "09:00", to || "18:00"), title: "" },
    });
  }
  async function edit(id) {
    setBusy(true);
    setError("");
    try {
      setEditor({
        id,
        form: formFromEntry(await request(endpoint + "/" + id)),
      });
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  async function save(form) {
    const pending = form
      ? [form]
      : (weekly ? dates.slice(0, 1) : dates).map((d) =>
          shiftForm(d, from, to, weekly ? days : null),
        );
    setBusy(true);
    setError("");
    setNotice("");
    let done = 0;
    try {
      for (const row of pending) {
        const { payload, error } = buildPayload(row);
        if (error) throw new Error(error);
        if (
          !form &&
          items.some(
            (o) =>
              o.busy &&
              +new Date(o.startsAt) === +new Date(payload.startsAt) &&
              +new Date(o.endsAt) === +new Date(payload.endsAt),
          )
        )
          throw new Error(
            "На " + row.start.slice(0, 10) + " уже есть такая смена.",
          );
        await request(editor?.id ? endpoint + "/" + editor.id : endpoint, {
          method: editor?.id ? "PUT" : "POST",
          body: payload,
        });
        done++;
      }
      setEditor(null);
      reset(pending[0].start.slice(0, 7));
      setNotice(
        weekly && !form
          ? "Еженедельный график сохранён"
          : "Расписание обновлено",
      );
    } catch (e) {
      if (done) {
        setMode("dates");
        setPicked(dates.slice(done));
      }
      setError(
        (done
          ? "Сохранено смен: " + done + ". Остальные даты выделены. "
          : "") + errorText(e),
      );
    } finally {
      if (done) refresh((r) => r + 1);
      setBusy(false);
    }
  }
  async function remove() {
    if (
      !confirm(
        editor.form.repeat === "NONE"
          ? "Удалить запись?"
          : "Удалить всю серию?",
      )
    )
      return;
    setBusy(true);
    try {
      await request(endpoint + "/" + editor.id, { method: "DELETE" });
      setEditor(null);
      refresh((r) => r + 1);
      setError("");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  const start = startOfWeek(first);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter(
    (d, i) => i < 35 || addDays(start, 35) < next,
  );
  return (
    <>
      <div className="row between heading">
        <h2>Моё расписание</h2>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => create(dates[0] || anchor)}
        >
          <Plus />
          Событие
        </button>
      </div>
      <div className="planner">
        <section className="calendar card">
          <div className="row between month">
            <h3>
              {first
                .toLocaleString("ru", { month: "long", year: "numeric" })
                .replace(" г.", "")}
            </h3>
            <div className="row">
              <button
                disabled={busy}
                className="secondary small"
                onClick={() => reset(today.slice(0, 7))}
              >
                Сегодня
              </button>
              {[-1, 1].map((n) => (
                <button
                  key={n}
                  disabled={busy}
                  className="secondary small"
                  aria-label={n < 0 ? "Предыдущий месяц" : "Следующий месяц"}
                  onClick={() =>
                    reset(
                      dayKey(
                        new Date(first.getFullYear(), first.getMonth() + n, 1),
                      ).slice(0, 7),
                    )
                  }
                >
                  {n < 0 ? <ChevronLeft /> : <ChevronRight />}
                </button>
              ))}
            </div>
          </div>
          {loadError && (
            <div className="error">
              {loadError}{" "}
              <button onClick={() => refresh((r) => r + 1)}>Повторить</button>
            </div>
          )}
          <div className="week">
            {WEEKDAYS.map(([id, label]) => (
              <b key={id}>{label}</b>
            ))}
          </div>
          <div className="tiles">
            {cells.map((d) => {
              const key = dayKey(d);
              if (!key.startsWith(month))
                return (
                  <div key={key} className="outside">
                    {d.getDate()}
                  </div>
                );
              const selected = dates.includes(key);
              return (
                <div key={key} className={selected ? "selected" : ""}>
                  <button
                    className="date"
                    disabled={busy}
                    aria-label={fmtDayTitle(d)}
                    aria-pressed={selected}
                    onClick={() => choose(key)}
                  >
                    <span className={today === key ? "today" : ""}>
                      {d.getDate()}
                    </span>
                    {selected && <Check />}
                  </button>
                  {items &&
                    onDate(items, d).map((o) => (
                      <button
                        key={o.entryId + o.startsAt}
                        disabled={busy}
                        onClick={() => edit(o.entryId)}
                        className={"event " + (o.busy ? "" : "available")}
                        title={
                          (o.title || "Событие") +
                          " · " +
                          fmtTime(o.startsAt) +
                          " – " +
                          fmtTime(o.endsAt)
                        }
                      >
                        {new Date(o.startsAt) < d
                          ? "→ " + fmtTime(o.endsAt)
                          : fmtTime(o.startsAt) +
                            "–" +
                            (new Date(o.endsAt) > addDays(d, 1)
                              ? "↗"
                              : fmtTime(o.endsAt))}
                        <span>{o.title || "Событие"}</span>
                      </button>
                    ))}
                </div>
              );
            })}
          </div>
          <div className="legend">
            <span>Занят</span>
            <span>Свободен</span>
            <span>Выбрано</span>
            {!items && !loadError && "Загрузка…"}
          </div>
        </section>
        <fieldset disabled={busy} className="card panel">
          <div className="row between">
            <h3>Рабочие смены</h3>
            <button className="link" onClick={() => reset()}>
              Сбросить
            </button>
          </div>
          <div className="segments">
            {[
              ["dates", "Даты"],
              ["weekly", "5/2"],
              ["cycle", "2/2"],
            ].map(([id, label]) => (
              <button
                key={id}
                aria-pressed={mode === id}
                onClick={() => {
                  setMode(id);
                  setDays(weekdays);
                  setError("");
                  setNotice("");
                  setAnchor(picked.slice().sort()[0] || anchor);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="muted">
            {weekly
              ? "Выберите дни недели и дату начала в календаре. График повторяется каждую неделю."
              : mode === "cycle"
                ? "Нажмите на первый рабочий день пары. Отметим смены до конца месяца."
                : "Отметьте в календаре все дни с одинаковым временем работы."}
          </p>
          {weekly && (
            <div className="days">
              {WEEKDAYS.map(([id, label], i) => (
                <button
                  key={id}
                  aria-pressed={days.includes(i)}
                  onClick={() => setDays(toggle(days, i))}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="grid2">
            <label>
              Начало
              <input
                type="time"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label>
              Конец
              <input
                type="time"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </div>
          <div className="row presets">
            {[
              ["09", "18"],
              ["08", "20"],
              ["20", "08"],
            ].map(([a, b]) => (
              <button
                key={a}
                className="secondary small"
                onClick={() => {
                  setFrom(a + ":00");
                  setTo(b + ":00");
                }}
              >
                {a}–{b}
              </button>
            ))}
          </div>
          {from > to && <small>Окончание на следующий день</small>}
          {from === to && <small className="error">Укажите разное время</small>}
          <div className="summary">
            {weekly ? (
              <>
                <Repeat2 />{" "}
                {dates.length
                  ? "Еженедельно с " +
                    new Date(dates[0] + "T12:00").toLocaleDateString("ru", {
                      day: "numeric",
                      month: "long",
                    })
                  : "Выберите рабочие дни"}
              </>
            ) : (
              "Выбрано смен: " + dates.length
            )}
          </div>
          <button
            disabled={!items || !dates.length || !from || !to || from === to}
            onClick={() => save()}
          >
            {busy
              ? "Сохранение…"
              : weekly
                ? "Сохранить график"
                : "Добавить смены"}
          </button>
          {!editor && error && (
            <div role="alert" className="error">
              {error}
            </div>
          )}
          {notice && <div role="status">{notice}</div>}
        </fieldset>
      </div>
      {editor && (
        <Modal
          close={() => {
            if (!busy) {
              setEditor(null);
              setError("");
            }
          }}
        >
          <h3>
            {!editor.id
              ? "Новое событие"
              : editor.form.repeat === "NONE"
                ? "Изменить событие"
                : "Изменить всю серию"}
          </h3>
          <fieldset disabled={busy}>
            <EntryForm
              initial={editor.form}
              types={types}
              groups={groups}
              submitLabel="Сохранить"
              error={error}
              onSubmit={save}
              onCancel={() => {
                setEditor(null);
                setError("");
              }}
            />
            {editor.id && (
              <button className="danger" onClick={remove}>
                <Trash2 />
                Удалить
              </button>
            )}
          </fieldset>
        </Modal>
      )}
    </>
  );
}
