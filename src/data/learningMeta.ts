import type { AppProgress, Clef, GameMode, MasteryEntry, StaffNote } from "../types/music";
import { SONGS } from "./songs";

export function formatLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function getTodayKey(): string {
  return formatLocalDateKey(new Date());
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatLocalDateKey(d);
}

export function makeStaffNoteKey(note: Pick<StaffNote, "clef" | "name" | "octave">): string {
  return `${note.clef}:${note.name}${note.octave}`;
}

export interface RankDef {
  level: number;
  minStars: number;
  emoji: string;
  title: string;
  message: string;
}

export const MUSICAL_RANKS: RankDef[] = [
  { level: 1, minStars: 0, emoji: "🥚", title: "음표 알", message: "음악 여행을 막 시작했어요!" },
  { level: 2, minStars: 10, emoji: "🐣", title: "리듬 병아리", message: "박자와 계이름이 쏙쏙 들려요!" },
  { level: 3, minStars: 25, emoji: "🐱", title: "계이름 고양이", message: "악보 읽기가 점점 빨라지고 있어요!" },
  { level: 4, minStars: 50, emoji: "🐶", title: "멜로디 강아지", message: "동요도 뚝딱, 청음도 척척!" },
  { level: 5, minStars: 90, emoji: "🦊", title: "박자 여우", message: "16분음표와 쉼표까지 자유자재!" },
  { level: 6, minStars: 150, emoji: "🐉", title: "피아노 마에스트로", message: "모두가 부러워하는 음악 천재!" },
  { level: 7, minStars: 240, emoji: "🌌", title: "음악 유니버스 마스터", message: "30단계 신화까지 도전하는 살아있는 전설!" }
];

export function getRankInfo(stars: number): {
  current: RankDef;
  next: RankDef | null;
  pctToNext: number;
  starsNeeded: number;
} {
  let current = MUSICAL_RANKS[0];
  let next: RankDef | null = MUSICAL_RANKS[1] ?? null;

  for (let i = 0; i < MUSICAL_RANKS.length; i++) {
    if (stars >= MUSICAL_RANKS[i].minStars) {
      current = MUSICAL_RANKS[i];
      next = MUSICAL_RANKS[i + 1] ?? null;
    }
  }

  if (!next) {
    return { current, next: null, pctToNext: 100, starsNeeded: 0 };
  }

  const span = Math.max(1, next.minStars - current.minStars);
  const gained = Math.max(0, stars - current.minStars);
  return {
    current,
    next,
    pctToNext: Math.min(100, Math.round((gained / span) * 100)),
    starsNeeded: Math.max(0, next.minStars - stars)
  };
}

export interface DailyQuestDef {
  id: string;
  title: string;
  target: number;
  reward: number;
  mode: GameMode;
  isReview?: boolean;
}

export const DAILY_QUEST_POOL: DailyQuestDef[] = [
  { id: "mole_clear", title: "두더지 계이름 1레벨 성공", target: 1, reward: 3, mode: "mole" },
  { id: "shoot_clear", title: "음표·쉼표 슈팅 1단계 깨기", target: 1, reward: 3, mode: "shoot" },
  { id: "ear_finish", title: "소리 맞히기 10문제 완주", target: 1, reward: 3, mode: "ear" },
  { id: "song_clear", title: "노래 1곡 끝까지 연주하기", target: 1, reward: 3, mode: "song" },
  { id: "rhythm_clear", title: "리듬 따라 치기 1단계 완주", target: 1, reward: 3, mode: "rhythm" },
  { id: "quiz_finish", title: "박자·쉼표 퀴즈 10문제 풀기", target: 1, reward: 3, mode: "rhythm" },
  { id: "challenge_finish", title: "음악 챌린지 10문제 완주", target: 1, reward: 3, mode: "challenge" },
  {
    id: "review_done",
    title: "약점 집중 복습 5문제 완료",
    target: 1,
    reward: 3,
    mode: "mole",
    isReview: true
  }
];

