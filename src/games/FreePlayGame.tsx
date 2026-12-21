import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { soundEngine } from "../audio/soundEngine";
import { createSimpleStaffNote, StaffCard } from "../components/MusicNotation";
import { CHORDS, mkNote, WHITE_NOTES } from "../data/musicTheory";
import type { InstrumentTimbre, StaffNote } from "../types/music";

export interface FreePlayHandle {
  handleWhitePress: (index: number, el: HTMLButtonElement | null) => void;
  handleBlackPress: (midi: number, freq: number, name: string, el: HTMLButtonElement | null) => void;
}

interface FreePlayGameProps {
  timbre: InstrumentTimbre;
  showKeyLabels: boolean;
  onChangeTimbre: (timbre: InstrumentTimbre) => void;
  onToggleKeyLabels: () => void;
  onFlashKeys: (keys: number[]) => void;
  onFloatNote: (el: HTMLElement | null, color: string) => void;
}

interface RecordedEvent {
  type: "white" | "black";
  whiteIndex?: number;
  midi: number;
  freq: number;
  label: string;
  atMs: number;
}

function midiToSharpStaffNote(midi: number): StaffNote {
  const map: Record<number, number> = { 61: 0, 63: 1, 66: 3, 68: 4, 70: 5 };
  const step = map[midi] ?? 0;
  return mkNote(step, 4, "treble", "sharp");
}

