import React, { useState, useRef, useEffect } from "react";
import { Minus, Plus } from "lucide-react";

function Wheel({ spec, value, change }) {
  const { label, min = 0, max, step = 1 } = spec;
  const ref = useRef(null);
  const index = (value - min) / step;
  const end = (max - min) / step;
  const at = (i) => i * step + min;
  const move = (i) => {
    ref.current.scrollTop = Math.max(0, Math.min(end, i)) * 44;
  };
  useEffect(() => {
    move(index);
  }, []);
  const ticks = React.useMemo(() => {
    const rows = [];
    for (let i = 0; i <= end; i++) {
      rows.push(
        <div
          key={i}
          aria-hidden="true"
          style={{ top: (i + 2) * 44 }}
          onClick={() => move(i)}
        >
          {spec.decimal ? at(i).toFixed(1) : at(i)}
        </div>,
      );
    }
    return rows;
  }, [spec]);
  return (
    <div className="column">
      <span>{label}</span>
      <div
        ref={ref}
        className="wheel"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={at(0)}
        aria-valuemax={at(end)}
        aria-valuenow={value}
        onKeyDown={(e) => {
          const moves = {
            ArrowUp: index + 1,
            ArrowDown: index - 1,
            PageUp: index + 10,
            PageDown: index - 10,
            Home: 0,
            End: end,
          };
          if (e.key in moves) {
            e.preventDefault();
            move(moves[e.key]);
          }
        }}
        onScroll={(e) => {
          const i = Math.max(
            0,
            Math.min(end, Math.round(e.currentTarget.scrollTop / 44)),
          );
          if (i !== index) {
            change(at(i));
            navigator.vibrate?.(6);
          }
        }}
      >
        <div style={{ height: (end + 5) * 44, position: "relative" }}>
          {ticks}
        </div>
      </div>
      <div className="adjust">
        <button
          type="button"
          aria-label={"Giảm " + label}
          disabled={index === 0}
          onClick={() => move(index - 1)}
        >
          <Minus />
        </button>
        <button
          type="button"
          aria-label={"Tăng " + label}
          disabled={index === end}
          onClick={() => move(index + 1)}
        >
          <Plus />
        </button>
      </div>
    </div>
  );
}
export function Picker({ fields, save }) {
  const [values, set] = useState(fields.map((f) => f.value));
  const result = fields[0]?.weight ? [values[0] + values[1], values[2]] : values;
  return (
    <>
      {fields[0]?.weight && (
        <div className="summary">
          {result[0].toLocaleString("vi-VN")} kg × {result[1]}{" "}
          {fields[2].label.toLowerCase()}
        </div>
      )}
      <div className="wheels">
        {fields.map((f, i) => (
          <Wheel
            key={i}
            spec={f}
            value={values[i]}
            change={(v) => set((old) => old.map((n, j) => (i === j ? v : n)))}
          />
        ))}
      </div>
      <button
        type="button"
        className="primary w-full mt-4"
        onClick={() => save(result)}
      >
        Xong
      </button>
    </>
  );
}
export function setFields(x, s) {
  const kg = Math.round(Number(s.kg || 0) * 2) / 2;
  return [
    ...(x.body
      ? []
      : [
          {
            weight: true,
            label: x.assist ? "Kg hỗ trợ" : "Kg",
            max: Math.max(500, Math.floor(kg)),
            value: Math.floor(kg),
          },
          {
            decimal: true,
            label: "Thập phân",
            step: 0.5,
            max: 0.5,
            value: kg % 1,
          },
        ]),
    {
      label: x.side ? "Rep/bên" : x.unit || "Rep",
      min: 1,
      max: Math.max(999, +s.reps),
      value: +s.reps || 1,
    },
  ];
}
