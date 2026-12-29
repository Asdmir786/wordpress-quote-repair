import { useState, useRef, useEffect } from "react";
import { Rotate3D, RotateCcw } from "lucide-react";
import { colours, products } from "./catalogue";

interface Shape {
  product: string;
  colour: string;
  finish: string;
  size: number[];
  interactive?: boolean;
}
export default function Box({
  product,
  colour,
  finish,
  size,
  interactive,
}: Shape) {
  const mount = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [open, setOpen] = useState(false);
  const [turn, setTurn] = useState(0);
  const target = useRef({ open, turn });
  target.current = { open, turn };
  const [l, w, h] = size;
  useEffect(() => {
    let alive = true,
      cleanup: () => void;
    import("./model")
      .then(({ mountModel }) => {
        if (alive && mount.current)
          cleanup = mountModel(
            mount.current,
            [l, w, h],
            colours[colour],
            finish,
            product,
            !!interactive,
            target.current,
            () => target.current,
          );
      })
      .catch(() => {
        if (alive) setUnavailable(true);
      });
    return () => {
      alive = false;
      cleanup?.();
    };
  }, [l, w, h, colour, finish, product, interactive]);
  const photo = products.find((p) => p.name === product)!;
  return (
    <div className="viewer">
      <div
        className="canvas"
        ref={mount}
        role="img"
        aria-label={
          product + " in " + colour + ", " + size.join(" by ") + " millimetres"
        }
      >
        <canvas />
      </div>
      {unavailable ? (
        <div className="fallback">
          <img src={"/assets/" + photo.img + "-sm.webp"} alt={photo.alt} />
          <small>Reference photo · 3D unavailable</small>
        </div>
      ) : (
        <>
          <div className="gesture">
            <Rotate3D size={19} />
            Drag to rotate
          </div>
          <div className="view-tools">
            <button
              className="circle"
              aria-label="Rotate box"
              onClick={() => setTurn(turn + 1)}
            >
              <RotateCcw size={19} />
            </button>
            <button
              aria-pressed={open}
              className="line"
              onClick={() => setOpen(!open)}
            >
              {interactive
                ? open
                  ? "Fold the box"
                  : "Unfold the box"
                : open
                  ? "Close lid"
                  : "Open lid"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
