import { useState } from "react";
import { CircleCheck, TriangleAlert } from "lucide-react";
import type { Mode } from "./api";
import { transition } from "./transitions";

export function useMode() {
  const [value, setValue] = useState<Mode>(() =>
    (new URLSearchParams(location.search).get("mode") ??
      sessionStorage.getItem("ff-mode")) === "before"
      ? "before"
      : "after",
  );
  function change(next: Mode) {
    setValue(next);
    sessionStorage.setItem("ff-mode", next);
    const url = new URL(location.href);
    if (url.searchParams.has("mode")) {
      url.searchParams.set("mode", next);
      history.replaceState(history.state, "", url);
    }
  }
  return [value, change] as const;
}

export function ModeSwitch({
  value,
  onChange,
  disabled = false,
  label = "Quote routing",
}: {
  value: Mode;
  onChange: (next: Mode) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="mode-switch"
      data-mode={value}
    >
      {(["before", "after"] as const).map((m) => (
        <button
          key={m}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (value !== m) transition(m, () => onChange(m));
          }}
          aria-pressed={m === value}
          className={"mode-" + m}
        >
          {m === "before" ? (
            <TriangleAlert size={15} />
          ) : (
            <CircleCheck size={15} />
          )}
          {m === "before" ? "Before" : "After"}
        </button>
      ))}
    </div>
  );
}

export function RouteHint({ mode }: { mode: Mode }) {
  return (
    <div className="route-hint" data-mode={mode} role="status">
      {mode === "before" ? (
        <TriangleAlert size={16} />
      ) : (
        <CircleCheck size={16} />
      )}
      <span>
        {mode === "before"
          ? "The next quote goes to Studio without the quantity or dimensions. Sales gets nothing."
          : "The next quote goes to Sales with all the packaging details."}
      </span>
    </div>
  );
}
