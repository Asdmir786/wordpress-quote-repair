import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  Pause,
  Play,
} from "lucide-react";
import { products } from "./catalogue";
import { Header, Photo, Link } from "./shared";

const chapters = [
  [
    "Packaging",
    "worth keeping.",
    "Custom boxes, mailers and cartons, made in Lahore for brands that care about the details.",
  ],
  [
    "Through",
    "the post.",
    "A locking lid keeps the parcel closed. Inside, a flash of colour awaits.",
  ],
  [
    "Onto",
    "the shelf.",
    "A slim carton frames the fragrance. A gold leaf catches the light as you walk by.",
  ],
];
const delay = 8000;
export default function Opening() {
  const [index, select] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [held, hold] = useState(false);
  const [visible, setVisible] = useState(!document.hidden);
  const start = useRef({ x: 0, y: 0 });
  const [ready, setReady] = useState<number[]>([]);
  // Keep the last product visible if a fling outruns the next image download.
  const [picture, setPicture] = useState(0);
  useEffect(() => {
    if (ready.includes(index)) setPicture(index);
  }, [ready, index]);
  const p = products[index];
  const [first, second, copy] = chapters[index];
  const advance = (amount: number) => {
    setPlaying(false);
    select((i) => (i + amount + products.length) % products.length);
  };
  useEffect(() => {
    const section = track.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let last = 0;
    // The sticky panel follows natural scrolling. Buttons and swipes also
    // work independently inside each scroll interval.
    function update() {
      const distance =
        section.offsetHeight - section.firstElementChild!.clientHeight;
      if (distance <= 0) return;
      const top = -section.getBoundingClientRect().top;
      if (top > 10) setPlaying(false);
      const step = Math.max(0, Math.min(2, Math.floor((top / distance) * 3)));
      if (step !== last) {
        last = step;
        select(step);
      }
    }
    function visibility() {
      setVisible(!document.hidden);
    }
    function preference() {
      if (motion.matches) setPlaying(false);
      update();
    }
    const observer = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setPlaying(false);
    });
    observer.observe(section);
    update();
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    motion.addEventListener("change", preference);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", preference);
    };
  }, []);
  useEffect(() => {
    if (!playing || held || !visible) return;
    const timer = window.setTimeout(
      () => select((i) => (i + 1) % products.length),
      delay,
    );
    return () => clearTimeout(timer);
  }, [playing, index, held, visible]);
  return (
    <div className="opening" ref={track}>
      <div
        className={"hero tone-" + p.img}
        onFocusCapture={(e) => {
          if (!(e.target as HTMLElement).closest(".playback"))
            setPlaying(false);
        }}
      >
        <Header />
        <main id="content" className="stage">
          <div className="intro">
            <div aria-live={playing ? "off" : "polite"}>
              <h1>
                <span key={p.slug}>
                  {first}
                  <br />
                  {second}
                </span>
              </h1>
              <p>{copy}</p>
            </div>
            <div className="intro-links">
              <a href="#packaging" className="pill">
                Explore packaging <ArrowDown size={19} />
              </a>
              <Link href={"/quote/?box=" + p.slug} style="line">
                Get a quote
              </Link>
            </div>
          </div>
          <a
            href={"/" + p.slug + "/"}
            aria-label={"Explore " + p.name}
            className="hero-image"
            onTouchStart={(e) => {
              start.current = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY,
              };
              setPlaying(false);
            }}
            onTouchEnd={(e) => {
              const dx = e.changedTouches[0].clientX - start.current.x;
              const dy = e.changedTouches[0].clientY - start.current.y;
              if (Math.abs(dx) > Math.max(50, Math.abs(dy) * 1.4))
                advance(dx < 0 ? 1 : -1);
            }}
          >
            {products.map((item, i) => (
              <span
                key={item.slug}
                className="product-layer"
                aria-hidden={i !== picture}
                onLoadCapture={() =>
                  setReady((previous) =>
                    previous.includes(i) ? previous : [...previous, i],
                  )
                }
              >
                <Photo name={item.img} alt={item.alt} eager />
              </span>
            ))}
          </a>
        </main>
        <div className="rail">
          <div className="position">
            <span>0{index + 1}</span>
            <i>
              <b style={{ transform: "translateX(" + index * 100 + "%)" }} />
            </i>
            03
            <button
              className="playback"
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? (
                <Pause size={15} fill="currentColor" />
              ) : (
                <Play size={15} fill="currentColor" />
              )}
            </button>
          </div>
          <div
            className="carousel"
            onMouseEnter={() => hold(true)}
            onMouseLeave={() => hold(false)}
          >
            <a href={"/" + p.slug + "/"}>
              {p.name}
              <ArrowUpRight size={16} />
            </a>
            <button
              className="circle"
              aria-label="Previous packaging"
              onClick={() => advance(-1)}
            >
              <ArrowLeft />
            </button>
            <button
              className="circle"
              aria-label="Next packaging"
              onClick={() => advance(1)}
            >
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
