import { useState, useRef, useEffect } from "react";
import { Rotate3D, RotateCcw, Layers } from "lucide-react";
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
  const spin = useRef(0);
  const mount = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [lift, setLift] = useState(interactive ? 48 : 0);
  const [printed, setPrinted] = useState(true);
  const open = lift > 0;
  const [turn, setTurn] = useState(0);
  const target = useRef({ lift, turn, printed });
  target.current = { lift, turn, printed };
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
            spin,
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
          product +
          " in " +
          colour +
          ", " +
          finish +
          (printed ? ", sample print" : ", plain") +
          ", " +
          size.join(" by ") +
          " millimetres"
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
          {!interactive && (
            <button
              type="button"
              className="sample-print"
              aria-pressed={printed}
              onClick={() => setPrinted(!printed)}
            >
              <Layers size={16} />
              Sample print
            </button>
          )}
          {interactive && (
            <span className="sheet-size">{size.join(" × ")} mm</span>
          )}
          <div className="view-tools">
            {interactive ? (
              <div
                className="fold-stops"
                role="group"
                aria-label="Mailer assembly"
              >
                {(
                  [
                    [100, "Flat sheet", "Unfold the box"],
                    [48, "Open", "Open the box"],
                    [0, "Closed", "Fold the box"],
                  ] as const
                ).map(([value, name, label]) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={label + " · " + name}
                    aria-pressed={lift === value}
                    onClick={() => setLift(value)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            ) : (
              <input
                type="range"
                min={0}
                max={100}
                value={lift}
                aria-label="Lid position"
                aria-valuetext={lift + "% open"}
                onChange={(e) => setLift(e.target.valueAsNumber)}
              />
            )}
            <button
              className="circle"
              aria-label="Rotate box"
              onClick={() => setTurn(turn + 1)}
            >
              <RotateCcw size={19} />
            </button>
            {!interactive && (
              <button
                aria-pressed={open}
                className="line"
                onClick={() => setLift(open ? 0 : 100)}
              >
                {open ? "Close lid" : "Open lid"}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
