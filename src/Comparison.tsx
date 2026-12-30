import { useState, type CSSProperties } from "react";
import {
  Check,
  CircleCheck,
  Inbox,
  Package,
  MailX,
  TriangleAlert,
  ArrowRight,
  RotateCw,
  ChevronDown,
} from "lucide-react";
import { request, type Brief, type Receipt, type Submission } from "./api";
import { ModeSwitch } from "./ModeSwitch";
import { transition } from "./transitions";
import { colours } from "./catalogue";

export interface ComparisonProps {
  item: Brief;
  paired?: Brief;
  inspect: (ref: string) => void;
  refresh: () => Promise<void>;
}
type Field = {
  label: string;
  read: (data: Submission) => string | number | undefined;
};
const specs: Field[] = [
  { label: "Packaging", read: (d) => d.product },
  { label: "Quantity", read: (d) => d.quantity?.toLocaleString("en-US") },
  {
    label: "Dimensions",
    read: (d) =>
      d.length && d.width && d.height
        ? [d.length, d.width, d.height].join(" × ") + " mm"
        : undefined,
  },
  { label: "Colour", read: (d) => d.colour },
  { label: "Finish", read: (d) => d.finish },
  { label: "Artwork", read: (d) => d.artwork },
];
const fields: Field[] = [
  ...specs,
  { label: "Company", read: (d) => d.company },
  { label: "Contact", read: (d) => d.name },
  { label: "Email", read: (d) => d.email },
  { label: "Notes", read: (d) => d.notes },
];
function label(row: Brief) {
  return row.to === "sales@foldform.test" ? "Sales" : "Studio";
}
function differences(data: Field[], source: Submission, row: Brief) {
  return data.filter((f) => f.read(source) !== f.read(row));
}
function QuoteSpecs({
  source,
  received,
}: {
  source: Submission;
  received?: Brief;
}) {
  const record = received ?? source;
  return (
    <div className="quote-lines">
      {specs
        .filter((f) => f.read(source))
        .map((field, index) => {
          const value = field.read(record);
          const match = value === field.read(source);
          return (
            <div
              className="quote-line"
              key={field.label}
              style={{ "--index": index } as CSSProperties}
            >
              <span>{field.label}</span>
              <strong>
                {field.label === "Colour" && record.colour && (
                  <i
                    aria-hidden="true"
                    style={{ backgroundColor: colours[record.colour] }}
                  />
                )}
                {value || "Missing"}
              </strong>
              {received &&
                (match ? (
                  <Check size={16} aria-label="Matches" />
                ) : (
                  <TriangleAlert size={16} aria-label="Mismatch" />
                ))}
            </div>
          );
        })}
    </div>
  );
}
function describe(changes: Field[], row: Brief, source: Submission) {
  const missing = changes
    .filter((f) => !f.read(row))
    .map((f) => f.label.toLowerCase());
  const changed = changes
    .filter((f) => f.read(row))
    .map(
      (f) =>
        f.label +
        " changed from " +
        f.read(source) +
        " to " +
        f.read(row) +
        ".",
    );
  if (missing.length) {
    changed.unshift(
      "The old contact form left out " +
        new Intl.ListFormat("en-GB").format(missing) +
        ".",
    );
  }
  return changed.join(" ");
}
export function Comparison({
  item,
  paired,
  inspect,
  refresh,
}: ComparisonProps) {
  const [busy, pending] = useState(false);
  const [error, report] = useState("");
  if (!item.submitted || !item.mode) return null;
  const source = item.submitted;
  const before = item.mode === "before" ? item : paired;
  const after = item.mode === "after" ? item : paired;
  const next = item.mode === "before" ? "after" : "before";
  const data = fields.filter((f) => !!f.read(source));
  const changes = differences(data, source, item);
  const wrongInbox = label(item) !== "Sales";
  const failed = wrongInbox || changes.length > 0;
  const headline = wrongInbox
    ? "The quote went to Studio instead of Sales."
    : failed
      ? "Sales received an incomplete quote."
      : "Sales received the complete quote.";
  const summary = changes.length
    ? describe(changes, item, source)
    : "All " +
      data.length +
      " fields match the customer's form." +
      (!wrongInbox && item.quantity && item.product
        ? " Sales can now price " +
          item.quantity.toLocaleString("en-GB") +
          " " +
          item.product.toLowerCase() +
          " using the original specifications."
        : "");
  async function replay() {
    pending(true);
    report("");
    try {
      const result = await request<Receipt>({}, "/" + item.id + "/replay");
      await refresh();
      transition(next, () => inspect(result.reference));
    } catch {
      report(
        "Could not open the second receipt. Retry using the same submission.",
      );
    } finally {
      pending(false);
    }
  }
  function result(row: Brief) {
    const issues = differences(data, source, row).length;
    return (
      <span className="delivery-count">
        {issues
          ? issues + (issues === 1 ? " difference" : " differences")
          : "All details match"}
      </span>
    );
  }
  return (
    <section
      className="comparison work-panel"
      aria-label="Quote comparison"
      data-mode={item.mode}
    >
      <div className="proof-title">
        <div>
          <h2>Quote comparison</h2>
          <p>
            {paired
              ? "Switch versions to see what reached Sales."
              : "Run the same request through the other version to compare receipts."}
          </p>
        </div>
        {paired ? (
          <ModeSwitch
            value={item.mode}
            label="Inspect receipt"
            onChange={(m) => {
              if (m !== item.mode) inspect(paired.reference);
            }}
          />
        ) : (
          <button className="primary" onClick={replay} disabled={busy}>
            {busy ? (
              <>
                <RotateCw size={16} />
                Running…
              </>
            ) : (
              <>
                Run {next} <ArrowRight size={16} />
              </>
            )}
          </button>
        )}
      </div>
      {error && <div role="alert">{error}</div>}
      <div
        className="outcome"
        data-failed={failed}
        role="status"
        aria-atomic="true"
      >
        <div className="outcome-copy">
          {failed ? <TriangleAlert size={23} /> : <CircleCheck size={23} />}
          <div>
            <h3>{headline}</h3>
            <p>{summary}</p>
          </div>
        </div>
      </div>
      <div className="sales-comparison">
        <section aria-label="Customer submitted">
          <h3>
            <Package size={18} />
            Customer submitted
          </h3>
          <QuoteSpecs source={source} />
        </section>
        <section
          aria-label="Sales inbox"
          key={item.reference}
          className="sales-receipt"
        >
          <h3>
            <Inbox size={18} />
            Sales inbox
            <small>{wrongInbox ? "Undelivered" : item.reference}</small>
          </h3>
          {wrongInbox ? (
            <div className="missing-quote">
              <MailX size={38} strokeWidth={1.5} aria-hidden="true" />
              <strong>No quote received</strong>
              <p>
                Sales can’t price this request. Only Studio received a message,
                and it was missing the box specifications.
              </p>
            </div>
          ) : (
            <QuoteSpecs source={source} received={item} />
          )}
        </section>
      </div>
      <details className="receipt-breakdown">
        <summary>
          {paired
            ? "Compare both receipts field by field"
            : "Check the message sent to " + label(item)}{" "}
          <ChevronDown size={16} />
        </summary>
        <div className="evidence">
          <div className="proof-head">
            <span>Field</span>
            <strong>
              Customer submitted<small>Original form</small>
            </strong>
            {[before, after].map((b, i) => (
              <strong key={i} className={i ? "good" : "bad"}>
                {i ? "After" : "Before"}
                <small>
                  {b ? (
                    <>
                      {b.reference} <span>·</span> {result(b)}
                    </>
                  ) : (
                    "Awaiting replay"
                  )}
                </small>
              </strong>
            ))}
          </div>
          <div className="proof-row route-row">
            <strong>Destination</strong>
            <span>
              Sales <small>Expected</small>
            </span>
            {[before, after].map((b, i) =>
              b ? (
                <span key={i} className={label(b) === "Sales" ? "good" : "bad"}>
                  {label(b) === "Sales" ? (
                    <Check size={16} />
                  ) : (
                    <TriangleAlert size={16} />
                  )}
                  {label(b)} inbox
                  {label(b) !== "Sales" && (
                    <small>Sales received nothing</small>
                  )}
                </span>
              ) : (
                <span key={i}>—</span>
              ),
            )}
          </div>
          {data.map((f, index) => (
            <div
              key={f.label}
              className="proof-row"
              style={{ "--row": index } as CSSProperties}
            >
              <strong>{f.label}</strong>
              <span>{f.read(source)}</span>
              {[before, after].map((row, i) => {
                if (!row) return <span key={i}>—</span>;
                const value = f.read(row),
                  same = value === f.read(source);
                return (
                  <span key={i} className={same ? "match" : "bad"}>
                    {same ? (
                      <Check size={15} aria-label="Matches" />
                    ) : (
                      <TriangleAlert size={15} aria-label="Mismatch" />
                    )}
                    <span>
                      {value || "Missing"}
                      {value && !same && <small>Changed</small>}
                    </span>
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </details>
      <div className="cause">
        <strong>What changed in WordPress</strong>
        <p>
          The old form treated quotes as general enquiries. Its contact template
          left out the box specifications and used Clementine as the default
          colour. Quotes now go to Sales with the original form values. General
          enquiries still go to Studio.
        </p>
        <details>
          <summary>
            Inspect stored records <ChevronDown size={16} />
          </summary>
          <p>
            WordPress saved the form before routing. Each receipt below is the
            message captured by the server from wp_mail. No external email was
            sent.
          </p>
          <pre>
            {JSON.stringify(
              {
                submitted: source,
                ...Object.fromEntries(
                  [before, after]
                    .filter((b): b is Brief => !!b)
                    .map((b) => {
                      const {
                        submitted: _submitted,
                        submittedAt: _submittedAt,
                        firstMode: _firstMode,
                        intake: _intake,
                        history: _history,
                        mode,
                        id: _id,
                        stage: _stage,
                        date,
                        to,
                        ...message
                      } = b;
                      return [mode!, { to, date, message }];
                    }),
                ),
              },
              null,
              2,
            )}
          </pre>
        </details>
      </div>
    </section>
  );
}
