import type { Clef, NoteSymbolId, StaffNote } from "../types/music";

interface StaffCardProps {
  note: StaffNote;
  compact?: boolean;
  highlightColor?: string;
  revealName?: string | null;
  askText?: string;
}

export function TrebleClefSvg() {
  // Inner spiral centered on G4 line (y = 108 in 320x196 viewBox)
  return (
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path
        d="M84 146 C84 155, 72 156, 70 147 C69 140, 77 137, 81 142"
        strokeWidth="4.5"
      />
      <circle cx="75.5" cy="146.5" r="4.8" fill="currentColor" stroke="none" />
      <path
        d="M84 146
           L89 44
           C90 31, 99 28, 103 37
           C107 47, 97 65, 81 80
           C68 92, 65 110, 75 121
           C85 131, 102 126, 105 112
           C108 99, 97 92, 87 96
           C79 99, 78 109, 85 114"
        strokeWidth="4.6"
      />
    </g>
  );
}

export function BassClefSvg() {
  // Anchor dot on F3 line (y = 72), two dots in spaces (y = 63, y = 81)
  return (
    <g fill="currentColor" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="77" cy="72" r="6" stroke="none" />
      <path
        d="M74 72
           C74 56, 94 50, 105 61
           C115 71, 108 96, 73 116"
        fill="none"
        strokeWidth="5.4"
      />
      <circle cx="119" cy="63" r="3.9" stroke="none" />
      <circle cx="119" cy="81" r="3.9" stroke="none" />
    </g>
  );
}

