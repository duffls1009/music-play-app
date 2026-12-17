import { useCallback, useEffect, useState } from "react";
import { evaluateBadges, getTodayKey, getYesterdayKey } from "../data/learningMeta";
import type { AppProgress, AppSettings, MasteryEntry, NoteSymbolId } from "../types/music";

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
    streak: {
      current: 0,
      best: 0,
      lastActiveDate: null
    },
    daily: {
      date: getTodayKey(),
      counts: {},
      claimed: {}
    },
    mastery: {
      notes: {},
      symbols: {}
    },
    unlockedBadges: [],
    settings: { ...DEFAULT_SETTINGS }
  };
}

function loadProgress(): AppProgress {
  const base = createInitialProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppProgress>;
    const today = getTodayKey();
    const sameDay = parsed.daily?.date === today;

    const loaded: AppProgress = {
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
      streak: {
        current: parsed.streak?.current ?? 0,
        best: parsed.streak?.best ?? 0,
        lastActiveDate: parsed.streak?.lastActiveDate ?? null
      },
      daily: sameDay
        ? {
            date: today,
            counts: parsed.daily?.counts ?? {},
            claimed: parsed.daily?.claimed ?? {}
          }
        : {
            date: today,
            counts: {},
            claimed: {}
          },
      mastery: {
        notes: parsed.mastery?.notes ?? {},
        symbols: parsed.mastery?.symbols ?? {}
      },
      unlockedBadges: Array.isArray(parsed.unlockedBadges) ? parsed.unlockedBadges : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {})
      }
    };

    loaded.unlockedBadges = evaluateBadges(loaded);
    return loaded;
  } catch {
    return base;
  }
}

function bumpStreak(streak: AppProgress["streak"]): AppProgress["streak"] {
  const today = getTodayKey();
  if (streak.lastActiveDate === today) return streak;
  const yesterday = getYesterdayKey();
  const nextCurrent = streak.lastActiveDate === yesterday ? streak.current + 1 : 1;
  return {
    current: nextCurrent,
    best: Math.max(streak.best, nextCurrent),
    lastActiveDate: today
  };
}

function bumpMastery(
  map: Record<string, MasteryEntry>,
  key: string,
  isCorrect: boolean
): Record<string, MasteryEntry> {
  const prev = map[key] ?? { correct: 0, wrong: 0, lastSeen: 0 };
  return {
    ...map,
    [key]: {
      correct: prev.correct + (isCorrect ? 1 : 0),
      wrong: prev.wrong + (isCorrect ? 0 : 1),
      lastSeen: Date.now()
    }
  };
}

function withBadges(next: AppProgress): AppProgress {
  const badges = evaluateBadges(next);
  if (badges.length === next.unlockedBadges.length) return next;
  return { ...next, unlockedBadges: badges };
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
    setProgress((prev) =>
      withBadges({
        ...prev,
        totalStars: prev.totalStars + stars,
        streak: bumpStreak(prev.streak)
      })
    );
  }, []);

  const recordMoleClear = useCallback((level: number, score: number) => {
    setProgress((prev) => {
      const existing = prev.moleCleared[level];
      return withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        moleCleared: {
          ...prev.moleCleared,
          [level]: {
            bestScore: Math.max(existing?.bestScore ?? 0, score),
            clears: (existing?.clears ?? 0) + 1
          }
        }
      });
    });
  }, []);

  const recordShootResult = useCallback((stage: number, score: number, combo: number) => {
    setProgress((prev) => {
      const existing = prev.shootCleared[stage];
      return withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        shootCleared: {
          ...prev.shootCleared,
          [stage]: {
            bestScore: Math.max(existing?.bestScore ?? 0, score),
            bestCombo: Math.max(existing?.bestCombo ?? 0, combo)
          }
        }
      });
    });
  }, []);

  const recordEarBest = useCallback((level: "5" | "7" | "8", score: number) => {
    setProgress((prev) =>
      withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        earBest: {
          ...prev.earBest,
          [level]: Math.max(prev.earBest[level] ?? 0, score)
        }
      })
    );
  }, []);

  const recordSongClear = useCallback((songId: string) => {
    setProgress((prev) =>
      withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        songsCleared: {
          ...prev.songsCleared,
          [songId]: (prev.songsCleared[songId] ?? 0) + 1
        }
      })
    );
  }, []);

  const recordRhythmChallenge = useCallback((score: number, combo: number) => {
    setProgress((prev) =>
      withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        rhythmBest: {
          ...prev.rhythmBest,
          challengeScore: Math.max(prev.rhythmBest.challengeScore, score),
          challengeCombo: Math.max(prev.rhythmBest.challengeCombo, combo)
        }
      })
    );
  }, []);

  const recordRhythmMelodyClear = useCallback((songId: string) => {
    setProgress((prev) =>
      withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        rhythmBest: {
          ...prev.rhythmBest,
          melodyClears: {
            ...prev.rhythmBest.melodyClears,
            [songId]: (prev.rhythmBest.melodyClears[songId] ?? 0) + 1
          }
        }
      })
    );
  }, []);

  const recordBeatQuizBest = useCallback((score: number) => {
    setProgress((prev) =>
      withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        rhythmBest: {
          ...prev.rhythmBest,
          beatQuizBest: Math.max(prev.rhythmBest.beatQuizBest, score)
        }
      })
    );
  }, []);

  const recordRhythmStage = useCallback(
    (stage: number, score: number, accuracy: number, combo: number) => {
      setProgress((prev) => {
        const prevMap = prev.rhythmBest.stageClears ?? {};
        const existing = prevMap[stage];
        return withBadges({
          ...prev,
          streak: bumpStreak(prev.streak),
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
        });
      });
    },
    []
  );

  const recordNoteMastery = useCallback((noteKey: string, isCorrect: boolean) => {
    setProgress((prev) => ({
      ...prev,
      mastery: {
        ...prev.mastery,
        notes: bumpMastery(prev.mastery.notes, noteKey, isCorrect)
      }
    }));
  }, []);

  const recordSymbolMastery = useCallback((symbolId: NoteSymbolId, isCorrect: boolean) => {
    setProgress((prev) => ({
      ...prev,
      mastery: {
        ...prev.mastery,
        symbols: bumpMastery(prev.mastery.symbols, symbolId, isCorrect)
      }
    }));
  }, []);

  const recordQuestProgress = useCallback((questKey: string, delta = 1) => {
    setProgress((prev) => {
      const today = getTodayKey();
      const daily =
        prev.daily.date === today ? prev.daily : { date: today, counts: {}, claimed: {} };
      return withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        daily: {
          date: today,
          counts: {
            ...daily.counts,
            [questKey]: (daily.counts[questKey] ?? 0) + delta
          },
          claimed: daily.claimed
        }
      });
    });
  }, []);

  const claimDailyQuest = useCallback((questId: string, rewardStars: number) => {
    setProgress((prev) => {
      const today = getTodayKey();
      const daily =
        prev.daily.date === today ? prev.daily : { date: today, counts: {}, claimed: {} };
      if (daily.claimed[questId]) return prev;
      return withBadges({
        ...prev,
        totalStars: prev.totalStars + rewardStars,
        streak: bumpStreak(prev.streak),
        daily: {
          date: today,
          counts: daily.counts,
          claimed: {
            ...daily.claimed,
            [questId]: true
          }
        }
      });
    });
  }, []);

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
    recordNoteMastery,
    recordSymbolMastery,
    recordQuestProgress,
    claimDailyQuest,
    updateSettings,
    resetProgress
  };
}