export function getDailyQuests(dateKey: string): DailyQuestDef[] {
  // Deterministic daily rotation seeded by YYYY-MM-DD
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }

  const corePool = DAILY_QUEST_POOL.filter((q) => q.id === "mole_clear" || q.id === "rhythm_clear");
  const core = corePool[hash % corePool.length];
  const rest = DAILY_QUEST_POOL.filter((q) => q.id !== core.id);

  // Pick 2 distinct quests from rest, ensuring review_done appears often for retention + mastery
  const picked: DailyQuestDef[] = [core];
  const idx1 = (hash >>> 2) % rest.length;
  picked.push(rest[idx1]);
  const remaining = rest.filter((_, i) => i !== idx1);
  const idx2 = (hash >>> 5) % remaining.length;
  picked.push(remaining[idx2]);

  return picked;
}

export interface BadgeDef {
  id: string;
  emoji: string;
  title: string;
  desc: string;
}

export const MUSIC_BADGES: BadgeDef[] = [
  { id: "first_star", emoji: "⭐", title: "첫 번째 반짝별", desc: "음악 놀이에서 첫 별을 모았어요" },
  { id: "treble_master", emoji: "🎼", title: "높은음자리 탐험가", desc: "두더지 높은음 1~6단계를 모두 성공!" },
  { id: "bass_explorer", emoji: "🐢", title: "낮은음자리 첫걸음", desc: "낮은음자리표(9단계 이상) 첫 클리어" },
  { id: "mole_all", emoji: "🐹", title: "계이름 대박사", desc: "두더지 초·중급 12단계를 모두 정복!" },
  { id: "accidental_pro", emoji: "♯", title: "임시표 탐정", desc: "두더지 올림·내림표(14~16단계) 성공" },
  { id: "mole_20", emoji: "👑", title: "20단계 그랜드 마스터", desc: "두더지 20단계 초고속 정복!" },
  { id: "mole_30", emoji: "🌌", title: "30단계 두더지 신화", desc: "두더지 30단계 초월 그랜드마스터 정복!" },
  { id: "challenge_pro", emoji: "⚡", title: "음악 이론 고수", desc: "음악 챌린지 8점 이상 달성" },
  { id: "rest_guardian", emoji: "🤫", title: "쉼표 수호자", desc: "음표 슈팅 4단계 쉼표 우주전 성공" },
  { id: "shoot_all", emoji: "🚀", title: "우주 정복자", desc: "음표·쉼표 슈팅 10단계를 모두 성공!" },
  { id: "shoot_20", emoji: "💥", title: "슈팅 갓모드 정복", desc: "음표·쉼표 슈팅 20단계(테트리스 갓모드) 성공!" },
  { id: "shoot_30", emoji: "☄️", title: "30단계 우주 신화", desc: "음표·쉼표 슈팅 30단계(무한신화) 정복!" },
  { id: "ear_sharp", emoji: "👂", title: "황금 귀 요정", desc: "단음 청음 한 판에서 8점 이상 달성" },
  { id: "ear_chord", emoji: "🎶", title: "화음 탐정", desc: "4성부 화음(7화음) 한 판에서 8점 이상!" },
  { id: "song_3", emoji: "🎹", title: "꼬마 피아니스트", desc: "노래 3곡 이상 끝까지 연주!" },
  { id: "song_all", emoji: "👑", title: "노래 콘서트 왕", desc: "노래 9곡 이상 완주했어요" },
  { id: "song_genre", emoji: "🌍", title: "장르 탐험가", desc: "동요·국악·클래식·팝·K-Pop 5개 장르를 모두 연주!" },
  { id: "rhythm_16th", emoji: "⚡", title: "16분음표 번개손", desc: "리듬 트레이닝 3단계 완주!" },
  { id: "rhythm_all", emoji: "🎼", title: "박자 그랜드마스터", desc: "리듬 따라 치기 10단계를 모두 완주!" },
  { id: "rhythm_20", emoji: "🔥", title: "리듬 갓모드 정복", desc: "리듬 따라 치기 20단계(184 BPM) 완주!" },
  { id: "rhythm_30", emoji: "⚡", title: "30단계 리듬 신화", desc: "리듬 따라 치기 30단계(220 BPM) 완주!" },
  { id: "rhythm_pro", emoji: "🥁", title: "정박자 마스터", desc: "리듬 따라 치기 정확도 90% 이상" },
  { id: "streak_3", emoji: "🔥", title: "3일 연속 연습왕", desc: "3일 연속으로 음악 놀이를 했어요" },
  { id: "star_50", emoji: "🏆", title: "별 50개 수집가", desc: "모은 별이 50개를 넘었어요" }
];

