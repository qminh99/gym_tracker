import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Dumbbell,
  History,
  ChartNoAxesColumn,
  Settings,
  UserRound,
  CalendarDays,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Pencil,
  Plus,
  X,
  Check,
  Trash2,
  Minus,
  NotebookPen,
  Target,
} from "lucide-react";
import {
  label,
  goal,
  showSet,
  separate,
  dateKey,
  dateOf,
  formatted,
  key,
  past,
  exercise,
  total,
  recorded,
} from "./data";
import { Picker, setFields } from "./Picker";
import { Activity, Overview } from "./Activity";
import "./style.css";

const tabs = [
  ["Tập luyện", Dumbbell],
  ["Lịch sử", History],
  ["Tiến độ", ChartNoAxesColumn],
];
import { Accounts } from "./Accounts";
function Sheet({ title, close, children }) {
  const ref = useRef();
  React.useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="p-5">
        <div className="row mb-4">
          <h2>{title}</h2>
          <button className="icon" aria-label="Đóng" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Avatar({ letter, mini = false }) {
  if (!letter)
    return mini ? null : (
      <span className="avatar">
        <History />
      </span>
    );
  return (
    <span className={mini ? "day-mark" : "avatar"} data-plan={letter}>
      <img
        src={import.meta.env.BASE_URL + "avatars/" + letter + ".png"}
        alt={mini ? "" : "Buổi " + letter}
      />
    </span>
  );
}
function Week({ day, history, select }) {
  const monday = dateOf(day);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    return dateKey(d);
  });
  const count = history.filter((s) => days.includes(s.day)).length;
  return (
    <section className="week panel">
      <div className="goal">
        <Target />
        <strong>
          {days.includes(dateKey()) ? "Tuần này" : "Tuần đã chọn"}
        </strong>
        <span>
          <b>{count}</b> / 3 buổi
        </span>
        <div className="bars">
          {[1, 2, 3].map((i) => (
            <i key={i} className={count >= i ? "filled" : ""} />
          ))}
        </div>
      </div>
      <div className="days">
        {days.map((d, i) => {
          const done = history.some((s) => s.day === d);
          return (
            <button
              key={d}
              disabled={d > dateKey()}
              aria-label={formatted(d) + (done ? " đã tập" : "")}
              aria-pressed={d === day}
              onClick={() => select(d)}
            >
              {i === 6 ? "CN" : "T" + (i + 2)}
              <b>{+d.slice(-2)}</b>
              {done ? (
                <Check size={12} />
              ) : (
                <em>
                  <Avatar mini letter={["A", "", "B", "", "C", "", ""][i]} />
                </em>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
function Logs({ list, open }) {
  return (
    <div className="panel">
      {list.length ? (
        list.map((s) => (
          <button className="entry" key={s.time} onClick={() => open(s)}>
            <Avatar letter={s.letter} />
            <span>
              <strong>{s.title}</strong>
              <small>
                {s.items.length} bài tập · {total(s)} set
              </small>
            </span>
            <small className="ml-auto">{formatted(s.day)}</small>
            <ChevronRight />
          </button>
        ))
      ) : (
        <div className="empty">
          <NotebookPen />
          <span>
            <strong>Chưa có buổi tập nào</strong>
            <small>
              Buổi tập đầu tiên sẽ xuất hiện ở đây sau khi bạn hoàn thành.
            </small>
          </span>
        </div>
      )}
    </div>
  );
}
function Results({ session }) {
  return (
    <>
      {separate(session).map((x, i) => (
        <div className="result" key={i}>
          <strong>{x.name}</strong>
          <small>{x.sets.map((s) => showSet(x, s)).join(" · ")}</small>
        </div>
      ))}
      {session.walk && <div className="result">Đi bộ dốc 5–8% · 10 phút</div>}
    </>
  );
}
function Progress({ history }) {
  const names = [
    ...new Map(
      history.flatMap((s) => separate(s).map((x) => [key(x.name), x.name])),
    ).values(),
  ];
  const [name, set] = useState(names[0]);
  if (!names.length)
    return (
      <div className="panel empty">
        <ChartNoAxesColumn />
        Hoàn thành một buổi tập để xem tiến độ từng bài.
      </div>
    );
  const rows = past(history, name, "9999");
  const metric = rows[0];
  const unit = metric.body ? metric.unit || "rep" : "kg";
  const max = (x) =>
    (metric.assist ? Math.min : Math.max)(
      ...x.sets.map((s) => (metric.body ? +s.reps : +s.kg)),
    );
  const best = (metric.assist ? Math.min : Math.max)(...rows.map(max));
  const limit = Math.max(...rows.map(max));
  return (
    <div className="panel p-5">
      <select
        aria-label="Bài tập"
        value={name}
        onChange={(e) => set(e.target.value)}
      >
        {names.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      <h2 className="mt-6">
        {metric.assist
          ? "Hỗ trợ thấp nhất"
          : metric.body
            ? "Tốt nhất"
            : "Mức tạ cao nhất"}{" "}
        · {best} {unit}
      </h2>
      {rows.map((x, i) => (
        <div className="result" key={i}>
          <div className="row">
            <b>{formatted(x.day)}</b>
            <strong>
              {max(x)} {unit}
            </strong>
          </div>
          <div className="scale">
            <i style={{ width: (max(x) / (limit || 1)) * 100 + "%" }} />
          </div>
          <small>
            {x.sets.length} set ·{" "}
            {x.sets.map((s) => showSet(x, s)).join("  ·  ")}
          </small>
        </div>
      ))}
    </div>
  );
}
function Editor({ plan, save, back, library, show }) {
  const [draft, set] = useState(plan);
  const patch = (o) => set({ ...draft, ...o });
  const update = (i, o) =>
    patch({ items: draft.items.map((x, j) => (i === j ? { ...x, ...o } : x)) });
  const allNames = separate(draft).map((x) => key(x.name));
  const valid =
    draft.title.trim() &&
    draft.items.length &&
    draft.items.every((x) => key(x.name)) &&
    new Set(allNames).size === allNames.length;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save({
          ...draft,
          title: draft.title.trim(),
          items: draft.items.map((x) => ({ ...x, name: x.name.trim() })),
        });
      }}
    >
      <div className="row mb-5 sticky">
        <button type="button" onClick={back}>
          <ChevronLeft />
          Quay lại
        </button>
        <button className="primary" disabled={!valid}>
          Lưu mẫu
        </button>
      </div>
      <h1>Chỉnh mẫu tập</h1>
      <label>
        Tên buổi tập
        <input
          required
          maxLength="32"
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <div className="edit mt-6">
        <b>Bài tập</b>
        <b>Set</b>
        <b>Mục tiêu</b>
      </div>
      <datalist id="names">
        {library.map((n) => (
          <option key={n}>{n}</option>
        ))}
      </datalist>
      {draft.items.map((x, i) => (
        <div className="edit" key={i}>
          <input
            aria-label={"Tên bài " + (i + 1)}
            list="names"
            required
            value={x.name}
            onChange={(e) => update(i, { name: e.target.value })}
          />
          <button
            type="button"
            className="value"
            onClick={() =>
              show({
                title: "Số set",
                fields: [
                  {
                    label: x.pair ? "Vòng" : "Set",
                    min: 1,
                    max: 30,
                    value: +x.count,
                  },
                ],
                save: ([count]) => update(i, { count }),
              })
            }
          >
            {x.count}
          </button>
          <button
            type="button"
            className="value"
            disabled={x.effort}
            onClick={() =>
              show({
                title: "Mục tiêu",
                fields: [
                  { label: x.unit || "Rep", min: 1, max: 999, value: +x.reps },
                  { label: "Đến", min: 1, max: 999, value: +(x.max || x.reps) },
                ],
                save: ([a, b]) =>
                  update(i, { reps: Math.min(a, b), max: Math.max(a, b) }),
              })
            }
          >
            {goal(x)}
          </button>
          <button
            type="button"
            aria-label={"Bỏ " + x.name}
            onClick={() =>
              patch({ items: draft.items.filter((_, j) => i !== j) })
            }
          >
            <Trash2 />
          </button>
          {x.pair && (
            <small className="col-span-full">Superset với {x.pair}</small>
          )}
        </div>
      ))}
      {!valid && (
        <p role="alert">
          Nhập tên mẫu và ít nhất một bài. Tên các bài cần khác nhau.
        </p>
      )}
      <button
        type="button"
        className="link"
        onClick={() => {
          patch({ items: [...draft.items, { name: "", count: 3, reps: 10 }] });
          requestAnimationFrame(() =>
            document.querySelector(".edit:last-of-type input")?.focus(),
          );
        }}
      >
        <Plus />
        Thêm bài tập
      </button>
    </form>
  );
}
function Workout({ active, history, change, show, account, openAccount }) {
  const update = (i, sets) =>
    change({
      ...active,
      items: active.items.map((x, j) => (i === j ? { ...x, sets } : x)),
    });
  const done = total(recorded(active));
  return (
    <>
      <div className="row sticky">
        <button onClick={() => show("exit")}>
          <ChevronLeft />
          Tạm dừng
        </button>
        {account && (
          <button
            className="icon"
            aria-label="Tài khoản"
            title={account}
            onClick={openAccount}
          >
            <UserRound />
          </button>
        )}
        <button className="primary" onClick={() => show("finish")}>
          Hoàn thành
        </button>
      </div>
      <h1>{active.title}</h1>
      <div className="row">
        <small>
          {formatted(active.day)} · {done}/{total(active)} set
        </small>
        <button className="link" onClick={() => show("add")}>
          <Plus />
          Thêm bài tập
        </button>
      </div>
      <div className="scale">
        <i style={{ width: (done / (total(active) || 1)) * 100 + "%" }} />
      </div>
      {active.items.map((x, i) => {
        const names = x.pair ? [x.name, x.pair] : [x.name];
        const prev = names.map((n) => past(history, n, active.day)[0]);
        return (
          <section className="exercise" key={x.name}>
            <div className="row">
              <h2>{label(x)}</h2>
              <button
                aria-label={"Bỏ " + x.name}
                className="icon"
                onClick={() => show({ remove: i })}
              >
                <Trash2 />
              </button>
            </div>
            <small className="target">
              {x.pair ? "Superset · " : ""}
              {goal(x)} · Nghỉ {x.rest || 60} giây
              {x.pair ? " sau cả hai bài" : ""}
            </small>
            {prev.map(
              (p, k) =>
                p && (
                  <small key={k}>
                    {x.pair ? names[k] + " · " : ""}Lần trước {formatted(p.day)}{" "}
                    · {p.sets.length} set
                    {p.sets.length > x.sets.length
                      ? " · " +
                        p.sets
                          .slice(x.sets.length)
                          .map((s) => showSet(p, s))
                          .join(", ")
                      : ""}
                  </small>
                ),
            )}
            <div className="set captions">
              <span>{x.pair ? "Vòng" : "Set"}</span>
              <span>Lần trước</span>
              <span>
                {x.body
                  ? x.unit || "Rep"
                  : x.assist
                    ? "Kg hỗ trợ × rep"
                    : "Kg × rep"}
              </span>
              <span>Xong</span>
            </div>
            {x.sets.map((s, j) => {
              const patch = (o) =>
                update(
                  i,
                  x.sets.map((v, k) => (k === j ? { ...v, ...o } : v)),
                );
              const pick = (v, k) =>
                show({
                  title:
                    names[k] + " · " + (x.pair ? "Vòng " : "Set ") + (j + 1),
                  fields: setFields(x, v),
                  save: (values) => {
                    const next = {
                      edited: true,
                      kg: x.body ? 0 : values[0],
                      reps: values.at(-1),
                    };
                    update(
                      i,
                      x.sets.map((row, index) => {
                        if (index === j)
                          return { ...row, ...(k ? { second: next } : next) };
                        const part = k ? row.second : row;
                        if (
                          index < j ||
                          row.done ||
                          x.body ||
                          part.kg ||
                          part.edited
                        )
                          return row;
                        return k
                          ? { ...row, second: { ...part, kg: next.kg } }
                          : { ...row, kg: next.kg };
                      }),
                    );
                  },
                });
              return (
                <div className={"set logset " + (s.done ? "done" : "")} key={j}>
                  <b>{j + 1}</b>
                  <div>
                    {prev.map((p, k) => (
                      <span key={k}>
                        {p?.sets[j] ? showSet(p, p.sets[j]) : "—"}
                      </span>
                    ))}
                  </div>
                  <div>
                    {(x.pair ? [s, s.second] : [s]).map((v, k) => (
                      <button
                        key={k}
                        aria-label={names[k] + " set " + (j + 1)}
                        onClick={() => pick(v, k)}
                      >
                        {v.reps
                          ? (x.body ? "" : +v.kg + " × ") + v.reps
                          : "Chọn rep"}
                      </button>
                    ))}
                  </div>
                  <button
                    className="tick"
                    aria-label={"Xong set " + (j + 1)}
                    aria-pressed={s.done}
                    disabled={!+s.reps}
                    onClick={() => {
                      navigator.vibrate?.(10);
                      patch({ done: !s.done, kg: +s.kg });
                    }}
                  >
                    <Check />
                  </button>
                </div>
              );
            })}
            <div className="row mt-2">
              <button
                className="link"
                onClick={() =>
                  update(i, [...x.sets, { ...x.sets.at(-1), done: false }])
                }
              >
                <Plus />
                Thêm {x.pair ? "vòng" : "set"}
              </button>
              <button
                disabled={x.sets.length === 1 || x.sets.at(-1).done}
                onClick={() => update(i, x.sets.slice(0, -1))}
              >
                <Minus />
                Bớt {x.pair ? "vòng" : "set"}
              </button>
            </div>
          </section>
        );
      })}
      {active.cardio && (
        <button
          className="entry cardio"
          aria-pressed={!!active.walk}
          onClick={() => change({ ...active, walk: !active.walk })}
        >
          <span>
            Đi bộ dốc 5–8%<small>10 phút · Tùy chọn</small>
          </span>
          <span className="tick ml-auto">
            <Check />
          </span>
        </button>
      )}
      <button className="primary w-full mt-4" onClick={() => show("add")}>
        <Plus />
        Thêm bài tập
      </button>
      <button className="danger w-full" onClick={() => show("cancel")}>
        Huỷ buổi tập
      </button>
    </>
  );
}
function App({ data, patch, error, account, openAccount }) {
  const { plans, active, history } = data;
  const [page, go] = useState(active && !active.pausedAt ? 3 : 0),
    [day, select] = useState(dateKey()),
    [modal, show] = useState(null),
    [query, search] = useState("");
  const close = () => show(null);
  useEffect(() => {
    if (page === 3 && !active) {
      go(0);
      show(null);
    }
  }, [active, page]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    let today = dateKey();
    const timer = setInterval(() => {
      if (today !== dateKey()) {
        select((d) => (d === today ? dateKey() : d));
        today = dateKey();
      }
    }, 30000);
    return () => clearInterval(timer);
  }, []);
  const library = [
    ...new Map(
      [...(data.previousPlans || []), ...history, ...plans].flatMap((p) =>
        separate(p).map((x) => [key(x.name), x.name]),
      ),
    ).values(),
  ];
  const available = library.filter(
    (n) =>
      !separate(active || { items: [] }).some((x) => key(x.name) === key(n)),
  );
  const start = (p) => {
    patch({
      active: {
        ...p,
        day,
        time: Date.now(),
        startedAt: Date.now(),
        items: p.items.map((x) => exercise(x, history, day)),
      },
    });
    go(3);
    close();
  };
  const add = (name) => {
    const item = plans
      .flatMap(separate)
      .find((x) => key(x.name) === key(name)) || { name, count: 3, reps: 10 };
    patch({
      active: {
        ...active,
        items: [...active.items, exercise(item, history, active.day)],
      },
    });
    close();
    requestAnimationFrame(() =>
      document
        .querySelector(".exercise:last-of-type")
        ?.scrollIntoView({ block: "start" }),
    );
  };
  const finish = () => {
    patch({
      active: null,
      history: [
        {
          ...recorded(active),
          seconds: Math.max(
            0,
            Math.round((Date.now() - (active.startedAt || active.time)) / 1000),
          ),
        },
        ...history,
      ].sort((a, b) => b.day.localeCompare(a.day) || b.time - a.time),
    });
    close();
    go(1);
  };
  const sheet = (title, body) => (
    <Sheet title={title} close={close}>
      {body}
    </Sheet>
  );
  if (page === 3 && !active) return null;
  const today = day === dateKey();
  const calendar = (
    <Activity history={history} open={(s) => show({ log: s })} />
  );
  return (
    <>
      {error && (
        <p role="alert">
          Không lưu được trên thiết bị. Hãy kiểm tra dung lượng trước khi đóng
          ứng dụng.
        </p>
      )}
      {page < 3 && (
        <header>
          <div className="wrap row">
            <div className="brand">
              <img src={import.meta.env.BASE_URL + "logo.svg"} alt="" />
              RepLog
            </div>
            <nav>
              {tabs.map(([name, Icon], i) => (
                <button
                  key={name}
                  aria-current={page === i ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {name}
                </button>
              ))}
            </nav>
            <div className="flex items-center">
              <button
                className="link account-button"
                aria-label="Tài khoản"
                onClick={openAccount}
              >
                <UserRound />
                <span>{account || "Đăng nhập"}</span>
              </button>
              <button
                aria-label="Cài đặt"
                className="icon"
                onClick={() => show("settings")}
              >
                <Settings />
              </button>
            </div>
          </div>
        </header>
      )}
      <main className={"wrap " + (page >= 3 ? "narrow" : "")}>
        {page === 0 && (
          <>
            <div className="row heading">
              <h1>{today ? "Hôm nay" : formatted(day)}</h1>
              <button className="date" onClick={() => show("date")}>
                <CalendarDays />
                {
                  [
                    "Chủ nhật",
                    "Thứ hai",
                    "Thứ ba",
                    "Thứ tư",
                    "Thứ năm",
                    "Thứ sáu",
                    "Thứ bảy",
                  ][dateOf(day).getDay()]
                }
                , {+day.slice(-2)} tháng {+day.slice(5, 7)}
              </button>
            </div>
            <Week day={day} select={select} history={history} />
            <div className="homegrid">
              <section>
                {active ? (
                  <>
                    <h2 className="mt-8 mb-3">Đang tập</h2>
                    <button
                      className="panel entry w-full"
                      onClick={() => {
                        if (active.pausedAt)
                          patch({
                            active: {
                              ...active,
                              startedAt:
                                (active.startedAt || active.time) +
                                Date.now() -
                                active.pausedAt,
                              pausedAt: null,
                            },
                          });
                        go(3);
                      }}
                    >
                      <Avatar letter={active.letter} />
                      <span>
                        <strong>{active.title}</strong>
                        <small>
                          {formatted(active.day)} · {total(recorded(active))}/
                          {total(active)} set
                        </small>
                      </span>
                      <b className="ml-auto link">Tiếp tục</b>
                      <ArrowRight />
                    </button>
                  </>
                ) : (
                  <>
                    <div className="row section">
                      <h2>Chọn buổi tập</h2>
                      <button className="link" onClick={() => show("edit")}>
                        <Pencil />
                        Chỉnh sửa
                      </button>
                    </div>
                    <div className="plans">
                      {plans.map((p) => (
                        <button
                          key={p.id}
                          className="plan"
                          onClick={() => show({ plan: p })}
                        >
                          <Avatar letter={p.letter} />
                          <span>
                            <strong>{p.title}</strong>
                            <small>
                              {p.weekday} · {total(p)} set · 55–65 phút
                            </small>
                          </span>
                          <ChevronRight className="ml-auto" />
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </section>
              <aside>{calendar}</aside>
            </div>
            <div className="row section">
              <h2>Buổi tập gần đây</h2>
              <button className="link" onClick={() => go(1)}>
                Xem tất cả
                <ChevronRight />
              </button>
            </div>
            <Logs list={history.slice(0, 3)} open={(s) => show({ log: s })} />
          </>
        )}
        {page === 1 && (
          <>
            <h1 className="mb-6">Lịch sử tập</h1>
            {calendar}
            <div className="mt-5" />
            <Logs list={history} open={(s) => show({ log: s })} />
          </>
        )}
        {page === 2 && (
          <>
            <Overview history={history} />
            <div className="detailgrid">
              {calendar}
              <section>
                <h2 className="mb-3">Theo bài tập</h2>
                <Progress history={history} />
              </section>
            </div>
          </>
        )}
        {page === 3 && (
          <Workout
            account={account}
            openAccount={openAccount}
            active={active}
            history={history}
            change={(active) => patch({ active })}
            show={(m) => {
              search("");
              show(m);
            }}
          />
        )}
        {page >= 4 && (
          <Editor
            plan={plans[page - 4]}
            library={library}
            show={show}
            back={() => go(0)}
            save={(p) => {
              patch({ plans: plans.map((x) => (x.id === p.id ? p : x)) });
              go(0);
            }}
          />
        )}
      </main>
      {modal?.fields &&
        sheet(
          modal.title,
          <Picker
            fields={modal.fields}
            save={(v) => {
              modal.save(v);
              close();
            }}
          />,
        )}
      {modal === "settings" &&
        sheet(
          "Cài đặt",
          <>
            <button className="link" onClick={() => show("edit")}>
              <Pencil />
              Chỉnh sửa mẫu tập
            </button>
            <button
              className="link"
              onClick={() => {
                close();
                openAccount();
              }}
            >
              <UserRound />
              Tài khoản
            </button>
            <p>
              {account
                ? "Nhật ký đồng bộ theo tài khoản."
                : "Bạn đang dùng chế độ khách. Nhật ký chỉ lưu trong trình duyệt này."}
            </p>
            <h3>Cài RepLog</h3>
            <p>
              Trên iPhone, mở trong Safari, chọn Chia sẻ rồi Thêm vào Màn hình
              chính. Trên Android, chọn Cài đặt ứng dụng trong menu Chrome.
            </p>
          </>,
        )}
      {modal === "date" &&
        sheet(
          "Chọn ngày tập",
          <>
            <input
              type="date"
              aria-label="Ngày tập"
              max={dateKey()}
              value={day}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid)
                  select(e.target.value);
              }}
            />
            <div className="row mt-5">
              <button
                onClick={() => {
                  select(dateKey());
                  close();
                }}
              >
                Hôm nay
              </button>
              <button className="primary" onClick={close}>
                Xong
              </button>
            </div>
          </>,
        )}
      {modal === "edit" &&
        sheet(
          "Chỉnh sửa mẫu tập",
          plans.map((p) => (
            <button
              key={p.id}
              className="entry"
              onClick={() => {
                go(4 + p.id);
                close();
              }}
            >
              <Avatar letter={p.letter} />
              {p.title}
              <ChevronRight className="ml-auto" />
            </button>
          )),
        )}
      {modal?.plan &&
        sheet(
          modal.plan.title,
          <>
            <p>
              {formatted(day)} · {total(modal.plan)} set · 55–65 phút
            </p>
            <small>Khởi động 5 phút · Tập tạ 42–48 phút</small>
            {modal.plan.items.map((x) => (
              <div key={x.name} className="result">
                <div className="row">
                  <b>{label(x)}</b>
                  <small>
                    {x.count}
                    {x.pair ? " vòng" : ""} × {goal(x)}
                  </small>
                </div>
                <small>
                  {x.pair ? "Superset · Tập liền hai bài rồi nghỉ " : "Nghỉ "}
                  {x.rest || 60} giây
                </small>
              </div>
            ))}
            {modal.plan.cardio ? (
              <div className="result">Đi bộ dốc 5–8% · 10 phút (tùy chọn)</div>
            ) : (
              <small>Không cardio sau buổi này.</small>
            )}
            <button
              className="primary w-full mt-5"
              onClick={() => start(modal.plan)}
            >
              Bắt đầu tập
              <ArrowRight />
            </button>
          </>,
        )}
      {modal === "exit" &&
        sheet(
          "Tạm dừng buổi tập?",
          <>
            <p>
              Bạn có thể tiếp tục từ màn hình Tập luyện. Các set vừa nhập sẽ
              được giữ lại.
            </p>
            <button
              className="primary w-full"
              onClick={() => {
                patch({ active: { ...active, pausedAt: Date.now() } });
                go(0);
                close();
              }}
            >
              Tạm dừng
            </button>
            <button className="danger w-full" onClick={() => show("cancel")}>
              Huỷ buổi tập
            </button>
          </>,
        )}
      {modal === "cancel" &&
        sheet(
          "Huỷ buổi tập?",
          <>
            <p>Các set trong buổi này sẽ bị xoá.</p>
            <button
              className="danger w-full"
              onClick={() => {
                patch({ active: null });
                go(0);
                close();
              }}
            >
              Xoá và kết thúc
            </button>
          </>,
        )}
      {modal?.remove != null &&
        active?.items[modal.remove] &&
        sheet(
          "Bỏ " + active.items[modal.remove].name + "?",
          <>
            <p>Chỉ bỏ bài và các set của bài này trong buổi hiện tại.</p>
            <button
              className="danger w-full"
              onClick={() => {
                patch({
                  active: {
                    ...active,
                    items: active.items.filter((_, i) => i !== modal.remove),
                  },
                });
                close();
              }}
            >
              Bỏ bài
            </button>
          </>,
        )}
      {modal === "finish" &&
        sheet(
          "Hoàn thành buổi tập?",
          <>
            <p>
              Chỉ lưu {total(recorded(active))}/{total(active)} set đã đánh dấu
              xong.
            </p>
            <Results session={recorded(active)} />
            {total(recorded(active)) || active.walk ? (
              <button className="primary w-full mt-5" onClick={finish}>
                Lưu buổi tập
              </button>
            ) : (
              <button className="primary w-full" onClick={close}>
                Quay lại đánh dấu set
              </button>
            )}
          </>,
        )}
      {modal === "add" &&
        sheet(
          "Thêm bài tập",
          <>
            <input
              autoFocus
              placeholder="Tìm hoặc nhập tên bài mới"
              aria-label="Tên bài"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {key(query) &&
              !library.some((n) => key(n) === key(query)) &&
              !separate(active).some((x) => key(x.name) === key(query)) && (
                <button className="link" onClick={() => add(query.trim())}>
                  <Plus />
                  Thêm {query}
                </button>
              )}
            {separate(active).some((x) => key(x.name) === key(query)) && (
              <p>Bài này đã có trong buổi tập.</p>
            )}
            {available
              .filter((n) => key(n).includes(key(query)))
              .map((n) => (
                <button className="entry" key={n} onClick={() => add(n)}>
                  {n}
                  <Plus className="ml-auto" />
                </button>
              ))}
          </>,
        )}
      {modal?.log &&
        sheet(
          modal.log.title,
          <>
            <p>
              {formatted(modal.log.day)} · {total(modal.log)} set
            </p>
            <Results session={modal.log} />
            <button
              className="danger mt-5"
              onClick={() => show({ del: modal.log })}
            >
              Xoá buổi tập
            </button>
          </>,
        )}
      {modal?.del &&
        sheet(
          "Xoá buổi tập này?",
          <button
            className="danger"
            onClick={() => {
              patch({
                history: history.filter((s) => s.time !== modal.del.time),
              });
              close();
            }}
          >
            Xác nhận xoá
          </button>,
        )}
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <Accounts App={App} Sheet={Sheet} />,
);
