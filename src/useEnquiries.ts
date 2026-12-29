import { useState, useEffect, useRef, useCallback } from "react";
import { request, type Brief } from "./api";

export function useEnquiries() {
  const [items, setItems] = useState<Brief[]>([]);
  const [error, setError] = useState("");
  const [alert, setAlert] = useState("");
  const [updated, setUpdated] = useState<Date>();
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const known = useRef<Set<string> | null>(null);
  const version = useRef(0);
  const locked = useRef(false);
  const load = useCallback(async () => {
    if (locked.current) return;
    const current = ++version.current;
    setBusy(true);
    try {
      const rows = await request<Brief[]>();
      if (current !== version.current) return;
      if (known.current) {
        const added = rows.filter((b) => !known.current!.has(b.reference));
        if (added.length)
          setAlert(
            added.length === 1
              ? (added[0].mode === "before"
                  ? "Quote went to Studio instead of Sales"
                  : added[0].kind === "Quote"
                    ? "Sales received a new quote request"
                    : "Studio received a new message") +
                  " · " +
                  added[0].reference
              : added.length + " new enquiries",
          );
      }
      known.current = new Set(rows.map((b) => b.reference));
      setItems(rows);
      setError("");
      setUpdated(new Date());
    } catch {
      if (current === version.current)
        setError(
          "The inbox could not refresh. Check your connection and retry.",
        );
    } finally {
      if (current === version.current) setBusy(false);
    }
  }, []);
  useEffect(() => {
    const channel =
      "BroadcastChannel" in window
        ? new BroadcastChannel("foldform-enquiries")
        : undefined;
    const refresh = () => {
      if (!document.hidden) void load();
    };
    void load();
    const interval = setInterval(refresh, 15000);
    channel?.addEventListener("message", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      version.current++;
      clearInterval(interval);
      channel?.close();
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [load]);
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => setAlert(""), 6500);
    return () => clearTimeout(timer);
  }, [alert]);
  async function change(
    item: Brief,
    body: { stage: string } | { note: string },
  ) {
    if (locked.current) return false;
    locked.current = true;
    version.current++;
    setBusy(false);
    setSaving(true);
    try {
      const result = await request<Pick<Brief, "stage" | "history">>(
        body,
        "/" + item.id,
      );
      setItems((all) =>
        all.map((b) => (b.id === item.id ? { ...b, ...result } : b)),
      );
      setAlert("stage" in body ? "Stage updated" : "Internal note saved");
      return true;
    } catch (e) {
      setAlert(e instanceof Error ? e.message : "Could not save changes.");
      return false;
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }
  return { items, updated, busy, saving, error, alert, setAlert, load, change };
}
