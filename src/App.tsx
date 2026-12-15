import { useCallback, useEffect, useRef, useState } from "react";
import { bgmPlayer } from "./audio/bgmPlayer";
import { soundEngine } from "./audio/soundEngine";
import { FxLayer, useStageFx } from "./components/FxLayer";
import { PianoKeyboard } from "./components/PianoKeyboard";
import { SettingsModal } from "./components/SettingsModal";
import { EarGame, type EarGameHandle } from "./games/EarGame";
import { FreePlayGame, type FreePlayHandle } from "./games/FreePlayGame";
import { MoleGame } from "./games/MoleGame";
import { NoteShooterGame } from "./games/NoteShooterGame";
import { RhythmGame } from "./games/RhythmGame";
import { SongGame, type SongGameHandle } from "./games/SongGame";
import { useAppStore } from "./store/useAppStore";
import type { GameMode } from "./types/music";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const MODES: Array<{ id: GameMode; ico: string; name: string; desc: string }> = [
  { id: "mole", ico: "♩", name: "두더지 잡기", desc: "악보 보고 계이름 찾기" },
  { id: "shoot", ico: "➤", name: "음표·쉼표 슈팅", desc: "같은 기호 발사해서 맞히기" },
  { id: "ear", ico: "♫", name: "소리 맞히기", desc: "귀로 듣고 건반 찾기" },
  { id: "song", ico: "♪", name: "동요 따라 치기", desc: "9곡 박자 맞춰 연주" },
  { id: "rhythm", ico: "★", name: "리듬 & 박자", desc: "별 잡기 · 박자 퀴즈" },
  { id: "free", ico: "♬", name: "자유 연주", desc: "음색·메트로놈·녹음" }
];

const PIANO_HINTS: Record<"ear" | "song" | "free", string> = {
  ear: "소리를 듣고, 같은 소리의 건반을 눌러보세요. (키보드 A S D F G H J K)",
  song: "반짝이는 건반을 순서대로 눌러보세요. (키보드 A S D F G H J K)",
  free: "건반을 톡톡 눌러보세요. 검은 건반도 소리가 나요! (키보드 A S D F G H J K)"
};

