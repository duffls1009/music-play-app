import { useCallback, useEffect, useState } from "react";
import { evaluateBadges, getTodayKey, getYesterdayKey } from "../data/learningMeta";
import { emptyStageStat } from "../data/earTraining";
import type {
  AppProgress,
  AppSettings,
  ChallengeKind,
  EarSkill,
  EarStageStat,
  EarTrack,
  MasteryEntry,
  NoteSymbolId
} from "../types/music";

export const STORAGE_KEY = "piano_playroom_v1";

export const DEFAULT_SETTINGS: AppSettings = {
  muted: false,
  volume: 0.85,
  timbre: "piano",
  showKeyLabels: true,
  shootFireMode: "smart",
  theme: "auto",
  bgmEnabled: true,
  bgmVolume: 0.45,
  practiceMode: false,
  anyKeyMode: false
};

/**
 * 저작권 안전 정비로 교체된 곡의 옛 id → 새 id.
 * 이미 기기에 저장된 기록이 사라지지 않도록 불러올 때 옮겨 담는다.
 */
const LEGACY_SONG_IDS: Record<string, string> = {
  schoolbell: "marylamb",
  threebears: "ohsusanna"
};

function migrateSongKeys(map: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(map)) {
    const nextKey = LEGACY_SONG_IDS[key] ?? key;
    out[nextKey] = Math.max(out[nextKey] ?? 0, value);
  }
  return out;
}

export function createInitialProgress(): AppProgress {
  return {
    totalStars: 0,
    moleCleared: {},
    shootCleared: {},
    earBest: { "5": 0, "7": 0, "8": 0 },
    earSkill: { melody: {}, harmony: {} },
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
    challengeBest: { interval: 0, chord: 0, keysig: 0, symbols: 0 },
    settings: { ...DEFAULT_SETTINGS }
  };
}

function sanitizeEarSkill(input?: Partial<EarSkill> | null): EarSkill {
  const out: EarSkill = { melody: {}, harmony: {} };
  const tracks: EarTrack[] = ["melody", "harmony"];
  for (const track of tracks) {
    const src = input?.[track];
    if (!src || typeof src !== "object") continue;
    for (const [id, raw] of Object.entries(src)) {
      if (!raw || typeof raw !== "object") continue;
      const stat = raw as Partial<EarStageStat>;
      const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);
      const answered = num(stat.answered);
      const correct = Math.min(answered, num(stat.correct));
      out[track][id] = {
        rounds: num(stat.rounds),
        answered,
        correct,
        bestRound: answered > 0 ? Math.min(10, num(stat.bestRound)) : 0,
        lastPlayed: num(stat.lastPlayed)
      };
    }
  }
  return out;
}

/**
 * 2차 업그레이드: 예전 '소리 맞히기(5·7·8음)' 기록을 새 단음 트랙(1음) 기록으로 옮겨 담는다.
 * 화음 기록은 없던 것이므로 비워 둔다.
 */
function migrateLegacyEar(
  earBest: Partial<Record<"5" | "7" | "8", number>> | undefined,
  earSkill: EarSkill
): EarSkill {
  if (Object.keys(earSkill.melody).length > 0 || Object.keys(earSkill.harmony).length > 0) {
    return earSkill;
  }
  const legacy = Math.max(earBest?.["5"] ?? 0, earBest?.["7"] ?? 0, earBest?.["8"] ?? 0);
  if (legacy <= 0) return earSkill;
  return {
    melody: {
      m1: {
        rounds: 1,
        answered: 10,
        correct: legacy,
        bestRound: legacy,
        lastPlayed: 0
      }
    },
    harmony: {}
  };
}

/**
 * 저장된 값(또는 백업 파일의 progress)을 안전한 AppProgress로 다듬는다.
 * 없는 항목은 기본값으로 채우고, 형식이 어긋난 값은 버린다.
 */
