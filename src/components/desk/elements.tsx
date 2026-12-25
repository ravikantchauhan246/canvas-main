import type { ReactNode } from "react";
export function Kicker({ n, children }: { n: string; children: ReactNode }) {
  return (
    <div className="eyebrow kicker">
      <i />
      {n} / {children}
    </div>
  );
}
export function Title({ children }: { children: ReactNode }) {
  return (
    <h2>
      {children}
      <span>.</span>
    </h2>
  );
}
export function Grip({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button onClick={onClick} className="grip">
      {children}
    </button>
  );
}
export function Bars({ count = 51 }) {
  return (
    <span className="barcode" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={{
            flex: 1 + ((i * 17 + i * i * 7) % 5),
            marginRight: (((i * 7) % 3) + 1) * 0.3 + "%",
          }}
        />
      ))}
    </span>
  );
}
