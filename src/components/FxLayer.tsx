import { useCallback, useRef, useState } from "react";

interface FxItem {
  id: number;
  kind: "float" | "burst";
  x: number;
  y: number;
  glyph: string;
  color: string;
  dx?: number;
  dy?: number;
  rot?: number;
}

export function useStageFx() {
  const stageRef = useRef<HTMLElement | null>(null);
  const [items, setItems] = useState<FxItem[]>([]);
  const nextId = useRef(1);

  const getRelativePoint = useCallback((el: HTMLElement | null) => {
    const stage = stageRef.current;
    if (!stage || !el) return { x: 160, y: 140 };
    const sr = stage.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    return {
      x: er.left - sr.left + er.width / 2,
      y: er.top - sr.top + er.height / 2
    };
  }, []);

  const spawnFloatNote = useCallback(
    (el: HTMLElement | null, color: string) => {
      const p = getRelativePoint(el);
      const id = nextId.current++;
      const glyphs = ["♪", "♫", "♩"];
      const item: FxItem = {
        id,
        kind: "float",
        x: p.x - 12 + (Math.random() * 28 - 14),
        y: p.y - 34,
        glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
        color
      };
      setItems((prev) => [...prev, item]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((it) => it.id !== id));
      }, 1150);
    },
    [getRelativePoint]
  );

  const spawnBurst = useCallback(
    (el: HTMLElement | null) => {
      const p = getRelativePoint(el);
      const glyphs = ["★", "♪", "♫", "★", "♪", "★", "♫", "★"];
      const colors = ["#ffb703", "#ff5d73", "#4361ee", "#06b6a4", "#8338ec", "#ff8c42", "#e5488c", "#f4b400"];
      const created: FxItem[] = glyphs.map((glyph, i) => {
        const ang = (i / glyphs.length) * Math.PI * 2;
        const dist = 70 + Math.random() * 44;
        return {
          id: nextId.current++,
          kind: "burst",
          x: p.x - 12,
          y: p.y - 14,
          glyph,
          color: colors[i],
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist - 34,
          rot: Math.random() * 160 - 80
        };
      });
      const ids = new Set(created.map((c) => c.id));
      setItems((prev) => [...prev, ...created]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((it) => !ids.has(it.id)));
      }, 1000);
    },
    [getRelativePoint]
  );

  return { stageRef, items, spawnFloatNote, spawnBurst };
}

export function FxLayer({ items }: { items: FxItem[] }) {
  return (
    <>
      {items.map((item) =>
        item.kind === "float" ? (
          <span
            key={item.id}
            className="float-note"
            style={{ left: `${item.x}px`, top: `${item.y}px`, color: item.color }}
            aria-hidden="true"
          >
            {item.glyph}
          </span>
        ) : (
          <span
            key={item.id}
            className="burst"
            style={
              {
                left: `${item.x}px`,
                top: `${item.y}px`,
                color: item.color,
                "--dx": `${item.dx ?? 0}px`,
                "--dy": `${item.dy ?? 0}px`,
                "--rot": `${item.rot ?? 0}deg`
              } as React.CSSProperties
            }
            aria-hidden="true"
          >
            {item.glyph}
          </span>
        )
      )}
    </>
  );
}
