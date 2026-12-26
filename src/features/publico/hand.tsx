import { Nail } from "@/components/nail";

const LINE = { fill: "none", stroke: "#b48d45", strokeWidth: 1.3, strokeLinecap: "round" } as const;

/** Un dedo a línea, como el del logo. El origen es la esquina superior izquierda de la yema. */
function Finger({ width: w, value, delay }: { width: number; value: number; delay?: number }) {
  const nail = w * 0.62;
  const middle = w / 2;
  return (
    <>
      <path {...LINE} d={`M0 700V${w * 0.62}C0 ${w * 0.2} ${w * 0.2} 0 ${middle} 0S${w} ${w * 0.2} ${w} ${w * 0.62}V700`} />
      <path {...LINE} d={`M${w * 0.24} 204Q${middle} 212 ${w * 0.76} 204M${w * 0.32} 217Q${middle} 223 ${w * 0.68} 217`} />
      <Nail x={(w - nail) / 2} y={-nail * 0.95} width={nail} height={(nail * 120) / 36} value={value} delay={delay} />
    </>
  );
}

/** Una sola yema, para acompañar un texto. */
export function Fingertip({ value, className = "" }: { value: number; className?: string }) {
  return (
    <svg viewBox="-3 -50 76 190" className={`mask-b-from-70% ${className}`} aria-hidden>
      <Finger width={70} value={value} />
    </svg>
  );
}

// Del meñique al índice. `top` es la altura de la yema; la uña sobresale.
const FINGERS = [
  { x: 62, top: 196, width: 62, turn: -9, value: 0 },
  { x: 156, top: 96, width: 70, turn: -3, value: 34 },
  { x: 254, top: 62, width: 74, turn: 2, value: 67 },
  { x: 354, top: 108, width: 72, turn: 8, value: 100 },
];

/** Una mano con las uñas de natural a esmaltada. */
export function Hand({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-36 0 590 600" className={`mask-b-from-55% ${className}`} aria-hidden>
      {FINGERS.map(({ x, top, width, turn, value }, i) => (
        <g key={x} transform={`rotate(${turn} ${x + width / 2} 760) translate(${x} ${top})`}>
          <Finger width={width} value={value} delay={200 + i * 180} />
        </g>
      ))}
    </svg>
  );
}
