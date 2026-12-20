import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { dateKey, dateOf, formatted, separate, total } from "./data";

const metrics = [
  ["sessions", "Buổi tập", "#b75532"],
  ["volume", "Khối lượng", "#865689", "kg"],
  ["reps", "Rep", "#3d6895"],
  ["sets", "Set", "#46775b"],
  ["peak", "Tạ nặng nhất", "#b84655", "kg"],
  ["seconds", "Thời gian", "#91621f", "phút"],
];
function shift(day, n) {
  const d = dateOf(day);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}
function series(history, end, length) {
  const stats = {
    sessions: 0,
    volume: 0,
    reps: 0,
    sets: 0,
    peak: 0,
    seconds: 0,
  };
  const byDay = new Map();
  for (const s of history) {
    if (!byDay.has(s.day)) byDay.set(s.day, []);
    byDay.get(s.day).push(s);
  }
  return Array.from({ length }, (_, i) => {
    const day = shift(end, i + 1 - length);
    for (const s of byDay.get(day) || []) {
      stats.sessions++;
      stats.sets += total(s);
      stats.seconds =
        s.seconds == null || stats.seconds == null
          ? null
          : stats.seconds + s.seconds;
      for (const x of separate(s)) {
        if (x.unit === "giây") continue;
        for (const set of x.sets) {
          const reps = Number(set.reps) * (x.side ? 2 : 1);
          stats.reps += reps;
          if (!x.body && !x.assist) {
            stats.volume += Number(set.kg) * reps;
            stats.peak = Math.max(stats.peak, Number(set.kg));
          }
        }
      }
    }
    return { day, ...stats };
  });
}
function fmt(n) {
  return n == null
    ? "—"
    : n.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}