export function evaluateBadges(progress: AppProgress): string[] {
  const earned = new Set<string>(progress.unlockedBadges);

  if (progress.totalStars >= 1) earned.add("first_star");
  if (progress.totalStars >= 50) earned.add("star_50");

  const mole = progress.moleCleared;
  if ([1, 2, 3, 4, 5, 6].every((lv) => Boolean(mole[lv]))) earned.add("treble_master");
  if ([9, 10, 11, 12, 13].some((lv) => Boolean(mole[lv]))) earned.add("bass_explorer");
  if ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].every((lv) => Boolean(mole[lv]))) {
    earned.add("mole_all");
  }
  if ([14, 15, 16].some((lv) => Boolean(mole[lv]))) earned.add("accidental_pro");
  if (mole[20]) earned.add("mole_20");
  if (mole[30]) earned.add("mole_30");

  const cb = progress.challengeBest;
  if (cb && Math.max(cb.interval, cb.chord, cb.keysig, cb.symbols) >= 8) {
    earned.add("challenge_pro");
  }

  if (progress.shootCleared[4]) earned.add("rest_guardian");
  if ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((st) => Boolean(progress.shootCleared[st]))) {
    earned.add("shoot_all");
  }
  if (progress.shootCleared[20]) earned.add("shoot_20");
  if (progress.shootCleared[30]) earned.add("shoot_30");

  const maxEar = Math.max(progress.earBest["5"] ?? 0, progress.earBest["7"] ?? 0, progress.earBest["8"] ?? 0);
  if (maxEar >= 8) earned.add("ear_sharp");
  const melodyStats = Object.values(progress.earSkill?.melody ?? {});
  if (melodyStats.some((st) => (st?.bestRound ?? 0) >= 8)) earned.add("ear_sharp");
  const chordBest = progress.earSkill?.harmony?.["h4"]?.bestRound ?? 0;
  if (chordBest >= 8) earned.add("ear_chord");

  const clearedSongs = Object.keys(progress.songsCleared).length;
  if (clearedSongs >= 3) earned.add("song_3");
  if (clearedSongs >= 9) earned.add("song_all");
  const clearedGenres = new Set(
    SONGS.filter((s) => Boolean(progress.songsCleared[s.id])).map((s) => s.category)
  );
  if (["children", "gugak", "classic", "pop", "kpop"].every((cat) => clearedGenres.has(cat as typeof SONGS[number]["category"]))) {
    earned.add("song_genre");
  }

  const rStages = progress.rhythmBest.stageClears ?? {};
  if (rStages[3]) earned.add("rhythm_16th");
  if ([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every((st) => Boolean(rStages[st]))) {
    earned.add("rhythm_all");
  }
  if (rStages[20]) earned.add("rhythm_20");
  if (rStages[30]) earned.add("rhythm_30");
  const maxAcc = Object.values(rStages).reduce((acc, s) => Math.max(acc, s.bestAccuracy), 0);
  if (maxAcc >= 90) earned.add("rhythm_pro");

  if (progress.streak.best >= 3 || progress.streak.current >= 3) earned.add("streak_3");

  return Array.from(earned);
}

