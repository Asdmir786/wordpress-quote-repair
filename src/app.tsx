import { useEffect, useState, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { ArrowUpRight, ChevronLeft } from "lucide-react";
import Opening from "./Opening";
import { RouteFold } from "./RouteFold";
import { Sola, Planning } from "./Sola";
import { Header, Footer, Link, Photo, Rows } from "./shared";
import { products, steps, finishesInfo, type Product } from "./catalogue";
const Enquiry = lazy(() => import("./Enquiry"));
const Desk = lazy(() => import("./Desk"));
const Box = lazy(() => import("./Box"));
const path = location.pathname.split("/").filter(Boolean).join("/");
const current = products.find((p) => p.slug === path);
function Home() {
  const [show, setShow] = useState(false);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShow(true);
          observer.disconnect();
        }
      },
      { rootMargin: "180px" },
    );
    observer.observe(section.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <Opening />
      <Sola />
      <section id="packaging" className="block">
        <span className="kicker">Packaging range</span>
        <h2>Find your format.</h2>
        <div className="grid">
          {products.map((pr) => (
            <a className="product" href={"/" + pr.slug + "/"} key={pr.slug}>
              <div>
                <Photo name={pr.img} alt={pr.alt} />
              </div>
              <h3>
                {pr.name}
                <ArrowUpRight />
              </h3>
              <p>{pr.use}</p>
            </a>
          ))}
        </div>
      </section>
      <section className="split process" id="process" ref={section}>
        <article>
          <span className="kicker">Our process</span>
          <h2>From sheet to shelf.</h2>
          <Rows items={steps} />
        </article>
        <div className="fold">
          {show && (
            <Suspense fallback={<p>Preparing box…</p>}>
              <Box
                product="Mailers"
                colour="Claret"
                finish="Matte"
                size={[275, 200, 85]}
                interactive
              />
            </Suspense>
          )}
        </div>
      </section>
      <Planning />
      <Footer />
    </>
  );
}
function Detail({ product: p }: { product?: Product }) {
  const material = path === "materials";
  return (
    <>
      <Header />
      <main className="split detail" id="content">
        <div>
          <Photo
            name={p?.img || "finish"}
            alt={p?.alt || "Foil against textured paper"}
            eager
          />
        </div>
        <article>
          {p ? (
            <a className="back" href="/#packaging">
              <ChevronLeft size={17} /> All packaging
            </a>
          ) : (
            <span className="kicker">
              {material ? "Paper & finish" : "About Foldform"}
            </span>
          )}
          <h1>{p?.name || (material ? "Materials." : "Made in Lahore.")}</h1>
          <p>
            {p?.description ||
              (material
                ? "Structure starts with the board. We use wrapped greyboard for rigid boxes, E-flute for mailers and folding boxboard for cartons. Then we choose how the surface feels."
                : "Foldform is a packaging studio working with brands on gifts, retail cartons and postal boxes. We start with the product in hand and work outwards, from the fit of the insert to the finish on the lid.")}
          </p>
          {p ? (
            <dl>
              {[
                ["Board", p.board],
                ["Best for", p.use],
                ["Minimum run", "100 pieces"],
                ["Sizing", "Custom internal dimensions"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          ) : material ? (
            <Rows items={finishesInfo} />
          ) : (
            <p>
              Planning a first run? Send the measurements, how you’ll pack it
              and where it needs to travel. We can help narrow down the options.
            </p>
          )}
          <Link
            href={
              p ? "/quote/?box=" + p.slug : material ? "/quote/" : "/contact/"
            }
          >
            {p
              ? "Configure your box"
              : material
                ? "Get a quote"
                : "Contact the studio"}
          </Link>
        </article>
      </main>
      <Footer />
    </>
  );
}
function App() {
  useEffect(() => {
    if (location.hash)
      requestAnimationFrame(() =>
        document
          .getElementById(location.hash.slice(1))
          ?.scrollIntoView({ behavior: "instant" }),
      );
  }, []);
  if (!path) return <Home />;
  if (path === "desk")
    return (
      <Suspense fallback={<p className="block">Opening desk…</p>}>
        <Desk />
      </Suspense>
    );
  if (current || ["materials", "about"].includes(path))
    return <Detail product={current} />;
  return (
    <>
      <Header />
      <main id="content">
        <Suspense fallback={<p className="block">Loading…</p>}>
          {path === "quote" || path === "contact" ? (
            <Enquiry quote={path === "quote"} />
          ) : (
            <div className="block">
              <h1>Page not found</h1>
              <Link href="/">Back to Foldform</Link>
            </div>
          )}
        </Suspense>
      </main>
    </>
  );
}
createRoot(document.getElementById("app")!).render(
  <>
    <App />
    {(path === "desk" || path === "quote") && <RouteFold />}
  </>,
);