function value(row, id) {
  return id === "seconds" && row[id] != null
    ? Math.round(row[id] / 60)
    : row[id];
}
function delta(a, b) {
  if (a == null || b == null) return "Chưa đủ dữ liệu";
  const diff = a - b;
  if (!diff) return "Không đổi";
  return (
    (diff > 0 ? "+" : "") +
    fmt(diff) +
    (b ? " (" + Math.round((diff / b) * 100) + "%)" : "")
  );
}
function short(day) {
  return day.slice(8) + "/" + day.slice(5, 7);
}
function Chart({ current, prior, metric }) {
  const [id, title, color, unit] = metric;
  const [hover, setHover] = useState(null);
  const last = current.length - 1;
  const max = Math.max(
    1,
    ...[...current, ...prior].map((r) => value(r, id) || 0),
  );
  const divisions = max <= 4 ? Math.ceil(max) : 4;
  const step = Math.ceil(max / divisions);
  const top = step * divisions;
  const x = (i) => (i / last) * 100;
  const y = (n) => 100 - (100 * n) / top;
  const line = (rows) =>
    rows
      .map((r, i) =>
        value(r, id) == null
          ? ""
          : (i ? "L" : "M") + x(i) + "," + y(value(r, id)),
      )
      .join(" ");
  const mark = hover ?? last;
  const read = (r) => fmt(value(r[mark], id));
  const suffix = unit ? " (" + unit + ")" : "";
  const unavailable = current.at(-1)[id] == null || prior.at(-1)[id] == null;
  return (
    <div className="chart" style={{ "--series": color }}>
      <div className="row">
        <strong>
          {title}
          {suffix}
        </strong>
        <span>{short(current[mark].day)}</span>
      </div>
      <div className="keys">
        <span>
          Kỳ này <b>{read(current)}</b>
        </span>
        <span>
          Kỳ trước <b>{read(prior)}</b>
        </span>
      </div>
      <div className="plot">
        {Array.from({ length: divisions + 1 }, (_, t) => (
          <div
            key={t}
            className="gridline"
            style={{ bottom: (t * 100) / divisions + "%" }}
          >
            <span>
              {(step * t).toLocaleString("vi-VN", {
                notation: "compact",
                maximumFractionDigits: 1,
              })}
            </span>
          </div>
        ))}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path d={line(prior)} stroke="#9a9085" strokeDasharray="5 5" />
          <path d={line(current)} stroke={color} />
        </svg>
        {value(current[mark], id) != null && (
          <i
            style={{
              left: x(mark) + "%",
              top: y(value(current[mark], id)) + "%",
            }}
          />
        )}
        <input
          type="range"
          aria-label={"Xem theo ngày · " + title}
          aria-valuetext={
            formatted(current[mark].day) +
            ", " +
            read(current) +
            " so với " +
            read(prior)
          }
          min="0"
          max={last}
          value={mark}
          onChange={(e) => setHover(+e.target.value)}
          onBlur={() => setHover(null)}
        />
      </div>
      <div className="axis">
        {[0, 1, 2, 3].map((t) => (
          <span key={t}>{short(current[Math.round((last * t) / 3)].day)}</span>
        ))}
      </div>
      {unavailable && <small>Chưa ghi thời lượng của một số buổi cũ.</small>}
    </div>
  );
}
export function Overview({ history }) {
  const [days, range] = useState(90);
  const [index, pick] = useState(0);
  const today = dateKey();
  const current = series(history, today, days);
  const prior = series(history, shift(today, -days), days);
  return (
    <>
      <div className="row heading">
        <h1>Tiến độ</h1>
        <select
          className="period"
          aria-label="Khoảng thời gian"
          value={days}
          onChange={(e) => range(+e.target.value)}
        >
          {[7, 30, 90, 365].map((n) => (
            <option key={n} value={n}>
              {n} ngày qua
            </option>
          ))}
        </select>
      </div>
      <section className="overview surface">
        <Chart
          key={days + "-" + index}
          current={current}
          prior={prior}
          metric={metrics[index]}
        />
        {!current.at(-1).sessions && (
          <small>Chưa có buổi tập trong kỳ này.</small>
        )}
        <div className="metrics">
          {metrics.map(([id, name, color, unit], i) => {
            const a = value(current.at(-1), id),
              b = value(prior.at(-1), id);
            return (
              <button
                key={id}
                aria-pressed={index === i}
                onClick={() => pick(i)}
                style={{ "--series": color }}
              >
                <span>{name}</span>
                <strong>
                  {fmt(a)} {a != null && unit}
                </strong>
                <small>{delta(a, b)}</small>
              </button>
            );
          })}
        </div>
        <small>
          Số liệu lũy kế so với {days} ngày liền trước.{" "}
          {
            [
              "",
              "Khối lượng bằng kg × rep, bỏ qua tạ hỗ trợ.",
              "Tính cả hai bên, không tính bài đo bằng giây.",
              "Mỗi vòng superset tính là một set.",
              "Không tính tạ hỗ trợ.",
              "Thời gian từ lúc bắt đầu đến khi lưu, trừ lúc tạm dừng.",
            ][index]
          }
        </small>
      </section>
    </>
  );
}
export function Activity({ history, open }) {
  const [offset, setOffset] = useState(0);
  const [chosen, choose] = useState("");
  const now = new Date();
  const months = Array.from(
    { length: 3 },
    (_, i) =>
      new Date(now.getFullYear(), now.getMonth() + offset - 2 + i, 1, 12),
  );
  const dates = new Set(history.map((s) => s.day));
  function move(n) {
    setOffset(offset + n);
    choose("");
  }
  return (
    <section className="activity surface">
      <div className="row">
        <h2>Ngày tập</h2>
        <div className="paging">
          <button aria-label="Ba tháng trước" onClick={() => move(-3)}>
            <ChevronLeft />
          </button>
          <span>{months[2].getFullYear()}</span>
          <button
            aria-label="Ba tháng sau"
            disabled={!offset}
            onClick={() => move(3)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="months">
        {months.map((d) => {
          const count = new Date(
            d.getFullYear(),
            d.getMonth() + 1,
            0,
          ).getDate();
          const start = (d.getDay() + 6) % 7;
          return (
            <div key={dateKey(d)}>
              <strong>
                Tháng {d.getMonth() + 1}
                {d.getFullYear() !== months[2].getFullYear()
                  ? " / " + String(d.getFullYear()).slice(-2)
                  : ""}
              </strong>
              <div className="dots">
                {Array.from({ length: count }, (_, i) => {
                  const day = shift(dateKey(d), i);
                  const pos = i === 0 ? { gridColumnStart: start + 1 } : {};
                  return dates.has(day) ? (
                    <button
                      key={day}
                      style={pos}
                      title={formatted(day)}
                      aria-label={"Đã tập " + formatted(day)}
                      aria-pressed={chosen === day}
                      onClick={() => choose(chosen === day ? "" : day)}
                    />
                  ) : (
                    <span
                      key={day}
                      style={pos}
                      title={formatted(day)}
                      className={day > dateKey() ? "future" : ""}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {chosen ? (
        history
          .filter((s) => s.day === chosen)
          .map((s) => (
            <button className="daylog" key={s.time} onClick={() => open(s)}>
              {short(chosen)} · {s.title}
              <ChevronRight />
            </button>
          ))
      ) : (
        <small>Chấm sáng là ngày đã tập</small>
      )}
    </section>
  );
}