export function sanitizeProgress(input?: Partial<AppProgress> | null): AppProgress {
  const base = createInitialProgress();
  const parsed: Partial<AppProgress> = input ?? {};
  try {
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
      earSkill: migrateLegacyEar(parsed.earBest, sanitizeEarSkill(parsed.earSkill)),
      songsCleared: migrateSongKeys(
        parsed.songsCleared && typeof parsed.songsCleared === "object" ? parsed.songsCleared : {}
      ),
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
      challengeBest: {
        interval: parsed.challengeBest?.interval ?? 0,
        chord: parsed.challengeBest?.chord ?? 0,
        keysig: parsed.challengeBest?.keysig ?? 0,
        symbols: parsed.challengeBest?.symbols ?? 0
      },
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

function loadProgress(): AppProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    return sanitizeProgress(JSON.parse(raw) as Partial<AppProgress>);
  } catch {
    return createInitialProgress();
  }
}

/**
 * 백업 JSON(기록 파일)을 읽어 AppProgress로 바꾼다.
 * `{ progress: {...} }` 묶음과 AppProgress 원본 둘 다 받아들인다.
 * 알아볼 수 없는 파일이면 null.
 */
export function parseBackup(raw: unknown): AppProgress | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const candidate =
    obj.progress && typeof obj.progress === "object" && !Array.isArray(obj.progress)
      ? (obj.progress as Partial<AppProgress>)
      : (obj as Partial<AppProgress>);
  const looksLikeRecord =
    "totalStars" in candidate ||
    "moleCleared" in candidate ||
    "shootCleared" in candidate ||
    "songsCleared" in candidate ||
    "mastery" in candidate;
  if (!looksLikeRecord) return null;
  return sanitizeProgress(candidate);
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

  /** 청음 한 문제의 정답/오답을 단계별 기록에 쌓는다. */
  const recordEarAnswer = useCallback((track: EarTrack, stageId: string, correct: boolean) => {
    setProgress((prev) => {
      const map = prev.earSkill?.[track] ?? {};
      const cur = map[stageId] ?? emptyStageStat();
      return withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        earSkill: {
          ...prev.earSkill,
          [track]: {
            ...map,
            [stageId]: {
              ...cur,
              answered: cur.answered + 1,
              correct: cur.correct + (correct ? 1 : 0),
              lastPlayed: Date.now()
            }
          }
        }
      });
    });
  }, []);

  /** 한 판(10문제)을 마쳤을 때 판 수·최고 정답 수를 기록한다. */
  const recordEarRound = useCallback((track: EarTrack, stageId: string, roundCorrect: number) => {
    setProgress((prev) => {
      const map = prev.earSkill?.[track] ?? {};
      const cur = map[stageId] ?? emptyStageStat();
      return withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        earSkill: {
          ...prev.earSkill,
          [track]: {
            ...map,
            [stageId]: {
              ...cur,
              rounds: cur.rounds + 1,
              bestRound: Math.max(cur.bestRound, roundCorrect),
              lastPlayed: Date.now()
            }
          }
        }
      });
    });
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

  const recordChallengeBest = useCallback((kind: ChallengeKind, score: number) => {
    setProgress((prev) => {
      const cb = prev.challengeBest ?? { interval: 0, chord: 0, keysig: 0, symbols: 0 };
      return withBadges({
        ...prev,
        streak: bumpStreak(prev.streak),
        challengeBest: {
          ...cb,
          [kind]: Math.max(cb[kind] ?? 0, score)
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

  /** 백업 파일로 기록을 통째로 바꿔 넣는다(설정도 파일 값으로). */
  const importProgress = useCallback((next: AppProgress) => {
    setProgress({ ...next, unlockedBadges: evaluateBadges(next) });
  }, []);

  return {
    progress,
    addStars,
    recordMoleClear,
    recordShootResult,
    recordEarBest,
    recordEarAnswer,
    recordEarRound,
    recordSongClear,
    recordRhythmChallenge,
    recordRhythmMelodyClear,
    recordBeatQuizBest,
    recordRhythmStage,
    recordNoteMastery,
    recordSymbolMastery,
    recordQuestProgress,
    claimDailyQuest,
    recordChallengeBest,
    updateSettings,
    resetProgress,
    importProgress
  };
}
