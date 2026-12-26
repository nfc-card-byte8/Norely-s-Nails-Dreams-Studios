import { useId, type ComponentProps } from "react";

const SHAPE = "M30 4C39 4 46 30 46 62C46 96 41 117 30 117S14 96 14 62C14 30 21 4 30 4Z";

type Props = Omit<ComponentProps<"svg">, "values"> & {
  /** De 0 a 100: cuánto esmalte lleva. */
  value: number;
  /** Texto para lectores de pantalla. Sin él, la uña es decorativa. */
  label?: string;
  tone?: "oro" | "negro";
  /** Retraso de la animación de carga, en milisegundos. Sin él, no se anima. */
  delay?: number;
};

/** La uña que se esmalta: marca el avance en toda la app. */
export function Nail({ value, label, tone = "oro", delay, ...props }: Props) {
  const id = useId();
  const amount = Math.min(100, Math.max(0, value));
  return (
    <svg
      viewBox="12 0 36 120"
      {...props}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    >
      <defs>
        <clipPath id={`${id}-c`}>
          <path d={SHAPE} />
        </clipPath>
        <linearGradient id={`${id}-g`} x1="0" x2="1" y1="0" y2="0.2">
          <stop offset="0" stopColor={tone === "oro" ? "#c39d56" : "#0a0a0a"} />
          <stop offset="0.4" stopColor={tone === "oro" ? "#e6d2a6" : "#38342c"} />
          <stop offset="1" stopColor={tone === "oro" ? "#bb944b" : "#0a0a0a"} />
        </linearGradient>
      </defs>
      <path d={SHAPE} fill="#fffdf9" />
      <g clipPath={`url(#${id}-c)`}>
        <path d="M12 108Q30 90 48 108V120H12Z" fill="#f3e9da" />
        <g transform={`translate(0 ${120 - amount * 1.2})`}>
          <path
            d="M10 0Q30 6 50 0V124H10Z"
            fill={`url(#${id}-g)`}
            className={delay === undefined ? undefined : "esmaltar"}
            style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}
          />
        </g>
        <path d="M20 84C18.5 60 20 38 25 22" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      </g>
      <path d={SHAPE} fill="none" stroke="#b48d45" strokeWidth="0.9" />
    </svg>
  );
}
