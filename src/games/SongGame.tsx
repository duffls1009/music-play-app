import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { soundEngine } from "../audio/soundEngine";
import { createSimpleStaffNote, StaffCard } from "../components/MusicNotation";
import { WHITE_NOTES } from "../data/musicTheory";
import { SONG_CATEGORIES, SONGS } from "../data/songs";
import type { SongCategory } from "../types/music";

export interface SongGameHandle {
  handleKeyPress: (index: number, el: HTMLButtonElement | null) => void;
}

interface SongGameProps {
  songsCleared: Record<string, number>;
  anyKeyMode: boolean;
  onToggleAnyKey: () => void;
  initialSongId?: string;
  onAddStars: (n: number) => void;
  onRecordClear: (songId: string) => void;
  onQuestEvent?: (questId: string) => void;
  onHintKeyChange: (key: number | null) => void;
  onFlashKeys: (keys: number[]) => void;
  onShakeKey: (key: number) => void;
  onFloatNote: (el: HTMLElement | null, color: string) => void;
  onBurst: (el: HTMLElement | null) => void;
}

function findSongIndex(songRef?: string): number {
  if (!songRef) return 0;
  const wanted = songRef.trim().toLowerCase();
  const byId = SONGS.findIndex((s) => s.id.toLowerCase() === wanted);
  if (byId >= 0) return byId;
  const byTitle = SONGS.findIndex((s) => s.title.toLowerCase().includes(wanted));
  if (byTitle >= 0) return byTitle;
  const asNumber = Number(wanted);
  if (Number.isInteger(asNumber) && asNumber >= 1 && asNumber <= SONGS.length) {
    return asNumber - 1;
  }
  return 0;
}

function beatBadge(beat: number): string {
  if (beat === 0.25) return "¼";
  if (beat === 0.5) return "½";
  if (beat === 1.5) return "1½";
  if (beat === 2.5) return "2½";
  if (beat === 3.5) return "3½";
  if (Number.isInteger(beat)) return `${beat}박`;
  return String(beat);
}