export function StaffCard({
  note,
  compact = false,
  highlightColor,
  revealName,
  askText
}: StaffCardProps) {
  const spacing = 18;
  const topY = 54;
  const bottomY = topY + spacing * 4; // 126
  const noteX = 212;
  const bottomDia = note.clef === "treble" ? 30 : 18; // E4=30, G2=18
  const topDia = bottomDia + 8; // F5=38, A3=26
  const y = bottomY - ((note.dia - bottomDia) * spacing) / 2;

  const ledgerYs: number[] = [];
  if (note.dia < bottomDia) {
    for (let d = bottomDia - 2; d >= note.dia; d -= 2) {
      ledgerYs.push(bottomY - ((d - bottomDia) * spacing) / 2);
    }
  }
  if (note.dia > topDia) {
    for (let d = topDia + 2; d <= note.dia; d += 2) {
      ledgerYs.push(bottomY - ((d - bottomDia) * spacing) / 2);
    }
  }

  const midDia = bottomDia + 4;
  const stemDown = note.dia >= midDia;
  const noteFill = highlightColor ?? "#1f2744";

  return (
    <div className={`staff-card${compact ? " compact" : ""}`}>
      {askText && <p className="ask">{askText}</p>}
      <svg
        viewBox="0 16 320 176"
        role="img"
        aria-label={`${note.clef === "treble" ? "높은음자리표" : "낮은음자리표"} 악보 음표`}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const ly = topY + i * spacing;
          return (
            <line
              key={i}
              x1="54"
              x2="290"
              y1={ly}
              y2={ly}
              stroke="#33415c"
              strokeWidth="2.3"
              opacity="0.85"
            />
          );
        })}

        {ledgerYs.map((ly, idx) => (
          <line
            key={idx}
            x1={noteX - 27}
            x2={noteX + 27}
            y1={ly}
            y2={ly}
            stroke="#33415c"
            strokeWidth="2.4"
          />
        ))}

        <g color="#1f2744">
          {note.clef === "treble" ? <TrebleClefSvg /> : <BassClefSvg />}
        </g>

        {stemDown ? (
          <line
            x1={noteX - 13}
            x2={noteX - 13}
            y1={y}
            y2={y + 56}
            stroke={noteFill}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        ) : (
          <line
            x1={noteX + 13}
            x2={noteX + 13}
            y1={y}
            y2={y - 56}
            stroke={noteFill}
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        )}

        <ellipse
          cx={noteX}
          cy={y}
          rx="15"
          ry="10.5"
          fill={noteFill}
          transform={`rotate(-16 ${noteX} ${y})`}
        />

        {revealName && (
          <g transform={`translate(${noteX + 38}, ${Math.max(44, Math.min(144, y))})`}>
            <rect x="-18" y="-15" width="36" height="30" rx="15" fill={noteFill} />
            <text
              x="0"
              y="5.5"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="16"
              fontWeight="700"
              fontFamily="'Jua', 'Noto Sans KR', sans-serif"
            >
              {revealName}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function SymbolSvg({ id, className }: { id: NoteSymbolId; className?: string }) {
  const hollow = id === "whole" || id === "half" || id === "dottedHalf";

  if (id === "triplet") {
    // 8분음표 셋잇단: 머리 3개 + 한 줄 빔 + 위의 '3'
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <line x1="20" y1="19" x2="55" y2="19" stroke="currentColor" strokeWidth="4.4" strokeLinecap="round" />
        {[13, 29, 45].map((cx, i) => (
          <g key={cx}>
            <ellipse
              cx={cx}
              cy={47 - i * 1.5}
              rx="8.4"
              ry="6.2"
              transform={`rotate(-18 ${cx} ${47 - i * 1.5})`}
              fill="currentColor"
            />
            <line
              x1={cx + 7.4}
              y1={45 - i * 1.5}
              x2={cx + 7.4}
              y2="19"
              stroke="currentColor"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          </g>
        ))}
        <text
          x="34"
          y="13"
          textAnchor="middle"
          fill="currentColor"
          fontSize="13"
          fontWeight="700"
          fontFamily="'Jua', 'Noto Sans KR', sans-serif"
        >
          3
        </text>
      </svg>
    );
  }

  if (id === "tie") {
    // 붙임줄: 두 음표를 활 모양으로 이어 줌
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {[14, 46].map((cx) => (
          <g key={cx}>
            <ellipse
              cx={cx}
              cy="41"
              rx="10"
              ry="7.2"
              transform={`rotate(-18 ${cx} 41)`}
              fill="currentColor"
            />
            <line
              x1={cx + 8.8}
              y1="39"
              x2={cx + 8.8}
              y2="13"
              stroke="currentColor"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          </g>
        ))}
        <path
          d="M19 50 C24 58, 36 58, 41 50"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (id === "sixteenthRest") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="24" cy="20" r="5.2" fill="currentColor" />
        <path
          d="M25 22 C31 25, 36 21, 40 15 L29 50"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M31 33 C37 36, 41 34, 44 29"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (id === "dottedQuarter") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse
          cx="24"
          cy="47"
          rx="14.5"
          ry="10"
          transform="rotate(-18 24 47)"
          fill="currentColor"
        />
        <line x1="36.5" y1="45" x2="36.5" y2="9" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="46" cy="47" r="4.4" fill="currentColor" />
      </svg>
    );
  }

  if (id === "wholeRest") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <line x1="10" y1="24" x2="54" y2="24" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="20" y="24" width="24" height="12" rx="2" fill="currentColor" />
      </svg>
    );
  }
  if (id === "halfRest") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <line x1="10" y1="40" x2="54" y2="40" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
        <rect x="20" y="28" width="24" height="12" rx="2" fill="currentColor" />
      </svg>
    );
  }
  if (id === "quarterRest") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path
          d="M27 11 L38 24 L27 34 L38 45 C31 44, 24 47, 26 53 C28 57, 34 57, 36 55"
          fill="none"
          stroke="currentColor"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (id === "eighthRest") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <circle cx="24" cy="23" r="5.5" fill="currentColor" />
        <path
          d="M25 25 C31 28, 36 24, 40 18 L29 52"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {id === "whole" ? (
        <ellipse
          cx="32"
          cy="34"
          rx="18"
          ry="12.5"
          transform="rotate(-16 32 34)"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
        />
      ) : (
        <>
          <ellipse
            cx={id === "dottedHalf" ? 23 : 26}
            cy="47"
            rx="14.5"
            ry="10"
            transform={`rotate(-18 ${id === "dottedHalf" ? 23 : 26} 47)`}
            fill={hollow ? "none" : "currentColor"}
            stroke="currentColor"
            strokeWidth={hollow ? "4.5" : "0"}
          />
          <line
            x1={id === "dottedHalf" ? 36 : 39}
            y1="45"
            x2={id === "dottedHalf" ? 36 : 39}
            y2="9"
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {id === "dottedHalf" && <circle cx="47" cy="48" r="4.2" fill="currentColor" />}
          {(id === "eighth" || id === "sixteenth") && (
            <path d="M39 9 C52 12 55 23 43 33 C50 23 47 16 39 18 Z" fill="currentColor" />
          )}
          {id === "sixteenth" && (
            <path d="M39 22 C52 25 55 36 43 46 C50 36 47 29 39 31 Z" fill="currentColor" />
          )}
        </>
      )}
    </svg>
  );
}

