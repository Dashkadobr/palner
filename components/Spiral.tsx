type SpiralProps = {
  className?: string;
};

export function Spiral({ className }: SpiralProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        "spiral-strip w-[22px] rounded-[14px] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]",
        className ?? "",
      ].join(" ")}
    />
  );
}

