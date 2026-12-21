export const LoadingSpinner = () => (
  <div
    className="loading-container"
    role="status"
    aria-live="polite"
    aria-label="Loading"
  >
    <div className="loading-bars" aria-hidden="true">
      <span className="loading-bar bar-one" />
      <span className="loading-bar bar-two" />
      <span className="loading-bar bar-three" />
    </div>

    <style>
      {`
        .loading-container {
          display: flex;
          justify-content: center;
          align-items: center;
          width: 100%;
          height: 100vh;
          background-color: #000;
        }

        .loading-bars {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          height: 48px;
        }

        .loading-bar {
          display: block;
          width: 7px;
          height: 44px;
          border-radius: 3px;
          background-color: #BFFFC6;
          transform: scaleY(0.25);
          transform-origin: center;
          animation: market-signal 700ms ease-in-out infinite alternate;
          will-change: transform;
        }

        .bar-one {
          animation-delay: 0ms;
        }

        .bar-two {
          animation-delay: 180ms;
        }

        .bar-three {
          animation-delay: 360ms;
        }

        @keyframes market-signal {
          from {
            transform: scaleY(0.25);
            opacity: 0.55;
          }

          to {
            transform: scaleY(1);
            opacity: 1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .loading-bar {
            animation: none;
            transform: scaleY(0.65);
            opacity: 1;
          }
        }
      `}
    </style>
  </div>
);