import { useCallback, useEffect, useState } from "react";
import type { AppProgress, AppSettings } from "../types/music";

const STORAGE_KEY = "piano_playroom_v1";

export const DEFAULT_SETTINGS: AppSettings = {
  muted: false,
  volume: 0.85,
  timbre: "piano",
  showKeyLabels: true,
  shootFireMode: "smart",
  theme: "auto",
  bgmEnabled: true,
  bgmVolume: 0.45
};

export function createInitialProgress(): AppProgress {
  return {
    totalStars: 0,
    moleCleared: {},
    shootCleared: {},
    earBest: { "5": 0, "7": 0, "8": 0 },
    songsCleared: {},
    rhythmBest: {
      challengeScore: 0,
      challengeCombo: 0,
      melodyClears: {},
      beatQuizBest: 0,
      stageClears: {}
    },
    settings: { ...DEFAULT_SETTINGS }
  };
}

function loadProgress(): AppProgress {
  const base = createInitialProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppProgress>;
    return {
      totalStars: typeof parsed.totalStars === "number" && parsed.totalStars >= 0 ? parsed.totalStars : 0,
      moleCleared: parsed.moleCleared && typeof parsed.moleCleared === "object" ? parsed.moleCleared : {},
      shootCleared: parsed.shootCleared && typeof parsed.shootCleared === "object" ? parsed.shootCleared : {},
      earBest: {
        "5": parsed.earBest?.["5"] ?? 0,
        "7": parsed.earBest?.["7"] ?? 0,
        "8": parsed.earBest?.["8"] ?? 0
      },
      songsCleared: parsed.songsCleared && typeof parsed.songsCleared === "object" ? parsed.songsCleared : {},
      rhythmBest: {
        challengeScore: parsed.rhythmBest?.challengeScore ?? 0,
        challengeCombo: parsed.rhythmBest?.challengeCombo ?? 0,
        melodyClears: parsed.rhythmBest?.melodyClears ?? {},
        beatQuizBest: parsed.rhythmBest?.beatQuizBest ?? 0,
        stageClears: parsed.rhythmBest?.stageClears ?? {}
      },
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {})
      }
    };
  } catch {
    return base;
  }
}

export function useAppStore() {
  const [progress, setProgress] = useState<AppProgress>(() => loadProgress());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [progress]);

  const addStars = useCallback((stars: number) => {
    if (stars <= 0) return;
    setProgress((prev) => ({
      ...prev,
      totalStars: prev.totalStars + stars
    }));
  }, []);

  const recordMoleClear = useCallback((level: number, score: number) => {
    setProgress((prev) => {
      const existing = prev.moleCleared[level];
      return {
        ...prev,
        moleCleared: {
          ...prev.moleCleared,
          [level]: {
            bestScore: Math.max(existing?.bestScore ?? 0, score),
            clears: (existing?.clears ?? 0) + 1
          }
        }
      };
    });
  }, []);

  const recordShootResult = useCallback((stage: number, score: number, combo: number) => {
    setProgress((prev) => {
      const existing = prev.shootCleared[stage];
      return {
        ...prev,
        shootCleared: {
          ...prev.shootCleared,
          [stage]: {
            bestScore: Math.max(existing?.bestScore ?? 0, score),
            bestCombo: Math.max(existing?.bestCombo ?? 0, combo)
          }
        }
      };
    });
  }, []);

  const recordEarBest = useCallback((level: "5" | "7" | "8", score: number) => {
    setProgress((prev) => ({
      ...prev,
      earBest: {
        ...prev.earBest,
        [level]: Math.max(prev.earBest[level] ?? 0, score)
      }
    }));
  }, []);

  const recordSongClear = useCallback((songId: string) => {
    setProgress((prev) => ({
      ...prev,
      songsCleared: {
        ...prev.songsCleared,
        [songId]: (prev.songsCleared[songId] ?? 0) + 1
      }
    }));
  }, []);

  const recordRhythmChallenge = useCallback((score: number, combo: number) => {
    setProgress((prev) => ({
      ...prev,
      rhythmBest: {
        ...prev.rhythmBest,
        challengeScore: Math.max(prev.rhythmBest.challengeScore, score),
        challengeCombo: Math.max(prev.rhythmBest.challengeCombo, combo)
      }
    }));
  }, []);

  const recordRhythmMelodyClear = useCallback((songId: string) => {
    setProgress((prev) => ({
      ...prev,
      rhythmBest: {
        ...prev.rhythmBest,
        melodyClears: {
          ...prev.rhythmBest.melodyClears,
          [songId]: (prev.rhythmBest.melodyClears[songId] ?? 0) + 1
        }
      }
    }));
  }, []);

  const recordBeatQuizBest = useCallback((score: number) => {
    setProgress((prev) => ({
      ...prev,
      rhythmBest: {
        ...prev.rhythmBest,
        beatQuizBest: Math.max(prev.rhythmBest.beatQuizBest, score)
      }
    }));
  }, []);

  const recordRhythmStage = useCallback(
    (stage: number, score: number, accuracy: number, combo: number) => {
      setProgress((prev) => {
        const prevMap = prev.rhythmBest.stageClears ?? {};
        const existing = prevMap[stage];
        return {
          ...prev,
          rhythmBest: {
            ...prev.rhythmBest,
            challengeScore: Math.max(prev.rhythmBest.challengeScore, score),
            challengeCombo: Math.max(prev.rhythmBest.challengeCombo, combo),
            stageClears: {
              ...prevMap,
              [stage]: {
                bestScore: Math.max(existing?.bestScore ?? 0, score),
                bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, accuracy)
              }
            }
          }
        };
      });
    },
    []
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setProgress((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch
      }
    }));
  }, []);

  const resetProgress = useCallback(() => {
    setProgress((prev) => ({
      ...createInitialProgress(),
      settings: prev.settings
    }));
  }, []);

  return {
    progress,
    addStars,
    recordMoleClear,
    recordShootResult,
    recordEarBest,
    recordSongClear,
    recordRhythmChallenge,
    recordRhythmMelodyClear,
    recordBeatQuizBest,
    recordRhythmStage,
    updateSettings,
    resetProgress
  };
}
