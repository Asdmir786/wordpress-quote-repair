/** This layer exists only in the incoming snapshot of a routing switch. */
export function RouteFold() {
  return (
    <div className="route-fold" aria-hidden="true">
      <div className="fold-face">
        <svg viewBox="0 0 104 86" fill="none">
          <g className="fold-letter">
            <path
              d="M12 24L45 5Q50 2 55 5L88 24V70H12Z"
              fill="currentColor"
              opacity=".5"
            />
            <path d="M23 14H77V61H23Z" fill="#fff9ec" />
            <path
              d="M33 25H64M33 32H55"
              stroke="var(--fold-ink)"
              strokeLinecap="round"
              strokeWidth="3"
            />
            <path
              d="M12 24L50 49L88 24V70H12Z"
              fill="currentColor"
              opacity=".92"
            />
            <path
              d="M12 70L47 44Q50 42 53 44L88 70"
              fill="currentColor"
              stroke="var(--fold-ink)"
              strokeWidth="1"
            />
          </g>
          <circle
            cx="83"
            cy="62"
            r="17"
            fill="var(--fold-ink)"
            stroke="currentColor"
          />
          <g
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="fold-mark"
          >
            <path
              className="show-before"
              pathLength="1"
              d="M77 56L89 68M89 56L77 68"
            />
            <path
              className="show-after"
              pathLength="1"
              d="M75 62L81 68L91 56"
            />
          </g>
        </svg>
        <strong className="show-before">Before</strong>
        <strong className="show-after">After</strong>
        <span className="show-before">Wrong inbox · Studio</span>
        <span className="show-after">Full quote · Sales</span>
      </div>
    </div>
  );
}
