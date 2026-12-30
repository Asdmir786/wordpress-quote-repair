import {
  ArrowUpRight,
  ChevronDown,
  Menu,
  X,
  ArrowRight,
  PanelsTopLeft,
} from "lucide-react";
import { useState, useRef, useEffect, type ReactNode } from "react";
import { products } from "./catalogue";

export function Logo() {
  return (
    <a className="logo" aria-label="Foldform home" href="/">
      <svg
        viewBox="0 0 44 44"
        width="40"
        height="40"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M2 11 22 1h21L23 11zM2 14h19v20L2 44zm22 0h18L24 24z" />
      </svg>
      foldform
    </a>
  );
}
export function Photo({
  name,
  alt,
  eager = false,
}: {
  name: string;
  alt: string;
  eager?: boolean;
}) {
  const base = "/assets/" + name;
  return (
    <img
      alt={alt}
      width={1254}
      height={1254}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      src={base + ".webp"}
      srcSet={base + "-sm.webp 680w, " + base + ".webp 1254w"}
      sizes="(max-width: 760px) 100vw, 58vw"
    />
  );
}
export function Link({
  href,
  children,
  style = "pill",
}: {
  href: string;
  children: ReactNode;
  style?: string;
}) {
  return (
    <a className={style} href={href}>
      {children}
      <ArrowUpRight size={19} />
    </a>
  );
}
export function Header() {
  const [menu, setMenu] = useState(false),
    [list, setList] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const mobile = matchMedia("(max-width: 760px)");
    function reset() {
      setMenu(false);
      setList(false);
    }
    function close(e: Event) {
      if (!ref.current?.contains(e.target as Node)) {
        reset();
      }
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (toggle.current?.getAttribute("aria-expanded") === "true") {
          toggle.current.focus();
        } else {
          ref.current
            ?.querySelector<HTMLButtonElement>(
              ".dropdown button[aria-expanded=true]",
            )
            ?.focus();
        }
        reset();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    document.addEventListener("focusin", close);
    mobile.addEventListener("change", reset);
    return () => {
      mobile.removeEventListener("change", reset);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("focusin", close);
    };
  }, []);
  const navigation = (
    <nav
      id="nav"
      className={menu ? "open" : ""}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) {
          setMenu(false);
          setList(false);
        }
      }}
    >
      <div className="dropdown">
        <button aria-expanded={list} onClick={() => setList(!list)}>
          Packaging <ChevronDown size={15} />
        </button>
        {list && (
          <div className="sheet">
            {products.map((p) => (
              <a key={p.slug} href={"/" + p.slug + "/"}>
                <img src={"/assets/" + p.img + "-sm.webp"} alt="" />
                {p.name}
                <ArrowUpRight size={17} />
              </a>
            ))}
            <a href="/#packaging">
              All packaging <ArrowRight size={17} />
            </a>
          </div>
        )}
      </div>
      <a href="/materials/">Materials</a>
      <a href="/#process">Process</a>
      <a href="/about/">About</a>
      <a href="/contact/">Contact</a>
    </nav>
  );
  return (
    <header ref={ref}>
      <a href="#content" className="skip">
        Skip to content
      </a>
      <Logo />
      {!menu && navigation}
      <div className="actions">
        <a
          className="desk-link"
          href="/desk/"
          aria-label="Open enquiry desk"
          title="Enquiry desk"
        >
          <PanelsTopLeft size={19} />
        </a>
        <Link href="/quote/">Get a quote</Link>
        <button
          className="toggle"
          ref={toggle}
          aria-label={menu ? "Close navigation" : "Open navigation"}
          aria-expanded={menu}
          aria-controls="nav"
          onClick={() => {
            setMenu(!menu);
            setList(false);
          }}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
      {menu && navigation}
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="footlead">
        <h2>
          What’s going
          <br />
          inside yours?
        </h2>
        <Link href="/quote/">Get a quote</Link>
      </div>
      <div className="footnav">
        <Logo />
        <a href="/#packaging">Packaging</a>
        <a href="/materials/">Materials</a>
        <a href="/#process">Process</a>
        <a href="/about/">About</a>
        <a href="/contact/">Contact</a>
      </div>
      <div className="fine">
        <span>© Foldform · Lahore, Pakistan</span>
        <a href="/desk/">
          Enquiry desk <ArrowUpRight size={15} />
        </a>
      </div>
    </footer>
  );
}
export function Rows({ items }: { items: string[][] }) {
  return (
    <div className="rows">
      {items.map(([title, body], i) => (
        <details key={title} name={items[0][0]} open={i === 0}>
          <summary>
            <small>0{i + 1}</small>
            {title}
            <span />
          </summary>
          <p>{body}</p>
        </details>
      ))}
    </div>
  );
}
