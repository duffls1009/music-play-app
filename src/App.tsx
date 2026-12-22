import { useCallback, useEffect, useRef, useState } from "react";
import { bgmPlayer } from "./audio/bgmPlayer";
import { soundEngine } from "./audio/soundEngine";
import { FxLayer, useStageFx } from "./components/FxLayer";
import { GrowthHubModal, type GrowthTab } from "./components/GrowthHubModal";
import { PianoKeyboard } from "./components/PianoKeyboard";
import { SettingsModal } from "./components/SettingsModal";
import { getDailyQuests, getRankInfo, getTodayKey, MUSIC_BADGES } from "./data/learningMeta";
import { EarGame } from "./games/EarGame";
import { FreePlayGame, type FreePlayHandle } from "./games/FreePlayGame";
import { MoleGame } from "./games/MoleGame";
import { NoteShooterGame } from "./games/NoteShooterGame";
import { RhythmGame } from "./games/RhythmGame";
import { SongGame, type SongGameHandle } from "./games/SongGame";
import { ChallengeGame } from "./games/ChallengeGame";
import { useAppStore } from "./store/useAppStore";
import type { EarTrack, GameMode } from "./types/music";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const MODES: Array<{ id: GameMode; ico: string; name: string; desc: string }> = [
  { id: "mole", ico: "♩", name: "두더지 잡기", desc: "악보 보고 계이름 찾기" },
  { id: "shoot", ico: "➤", name: "음표·쉼표 슈팅", desc: "같은 기호 발사해서 맞히기" },
  { id: "ear", ico: "♫", name: "소리 맞히기", desc: "귀로 듣고 건반 찾기" },
  { id: "song", ico: "♪", name: "노래 따라 치기", desc: "동요·국악·클래식·팝·K-Pop" },
  { id: "rhythm", ico: "★", name: "리듬 & 박자", desc: "음표·쉼표 박자 트레이닝" },
  { id: "free", ico: "♬", name: "자유 연주", desc: "음색·메트로놈·녹음" },
  { id: "challenge", ico: "⚡", name: "음악 챌린지", desc: "음정·화음·조표·기호" }
];

const PIANO_HINTS: Record<"song" | "free", string> = {
  song: "반짝이는 건반을 순서대로 눌러보세요. (키보드 A S D F G H J K)",
  free: "건반을 톡톡 눌러보세요. 검은 건반도 소리가 나요! (키보드 A S D F G H J K)"
};

/**
 * 선생님이 링크/QR로 숙제를 지정할 때 쓰는 주소 파라미터.
 *   ?game=mole&level=7   ?game=shoot&stage=10   ?game=rhythm&stage=7
 *   ?game=ear&track=harmony&stage=3   ?game=song&song=ohsusanna
 * `?level=7` 만 있으면 두더지, `?song=id` 만 있으면 동요로 바로 열린다.
 */
const GAME_ALIASES: Record<string, GameMode> = {
  mole: "mole",
  두더지: "mole",
  두더지잡기: "mole",
  shoot: "shoot",
  슈팅: "shoot",
  note: "shoot",
  ear: "ear",
  청음: "ear",
  소리: "ear",
  song: "song",
  동요: "song",
  노래: "song",
  rhythm: "rhythm",
  리듬: "rhythm",
  free: "free",
  자유: "free",
  자유연주: "free",
  challenge: "challenge",
  챌린지: "challenge",
  심화: "challenge"
};

interface LaunchParams {
  mode: GameMode | null;
  moleLevel?: number;
  stage?: number;
  earTrack?: EarTrack;
  songId?: string;
}

function parseLaunchParams(): LaunchParams {
  if (typeof window === "undefined") return { mode: null };
  const params = new URLSearchParams(window.location.search);
  const rawGame = (params.get("game") ?? params.get("mode") ?? "").trim().toLowerCase();
  const alias = GAME_ALIASES[rawGame] ?? null;

  const levelRaw = (params.get("level") ?? "").trim();
  const moleLevel = /^\d+$/.test(levelRaw) ? Number(levelRaw) : undefined;
  const stageRaw = (params.get("stage") ?? "").trim();
  const stage = /^\d+$/.test(stageRaw) ? Number(stageRaw) : undefined;
  const trackRaw = (params.get("track") ?? "").trim().toLowerCase();
  const earTrack: EarTrack | undefined =
    trackRaw === "harmony" || trackRaw === "화음" || trackRaw === "chord"
      ? "harmony"
      : trackRaw === "melody" || trackRaw === "단음" || trackRaw === "선율"
        ? "melody"
        : undefined;
  const songId = params.get("song")?.trim() || undefined;

  const mode = alias ?? (moleLevel ? "mole" : stage ? "shoot" : songId ? "song" : null);
  return { mode, moleLevel, stage, earTrack, songId };
}