export const SongGame = forwardRef<SongGameHandle, SongGameProps>(function SongGame(
  {
    songsCleared,
    anyKeyMode,
    onToggleAnyKey,
    initialSongId,
    onAddStars,
    onRecordClear,
    onQuestEvent,
    onHintKeyChange,
    onFlashKeys,
    onShakeKey,
    onFloatNote,
    onBurst
  },
  ref
) {
  const [songIdx, setSongIdx] = useState(() => findSongIndex(initialSongId));
  const [genreFilter, setGenreFilter] = useState<SongCategory | "all">(() =>
    initialSongId ? SONGS[findSongIndex(initialSongId)].category : "all"
  );
  const [pos, setPos] = useState(0);
  const [tempoScale, setTempoScale] = useState<0.75 | 1 | 1.25>(1);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [showMiniStaff, setShowMiniStaff] = useState(true);
  const [msg, setMsg] = useState("반짝이는 건반부터 눌러보세요!");

  const demoTimerRef = useRef<number | null>(null);
  const demoActiveRef = useRef(false);
  const anyKeyRef = useRef(anyKeyMode);
  anyKeyRef.current = anyKeyMode;

  const currentSong = SONGS[songIdx];
  const notes = currentSong.notes;
  const isDemo = demoStep !== null;

  const stopDemo = useCallback(() => {
    demoActiveRef.current = false;
    if (demoTimerRef.current !== null) {
      window.clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    setDemoStep(null);
  }, []);

  useEffect(() => {
    return () => {
      stopDemo();
    };
  }, [stopDemo]);

  useEffect(() => {
    if (finished || isDemo) {
      onHintKeyChange(null);
      return;
    }
    const target = notes[pos]?.note ?? null;
    onHintKeyChange(target);
  }, [finished, isDemo, notes, onHintKeyChange, pos]);

  const restartSong = useCallback(
    (nextIdx?: number) => {
      stopDemo();
      if (typeof nextIdx === "number") setSongIdx(nextIdx);
      setPos(0);
      setFinished(false);
      setMsg("반짝이는 건반부터 눌러보세요!");
    },
    [stopDemo]
  );

  const handleDemoToggle = () => {
    soundEngine.ensureAudio();
    if (demoActiveRef.current) {
      stopDemo();
      setMsg("이제 직접 눌러보세요!");
      return;
    }

    demoActiveRef.current = true;
    const effectiveBpm = currentSong.bpm * tempoScale;
    const beatMs = 60000 / effectiveBpm;
    setMsg("박자에 귀 기울이며 잘 들어보세요… ♪ (다시 누르면 멈춰요)");

    const playStep = (step: number) => {
      if (!demoActiveRef.current) return;
      if (step >= notes.length) {
        stopDemo();
        setMsg("이제 반짝이는 건반을 따라 눌러보세요!");
        return;
      }
      const item = notes[step];
      const durMs = Math.max(160, item.beat * beatMs);
      setDemoStep(step);
      soundEngine.playWhiteNote(item.note, 0, Math.max(0.45, (durMs / 1000) * 1.15));
      onFlashKeys([item.note]);
      demoTimerRef.current = window.setTimeout(() => playStep(step + 1), durMs);
    };

    playStep(0);
  };

  const handleKeyPress = useCallback(
    (i: number, el: HTMLButtonElement | null) => {
      const expected = notes[pos]?.note;
      const anyKey =
        anyKeyRef.current && !finished && !demoActiveRef.current && typeof expected === "number";
      // 아무 건반 모드: 어떤 건반을 눌러도 차례의 올바른 음이 연주된다
      const playedIdx = anyKey && expected !== undefined ? expected : i;
      soundEngine.playWhiteNote(playedIdx);
      onFloatNote(el, WHITE_NOTES[playedIdx].color);
      if (anyKey) onFlashKeys([playedIdx]);

      if (demoActiveRef.current) return;
      if (finished) {
        setMsg("노래를 완성했어요! 다른 장르의 곡도 골라볼까요?");
        return;
      }
      if (i === expected || anyKey) {
        const nextPos = pos + 1;
        setPos(nextPos);
        if (nextPos >= notes.length) {
          setFinished(true);
          onAddStars(3);
          onRecordClear(currentSong.id);
          onQuestEvent?.("song_clear");
          soundEngine.playFanfare();
          onBurst(el);
          setMsg("★ 노래 완성! 별 3개를 받았어요 ★");
        } else if (nextPos === Math.floor(notes.length / 2)) {
          setMsg("절반 왔어요! 계속 가볼까요? ♪");
        } else {
          setMsg(["좋아요!", "그렇죠!", "잘하고 있어요!", "음악이 흘러요 ♪"][nextPos % 4]);
        }
      } else {
        onShakeKey(i);
        setMsg(`괜찮아요. 반짝이는 ${WHITE_NOTES[expected].name} 건반을 눌러보세요.`);
      }
    },
    [currentSong.id, finished, notes, onAddStars, onBurst, onFlashKeys, onFloatNote, onQuestEvent, onRecordClear, onShakeKey, pos]
  );

  useImperativeHandle(ref, () => ({ handleKeyPress }), [handleKeyPress]);

  const focus = demoStep !== null ? demoStep : pos;
  const WIN = 8;
  const start = Math.max(0, Math.min(focus - 2, notes.length - WIN));
  const visibleSlice = notes.slice(start, Math.min(notes.length, start + WIN));
  const progressPct = Math.round((pos / notes.length) * 100);
  const currentTargetNote = notes[Math.min(focus, notes.length - 1)]?.note ?? 0;

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>노래 따라 치기</h2>
          <p className="lead" style={{ margin: 0 }}>
            동요·국악·클래식·세계 팝·K-Pop 스타일 <b>{SONGS.length}곡</b>을 반짝이는 건반으로 연주해요!
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            className={`ghost-btn${anyKeyMode ? " active-pill" : ""}`}
            aria-pressed={anyKeyMode}
            onClick={() => {
              soundEngine.ensureAudio();
              onToggleAnyKey();
            }}
          >
            {anyKeyMode ? "🐣 아무 건반 모드 켜짐" : "🐣 아무 건반 모드"}
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => setShowMiniStaff((prev) => !prev)}
          >
            {showMiniStaff ? "악보 숨기기" : "악보 함께 보기"}
          </button>
        </div>
      </div>

      {anyKeyMode && (
        <p className="msg" style={{ marginTop: 0 }}>
          🐣 아무 건반 모드: 어느 건반을 눌러도 차례의 바른 음이 나와요. 첫 성공의 기쁨을 맛볼 때 좋아요!
        </p>
      )}

      <div className="genre-tabs" role="tablist" aria-label="노래 장르 고르기">
        {SONG_CATEGORIES.map((cat) => {
          const count =
            cat.id === "all"
              ? SONGS.length
              : SONGS.filter((s) => s.category === cat.id).length;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={genreFilter === cat.id}
              className={`genre-tab${genreFilter === cat.id ? " active" : ""}`}
              onClick={() => {
                setGenreFilter(cat.id);
                if (cat.id !== "all" && SONGS[songIdx].category !== cat.id) {
                  const firstIdx = SONGS.findIndex((s) => s.category === cat.id);
                  if (firstIdx >= 0) restartSong(firstIdx);
                }
              }}
            >
              {cat.label} <small>{count}</small>
            </button>
          );
        })}
      </div>

      <div className="chips song-chips" role="group" aria-label="노래 고르기">
        {SONGS.map((s, idx) => {
          if (genreFilter !== "all" && s.category !== genreFilter) return null;
          const clearedCount = songsCleared[s.id] ?? 0;
          return (
            <button
              key={s.id}
              type="button"
              className={`chip${songIdx === idx ? " active" : ""}`}
              onClick={() => {
                soundEngine.ensureAudio();
                restartSong(idx);
              }}
            >
              {clearedCount > 0 ? "★ " : ""}
              {s.title}
            </button>
          );
        })}
      </div>

      {currentSong.originNote && (
        <p className="song-origin-note">
          🎼 {currentSong.originNote}
        </p>
      )}

      <div className="row spread" style={{ marginTop: 12 }}>
        <div className="row">
          <span className="pill">
            {currentSong.timeSig}박자 · <b>{currentSong.subtitle}</b>
          </span>
          <div className="seg" role="group" aria-label="데모 빠르기">
            {[
              { val: 0.75 as const, label: "느리게" },
              { val: 1 as const, label: "보통" },
              { val: 1.25 as const, label: "빠르게" }
            ].map((t) => (
              <button
                key={t.val}
                type="button"
                className={tempoScale === t.val ? "active" : ""}
                onClick={() => setTempoScale(t.val)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <button type="button" className="ghost-btn" onClick={handleDemoToggle}>
            {isDemo ? "■ 듣기 멈춤" : "▶ 박자 맞춰 듣기"}
          </button>
          <button type="button" className="ghost-btn" onClick={() => restartSong()}>
            처음부터
          </button>
        </div>
      </div>

      {showMiniStaff && !finished && (
        <div style={{ marginTop: 10 }}>
          <StaffCard
            note={createSimpleStaffNote(currentTargetNote, "treble")}
            compact
            highlightColor={WHITE_NOTES[currentTargetNote].color}
            revealName={WHITE_NOTES[currentTargetNote].name}
          />
        </div>
      )}

      <div className="seq" aria-hidden="true">
        {visibleSlice.map((item, offset) => {
          const i = start + offset;
          const isNow = i === focus && !finished;
          const isDone = i < pos && demoStep === null;
          const color = WHITE_NOTES[item.note].color;
          return (
            <div
              key={i}
              className={`n${isDone ? " done" : ""}${isNow ? " now" : ""}`}
              style={isNow ? { background: color } : undefined}
            >
              <i style={{ background: color }} />
              <span>{WHITE_NOTES[item.note].name}</span>
              <small className="n-beat">{beatBadge(item.beat)}</small>
            </div>
          );
        })}
      </div>

      <div className="progress-line">
        <i style={{ width: `${progressPct}%` }} />
      </div>

      <p className="msg" aria-live="polite">
        {msg}
      </p>
    </div>
  );
});
