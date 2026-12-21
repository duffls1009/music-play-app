import type { Accidental, Clef, NoteSymbolId, StaffNote } from "../types/music";

interface StaffCardProps {
  note: StaffNote;
  compact?: boolean;
  highlightColor?: string;
  revealName?: string | null;
  askText?: string;
}

export function AccidentalSvg({
  type,
  x,
  y,
  color = "#1f2744",
  scale = 1
}: {
  type: Accidental;
  x: number;
  y: number;
  color?: string;
  scale?: number;
}) {
  if (type === "sharp") {
    return (
      <g
        transform={`translate(${x}, ${y}) scale(${scale})`}
        stroke={color}
        strokeLinecap="round"
      >
        <line x1="-5" y1="-15" x2="-5" y2="15" strokeWidth="2.8" />
        <line x1="5" y1="-17" x2="5" y2="13" strokeWidth="2.8" />
        <line x1="-10" y1="-4" x2="10" y2="-8.5" strokeWidth="4.4" />
        <line x1="-10" y1="7.5" x2="10" y2="3" strokeWidth="4.4" />
      </g>
    );
  }
  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      stroke={color}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="-5" y1="-24" x2="-5" y2="6" strokeWidth="3.2" />
      <path d="M-5 -3 C4 -9, 11 -4, 5 3 C1 6, -2 6.5, -5 6" strokeWidth="3.2" />
    </g>
  );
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
        viewBox="0 0 320 196"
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

        {note.accidental && (
          <AccidentalSvg
            type={note.accidental}
            x={noteX - 30}
            y={y}
            color={noteFill}
            scale={1.08}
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
          <g transform={`translate(${noteX + 42}, ${Math.max(38, Math.min(154, y))})`}>
            <rect
              x={revealName.length > 1 ? -26 : -18}
              y="-15"
              width={revealName.length > 1 ? 52 : 36}
              height="30"
              rx="15"
              fill={noteFill}
            />
            <text
              x="0"
              y="5.5"
              textAnchor="middle"
              fill="#ffffff"
              fontSize="15"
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

// Standard treble key-signature diatonic indices (F5, C5, G5, D5 for sharps; B4, E5, A4, D5 for flats)
const TREBLE_SHARP_DIAS = [38, 35, 39, 36];
const TREBLE_FLAT_DIAS = [34, 37, 33, 36];
const BASS_SHARP_DIAS = [24, 21, 25, 22];
const BASS_FLAT_DIAS = [20, 23, 19, 22];

interface MultiNoteStaffCardProps {
  notes: StaffNote[];
  mode?: "melodic" | "harmonic";
  clef?: Clef;
  keySig?: { type: "sharp" | "flat"; count: number };
  askText?: string;
  highlightColor?: string;
}

export function MultiNoteStaffCard({
  notes,
  mode = "melodic",
  clef = "treble",
  keySig,
  askText,
  highlightColor = "#1f2744"
}: MultiNoteStaffCardProps) {
  const spacing = 18;
  const topY = 54;
  const bottomY = topY + spacing * 4; // 126
  const bottomDia = clef === "treble" ? 30 : 18;
  const topDia = bottomDia + 8;

  const keyDias =
    keySig && keySig.count > 0
      ? (clef === "treble"
          ? keySig.type === "sharp"
            ? TREBLE_SHARP_DIAS
            : TREBLE_FLAT_DIAS
          : keySig.type === "sharp"
            ? BASS_SHARP_DIAS
            : BASS_FLAT_DIAS
        ).slice(0, keySig.count)
      : [];

  const baseNoteX = keyDias.length > 0 ? 156 + keyDias.length * 14 : 185;
  const sortedNotes = [...notes].sort((a, b) => a.dia - b.dia);

  const renderLedgers = (dia: number, nx: number) => {
    const lines: number[] = [];
    if (dia < bottomDia) {
      for (let d = bottomDia - 2; d >= dia; d -= 2) {
        lines.push(bottomY - ((d - bottomDia) * spacing) / 2);
      }
    }
    if (dia > topDia) {
      for (let d = topDia + 2; d <= dia; d += 2) {
        lines.push(bottomY - ((d - bottomDia) * spacing) / 2);
      }
    }
    return lines.map((ly, i) => (
      <line
        key={`${nx}-${ly}-${i}`}
        x1={nx - 24}
        x2={nx + 24}
        y1={ly}
        y2={ly}
        stroke="#33415c"
        strokeWidth="2.3"
      />
    ));
  };

  return (
    <div className="staff-card multi">
      {askText && <p className="ask">{askText}</p>}
      <svg
        viewBox="0 0 320 196"
        role="img"
        aria-label={`${clef === "treble" ? "높은음자리표" : "낮은음자리표"} 악보`}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          const ly = topY + i * spacing;
          return (
            <line
              key={i}
              x1="44"
              x2="294"
              y1={ly}
              y2={ly}
              stroke="#33415c"
              strokeWidth="2.3"
              opacity="0.85"
            />
          );
        })}

        <g transform="translate(-8, 0)" color="#1f2744">
          {clef === "treble" ? <TrebleClefSvg /> : <BassClefSvg />}
        </g>

        {keySig &&
          keyDias.map((d, idx) => {
            const ky = bottomY - ((d - bottomDia) * spacing) / 2;
            const kx = 128 + idx * 17;
            return (
              <AccidentalSvg
                key={idx}
                type={keySig.type}
                x={kx}
                y={ky}
                color="#1f2744"
                scale={0.95}
              />
            );
          })}

        {mode === "melodic"
          ? notes.map((n, idx) => {
              const span = notes.length === 1 ? 0 : 72;
              const nx =
                notes.length === 1 ? baseNoteX + 18 : baseNoteX - span / 2 + idx * span + 18;
              const ny = bottomY - ((n.dia - bottomDia) * spacing) / 2;
              const stemDown = n.dia >= bottomDia + 4;
              return (
                <g key={`${n.dia}-${idx}`}>
                  {renderLedgers(n.dia, nx)}
                  {n.accidental && (
                    <AccidentalSvg
                      type={n.accidental}
                      x={nx - 27}
                      y={ny}
                      color={highlightColor}
                      scale={0.96}
                    />
                  )}
                  <line
                    x1={stemDown ? nx - 12 : nx + 12}
                    x2={stemDown ? nx - 12 : nx + 12}
                    y1={ny}
                    y2={stemDown ? ny + 52 : ny - 52}
                    stroke={highlightColor}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <ellipse
                    cx={nx}
                    cy={ny}
                    rx="14"
                    ry="9.8"
                    fill={highlightColor}
                    transform={`rotate(-16 ${nx} ${ny})`}
                  />
                </g>
              );
            })
          : sortedNotes.length > 0 && (
              <g>
                {sortedNotes.map((n, idx) => {
                  const prev = sortedNotes[idx - 1];
                  const isSecondFromPrev = prev && n.dia - prev.dia === 1;
                  const nx = baseNoteX + 18 + (isSecondFromPrev ? 24 : 0);
                  const ny = bottomY - ((n.dia - bottomDia) * spacing) / 2;
                  return (
                    <g key={`${n.dia}-${idx}`}>
                      {renderLedgers(n.dia, nx)}
                      {n.accidental && (
                        <AccidentalSvg
                          type={n.accidental}
                          x={baseNoteX - 10 - (idx % 2) * 16}
                          y={ny}
                          color={highlightColor}
                          scale={0.96}
                        />
                      )}
                      <ellipse
                        cx={nx}
                        cy={ny}
                        rx="14"
                        ry="9.8"
                        fill={highlightColor}
                        transform={`rotate(-16 ${nx} ${ny})`}
                      />
                    </g>
                  );
                })}
                {(() => {
                  const lowY = bottomY - ((sortedNotes[0].dia - bottomDia) * spacing) / 2;
                  const highY =
                    bottomY -
                    ((sortedNotes[sortedNotes.length - 1].dia - bottomDia) * spacing) / 2;
                  const stemX = baseNoteX + 18 + 12;
                  return (
                    <line
                      x1={stemX}
                      x2={stemX}
                      y1={lowY}
                      y2={Math.min(highY - 46, lowY - 58)}
                      stroke={highlightColor}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  );
                })()}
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
        <circle cx="24" cy="18" r="4.8" fill="currentColor" />
        <circle cx="20" cy="31" r="4.8" fill="currentColor" />
        <path
          d="M25 20 C31 23, 36 19, 40 13 L28 53"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M21 33 C27 36, 32 32, 36 26"
          fill="none"
          stroke="currentColor"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (id === "dottedQuarter") {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <ellipse
          cx="24"
          cy="50"
          rx="14.5"
          ry="10"
          transform="rotate(-18 24 50)"
          fill="currentColor"
        />
        <line x1="36.5" y1="48" x2="36.5" y2="6" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" />
        <circle cx="46" cy="50" r="4.4" fill="currentColor" />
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
            cy="50"
            rx="14.5"
            ry="10"
            transform={`rotate(-18 ${id === "dottedHalf" ? 23 : 26} 50)`}
            fill={hollow ? "none" : "currentColor"}
            stroke="currentColor"
            strokeWidth={hollow ? "4.5" : "0"}
          />
          <line
            x1={id === "dottedHalf" ? 36 : 39}
            y1="48"
            x2={id === "dottedHalf" ? 36 : 39}
            y2="6"
            stroke="currentColor"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {id === "dottedHalf" && <circle cx="47" cy="51" r="4.2" fill="currentColor" />}
          {(id === "eighth" || id === "sixteenth") && (
            <path d="M39 6 C53 9 56 18 46 25 C51 17 48 13 39 14 Z" fill="currentColor" />
          )}
          {id === "sixteenth" && (
            <path d="M39 19 C53 22 56 31 46 38 C51 30 48 26 39 27 Z" fill="currentColor" />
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
    ctx.shadowBlur = 8;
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
    ctx.arc(x - 6 * s, y - 13 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - 10 * s, y - 1 * s, 4.2 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3.8 * s;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 5 * s, y - 11 * s);
    ctx.quadraticCurveTo(x + 2 * s, y - 8 * s, x + 8 * s, y - 17 * s);
    ctx.lineTo(x - 3 * s, y + 19 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 9 * s, y + 1 * s);
    ctx.quadraticCurveTo(x - 2 * s, y + 4 * s, x + 4 * s, y - 4 * s);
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
    const stemTop = y - 42 * s;
    ctx.lineWidth = 3.5 * s;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(stemX, y - 2 * s);
    ctx.lineTo(stemX, stemTop);
    ctx.stroke();

    if (id === "eighth" || id === "sixteenth") {
      const offsets = id === "sixteenth" ? [0, 11.5] : [0];
      for (const off of offsets) {
        const fy = stemTop + off * s;
        ctx.beginPath();
        ctx.moveTo(stemX, fy);
        ctx.bezierCurveTo(
          stemX + 14 * s,
          fy + 2.5 * s,
          stemX + 16 * s,
          fy + 10.5 * s,
          stemX + 6 * s,
          fy + 16.5 * s
        );
        ctx.bezierCurveTo(
          stemX + 10.5 * s,
          fy + 10 * s,
          stemX + 7.5 * s,
          fy + 6.5 * s,
          stemX,
          fy + 7.5 * s
        );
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