export function App() {
  const {
    progress,
    addStars,
    recordMoleClear,
    recordShootResult,
    recordEarBest,
    recordSongClear,
    recordRhythmChallenge,
    recordRhythmMelodyClear,
    recordBeatQuizBest,
    updateSettings,
    resetProgress
  } = useAppStore();

  const [mode, setMode] = useState<GameMode>("mole");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [starPop, setStarPop] = useState(false);

  // Shared piano states
  const [earDimAfter, setEarDimAfter] = useState<number | null>(5);
  const [songHintKey, setSongHintKey] = useState<number | null>(null);
  const [flashKeys, setFlashKeys] = useState<number[]>([]);
  const [shakeKey, setShakeKey] = useState<number | null>(null);

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installDismissed, setInstallDismissed] = useState(false);

  const earRef = useRef<EarGameHandle | null>(null);
  const songRef = useRef<SongGameHandle | null>(null);
  const freeRef = useRef<FreePlayHandle | null>(null);

  const { stageRef, items: fxItems, spawnFloatNote, spawnBurst } = useStageFx();

  // Sync audio & BGM settings
  useEffect(() => {
    soundEngine.configure({
      muted: progress.settings.muted,
      volume: progress.settings.volume,
      timbre: progress.settings.timbre
    });
    bgmPlayer.configure({
      enabled: progress.settings.bgmEnabled,
      volume: progress.settings.bgmVolume,
      muted: progress.settings.muted
    });
  }, [
    progress.settings.bgmEnabled,
    progress.settings.bgmVolume,
    progress.settings.muted,
    progress.settings.timbre,
    progress.settings.volume
  ]);

  // Ensure BGM stays silent in pitch-learning / free piano modes
  useEffect(() => {
    if (mode === "ear" || mode === "song" || mode === "free") {
      bgmPlayer.stop();
    }
  }, [mode]);

  useEffect(() => {
    return () => bgmPlayer.stop();
  }, []);

  // Sync theme attribute on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (progress.settings.theme === "auto") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", progress.settings.theme);
    }
  }, [progress.settings.theme]);

  // Capture PWA install prompt
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, []);

  const handleAddStars = useCallback(
    (n: number) => {
      if (n <= 0) return;
      addStars(n);
      setStarPop(false);
      window.requestAnimationFrame(() => setStarPop(true));
    },
    [addStars]
  );

  const handleFlashKeys = useCallback((keys: number[]) => {
    setFlashKeys([...keys]);
  }, []);

  const handleShakeKey = useCallback((key: number) => {
    setShakeKey(null);
    window.requestAnimationFrame(() => setShakeKey(key));
    window.setTimeout(() => setShakeKey(null), 420);
  }, []);

  const handleWhitePress = useCallback(
    (index: number, el: HTMLButtonElement | null) => {
      soundEngine.ensureAudio();
      if (mode === "ear") earRef.current?.handleKeyPress(index, el);
      else if (mode === "song") songRef.current?.handleKeyPress(index, el);
      else if (mode === "free") freeRef.current?.handleWhitePress(index, el);
    },
    [mode]
  );

  const handleBlackPress = useCallback(
    (midi: number, freq: number, name: string, el: HTMLButtonElement | null) => {
      soundEngine.ensureAudio();
      if (mode === "free") {
        freeRef.current?.handleBlackPress(midi, freq, name, el);
      }
    },
    [mode]
  );

  // Desktop keyboard A..K for piano modes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || settingsOpen) return;
      if (mode !== "ear" && mode !== "song" && mode !== "free") return;
      const idx = "asdfghjk".indexOf(e.key.toLowerCase());
      if (idx >= 0) {
        handleWhitePress(idx, null);
        handleFlashKeys([idx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleFlashKeys, handleWhitePress, mode, settingsOpen]);

  const showPiano = mode === "ear" || mode === "song" || mode === "free";

  return (
    <div className="wrap">
      {installPrompt && !installDismissed && (
        <div className="install-banner" role="region" aria-label="앱 설치 안내">
          <span>📱 홈 화면에 &apos;피아노 놀이방&apos; 앱을 설치하면 오프라인에서도 바로 실행돼요!</span>
          <div className="install-actions">
            <button
              type="button"
              className="install-cta"
              onClick={async () => {
                await installPrompt.prompt();
                await installPrompt.userChoice;
                setInstallPrompt(null);
              }}
            >
              앱 설치하기
            </button>
            <button
              type="button"
              className="install-dismiss"
              onClick={() => setInstallDismissed(true)}
            >
              나중에
            </button>
          </div>
        </div>
      )}

      <header className="top">
        <div>
          <h1>
            <span className="note">♪</span> 피아노 놀이방
          </h1>
          <p>악보, 음표·쉼표, 청음, 동요, 리듬까지 신나게 놀며 배워요!</p>
        </div>

        <div className="top-actions">
          <button
            type="button"
            className="icon-pill"
            aria-label={progress.settings.muted ? "소리 켜기" : "소리 끄기"}
            onClick={() => {
              soundEngine.ensureAudio();
              updateSettings({ muted: !progress.settings.muted });
            }}
          >
            {progress.settings.muted ? "🔇 음소거" : "🔊 소리 켜짐"}
          </button>

          <button
            type="button"
            className="icon-pill"
            aria-label={progress.settings.bgmEnabled ? "배경음악 끄기" : "배경음악 켜기"}
            onClick={() => {
              soundEngine.ensureAudio();
              updateSettings({ bgmEnabled: !progress.settings.bgmEnabled });
            }}
          >
            {progress.settings.bgmEnabled ? "🎶 배경음악 켜짐" : "🎶 배경음악 꺼짐"}
          </button>

          <button
            type="button"
            className="icon-pill"
            aria-label="설정 및 내 기록 보기"
            onClick={() => setSettingsOpen(true)}
          >
            ⚙ 설정·기록
          </button>

          <div className={`star-bank${starPop ? " pop" : ""}`} aria-live="polite">
            <span className="star">★</span>
            <span>{progress.totalStars}</span>
            <small>모은 별</small>
          </div>
        </div>
      </header>

      <nav className="modes" aria-label="게임 고르기">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`mode-btn${mode === m.id ? " active" : ""}`}
            data-mode={m.id}
            onClick={() => {
              soundEngine.ensureAudio();
              setMode(m.id);
            }}
          >
            <span className="ico">{m.ico}</span>
            <span className="nm">{m.name}</span>
            <span className="ds">{m.desc}</span>
          </button>
        ))}
      </nav>

      <section className="stage" ref={stageRef}>
        <FxLayer items={fxItems} />

        {mode === "mole" && (
          <MoleGame
            clearedMap={progress.moleCleared}
            onAddStars={handleAddStars}
            onRecordClear={recordMoleClear}
            onBurst={spawnBurst}
          />
        )}

        {mode === "shoot" && (
          <NoteShooterGame
            fireMode={progress.settings.shootFireMode}
            onChangeFireMode={(shootFireMode) => updateSettings({ shootFireMode })}
            onAddStars={handleAddStars}
            onRecordResult={recordShootResult}
          />
        )}

        {mode === "ear" && (
          <EarGame
            ref={earRef}
            bestMap={progress.earBest}
            onAddStars={handleAddStars}
            onRecordBest={recordEarBest}
            onFloatNote={spawnFloatNote}
            onBurst={spawnBurst}
            onLevelChange={(lv) => setEarDimAfter(lv)}
            onShakeKey={handleShakeKey}
          />
        )}

        {mode === "song" && (
          <SongGame
            ref={songRef}
            songsCleared={progress.songsCleared}
            onAddStars={handleAddStars}
            onRecordClear={recordSongClear}
            onHintKeyChange={setSongHintKey}
            onFlashKeys={handleFlashKeys}
            onShakeKey={handleShakeKey}
            onFloatNote={spawnFloatNote}
            onBurst={spawnBurst}
          />
        )}

        {mode === "rhythm" && (
          <RhythmGame
            rhythmBest={progress.rhythmBest}
            onAddStars={handleAddStars}
            onRecordChallenge={recordRhythmChallenge}
            onRecordMelodyClear={recordRhythmMelodyClear}
            onRecordBeatQuizBest={recordBeatQuizBest}
            onBurst={spawnBurst}
          />
        )}

        {mode === "free" && (
          <FreePlayGame
            ref={freeRef}
            timbre={progress.settings.timbre}
            showKeyLabels={progress.settings.showKeyLabels}
            onChangeTimbre={(timbre) => updateSettings({ timbre })}
            onToggleKeyLabels={() =>
              updateSettings({ showKeyLabels: !progress.settings.showKeyLabels })
            }
            onFlashKeys={handleFlashKeys}
            onFloatNote={spawnFloatNote}
          />
        )}

        {showPiano && (
          <PianoKeyboard
            hintKey={mode === "song" ? songHintKey : null}
            dimAfter={mode === "ear" ? earDimAfter : null}
            enableBlacks={mode === "free"}
            hideLabels={mode === "free" && !progress.settings.showKeyLabels}
            flashKeys={flashKeys}
            shakeKey={shakeKey}
            hintText={PIANO_HINTS[mode]}
            onWhitePress={handleWhitePress}
            onBlackPress={handleBlackPress}
          />
        )}
      </section>

      <SettingsModal
        open={settingsOpen}
        progress={progress}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onResetProgress={resetProgress}
      />
    </div>
  );
}

export default App;