export const FreePlayGame = forwardRef<FreePlayHandle, FreePlayGameProps>(function FreePlayGame(
  { timbre, showKeyLabels, onChangeTimbre, onToggleKeyLabels, onFlashKeys, onFloatNote },
  ref
) {
  const [lastNote, setLastNote] = useState<StaffNote>(() => createSimpleStaffNote(0, "treble"));
  const [lastColor, setLastColor] = useState<string>(WHITE_NOTES[0].color);
  const [lastLabel, setLastLabel] = useState("도");
  const [msg, setMsg] = useState("위 화음 버튼도 눌러보세요. 소리가 잘 어울리죠?");

  // Visual metronome
  const [metroOn, setMetroOn] = useState(false);
  const [bpm, setBpm] = useState(96);
  const [metroBeat, setMetroBeat] = useState(0);

  // Simple recorder
  const [recording, setRecording] = useState(false);
  const [playingBack, setPlayingBack] = useState(false);
  const [recorded, setRecorded] = useState<RecordedEvent[]>([]);
  const recordStartRef = useRef(0);
  const playbackTimersRef = useRef<number[]>([]);

  const clearPlaybackTimers = useCallback(() => {
    for (const id of playbackTimersRef.current) window.clearTimeout(id);
    playbackTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearPlaybackTimers();
    };
  }, [clearPlaybackTimers]);

  useEffect(() => {
    if (!metroOn) return;
    soundEngine.ensureAudio();
    let beat = 0;
    soundEngine.playMetronome(true);
    setMetroBeat(0);

    const id = window.setInterval(() => {
      beat = (beat + 1) % 4;
      setMetroBeat(beat);
      soundEngine.playMetronome(beat === 0);
    }, Math.round(60000 / bpm));

    return () => window.clearInterval(id);
  }, [bpm, metroOn]);

  const recordEvent = useCallback(
    (ev: Omit<RecordedEvent, "atMs">) => {
      if (!recording) return;
      const now = performance.now();
      setRecorded((prev) => {
        if (prev.length >= 60) return prev;
        const base = prev.length === 0 ? now : recordStartRef.current;
        if (prev.length === 0) recordStartRef.current = now;
        return [...prev, { ...ev, atMs: now - base }];
      });
    },
    [recording]
  );

  const handleWhitePress = useCallback(
    (i: number, el: HTMLButtonElement | null) => {
      soundEngine.playWhiteNote(i);
      onFloatNote(el, WHITE_NOTES[i].color);
      setLastNote(createSimpleStaffNote(i, "treble"));
      setLastColor(WHITE_NOTES[i].color);
      setLastLabel(WHITE_NOTES[i].name);
      setMsg(`${WHITE_NOTES[i].name}${i === 7 ? " (높은 도)" : ""} 소리예요 ♪`);
      recordEvent({
        type: "white",
        whiteIndex: i,
        midi: WHITE_NOTES[i].midi,
        freq: WHITE_NOTES[i].freq,
        label: WHITE_NOTES[i].name
      });
    },
    [onFloatNote, recordEvent]
  );

  const handleBlackPress = useCallback(
    (midi: number, freq: number, name: string, el: HTMLButtonElement | null) => {
      soundEngine.playTone(freq, 0, 1.35, 0.46);
      onFloatNote(el, "#8338ec");
      setLastNote(midiToSharpStaffNote(midi));
      setLastColor("#8338ec");
      setLastLabel(name);
      setMsg(`${name} 검은 건반 소리예요 ♯`);
      recordEvent({
        type: "black",
        midi,
        freq,
        label: name
      });
    },
    [onFloatNote, recordEvent]
  );

  useImperativeHandle(
    ref,
    () => ({ handleWhitePress, handleBlackPress }),
    [handleBlackPress, handleWhitePress]
  );

  const handleStartRecord = () => {
    soundEngine.ensureAudio();
    clearPlaybackTimers();
    setPlayingBack(false);
    if (recording) {
      setRecording(false);
      setMsg(
        recorded.length > 0
          ? `${recorded.length}개의 음을 녹음했어요! ▶ 다시 듣기를 눌러보세요.`
          : "녹음을 멈췄어요."
      );
      return;
    }
    setRecorded([]);
    recordStartRef.current = performance.now();
    setRecording(true);
    setMsg("🔴 녹음 중! 자유롭게 건반을 연주해보세요. (최대 60음)");
  };

  const handlePlayback = () => {
    if (recorded.length === 0 || playingBack) return;
    soundEngine.ensureAudio();
    clearPlaybackTimers();
    setPlayingBack(true);
    setMsg("내 연주를 들려주고 있어요… ♪");

    const maxAt = recorded[recorded.length - 1].atMs;
    recorded.forEach((ev) => {
      const tid = window.setTimeout(() => {
        if (ev.type === "white" && typeof ev.whiteIndex === "number") {
          soundEngine.playWhiteNote(ev.whiteIndex);
          onFlashKeys([ev.whiteIndex]);
          setLastNote(createSimpleStaffNote(ev.whiteIndex, "treble"));
          setLastColor(WHITE_NOTES[ev.whiteIndex].color);
          setLastLabel(ev.label);
        } else {
          soundEngine.playTone(ev.freq, 0, 1.3, 0.46);
          setLastNote(midiToSharpStaffNote(ev.midi));
          setLastColor("#8338ec");
          setLastLabel(ev.label);
        }
      }, ev.atMs);
      playbackTimersRef.current.push(tid);
    });

    const endTid = window.setTimeout(() => {
      setPlayingBack(false);
      setMsg("방금 연주가 정말 멋졌어요 ★");
    }, maxAt + 600);
    playbackTimersRef.current.push(endTid);
  };

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>자유 연주</h2>
          <p className="lead" style={{ margin: 0 }}>
            건반을 마음대로 눌러보세요. 검은 건반도 소리가 나고, 오선지에 음표가 그려져요!
          </p>
        </div>
        <div className="row">
          <div className="seg" role="group" aria-label="악기 음색 고르기">
            {[
              { id: "piano" as const, label: "피아노" },
              { id: "marimba" as const, label: "실로폰" },
              { id: "organ" as const, label: "오르간" }
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                className={timbre === item.id ? "active" : ""}
                onClick={() => {
                  soundEngine.ensureAudio();
                  onChangeTimbre(item.id);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="ghost-btn"
            aria-pressed={showKeyLabels}
            onClick={onToggleKeyLabels}
          >
            {showKeyLabels ? "계이름 숨기기" : "계이름 보이기"}
          </button>
        </div>
      </div>

      <div className="free-grid">
        <StaffCard
          note={lastNote}
          compact
          highlightColor={lastColor}
          revealName={lastLabel}
        />

        <div className="free-tools">
          <div className="tool-card">
            <div className="row spread">
              <strong>⏱ 박자 메트로놈 ({bpm} BPM)</strong>
              <button
                type="button"
                className={`ghost-btn${metroOn ? " active-pill" : ""}`}
                onClick={() => setMetroOn((prev) => !prev)}
              >
                {metroOn ? "■ 끄기" : "▶ 켜기"}
              </button>
            </div>
            <div className="row spread" style={{ marginTop: 10 }}>
              <div className="row" style={{ gap: 6 }}>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setBpm((b) => Math.max(60, b - 8))}
                >
                  − 느리게
                </button>
                <button
                  type="button"
                  className="mini-btn"
                  onClick={() => setBpm((b) => Math.min(144, b + 8))}
                >
                  + 빠르게
                </button>
              </div>
              <div className="beat-lamps" aria-hidden="true">
                {[0, 1, 2, 3].map((b) => (
                  <span key={b} className={`beat-lamp${metroOn && metroBeat === b ? " on" : ""}`} />
                ))}
              </div>
            </div>
          </div>

          <div className="tool-card">
            <div className="row spread">
              <strong>🎙 내 연주 녹음 ({recorded.length}음)</strong>
              <div className="row" style={{ gap: 6 }}>
                <button
                  type="button"
                  className={`ghost-btn${recording ? " rec-on" : ""}`}
                  onClick={handleStartRecord}
                >
                  {recording ? "■ 녹음 끝" : "● 녹음"}
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  disabled={recorded.length === 0 || recording || playingBack}
                  onClick={handlePlayback}
                >
                  ▶ 다시 듣기
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="chords">
        {CHORDS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            className="chord-btn"
            style={{ background: ch.color }}
            onClick={() => {
              soundEngine.ensureAudio();
              soundEngine.playChordMidis(ch.midis);
              ch.whiteKeys.forEach((wk, k) => {
                window.setTimeout(() => onFlashKeys([wk]), k * 85);
              });
              setMsg(`${ch.label}이에요! ${ch.sub}가 함께 울려요 ♪`);
            }}
          >
            {ch.label}
            <small>{ch.sub}</small>
          </button>
        ))}
      </div>

      <p className="msg" aria-live="polite">
        {msg}
      </p>
    </div>
  );
});
