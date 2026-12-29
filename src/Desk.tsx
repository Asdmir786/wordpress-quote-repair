import { useState, useEffect } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  LayoutDashboard,
  Inbox,
  Package,
  MessagesSquare,
  Activity,
  Moon,
  Sun,
  Bell,
  RefreshCw,
  Search,
  ArrowRight,
  Plus,
  X,
  SquareArrowOutUpRight,
  SlidersHorizontal,
  UserRound,
  MailWarning,
  MailCheck,
} from "lucide-react";
import { Logo } from "./shared";
import { type Brief } from "./api";
import { useEnquiries } from "./useEnquiries";
import { ModeSwitch, RouteHint, useMode } from "./ModeSwitch";
import { transition } from "./transitions";
import EnquiryDetail, {
  Thumb,
  Stage,
  stamp,
  stages,
  title,
  destination,
  events,
} from "./EnquiryDetail";

const screens = [
  "Overview",
  "Enquiries",
  "Sales",
  "Studio",
  "Activity",
  "Account",
] as const;
type Screen = (typeof screens)[number];
const icons = [
  LayoutDashboard,
  Inbox,
  Package,
  MessagesSquare,
  Activity,
  UserRound,
];
const restored = () => new URLSearchParams(location.search);
const view = () =>
  screens.find((s) => s === restored().get("view")) || "Overview";
const matches = (b: Brief, v: Screen) =>
  v === "Sales" || v === "Studio" ? destination(b) === v : true;
