const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/**
 * A whole number whose digits roll up from zero once, like an odometer, using
 * CSS transforms only. The final value is in the HTML from the start, so it
 * reads correctly without JavaScript, to screen readers and with reduced motion.
 */
export function RollingNumber({ value, delay = 0 }: { value: number; delay?: number }) {
  const digits = String(value).split("");
  return (
    <span className="relative inline-flex tabular-nums">
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex h-[1.15em] overflow-hidden leading-[1.15em]">
        {digits.map((digit, index) => (
          <span
            key={index}
            className="flex flex-col"
            style={{
              transform: `translateY(-${Number(digit) * 1.15}em)`,
              animation: `roll 1.15s var(--ease-out-soft) calc(var(--intro-delay, 0s) + ${delay + index * 0.07}s) both`,
            }}
          >
            {DIGITS.map((d) => (
              <span key={d} className="h-[1.15em]">
                {d}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
