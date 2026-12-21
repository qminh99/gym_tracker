function lift(name, count, reps, max, options = {}) {
  return { name, count, reps, max, rest: 60, ...options };
}
const long = { rest: 90 };
const pair = "DB curl";
const plans = [
  {
    title: "Thân trên",
    cardio: true,
    items: [
      lift("Lat pulldown", 3, 10, 12, long),
      lift("Seated cable row", 3, 10, 12, long),
      lift("Machine chest press", 2, 10, 12),
      lift("DB shoulder press", 2, 10, 12),
      lift("Face pull", 2, 15),
      lift("Triceps pushdown", 2, 12, 15, { pair }),
      lift("Pallof press", 2, 10, null, { side: true }),
    ],
  },
  {
    title: "Mông và đùi sau",
    items: [
      lift("Hip thrust", 4, 8, 12, long),
      lift("Romanian deadlift (tạ đơn)", 3, 10, null, long),
      lift("Cable kickback", 2, 12, 15, { side: true }),
      lift("Hip abduction machine", 2, 15, 20),
      lift("Leg curl", 2, 12),
      lift("Plank", 3, 30, 45, { unit: "giây", body: true }),
    ],
  },
  {
    title: "Lưng, vai và mông",
    cardio: true,
    items: [
      lift("Assisted pull-up", 3, 6, 10, { ...long, assist: true }),
      lift("1-arm DB row", 3, 10, 12, { ...long, side: true }),
      lift("Cable pull-through", 3, 12, 15),
      lift("Lateral raise", 3, 12, 15),
      lift("Incline push-up", 2, 1, null, { body: true, effort: true }),
      lift("Reverse crunch", 2, 12, null, { body: true }),
    ],
  },
].map((p, id) => ({
  ...p,
  id,
  letter: "ABC"[id],
  weekday: ["Thứ hai", "Thứ tư", "Thứ sáu"][id],
}));
export const defaults = { version: 2, plans, history: [], active: null };
export function migrate(saved) {
  if (!saved) return defaults;
  if (saved.version === 2) return saved;
  return { ...saved, version: 2, previousPlans: saved.plans, plans };
}
export const dateKey = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const dateOf = (day) => new Date(day + "T12:00");
export const formatted = (day) => dateOf(day).toLocaleDateString("vi-VN");
export const key = (name) => name.trim().replace(/\s+/g, " ").toLowerCase();
export const label = (x) => (x.pair ? x.name + " + " + x.pair : x.name);
export const goal = (x) =>
  x.effort
    ? "Gần hết sức"
    : x.reps +
      (x.max && x.max !== x.reps ? "–" + x.max : "") +
      (x.side ? "/bên" : " " + (x.unit || "rep"));
export const showSet = (x, s) =>
  (x.body ? "" : s.kg + " kg" + (x.assist ? " hỗ trợ" : "") + " × ") +
  (s.reps == null ? "—" : s.reps +
    (x.side ? "/bên" : x.unit ? " " + x.unit : x.body ? " rep" : "")) +
  (s.note ? " (" + s.note + ")" : "");
export function separate(plan) {
  return plan.items.flatMap((x) =>
    x.pair
      ? [
          { ...x, pair: null },
          {
            ...x,
            name: x.pair,
            pair: null,
            sets: x.sets?.map((s) => s.second),
          },
        ]
      : [x],
  );
}
export function past(history, name, day) {
  return history
    .filter((s) => s.day <= day)
    .flatMap((s) =>
      separate(s)
        .filter((x) => key(x.name) === key(name))
        .map((x) => ({ ...x, day: s.day })),
    );
}
export function exercise(item, history, day) {
  const prev = (name) => past(history, name, day)[0]?.sets || [];
  const first = prev(item.name),
    second = item.pair ? prev(item.pair) : [];
  const values = (s) => ({
    kg: Number(s?.kg || 0),
    reps: Number(s?.reps ?? (item.effort ? 0 : item.reps)),
  });
  return {
    ...item,
    sets: Array.from({ length: item.count }, (_, i) => ({
      ...values(first[i]),
      second: item.pair ? values(second[i]) : undefined,
      done: false,
    })),
  };
}
export const total = (plan) =>
  plan.items.reduce((n, x) => n + (x.sets?.length ?? Number(x.count)), 0);
export const recorded = (plan) => ({
  ...plan,
  items: plan.items
    .map((x) => ({ ...x, sets: x.sets.filter((s) => s.done) }))
    .filter((x) => x.sets.length),
});
