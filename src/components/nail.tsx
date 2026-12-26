import { useId } from "react";

const SHAPE =
  "M7 94C7 111 19 117 30 117S53 111 53 94V50C53 23 41 3 30 3S7 23 7 50Z";

type Props = {
  /** De 0 a 100: cuánto esmalte lleva. */
  value: number;
  /** Texto para lectores de pantalla. Sin él, la uña es decorativa. */
  label?: string;
  tone?: "oro" | "negro";
  /** Retraso de la animación de carga, en milisegundos. Sin él, no se anima. */
  delay?: number;
  className?: string;
};

/** La uña que se esmalta: marca el avance en toda la app. */
export function Nail({ value, label, tone = "oro", delay, className }: Props) {
  const id = useId();
  const amount = Math.min(100, Math.max(0, value));
  return (
    <svg
      viewBox="0 0 60 120"
      className={className}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <defs>
        <clipPath id={`${id}-c`}>
          <path d={SHAPE} />
        </clipPath>
        <linearGradient id={`${id}-g`} x1="0" x2="1" y1="0" y2="0.35">
          <stop offset="0" stopColor={tone === "oro" ? "#b98d35" : "#000"} />
          <stop offset="0.45" stopColor={tone === "oro" ? "#ecd08a" : "#3a362e"} />
          <stop offset="1" stopColor={tone === "oro" ? "#a87b26" : "#0a0a0a"} />
        </linearGradient>
      </defs>
      <path d={SHAPE} fill="#efe3cd" />
      <g clipPath={`url(#${id}-c)`}>
        <ellipse cx="30" cy="112" rx="17" ry="13" fill="#fffaf0" opacity="0.8" />
        <g transform={`translate(0 ${120 - amount * 1.2})`}>
          <path
            d="M-2 0Q30 9 62 0V124H-2Z"
            fill={`url(#${id}-g)`}
            className={delay === undefined ? undefined : "esmaltar"}
            style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}
          />
        </g>
        <path d="M16 88V50C16 34 21 22 26 15" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity="0.45" />
      </g>
      <path d={SHAPE} fill="none" stroke="#b98d35" strokeWidth="1" />
    </svg>
  );
}
