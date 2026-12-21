import { withBasePath } from "@/utils/base-path";

export const LoadingSpinner = () => (
  <div
    className="loading-container"
    role="status"
    aria-live="polite"
    aria-label="Loading"
  >
    <img
      className="loading-logo"
      src={withBasePath("/logo.webp")}
      alt=""
      width={160}
      height={40}
      draggable={false}
    />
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
        .loading-logo {
          width: 160px;
          height: auto;
          animation: logo-pulse 1.6s ease-in-out infinite;
        }
        @keyframes logo-pulse {
          0%, 100% {
            opacity: 0.35;
            transform: scale(0.96);
          }
          50% {
            opacity: 1;
            transform: scale(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .loading-logo {
            animation: none;
            opacity: 1;
          }
        }
      `}
    </style>
  </div>
);
