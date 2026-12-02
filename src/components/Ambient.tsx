/** One cool wash upper right, one warm wash lower left; no particles or grid. */
export function Ambient() {
  return (
    <div
      aria-hidden="true"
      className="ambient pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="absolute -right-[14%] -top-[20%] h-[46vw] w-[46vw] rounded-full bg-sky/10 blur-[80px]" />
      <div className="absolute -left-[16%] bottom-[-12%] h-[42vw] w-[42vw] rounded-full bg-glow-warm/60 blur-[90px]" />
    </div>
  );
}
