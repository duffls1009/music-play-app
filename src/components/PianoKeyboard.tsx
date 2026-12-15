import { useEffect, useRef, useState } from "react";
import { BLACK_KEYS, WHITE_NOTES } from "../data/musicTheory";

interface PianoKeyboardProps {
  hintKey?: number | null;
  dimAfter?: number | null;
  enableBlacks?: boolean;
  hideLabels?: boolean;
  flashKeys?: number[];
  shakeKey?: number | null;
  hintText: string;
  onWhitePress: (index: number, el: HTMLButtonElement | null) => void;
  onBlackPress?: (midi: number, freq: number, name: string, el: HTMLButtonElement | null) => void;
}

export function PianoKeyboard({
  hintKey = null,
  dimAfter = null,
  enableBlacks = false,
  hideLabels = false,
  flashKeys = [],
  shakeKey = null,
  hintText,
  onWhitePress,
  onBlackPress
}: PianoKeyboardProps) {
  const [pressedWhite, setPressedWhite] = useState<Record<number, boolean>>({});
  const [pressedBlack, setPressedBlack] = useState<Record<number, boolean>>({});
  const pianoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = pianoRef.current;
    if (!el) return;
    const prevent = (e: Event) => e.preventDefault();
    el.addEventListener("touchstart", prevent, { passive: false });
    el.addEventListener("contextmenu", prevent);
    return () => {
      el.removeEventListener("touchstart", prevent);
      el.removeEventListener("contextmenu", prevent);
    };
  }, []);

  useEffect(() => {
    if (flashKeys.length === 0) return;
    const next: Record<number, boolean> = {};
    for (const k of flashKeys) next[k] = true;
    setPressedWhite((prev) => ({ ...prev, ...next }));
    const timer = window.setTimeout(() => {
      setPressedWhite((prev) => {
        const copy = { ...prev };
        for (const k of flashKeys) delete copy[k];
        return copy;
      });
    }, 240);
    return () => window.clearTimeout(timer);
  }, [flashKeys]);

  const triggerWhite = (idx: number, el: HTMLButtonElement | null) => {
    setPressedWhite((prev) => ({ ...prev, [idx]: true }));
    window.setTimeout(() => {
      setPressedWhite((prev) => ({ ...prev, [idx]: false }));
    }, 220);
    onWhitePress(idx, el);
  };

  const triggerBlack = (
    idx: number,
    midi: number,
    freq: number,
    name: string,
    el: HTMLButtonElement | null
  ) => {
    if (!enableBlacks) return;
    setPressedBlack((prev) => ({ ...prev, [idx]: true }));
    window.setTimeout(() => {
      setPressedBlack((prev) => ({ ...prev, [idx]: false }));
    }, 220);
    onBlackPress?.(midi, freq, name, el);
  };

  return (
    <div className="piano-zone">
      <div
        ref={pianoRef}
        className={`piano${hideLabels ? " hide-labels" : ""}`}
        role="group"
        aria-label="피아노 건반"
        onContextMenu={(e) => e.preventDefault()}
      >
        {WHITE_NOTES.map((n, i) => {
          const isPressed = Boolean(pressedWhite[i]);
          const isHint = hintKey === i;
          const isDim = dimAfter !== null && i >= dimAfter;
          const isShake = shakeKey === i;
          return (
            <button
              key={i}
              type="button"
              className={[
                "wkey",
                isPressed ? "pressed" : "",
                isHint ? "hint" : "",
                isDim ? "dim" : "",
                isShake ? "shake" : ""
              ]
                .filter(Boolean)
                .join(" ")}
              aria-label={`${n.name}${i === 7 ? " 높은 도" : ""} 건반`}
              onPointerDown={(e) => {
                e.preventDefault();
                triggerWhite(i, e.currentTarget);
              }}
            >
              <span className="dot" style={{ background: n.color }} />
              <span className="nm">{n.name}</span>
              <span className="en">{n.en}</span>
            </button>
          );
        })}

        {BLACK_KEYS.map((bk, idx) => (
          <button
            key={bk.midi}
            type="button"
            className={`bkey${enableBlacks ? "" : " off"}${pressedBlack[idx] ? " pressed" : ""}`}
            style={{ left: `${((bk.after + 1) / 8) * 100}%` }}
            aria-label={`${bk.name} 검은 건반`}
            aria-hidden={!enableBlacks}
            disabled={!enableBlacks}
            tabIndex={enableBlacks ? 0 : -1}
            onPointerDown={(e) => {
              e.preventDefault();
              triggerBlack(idx, bk.midi, bk.freq, bk.name, e.currentTarget);
            }}
          />
        ))}
      </div>
      <p className="piano-hint">{hintText}</p>
    </div>
  );
}
