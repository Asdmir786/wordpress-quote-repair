import { useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  ArrowRight,
  MessageSquare,
  Package,
  Inbox,
  NotebookPen,
  History,
} from "lucide-react";
import { type Brief } from "./api";
import { products } from "./catalogue";
import { type useEnquiries } from "./useEnquiries";
import { Comparison, type ComparisonProps } from "./Comparison";
export const stages = ["New", "In review", "Closed"];
export const stamp = (date: string) =>
  new Date(date.replace(" ", "T") + "Z").toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
export const destination = (b: Brief) =>
  b.to === "sales@foldform.test" ? "Sales" : "Studio";
export const title = (b: Brief) => b.company || b.name;
export function Thumb({ b }: { b: Brief }) {
  const product = products.find((p) => p.name === b.product);
  return product ? (
    <img className="thumb" alt="" src={"/assets/" + product.img + "-sm.webp"} />
  ) : (
    <span className="thumb">
      <MessageSquare size={18} />
    </span>
  );
}
export function Stage({ b }: { b: Brief }) {
  return (
    <span className={"stage-label st" + stages.indexOf(b.stage)}>
      {b.stage}
    </span>
  );
}
export function events(b: Brief) {
  return [
    {
      text:
        b.mode && b.firstMode !== b.mode
          ? "Saved quote replayed"
          : b.kind === "Quote"
            ? "Quote submitted"
            : "Message submitted",
      date: b.date,
      icon: b.product ? Package : MessageSquare,
    },
    {
      text:
        "Received in " +
        destination(b) +
        (b.mode === "before" ? " · Wrong inbox" : ""),
      date: b.date,
      icon: Inbox,
    },
    ...b.history.map((entry) => ({
      text: entry.note ? "Internal note" : entry.from + " → " + entry.stage,
      date: entry.date,
      icon: entry.note ? NotebookPen : History,
      note: entry.note,
    })),
  ];
}
type Props = ComparisonProps & {
  back: () => void;
  change: ReturnType<typeof useEnquiries>["change"];
  saving: boolean;
};
export default function EnquiryDetail({
  item: b,
  paired,
  inspect,
  refresh,
  back,
  change,
  saving,
}: Props) {
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const note = drafts[b.id] ?? "";
  const write = (value: string) =>
    setDrafts((prev) => ({ ...prev, [b.id]: value }));
  const [copied, copy] = useState("");
  return (
    <section className="brief-view">
      <button className="return-list" onClick={back}>
        <ArrowLeft size={16} />
        All enquiries
      </button>
      <div className="work-heading">
        <div>
          <div className="ref">{b.reference}</div>
          <h1>{title(b)}</h1>
        </div>
        <label>
          Stage
          <select
            disabled={saving}
            value={b.stage}
            onChange={(e) => change(b, { stage: e.target.value })}
          >
            {stages.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      {b.submitted && (
        <Comparison
          item={b}
          paired={paired}
          inspect={inspect}
          refresh={refresh}
        />
      )}
      <div className="work-grid">
        <div className="work-panel">
          <div className="work-heading">
            <Thumb b={b} />
            <h2>{b.product || "General enquiry"}</h2>
            <Stage b={b} />
          </div>
          <div className="route">
            {b.kind === "Quote" ? "Quote form" : "Contact form"}{" "}
            <ArrowRight size={15} /> <Inbox size={16} /> {destination(b)} inbox
          </div>
          <dl>
            {[
              ["Received", stamp(b.date)],
              ["To", b.to],
              ["Contact", b.name],
              ["Email", b.email],
              ["Company", b.company],
              ...(b.product
                ? [
                    [
                      "Dimensions",
                      b.length
                        ? [b.length, b.width, b.height].join(" × ") + " mm"
                        : undefined,
                    ],
                    ["Colour", b.colour],
                    ["Finish", b.finish],
                    ["Quantity", b.quantity],
                    ["Artwork", b.artwork],
                  ]
                : []),
              ["Message", b.notes],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  {v ||
                    (b.mode === "before" &&
                    ["Dimensions", "Finish", "Quantity", "Artwork"].includes(
                      String(k),
                    )
                      ? "Missing"
                      : "—")}
                  {k === "Email" && (
                    <button
                      className="copy-email"
                      aria-label="Copy email"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(b.email);
                          copy("Copied");
                        } catch {
                          copy("Select the email to copy");
                        }
                      }}
                    >
                      {copied === "Copied" ? (
                        <Check size={15} />
                      ) : (
                        <Copy size={15} />
                      )}
                      {copied}
                    </button>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="work-panel history">
          <h2>Activity</h2>
          <ol>
            {events(b)
              .reverse()
              .map((ev, i) => (
                <li key={i}>
                  <ev.icon size={17} />
                  <div>
                    {ev.text}
                    {"note" in ev && ev.note && <p>{ev.note}</p>}
                    <small>{stamp(ev.date)}</small>
                  </div>
                </li>
              ))}
          </ol>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (await change(b, { note })) write("");
            }}
          >
            <label>
              Internal note
              <textarea
                required
                rows={3}
                placeholder="Add a follow-up or production detail…"
                value={note}
                onChange={(e) => write(e.target.value)}
                maxLength={500}
              />
            </label>
            <button className="primary" disabled={saving || !note.trim()}>
              Save note
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