export interface StaffKnowledgeItem {
  key: string;
  label: string;
  note: StaffNote;
  tip: string;
}

function mkKnowledgeNote(
  clef: Clef,
  name: string,
  step: number,
  octave: number,
  label: string,
  tip: string
): StaffKnowledgeItem {
  const semis = [0, 2, 4, 5, 7, 9, 11][step];
  const note: StaffNote = {
    name,
    step,
    octave,
    clef,
    dia: step + octave * 7,
    midi: 12 * (octave + 1) + semis
  };
  return {
    key: makeStaffNoteKey(note),
    label,
    note,
    tip
  };
}

export const STAFF_KNOWLEDGE_ITEMS: StaffKnowledgeItem[] = [
  // Treble C4..C5
  mkKnowledgeNote("treble", "도", 0, 4, "가온 도", "오선 아래 덧줄 1개에 동그랗게 걸려 있어요!"),
  mkKnowledgeNote("treble", "레", 1, 4, "레", "첫째 줄 바로 아래에 살포시 닿아 있어요."),
  mkKnowledgeNote("treble", "미", 2, 4, "미", "맨 아래 첫째 줄이 꿰뚫고 지나가요!"),
  mkKnowledgeNote("treble", "파", 3, 4, "파", "첫째 줄과 둘째 줄 사이 첫째 칸에 살아요."),
  mkKnowledgeNote("treble", "솔", 4, 4, "솔", "높은음자리표가 뱅글 감싸고 시작하는 둘째 줄!"),
  mkKnowledgeNote("treble", "라", 5, 4, "라", "둘째 칸 한가운데에 있어요."),
  mkKnowledgeNote("treble", "시", 6, 4, "시", "오선의 딱 가운데 셋째 줄에 있어요!"),
  mkKnowledgeNote("treble", "도", 0, 5, "높은 도", "위에서 두 번째 칸(셋째 칸)에 반짝반짝 있어요."),
  // Bass C3..C4
  mkKnowledgeNote("bass", "도", 0, 3, "낮은 도", "낮은음자리표 아래에서 둘째 칸에 자리 잡아요."),
  mkKnowledgeNote("bass", "레", 1, 3, "낮은 레", "가운데 셋째 줄이 지나가는 자리예요."),
  mkKnowledgeNote("bass", "미", 2, 3, "낮은 미", "셋째 칸에 쏙 들어가 있어요."),
  mkKnowledgeNote("bass", "파", 3, 3, "낮은 파", "낮은음자리표 두 점 사이 넷째 줄이 바로 파!"),
  mkKnowledgeNote("bass", "솔", 4, 3, "낮은 솔", "넷째 줄과 다섯째 줄 사이(넷째 칸)에 있어요."),
  mkKnowledgeNote("bass", "라", 5, 3, "낮은 라", "맨 위 다섯째 줄이 꿰뚫고 지나가요."),
  mkKnowledgeNote("bass", "시", 6, 3, "낮은 시", "다섯째 줄 바로 위에 올라앉아 있어요."),
  mkKnowledgeNote("bass", "도", 0, 4, "가온 도", "낮은음자리표 위 덧줄 1개! 높은음 가온 도랑 같은 음이에요.")
];

export function getMasteryStatus(entry?: MasteryEntry): {
  status: "new" | "learning" | "mastered";
  label: string;
  pct: number | null;
} {
  if (!entry || entry.correct + entry.wrong === 0) {
    return { status: "new", label: "새싹 🌱", pct: null };
  }
  const total = entry.correct + entry.wrong;
  const pct = Math.round((entry.correct / total) * 100);
  if (entry.correct >= 3 && pct >= 80) {
    return { status: "mastered", label: "마스터 ⭐", pct };
  }
  return { status: "learning", label: "연습중 🌿", pct };
}
