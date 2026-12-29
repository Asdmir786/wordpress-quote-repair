import { flushSync } from "react-dom";
import type { Mode } from "./api";

let active: ViewTransition | undefined;

// Capture the old receipt before React changes the selected record.
export function transition(
  kind: Mode | "theme",
  update: () => void,
  trigger?: HTMLElement,
) {
  active?.skipTransition();
  if (
    !document.startViewTransition ||
    document.hidden ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update();
    return;
  }
  const root = document.documentElement;
  if (trigger) {
    const rect = trigger.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    root.style.setProperty("--theme-origin", x + "px " + y + "px");
    root.style.setProperty("--theme-radius", Math.ceil(radius) + "px");
  }
  delete root.dataset.shift;
  const effect = document.startViewTransition(() => {
    if (effect === active) root.dataset.shift = kind;
    flushSync(update);
  });
  active = effect;
  // A second click can legitimately interrupt the first capture.
  void effect.ready.catch(() => {});
  void effect.finished.finally(() => {
    if (active !== effect) return;
    active = undefined;
    delete root.dataset.shift;
    root.style.removeProperty("--theme-origin");
    root.style.removeProperty("--theme-radius");
  });
}