export function drawSymbolCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  id: NoteSymbolId,
  s: number,
  color: string,
  glow = true
) {
  ctx.save();
  if (glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = 13;
  }
  ctx.fillStyle = color;
  ctx.strokeStyle = color;

  if (id === "wholeRest" || id === "halfRest") {
    const lineY = id === "wholeRest" ? y - 6 * s : y + 6 * s;
    ctx.lineWidth = 3.2 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 20 * s, lineY);
    ctx.lineTo(x + 20 * s, lineY);
    ctx.stroke();

    const rectY = id === "wholeRest" ? lineY : lineY - 11 * s;
    ctx.fillRect(x - 11 * s, rectY, 22 * s, 11 * s);
    ctx.restore();
    return;
  }

  if (id === "quarterRest") {
    ctx.lineWidth = 4.6 * s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 5 * s, y - 19 * s);
    ctx.lineTo(x + 7 * s, y - 6 * s);
    ctx.lineTo(x - 5 * s, y + 4 * s);
    ctx.lineTo(x + 6 * s, y + 14 * s);
    ctx.bezierCurveTo(x - 3 * s, y + 12 * s, x - 9 * s, y + 18 * s, x - 3 * s, y + 23 * s);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id === "eighthRest") {
    ctx.beginPath();
    ctx.arc(x - 6 * s, y - 10 * s, 4.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4 * s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 5 * s, y - 8 * s);
    ctx.quadraticCurveTo(x + 3 * s, y - 6 * s, x + 8 * s, y - 14 * s);
    ctx.lineTo(x - 2 * s, y + 18 * s);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id === "sixteenthRest") {
    ctx.beginPath();
    ctx.arc(x - 7 * s, y - 13 * s, 4.4 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.8 * s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 6 * s, y - 11 * s);
    ctx.quadraticCurveTo(x + 2 * s, y - 9 * s, x + 7 * s, y - 17 * s);
    ctx.lineTo(x - 2 * s, y + 17 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 1 * s, y - 3 * s);
    ctx.quadraticCurveTo(x + 7 * s, y + 0.5 * s, x + 10 * s, y - 6 * s);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (id === "triplet") {
    ctx.lineWidth = 3.6 * s;
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const cx = x + (i - 1) * 15 * s;
      const cy = y + 8 * s - i * 1.6 * s;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 7.4 * s, 5.4 * s, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 6.4 * s, cy - 1.5 * s);
      ctx.lineTo(cx + 6.4 * s, y - 26 * s);
      ctx.stroke();
    }
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y - 26 * s);
    ctx.lineTo(x + 22 * s, y - 26 * s);
    ctx.stroke();
    ctx.font = `${12 * s}px "Jua", "Noto Sans KR", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("3", x + 6 * s, y - 35 * s);
    ctx.restore();
    return;
  }

  if (id === "tie") {
    ctx.lineWidth = 3.4 * s;
    ctx.lineCap = "round";
    for (const dx of [-12 * s, 12 * s]) {
      ctx.beginPath();
      ctx.ellipse(x + dx, y, 9 * s, 6.6 * s, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + dx + 7.8 * s, y - 1.5 * s);
      ctx.lineTo(x + dx + 7.8 * s, y - 26 * s);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, y + 9 * s);
    ctx.bezierCurveTo(x - 4 * s, y + 17 * s, x + 4 * s, y + 17 * s, x + 8 * s, y + 9 * s);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const hollow = id === "whole" || id === "half" || id === "dottedHalf";
  const headX = id === "dottedHalf" ? x - 4 * s : x;
  if (id !== "whole") {
    const stemX = headX + 11.5 * s;
    const stemTop = y - 38 * s;
    ctx.lineWidth = 3.5 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(stemX, y - 2 * s);
    ctx.lineTo(stemX, stemTop);
    ctx.stroke();

    if (id === "eighth" || id === "sixteenth") {
      const offsets = id === "sixteenth" ? [0, 12.5] : [0];
      for (const off of offsets) {
        const fy = stemTop + off * s;
        ctx.beginPath();
        ctx.moveTo(stemX, fy);
        ctx.bezierCurveTo(stemX + 14 * s, fy + 3 * s, stemX + 16 * s, fy + 14 * s, stemX + 4 * s, fy + 24 * s);
        ctx.bezierCurveTo(stemX + 10 * s, fy + 14 * s, stemX + 7 * s, fy + 8 * s, stemX, fy + 10 * s);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  ctx.beginPath();
  ctx.ellipse(
    headX,
    y,
    (id === "whole" ? 15.5 : 13) * s,
    (id === "whole" ? 10.5 : 9) * s,
    -0.3,
    0,
    Math.PI * 2
  );
  if (hollow) {
    ctx.fillStyle = "rgba(10,15,46,0.45)";
    ctx.fill();
    ctx.lineWidth = 4.5 * s;
    ctx.stroke();
  } else {
    ctx.fill();
  }

  if (id === "dottedHalf" || id === "dottedQuarter") {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(headX + 20 * s, y + 2 * s, 3.8 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function createSimpleStaffNote(whiteIndex: number, clef: Clef = "treble"): StaffNote {
  const names = ["도", "레", "미", "파", "솔", "라", "시", "도"];
  const step = whiteIndex === 7 ? 0 : whiteIndex;
  const octave = whiteIndex === 7 ? 5 : 4;
  const semis = [0, 2, 4, 5, 7, 9, 11][step];
  return {
    name: names[whiteIndex] ?? "도",
    step,
    octave,
    clef,
    dia: step + octave * 7,
    midi: 12 * (octave + 1) + semis
  };
}
