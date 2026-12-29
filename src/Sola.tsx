import { ArrowDown } from "lucide-react";
import { Link, Photo, Rows } from "./shared";

export function Sola() {
  return (
    <section className="sola" id="sola" aria-label="The Sola box">
      <div className="workbench">
        <img
          src="/assets/bench.webp"
          srcSet="/assets/bench-sm.webp 680w, /assets/bench.webp 1672w"
          width={1672}
          height={941}
          loading="lazy"
          sizes="(max-width: 760px) 152svh, 100vw"
          alt="The edge of a Sola box being smoothed by hand with a bone folder"
        />
        <div>
          <span className="kicker">Behind the box &nbsp; / &nbsp; Sola</span>
          <h2>
            A scarf,
            <br />
            in paper.
          </h2>
          <a className="line" href="#silk">
            See how it came together <ArrowDown size={17} />
          </a>
        </div>
      </div>
      <article id="silk" className="chapter">
        <div className="narrative">
          <span className="kicker">01 &nbsp; / &nbsp; The fit</span>
          <h2>
            Start with
            <br />
            the silk.
          </h2>
          <p>
            Fold a silk scarf too tightly and it holds the crease. Give it too
            much room and it slides into a corner.
          </p>
          <p>
            For Sola, the fold set the footprint. A shallow tray holds the
            square in place, with just enough room to slip a finger under the
            silk.
          </p>
          <div className="spec">
            <span>Lift-off lid</span>
            <span>2 mm wrapped board</span>
          </div>
        </div>
        <figure>
          <Photo
            name="unwrapped"
            alt="Sola’s printed silk scarf resting in a claret tray, with the gold sunburst repeated on the lid"
          />
        </figure>
      </article>
      <article className="chapter reverse">
        <div className="narrative">
          <span className="kicker">02 &nbsp; / &nbsp; The finish</span>
          <h2>
            From silk
            <br />
            to foil.
          </h2>
          <p>
            The lines on the lid follow the curves of the scarf. A heated die
            presses them into the orange paper in gold foil, so the pattern
            catches the light before you lift the lid.
          </p>
          <Link href="/materials/" style="line">
            Explore paper and finishes
          </Link>
        </div>
        <figure>
          <Photo
            name="finish"
            alt="Fine gold foil waves pressed into textured orange paper"
          />
        </figure>
      </article>
      <article className="build-sola">
        <div>
          <span className="kicker">03 &nbsp; / &nbsp; The box</span>
          <h2>Make it yours.</h2>
          <p>
            Start with Sola’s rigid box and gold foil. Adjust the size, colour
            and quantity to suit your product.
          </p>
          <Link href="/quote/?box=rigid-boxes&finish=gold">Adapt this box</Link>
        </div>
        <div className="sketch" aria-hidden="true">
          <svg
            viewBox="0 0 500 355"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
          >
            <g className="tray">
              <path d="M45 188 298 133 455 201 202 266Z M45 188V248L202 330 455 259V201 M202 266V330 M298 133V195L158 226M298 195 377 221" />
              <path d="M58 191 298 139 441 200 202 259Z" />
            </g>
            <g className="lid">
              <path
                d="M40 80 300 25 462 91 200 154Z M40 80V111L200 187 462 123V91 M200 154V187"
                fill="var(--ink)"
              />
              {Array.from({ length: 6 }, (_, i) => (
                <path
                  key={i}
                  transform={"translate(" + i * 8 + " " + i * 4 + ")"}
                  d="M76 96 C135 40 223 166 330 38"
                  stroke="#ffbe79"
                  strokeWidth="1.1"
                />
              ))}
            </g>
          </svg>
        </div>
      </article>
    </section>
  );
}
export function Planning() {
  return (
    <section className="planning">
      <div>
        <span className="kicker">Before you order</span>
        <h2>
          At the
          <br />
          packing table.
        </h2>
      </div>
      <Rows
        items={[
          [
            "How do I measure my product?",
            "Set it down the way it will be packed. Include the tissue, insert or padding, then measure the longest side, the width and the height in millimetres. Use these as the internal box dimensions.",
          ],
          [
            "Can I order a small run?",
            "The minimum is 100 boxes. If you’re comparing quantities, include the other run sizes in your project notes.",
          ],
          [
            "What if my artwork isn’t ready?",
            "Leave the reference blank. A description of the design and where you want the print or foil is enough to start a quote.",
          ],
          [
            "Which box should I ship in?",
            "Use a corrugated mailer for shipping. If you choose a rigid gift box or a printed carton, allow for a protective outer box too.",
          ],
        ]}
      />
    </section>
  );
}
