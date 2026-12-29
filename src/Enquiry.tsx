import { useState, type FormEvent } from "react";
import { Check, ArrowRight, ArrowLeft, TriangleAlert } from "lucide-react";
import { colours, finishes, products } from "./catalogue";
import { Link, Photo } from "./shared";
import { request, type Receipt } from "./api";
import Box from "./Box";
import { ModeSwitch, RouteHint, useMode } from "./ModeSwitch";

const initial =
  products.find(
    (p) => p.slug === new URLSearchParams(location.search).get("box"),
  ) || products[0];
const labels = ["Length", "Width", "Height"];
export default function Enquiry({ quote }: { quote: boolean }) {
  const [mode, setMode] = useMode();
  const [product, setProduct] = useState(initial),
    [size, setSize] = useState(initial.size.map(String)),
    [quantity, setQuantity] = useState("500");
  const [colour, setColour] = useState(initial.colour),
    [finish, setFinish] = useState(
      new URLSearchParams(location.search).get("finish") === "gold"
        ? "Gold foil"
        : "Matte",
    ),
    [artwork, setArtwork] = useState("");
  const [contact, setContact] = useState(!quote),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [receipt, setReceipt] = useState<Receipt>();
  const [details, setDetails] = useState({
    name: "",
    company: "",
    email: "",
    notes: "",
  });
  const changeStep = (next: boolean) => {
    setContact(next);
    setError("");
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() =>
      document.querySelector<HTMLElement>(".brief h1")?.focus(),
    );
  };
  const [length, width, height] = size.map(Number);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!contact) {
      changeStep(true);
      return;
    }
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const spec = quote
        ? {
            mode,
            product: product.name,
            colour,
            finish,
            artwork,
            length,
            width,
            height,
            quantity: Number(quantity),
          }
        : {};
      const result = await request<Receipt>({
        kind: quote ? "Quote" : "General",
        ...details,
        ...spec,
      });
      setReceipt(result);
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setPending(false);
    }
  }
  if (receipt)
    return (
      <section className="receipt">
        {receipt.mode === "before" ? (
          <TriangleAlert size={44} />
        ) : (
          <Check size={44} />
        )}
        <span className="kicker">{receipt.reference}</span>
        <h1>
          {receipt.mode === "before"
            ? "Quote sent to the wrong inbox."
            : quote
              ? "Quote request received."
              : "Message received."}
        </h1>
        {receipt.mode === "before" && (
          <p>
            Studio received an incomplete message. Sales never saw the quote.
            Open the receipt to compare it with your form.
          </p>
        )}
        <p>
          Saved to the{" "}
          {receipt.to === "sales@foldform.test" ? "sales" : "studio"} inbox at{" "}
          {receipt.to}. No external email was sent.
        </p>
        <Link href={"/desk/?ref=" + receipt.reference}>
          View received enquiry
        </Link>
        <a href="/">Back to Foldform</a>
      </section>
    );
  return (
    <div className={"brief " + (contact ? "second" : "")}>
      {quote ? (
        <aside className="preview">
          <Box
            product={product.name}
            size={size.map((v, i) =>
              Math.min(650, Math.max(15, Number(v) || product.size[i])),
            )}
            colour={colour}
            finish={finish}
          />
          <div className="caption">
            <strong>{product.name}</strong>
            <span>{size.join(" × ")} mm</span>
          </div>
        </aside>
      ) : (
        <aside className="studio">
          <Photo name="finish" alt="Orange paper with gold foil" eager />
        </aside>
      )}
      <form onSubmit={submit}>
        {quote && (
          <div className="quote-routing">
            <ModeSwitch value={mode} onChange={setMode} disabled={pending} />
            <RouteHint mode={mode} />
          </div>
        )}
        <span className="kicker">
          {quote
            ? "Request a quote  /  " + (contact ? "02" : "01") + " of 02"
            : "Contact the studio"}
        </span>
        <h1 tabIndex={-1}>
          {!quote
            ? "Get in touch."
            : contact
              ? "Your details."
              : "Build your box."}
        </h1>
        {!contact ? (
          <>
            <label>
              Packaging
              <select
                value={product.slug}
                onChange={(e) => {
                  const p = products.find((x) => x.slug === e.target.value)!;
                  setProduct(p);
                  setSize(p.size.map(String));
                  setColour(p.colour);
                }}
              >
                {products.map((p) => (
                  <option value={p.slug} key={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>Internal dimensions (mm)</legend>
              <div className="measure">
                {labels.map((label, i) => (
                  <label key={label}>
                    {label}
                    <input
                      type="number"
                      required
                      min={[30, 25, 15][i]}
                      max={[650, 500, 400][i]}
                      value={size[i]}
                      onChange={(e) =>
                        setSize(
                          size.map((v, j) => (i === j ? e.target.value : v)),
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Colour · {colour}</legend>
              <div className="swatches">
                {Object.entries(colours).map(([c, hex]) => (
                  <button
                    type="button"
                    key={c}
                    title={c}
                    aria-label={c}
                    aria-pressed={colour === c}
                    style={{ background: hex }}
                    onClick={() => setColour(c)}
                  >
                    {colour === c && (
                      <Check
                        color={c === "Ivory" ? "#361125" : "white"}
                        size={17}
                      />
                    )}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="two">
              <label>
                Finish
                <select
                  value={finish}
                  onChange={(e) => setFinish(e.target.value)}
                >
                  {finishes.map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label>
                Quantity
                <input
                  type="number"
                  min={100}
                  max={100000}
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </label>
            </div>
            <label>
              Artwork reference (optional)
              <input
                placeholder="File name or design reference"
                maxLength={150}
                value={artwork}
                onChange={(e) => setArtwork(e.target.value)}
              />
            </label>
          </>
        ) : (
          <>
            {quote ? (
              <div className="recap">
                <p>
                  {quantity} × {product.name} · {colour} · {finish}
                  <br />
                  {size.join(" × ")} mm
                  {artwork && (
                    <>
                      <br />
                      {artwork}
                    </>
                  )}
                </p>
                <button
                  className="line"
                  type="button"
                  onClick={() => changeStep(false)}
                >
                  <ArrowLeft size={16} />
                  Edit box
                </button>
              </div>
            ) : (
              <p>
                Questions about materials, prototypes or an existing request?
                Write to the studio. For pricing,{" "}
                <a href="/quote/">configure a box</a>.
              </p>
            )}
            {(["name", "email", "company"] as const).map((k, i) => (
              <label key={k}>
                {["Your name", "Email address", "Company (optional)"][i]}
                <input
                  name={k}
                  type={i === 1 ? "email" : "text"}
                  autoComplete={i === 2 ? "organization" : k}
                  maxLength={[80, 254, 100][i]}
                  required={i !== 2}
                  value={details[k]}
                  onChange={(e) =>
                    setDetails({ ...details, [k]: e.target.value })
                  }
                />
              </label>
            ))}
            <label>
              {quote ? "Project notes (optional)" : "Message"}
              <textarea
                required={!quote}
                rows={3}
                maxLength={1000}
                value={details.notes}
                onChange={(e) =>
                  setDetails({ ...details, notes: e.target.value })
                }
              />
            </label>
            <small>
              Use test details. This portfolio stores requests locally and sends
              no external email.
            </small>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button disabled={pending} className="pill" type="submit">
          {pending
            ? "Saving…"
            : !contact
              ? "Continue"
              : quote
                ? "Request quote"
                : "Send message"}
          <ArrowRight size={18} />
        </button>
      </form>
    </div>
  );
}