export function App() {
  const {
    progress,
    addStars,
    recordMoleClear,
    recordShootResult,
    recordSongClear,
    recordBeatQuizBest,
    recordRhythmStage,
    recordEarAnswer,
    recordEarRound,
    recordNoteMastery,
    recordSymbolMastery,
    recordQuestProgress,
    claimDailyQuest,
    recordChallengeBest,
    updateSettings,
    resetProgress,
    importProgress
  } = useAppStore();

  const [launch] = useState<LaunchParams>(() => parseLaunchParams());
  const [mode, setMode] = useState<GameMode>(() => launch.mode ?? "mole");
  // 링크로 지정된 레벨·단계·곡은 처음 한 번만 적용한다
  const [launchTarget, setLaunchTarget] = useState<{
    moleLevel?: number;
    stage?: number;
    earTrack?: EarTrack;
    songId?: string;
  }>(() => ({
    moleLevel: launch.moleLevel,
    stage: launch.stage,
    earTrack: launch.earTrack,
    songId:
      launch.songId ??
      (launch.mode === "song" && launch.moleLevel ? String(launch.moleLevel) : undefined)
  }));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [growthOpen, setGrowthOpen] = useState(false);
  const [growthTab, setGrowthTab] = useState<GrowthTab>("missions");
  const [badgeToast, setBadgeToast] = useState<string | null>(null);
  const [screenLocked, setScreenLocked] = useState(false);
  const [starPop, setStarPop] = useState(false);

  const prevBadgesRef = useRef<string[]>(progress.unlockedBadges);

  useEffect(() => {
    if (!launchTarget.moleLevel && !launchTarget.stage && !launchTarget.songId) return;
    setLaunchTarget({ moleLevel: undefined, stage: undefined, songId: undefined });
  }, [launchTarget]);

  // Shared piano states
  const [songHintKey, setSongHintKey] = useState<number | null>(null);
  const [flashKeys, setFlashKeys] = useState<number[]>([]);
  const [shakeKey, setShakeKey] = useState<number | null>(null);

  // PWA install prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installDismissed, setInstallDismissed] = useState(false);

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
    if (mode === "ear" || mode === "song" || mode === "free" || mode === "challenge") {
      bgmPlayer.stop();
    }
  }, [mode]);

  useEffect(() => {
    return () => bgmPlayer.stop();
  }, []);

  // Prevent browser context menu / text selection inside the game stage during long presses
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const stopDefault = (e: Event) => e.preventDefault();
    el.addEventListener("contextmenu", stopDefault, { capture: true });
    el.addEventListener("selectstart", stopDefault);
    return () => {
      el.removeEventListener("contextmenu", stopDefault, { capture: true });
      el.removeEventListener("selectstart", stopDefault);
    };
  }, [stageRef]);

  // Play screen lock: lock mode bar, prevent global contextmenu, request fullscreen & wake lock
  useEffect(() => {
    const stopContext = (e: Event) => e.preventDefault();
    let wakeLockSentinel: { release: () => Promise<void> } | null = null;
    let enteredFullscreen = false;

    if (screenLocked) {
      document.body.classList.add("play-locked");
      window.addEventListener("contextmenu", stopContext, { capture: true });

      const nav = navigator as Navigator & {
        wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
      };
      if (nav.wakeLock) {
        nav.wakeLock
          .request("screen")
          .then((sentinel) => {
            wakeLockSentinel = sentinel;
          })
          .catch(() => {
            // ignore if unsupported or rejected
          });
      }

      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement
          .requestFullscreen()
          .then(() => {
            enteredFullscreen = true;
          })
          .catch(() => {
            // ignore on iOS Safari / browsers without fullscreen API
          });
      }
    } else {
      document.body.classList.remove("play-locked");
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {
          // ignore
        });
      }
    }

    const onFsChange = () => {
      if (enteredFullscreen && !document.fullscreenElement) {
        setScreenLocked(false);
      }
    };
    document.addEventListener("fullscreenchange", onFsChange);

    return () => {
      document.body.classList.remove("play-locked");
      window.removeEventListener("contextmenu", stopContext, { capture: true });
      document.removeEventListener("fullscreenchange", onFsChange);
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => {
          // ignore
        });
      }
    };
  }, [screenLocked]);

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
      if (mode === "song") songRef.current?.handleKeyPress(index, el);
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

  // Notify when a new badge is unlocked
  useEffect(() => {
    const prevSet = new Set(prevBadgesRef.current);
    const newlyUnlocked = progress.unlockedBadges.find((id) => !prevSet.has(id));
    prevBadgesRef.current = progress.unlockedBadges;
    if (!newlyUnlocked) return;
    const badge = MUSIC_BADGES.find((b) => b.id === newlyUnlocked);
    if (!badge) return;
    soundEngine.playRestSuccess();
    setBadgeToast(`${badge.emoji} 새 배지 획득: ${badge.title}!`);
    const tid = window.setTimeout(() => setBadgeToast(null), 3600);
    return () => window.clearTimeout(tid);
  }, [progress.unlockedBadges]);

  // Desktop keyboard A..K for piano modes
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || settingsOpen || growthOpen) return;
      if (mode !== "song" && mode !== "free") return;
      const idx = "asdfghjk".indexOf(e.key.toLowerCase());
      if (idx >= 0) {
        handleWhitePress(idx, null);
        handleFlashKeys([idx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [growthOpen, handleFlashKeys, handleWhitePress, mode, settingsOpen]);

  const showPiano = mode === "song" || mode === "free";
  const today = getTodayKey();
  const dailyQuests = getDailyQuests(today);
  const dailyCounts = progress.daily.date === today ? progress.daily.counts : {};
  const dailyClaimed = progress.daily.date === today ? progress.daily.claimed : {};
  const hasClaimableQuest = dailyQuests.some(
    (q) => (dailyCounts[q.id] ?? 0) >= q.target && !dailyClaimed[q.id]
  );
  const rankInfo = getRankInfo(progress.totalStars);

  const openGrowth = (tab: GrowthTab) => {
    soundEngine.ensureAudio();
    setGrowthTab(tab);
    setGrowthOpen(true);
  };

  return (
    <div className="wrap">
      {badgeToast && (
        <div className="toast-banner" role="status" aria-live="polite">
          {badgeToast}
        </div>
      )}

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
            className={`icon-pill${screenLocked ? " lock-on" : ""}`}
            aria-pressed={screenLocked}
            aria-label={screenLocked ? "화면 잠금 풀기" : "놀이 화면 잠그기"}
            onClick={() => setScreenLocked((prev) => !prev)}
          >
            {screenLocked ? "🔓 잠금 풀기" : "🔒 화면 잠금"}
          </button>

          <button
            type="button"
            className="icon-pill mascot-pill"
            aria-label="음악 성장 수첩 열기"
            onClick={() => openGrowth("missions")}
          >
            <span>
              {rankInfo.current.emoji} {rankInfo.current.title}
            </span>
            <small>🔥 {progress.streak.current}일</small>
            {hasClaimableQuest && <i className="claim-dot" aria-label="받을 보상 있음" />}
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

      {!screenLocked && (
        <div className="daily-strip" role="region" aria-label="오늘의 음악 미션">
          <div className="daily-strip-head">
            <strong>🎯 오늘의 미션</strong>
            <div className="row" style={{ gap: 6 }}>
              <button
                type="button"
                className="mini-btn"
                onClick={() => openGrowth("review")}
              >
                🧠 약점 복습
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() => openGrowth("codex")}
              >
                📚 지식 도감
              </button>
            </div>
          </div>
          <div className="quest-chips">
            {dailyQuests.map((q) => {
              const cnt = dailyCounts[q.id] ?? 0;
              const done = cnt >= q.target;
              const claimed = Boolean(dailyClaimed[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`quest-chip${done ? " done" : ""}${claimed ? " claimed" : ""}`}
                  onClick={() => {
                    soundEngine.ensureAudio();
                    if (done && !claimed) {
                      soundEngine.playFanfare();
                      claimDailyQuest(q.id, q.reward);
                      setStarPop(false);
                      window.requestAnimationFrame(() => setStarPop(true));
                    } else if (q.isReview) {
                      openGrowth("review");
                    } else if (!claimed) {
                      setMode(q.mode);
                    } else {
                      openGrowth("missions");
                    }
                  }}
                >
                  <span>
                    {claimed ? "✓ " : done ? "🎁 " : "• "}
                    {q.title}
                  </span>
                  <b>{claimed ? "완료" : done ? `+${q.reward}★ 받기` : "도전"}</b>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <nav className={`modes${screenLocked ? " locked" : ""}`} aria-label="게임 고르기" aria-disabled={screenLocked}>
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={screenLocked}
            className={`mode-btn${mode === m.id ? " active" : ""}`}
            data-mode={m.id}
            onClick={() => {
              if (screenLocked) return;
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

      <section
        className="stage"
        ref={stageRef}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        <FxLayer items={fxItems} />

        {mode === "mole" && (
          <MoleGame
            clearedMap={progress.moleCleared}
            noteMastery={progress.mastery.notes}
            practiceMode={progress.settings.practiceMode}
            onTogglePractice={() =>
              updateSettings({ practiceMode: !progress.settings.practiceMode })
            }
            initialLevel={launchTarget.moleLevel}
            onAddStars={handleAddStars}
            onRecordClear={recordMoleClear}
            onNoteResult={recordNoteMastery}
            onQuestEvent={(qid) => recordQuestProgress(qid, 1)}
            onBurst={spawnBurst}
          />
        )}

        {mode === "shoot" && (
          <NoteShooterGame
            clearedMap={progress.shootCleared}
            fireMode={progress.settings.shootFireMode}
            onChangeFireMode={(shootFireMode) => updateSettings({ shootFireMode })}
            practiceMode={progress.settings.practiceMode}
            onTogglePractice={() =>
              updateSettings({ practiceMode: !progress.settings.practiceMode })
            }
            initialStage={launchTarget.stage}
            onAddStars={handleAddStars}
            onRecordResult={recordShootResult}
            onSymbolResult={recordSymbolMastery}
            onQuestEvent={(qid) => recordQuestProgress(qid, 1)}
          />
        )}

        {mode === "ear" && (
          <EarGame
            earSkill={progress.earSkill}
            initialTrack={launchTarget.earTrack}
            initialStage={launchTarget.stage}
            onAddStars={handleAddStars}
            onRecordAnswer={recordEarAnswer}
            onRecordRound={recordEarRound}
            onQuestEvent={(qid) => recordQuestProgress(qid, 1)}
            onFloatNote={spawnFloatNote}
            onBurst={spawnBurst}
          />
        )}

        {mode === "song" && (
          <SongGame
            ref={songRef}
            songsCleared={progress.songsCleared}
            anyKeyMode={progress.settings.anyKeyMode}
            onToggleAnyKey={() => updateSettings({ anyKeyMode: !progress.settings.anyKeyMode })}
            initialSongId={launchTarget.songId}
            onAddStars={handleAddStars}
            onRecordClear={recordSongClear}
            onQuestEvent={(qid) => recordQuestProgress(qid, 1)}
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
            symbolMastery={progress.mastery.symbols}
            initialStage={launchTarget.stage}
            onAddStars={handleAddStars}
            onRecordStage={recordRhythmStage}
            onRecordBeatQuizBest={recordBeatQuizBest}
            onSymbolResult={recordSymbolMastery}
            onQuestEvent={(qid) => recordQuestProgress(qid, 1)}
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

        {mode === "challenge" && (
          <ChallengeGame
            bestMap={
              progress.challengeBest ?? { interval: 0, chord: 0, keysig: 0, symbols: 0 }
            }
            onAddStars={handleAddStars}
            onRecordBest={recordChallengeBest}
            onQuestEvent={(qid) => recordQuestProgress(qid, 1)}
            onBurst={spawnBurst}
          />
        )}

        {showPiano && (
          <PianoKeyboard
            hintKey={mode === "song" ? songHintKey : null}
            dimAfter={null}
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

      <GrowthHubModal
        open={growthOpen}
        initialTab={growthTab}
        progress={progress}
        onClose={() => setGrowthOpen(false)}
        onNavigateMode={(nextMode) => setMode(nextMode)}
        onClaimQuest={(qid, reward) => {
          claimDailyQuest(qid, reward);
          setStarPop(false);
          window.requestAnimationFrame(() => setStarPop(true));
        }}
        onNoteResult={recordNoteMastery}
        onSymbolResult={recordSymbolMastery}
        onQuestEvent={(qid) => recordQuestProgress(qid, 1)}
        onAddStars={handleAddStars}
      />

      <SettingsModal
        open={settingsOpen}
        progress={progress}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onResetProgress={resetProgress}
        onImportProgress={importProgress}
      />
    </div>
  );
}

export default App;
