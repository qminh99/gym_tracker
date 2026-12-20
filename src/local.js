import { defaults, migrate } from "./data";
export const storage = "replog-v1";
export function readLocal() {
  try {
    return migrate(JSON.parse(localStorage.getItem(storage)));
  } catch {
    return { ...defaults, readFailed: true };
  }
}

export function importLocal(account, local) {
  // The workout start time is also the session id. Never replace a matching cloud record.
  const ids = new Set(account.history.map((s) => s.time));
  const history = [
    ...account.history,
    ...local.history.filter(
      (s) => !ids.has(s.time) && s.time !== account.active?.time,
    ),
  ];
  const empty =
    !account.history.length &&
    !account.active &&
    JSON.stringify(account.plans) === JSON.stringify(defaults.plans);
  return {
    ...account,
    history: history.sort(
      (a, b) => b.day.localeCompare(a.day) || b.time - a.time,
    ),
    plans: empty ? local.plans : account.plans,
    active:
      account.active || (ids.has(local.active?.time) ? null : local.active),
  };
}