export default function Desk() {
  const [mode, setMode] = useMode();
  const { items, error, alert, setAlert, load, change, saving, updated, busy } =
    useEnquiries();
  const [compact, setCompact] = useState(
    () => matchMedia("(max-width:960px)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(max-width:960px)");
    const sync = () => setCompact(query.matches);
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  const [screen, go] = useState<Screen>(view);
  const [active, select] = useState(() => restored().get("ref"));
  const [query, search] = useState("");
  const [filter, refine] = useState("");
  const [dark, theme] = useState(
    () => sessionStorage.getItem("ff-dark") === "yes",
  );
  const [name, rename] = useState(
    () => sessionStorage.getItem("ff-staff") || "Hira Malik",
  );
  const [saved, setSaved] = useState(false);
  const current = items.find((b) => b.reference === active);
  const misrouted = items.find(
    (b) => b.mode === "before" && b.submitted && destination(b) !== "Sales",
  );
  const overviewStages = ["All", ...stages];
  const fresh = items.filter((b) => b.stage === "New");
  function navigate(next: Screen, ref?: string, stage = "") {
    const params = new URLSearchParams();
    if (next !== "Overview") params.set("view", next);
    if (ref) params.set("ref", ref);
    window.history.pushState(
      null,
      "",
      "/desk/" + (params.size ? "?" + params : ""),
    );
    go(next);
    select(ref || null);
    refine(stage);
    search("");
    setSaved(false);
    if (!active || !ref) window.scrollTo({ top: 0, behavior: "instant" });
  }
  useEffect(() => {
    const pop = () => {
      go(view());
      select(restored().get("ref"));
      refine("");
      search("");
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  const overview = screen === "Overview";
  const listing =
    screen === "Sales" || screen === "Studio" || screen === "Enquiries";
  const filtered = items.filter(
    (b) =>
      matches(b, screen) &&
      (!filter || b.stage === filter) &&
      [b.company, b.name, b.reference, b.product, b.email, b.artwork, b.notes]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const open = (b: Brief) =>
    navigate(listing ? screen : "Enquiries", b.reference);
  const initials = name
    .split(" ")
    .map((v) => v[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const nav = (s: Screen) => {
    const Icon = icons[screens.indexOf(s)];
    const count = items.filter((b) => matches(b, s)).length;
    return (
      <button
        key={s}
        aria-current={
          (active && screen === "Overview" ? "Enquiries" : screen) === s
            ? "page"
            : undefined
        }
        onClick={() => navigate(s)}
      >
        <Icon size={18} />
        <span>
          {s}
          {(s === "Studio" || s === "Sales") && " (" + count + ")"}
        </span>
        {s === "Enquiries" && <b>{items.length}</b>}
      </button>
    );
  };
  const activity = items
    .flatMap((item) =>
      events(item)
        .reverse()
        .map((event) => ({ item, event })),
    )
    .sort((a, b) => b.event.date.localeCompare(a.event.date));
  const feed = (max?: number) => (
    <div className="feed">
      {activity.slice(0, max).map(({ item, event }, i) => (
        <button key={i} onClick={() => open(item)}>
          <event.icon size={17} />
          <span>
            <strong>{event.text}</strong>
            {title(item)}
            <small>
              {stamp(event.date)} · {item.reference}
            </small>
          </span>
        </button>
      ))}
    </div>
  );
  const queue = (rows: Brief[]) => (
    <div className="queue">
      <div className="queue-head">
        <span>Customer</span>
        <span>Request</span>
        <span>Inbox</span>
        <span>Stage</span>
        <span>Received</span>
      </div>
      {rows.map((b) => (
        <button key={b.id} data-mode={b.mode} onClick={() => open(b)}>
          <span className="customer">
            <Thumb b={b} />
            <span>
              <strong>{title(b)}</strong>
              <small>{b.reference}</small>
            </span>
          </span>
          <span className="job">
            {b.product || "General enquiry"}
            <small
              className={b.mode === "before" ? "routing-error" : undefined}
            >
              {b.mode === "before"
                ? "Missing specifications"
                : b.quantity
                  ? b.quantity.toLocaleString() + " units"
                  : "Contact form"}
            </small>
          </span>
          <span className="mailbox">
            {destination(b)}
            {b.mode && (
              <small>{b.mode === "before" ? "Wrong inbox" : "Delivered"}</small>
            )}
          </span>
          <Stage b={b} />
          <span className="arrival">{stamp(b.date)}</span>
          <ChevronRight size={16} />
        </button>
      ))}
    </div>
  );
  const empty = (
    <div className="work-empty">
      <Inbox size={30} />
      <h3>
        {filter || query ? "No matching enquiries" : "No enquiries here yet."}
      </h3>
      {filter || query ? (
        <button
          onClick={() => {
            search("");
            refine("");
          }}
        >
          Clear filters
        </button>
      ) : (
        <p>
          Send a quote or a message from the website in this browser. It will
          appear here automatically.
        </p>
      )}
    </div>
  );
  return (
    <div className={"office" + (dark ? " night" : "")}>
      <aside className="work-side">
        <Logo />
        <small>Staff workspace</small>
        {!compact && (
          <nav className="work-nav" aria-label="Workspace">
            {nav("Overview")}
            {nav("Enquiries")}
            {nav("Activity")}
            <small>Inboxes</small>
            {nav("Sales")}
            {nav("Studio")}
          </nav>
        )}
        <div className="side-end">
          {nav("Account")}
          <a href="/" target="_blank" rel="noopener">
            <SquareArrowOutUpRight size={17} />
            View website
          </a>
        </div>
      </aside>
      <main>
        <div className="work-top">
          <span>
            Enquiry desk <ChevronRight size={15} />{" "}
            <b>{active ? "Enquiry details" : screen}</b>
          </span>
          <div className="mobile-logo">
            <Logo />
          </div>
          <div className="tools">
            <button
              title="Refresh inboxes"
              aria-label="Refresh"
              disabled={busy || saving}
              onClick={load}
            >
              <RefreshCw size={17} />
            </button>
            <button
              aria-label={dark ? "Use light theme" : "Use dark theme"}
              className="theme-switch"
              onClick={(event) =>
                transition(
                  "theme",
                  () => {
                    sessionStorage.setItem("ff-dark", !dark ? "yes" : "no");
                    theme(!dark);
                  },
                  event.currentTarget,
                )
              }
            >
              {dark ? <Sun size={19} /> : <Moon size={18} />}
            </button>
            <button
              aria-label={"View " + fresh.length + " new enquiries"}
              onClick={() => navigate("Enquiries", undefined, "New")}
            >
              <Bell size={19} />
              {fresh.length > 0 && <b>{fresh.length}</b>}
            </button>
            <button
              className="account"
              aria-label="Account settings"
              onClick={() => navigate("Account")}
            >
              <span>{initials}</span>
              <strong>{name}</strong>
            </button>
          </div>
        </div>
        {compact && (
          <div className="mobile-nav">{screens.slice(0, 5).map(nav)}</div>
        )}
        <div className="work-content">
          {error && (
            <div role="alert">
              {error} <button onClick={load}>Retry</button>
            </div>
          )}
          {!updated ? (
            <h1>{error ? "Inbox unavailable" : "Opening desk…"}</h1>
          ) : active ? (
            current ? (
              <EnquiryDetail
                key={current.intake ? "quote-" + current.intake : current.id}
                item={current}
                paired={
                  current.intake
                    ? items.find(
                        (other) =>
                          other.intake === current.intake &&
                          other.mode !== current.mode,
                      )
                    : undefined
                }
                inspect={(ref) => navigate("Enquiries", ref)}
                refresh={load}
                saving={saving}
                change={change}
                back={() => navigate("Enquiries")}
              />
            ) : (
              <div className="work-empty">
                <h1>Enquiry unavailable</h1>
                <button onClick={() => navigate("Enquiries")}>
                  All enquiries
                </button>
              </div>
            )
          ) : screen === "Account" ? (
            <>
              <h1>Account settings</h1>
              <form
                className="work-panel profile"
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = String(
                    new FormData(e.currentTarget).get("name"),
                  ).trim();
                  if (value) {
                    rename(value);
                    sessionStorage.setItem("ff-staff", value);
                    setSaved(true);
                  }
                }}
              >
                <label>
                  Display name
                  <input
                    name="name"
                    defaultValue={name}
                    required
                    maxLength={38}
                    onChange={() => setSaved(false)}
                  />
                </label>
                <p>Applies to this tab until you close it.</p>
                <button className="primary">Save changes</button>
                {saved && <span role="status">Saved</span>}
              </form>
            </>
          ) : (
            <>
              <div className="work-heading desk-heading">
                <div>
                  <h1>
                    {overview
                      ? "Enquiry overview"
                      : listing
                        ? screen === "Enquiries"
                          ? "All enquiries"
                          : screen + " inbox"
                        : "Activity log"}
                  </h1>
                  <div className="sync">
                    <i />
                    {error
                      ? "Paused"
                      : "Last synced " +
                        updated.toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                  </div>
                </div>
                <div className="create-request">
                  {screen === "Enquiries" && misrouted && (
                    <button
                      className="inspect-route"
                      onClick={() => open(misrouted)}
                    >
                      <MailWarning size={17} /> Inspect misrouted quote
                    </button>
                  )}
                  <a
                    className="primary"
                    href={
                      screen === "Studio" ? "/contact/" : "/quote/?mode=" + mode
                    }
                    target="_blank"
                    rel="noopener"
                  >
                    <Plus size={18} />
                    {screen === "Studio" ? "New message" : "New quote"}
                  </a>
                </div>
              </div>
              {overview && (
                <section
                  className="dispatch-console"
                  data-mode={mode}
                  aria-label="Next quote"
                >
                  <div className="dispatch-setting">
                    <h2>Quote routing</h2>
                    <ModeSwitch value={mode} onChange={setMode} />
                  </div>
                  <div key={mode} className="dispatch-result">
                    {mode === "before" ? (
                      <MailWarning size={24} />
                    ) : (
                      <MailCheck size={24} />
                    )}
                    <div>
                      <strong>
                        Quote form <ArrowRight size={14} />{" "}
                        {mode === "before" ? "Studio" : "Sales"} inbox
                      </strong>
                      <RouteHint mode={mode} />
                    </div>
                  </div>
                </section>
              )}
              {listing && (
                <div className="work-filters">
                  <label>
                    <Search size={17} />
                    <input
                      aria-label="Search enquiries"
                      type="search"
                      value={query}
                      placeholder="Search customers, references or products"
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <label>
                    <SlidersHorizontal size={16} />
                    <select
                      aria-label="Filter by stage"
                      value={filter}
                      onChange={(e) => refine(e.target.value)}
                    >
                      <option value="">All stages</option>
                      {stages.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
              {screen === "Activity" ? (
                <section className="work-panel">
                  {items.length ? feed() : empty}
                </section>
              ) : (
                <section className="work-panel">
                  <div className="panel-title">
                    <h2>
                      {overview
                        ? "Recent enquiries"
                        : filtered.length +
                          " " +
                          (filtered.length === 1 ? "request" : "requests")}
                    </h2>
                    {overview && (
                      <button
                        onClick={() => navigate("Enquiries", undefined, filter)}
                      >
                        View all <ArrowRight size={16} />
                      </button>
                    )}
                  </div>
                  {overview && (
                    <div className="queue-scope">
                      <div role="group" aria-label="Filter recent enquiries">
                        {overviewStages.map((stage, i) => (
                          <button
                            key={stage}
                            aria-pressed={filter === (i ? stage : "")}
                            onClick={() => refine(i ? stage : "")}
                          >
                            {stage}
                            <b>
                              {i
                                ? items.filter((b) => b.stage === stage).length
                                : items.length}
                            </b>
                          </button>
                        ))}
                      </div>
                      {misrouted && (
                        <button
                          className="inspect-route"
                          onClick={() => open(misrouted)}
                        >
                          <MailWarning size={16} /> Inspect misrouted quote{" "}
                          <ArrowRight size={14} />
                        </button>
                      )}
                    </div>
                  )}
                  {filtered.length
                    ? queue(overview ? filtered.slice(0, 6) : filtered)
                    : empty}
                </section>
              )}
              {overview && items.length > 0 && (
                <section className="work-panel">
                  <div className="panel-title">
                    <h2>Latest activity</h2>
                    <button onClick={() => navigate("Activity")}>
                      Full log <ArrowRight size={16} />
                    </button>
                  </div>
                  {feed(4)}
                </section>
              )}
            </>
          )}
          <div className="work-bottom">
            <span>Local inboxes · No external delivery</span>
            <a href="/contact/" target="_blank" rel="noopener">
              Contact form <ArrowUpRight size={14} />
            </a>
            <a href="/" target="_blank" rel="noopener">
              Website <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
        {alert && (
          <div className="toast" role="status">
            {alert}
            <button aria-label="Dismiss" onClick={() => setAlert("")}>
              <X size={16} />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
