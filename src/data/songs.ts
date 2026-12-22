import type { SongCategory, SongDef } from "../types/music";

export interface SongCategoryDef {
  id: SongCategory | "all";
  label: string;
}

export const SONG_CATEGORIES: SongCategoryDef[] = [
  { id: "all", label: "🎵 전체" },
  { id: "children", label: "🧸 동요" },
  { id: "gugak", label: "🥁 국악·민요" },
  { id: "classic", label: "🎻 클래식" },
  { id: "pop", label: "🎸 세계 팝·재즈" },
  { id: "kpop", label: "✨ K-Pop 스타일" }
];

// Note indices: 0=도, 1=레, 2=미, 3=파, 4=솔, 5=라, 6=시, 7=높은 도
export const SONGS: SongDef[] = [
  // ==================== 1. 동요 (8곡) ====================
  {
    id: "twinkle",
    category: "children",
    title: "반짝반짝 작은별",
    subtitle: "가장 먼저 배우는 국민 동요",
    originNote: "프랑스 전래 민요 (퍼블릭 도메인)",
    bpm: 108,
    timeSig: "4/4",
    notes: [
      { note: 0, beat: 1 }, { note: 0, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 1 },
      { note: 5, beat: 1 }, { note: 5, beat: 1 }, { note: 4, beat: 2 },
      { note: 3, beat: 1 }, { note: 3, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 2 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 3, beat: 1 }, { note: 3, beat: 1 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 2 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 3, beat: 1 }, { note: 3, beat: 1 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 2 },
      { note: 0, beat: 1 }, { note: 0, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 1 },
      { note: 5, beat: 1 }, { note: 5, beat: 1 }, { note: 4, beat: 2 },
      { note: 3, beat: 1 }, { note: 3, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 2 }
    ]
  },
  {
    id: "marylamb",
    category: "children",
    title: "메리의 어린 양",
    subtitle: "미·레·도·솔 네 음으로 시작하는 첫 동요",
    originNote: "1830년대 미국 전래 동요 (퍼블릭 도메인)",
    bpm: 100,
    timeSig: "4/4",
    notes: [
      { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 1 }, { note: 1, beat: 1 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 2 },
      { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 1, beat: 2 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 2 },
      { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 1 }, { note: 1, beat: 1 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 4 }
    ]
  },
  {
    id: "butterfly",
    category: "children",
    title: "나비야",
    subtitle: "도~솔 다섯 손가락 기본곡",
    originNote: "독일 전래 민요 (퍼블릭 도메인)",
    bpm: 112,
    timeSig: "4/4",
    notes: [
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 2 },
      { note: 3, beat: 1 }, { note: 1, beat: 1 }, { note: 1, beat: 2 },
      { note: 0, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 }, { note: 3, beat: 1 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 2 },
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 },
      { note: 3, beat: 1 }, { note: 1, beat: 1 }, { note: 1, beat: 2 },
      { note: 0, beat: 1 }, { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },
  {
    id: "airplane",
    category: "children",
    title: "비행기",
    subtitle: "떴다 떴다 비행기 (점음표 연습)",
    originNote: "미국 전래 민요 (퍼블릭 도메인)",
    bpm: 110,
    timeSig: "4/4",
    notes: [
      { note: 2, beat: 1.5 }, { note: 1, beat: 0.5 }, { note: 0, beat: 1 }, { note: 1, beat: 1 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 2 },
      { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 1, beat: 2 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 2 },
      { note: 2, beat: 1.5 }, { note: 1, beat: 0.5 }, { note: 0, beat: 1 }, { note: 1, beat: 1 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 2 },
      { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },
  {
    id: "ohsusanna",
    category: "children",
    title: "오! 수재너",
    subtitle: "경쾌한 8분음표 · 도~라 넓은 음역",
    originNote: "스티븐 포스터, 1848 (퍼블릭 도메인)",
    bpm: 108,
    timeSig: "4/4",
    notes: [
      { note: 0, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 },
      { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 0, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 1, beat: 0.5 }, { note: 0, beat: 1.5 },
      { note: 0, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 },
      { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 0, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 1, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 0, beat: 1 },
      { note: 3, beat: 0.5 }, { note: 3, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 5, beat: 0.5 },
      { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 0, beat: 0.5 }, { note: 1, beat: 3.5 },
      { note: 0, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 },
      { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 0, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 1, beat: 0.5 }, { note: 0, beat: 1.5 }
    ]
  },
  {
    id: "london",
    category: "children",
    title: "런던 다리",
    subtitle: "라까지 올라가는 경쾌한 멜로디",
    originNote: "영국 전래 동요 (퍼블릭 도메인)",
    bpm: 112,
    timeSig: "4/4",
    notes: [
      { note: 4, beat: 1.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 1 }, { note: 3, beat: 1 },
      { note: 2, beat: 1 }, { note: 3, beat: 1 }, { note: 4, beat: 2 },
      { note: 1, beat: 1 }, { note: 2, beat: 1 }, { note: 3, beat: 2 },
      { note: 2, beat: 1 }, { note: 3, beat: 1 }, { note: 4, beat: 2 },
      { note: 4, beat: 1.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 1 }, { note: 3, beat: 1 },
      { note: 2, beat: 1 }, { note: 3, beat: 1 }, { note: 4, beat: 2 },
      { note: 1, beat: 2 }, { note: 4, beat: 2 },
      { note: 2, beat: 1 }, { note: 0, beat: 3 }
    ]
  },
  {
    id: "cuckoo",
    category: "children",
    title: "뻐꾸기 (3박자)",
    subtitle: "하나 둘 셋! 왈츠 리듬 익히기",
    originNote: "독일 전래 민요 (퍼블릭 도메인)",
    bpm: 120,
    timeSig: "3/4",
    notes: [
      { note: 4, beat: 2 }, { note: 2, beat: 1 },
      { note: 4, beat: 2 }, { note: 2, beat: 1 },
      { note: 1, beat: 1 }, { note: 0, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 3 },
      { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 },
      { note: 3, beat: 2 }, { note: 1, beat: 1 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 3, beat: 1 },
      { note: 4, beat: 3 },
      { note: 4, beat: 2 }, { note: 2, beat: 1 },
      { note: 4, beat: 2 }, { note: 2, beat: 1 },
      { note: 1, beat: 1 }, { note: 0, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },
  {
    id: "jingle",
    category: "children",
    title: "징글벨",
    subtitle: "신나게 연주하는 겨울 인기곡",
    originNote: "제임스 피어폰트, 1857 (퍼블릭 도메인)",
    bpm: 124,
    timeSig: "4/4",
    notes: [
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 2 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 2 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 0, beat: 1.5 }, { note: 1, beat: 0.5 },
      { note: 2, beat: 4 },
      { note: 3, beat: 1 }, { note: 3, beat: 1 }, { note: 3, beat: 1.5 }, { note: 3, beat: 0.5 },
      { note: 3, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 2 }, { note: 4, beat: 2 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 2 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 2 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 0, beat: 1.5 }, { note: 1, beat: 0.5 },
      { note: 2, beat: 4 },
      { note: 3, beat: 1 }, { note: 3, beat: 1 }, { note: 3, beat: 1.5 }, { note: 3, beat: 0.5 },
      { note: 3, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 3, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 4 }
    ]
  },

  // ==================== 2. 국악·민요 (5곡, 전래 PD) ====================
  {
    id: "arirang",
    category: "gugak",
    title: "아리랑",
    subtitle: "세마치장단 3박자 한국 대표 민요",
    originNote: "한국 전래 민요 (퍼블릭 도메인 · C장조 편곡)",
    bpm: 108,
    timeSig: "3/4",
    notes: [
      { note: 0, beat: 2 }, { note: 1, beat: 1 },
      { note: 0, beat: 2 }, { note: 1, beat: 1 },
      { note: 2, beat: 2 }, { note: 4, beat: 1 },
      { note: 5, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 },
      { note: 4, beat: 2 }, { note: 5, beat: 1 },
      { note: 7, beat: 2 }, { note: 5, beat: 1 },
      { note: 4, beat: 1 }, { note: 5, beat: 1 }, { note: 4, beat: 1 },
      { note: 2, beat: 3 },
      { note: 4, beat: 2 }, { note: 4, beat: 1 },
      { note: 4, beat: 1 }, { note: 5, beat: 1 }, { note: 4, beat: 1 },
      { note: 2, beat: 2 }, { note: 1, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },
  {
    id: "doraji",
    category: "gugak",
    title: "도라지 타령",
    subtitle: "덩실덩실 세마치장단 5음계 가락",
    originNote: "한국 전래 민요 (퍼블릭 도메인)",
    bpm: 114,
    timeSig: "3/4",
    notes: [
      { note: 4, beat: 1 }, { note: 4, beat: 2 },
      { note: 5, beat: 1 }, { note: 4, beat: 2 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 5, beat: 1 },
      { note: 7, beat: 2 }, { note: 5, beat: 1 },
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 2 }, { note: 1, beat: 1 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 1 }, { note: 0, beat: 2 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },
  {
    id: "ganggang",
    category: "gugak",
    title: "강강술래",
    subtitle: "손잡고 빙글빙글 자진모리 장단",
    originNote: "한국 전래 민요 (퍼블릭 도메인)",
    bpm: 116,
    timeSig: "4/4",
    notes: [
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 5, beat: 1 }, { note: 4, beat: 1 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 2 },
      { note: 1, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 2 },
      { note: 4, beat: 1 }, { note: 5, beat: 1 }, { note: 7, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 4, beat: 2 },
      { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 4 }
    ]
  },
  {
    id: "toad",
    category: "gugak",
    title: "두껍아 두껍아",
    subtitle: "도·레·미·솔로 부르는 신나는 전래 동요",
    originNote: "한국 전래 동요 (퍼블릭 도메인)",
    bpm: 112,
    timeSig: "4/4",
    notes: [
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 4, beat: 1 },
      { note: 5, beat: 1 }, { note: 5, beat: 1 }, { note: 4, beat: 2 },
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 },
      { note: 0, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 2 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 1 },
      { note: 5, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 2 },
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 },
      { note: 0, beat: 4 }
    ]
  },
  {
    id: "kwaejina",
    category: "gugak",
    title: "쾌지나 칭칭나네",
    subtitle: "메기고 받는 신명나는 경상도 민요",
    originNote: "한국 전래 민요 (퍼블릭 도메인)",
    bpm: 124,
    timeSig: "4/4",
    notes: [
      { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 },
      { note: 4, beat: 1 }, { note: 5, beat: 1 }, { note: 7, beat: 2 },
      { note: 5, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 2 },
      { note: 7, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 5, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 1 }, { note: 2, beat: 1 }, { note: 4, beat: 2 },
      { note: 2, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 0, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 },
      { note: 0, beat: 4 }
    ]
  },

  // ==================== 3. 클래식 (6곡, 퍼블릭 도메인) ====================
  {
    id: "ode",
    category: "classic",
    title: "환희의 송가",
    subtitle: "베토벤 교향곡 9번 대표 테마",
    originNote: "L. v. 베토벤, 1824 (퍼블릭 도메인)",
    bpm: 104,
    timeSig: "4/4",
    notes: [
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 3, beat: 1 }, { note: 4, beat: 1 },
      { note: 4, beat: 1 }, { note: 3, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 1 }, { note: 0, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 },
      { note: 2, beat: 1.5 }, { note: 1, beat: 0.5 }, { note: 1, beat: 2 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 3, beat: 1 }, { note: 4, beat: 1 },
      { note: 4, beat: 1 }, { note: 3, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 1 }, { note: 0, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 1.5 }, { note: 0, beat: 0.5 }, { note: 0, beat: 2 }
    ]
  },
  {
    id: "canon",
    category: "classic",
    title: "캐논 변주곡",
    subtitle: "아름다운 하행 선율 (C장조 편곡)",
    originNote: "J. 파헬벨, 1680년대 (퍼블릭 도메인)",
    bpm: 96,
    timeSig: "4/4",
    notes: [
      { note: 7, beat: 2 }, { note: 6, beat: 2 },
      { note: 5, beat: 2 }, { note: 4, beat: 2 },
      { note: 3, beat: 2 }, { note: 2, beat: 2 },
      { note: 3, beat: 2 }, { note: 4, beat: 2 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 7, beat: 1 }, { note: 6, beat: 1 },
      { note: 5, beat: 1 }, { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 5, beat: 1 },
      { note: 3, beat: 1 }, { note: 0, beat: 1 }, { note: 2, beat: 1 }, { note: 3, beat: 1 },
      { note: 1, beat: 1 }, { note: 4, beat: 1 }, { note: 7, beat: 2 }
    ]
  },
  {
    id: "newworld",
    category: "classic",
    title: "신세계 교향곡",
    subtitle: "꿈속의 고향 · 서정적인 라르고 테마",
    originNote: "A. 드보르자크, 1893 (퍼블릭 도메인)",
    bpm: 88,
    timeSig: "4/4",
    notes: [
      { note: 2, beat: 1.5 }, { note: 4, beat: 0.5 }, { note: 4, beat: 2 },
      { note: 2, beat: 1.5 }, { note: 1, beat: 0.5 }, { note: 0, beat: 2 },
      { note: 1, beat: 1.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 1.5 }, { note: 2, beat: 0.5 },
      { note: 1, beat: 4 },
      { note: 2, beat: 1.5 }, { note: 4, beat: 0.5 }, { note: 4, beat: 2 },
      { note: 2, beat: 1.5 }, { note: 1, beat: 0.5 }, { note: 0, beat: 2 },
      { note: 1, beat: 1.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 1.5 }, { note: 0, beat: 0.5 },
      { note: 0, beat: 4 }
    ]
  },
  {
    id: "minuet",
    category: "classic",
    title: "미뉴에트 (3박자)",
    subtitle: "우아한 바로크 춤곡 (C장조 편곡)",
    originNote: "C. 페촐트 / J. S. 바흐, 1725 (퍼블릭 도메인)",
    bpm: 112,
    timeSig: "3/4",
    notes: [
      { note: 4, beat: 1 }, { note: 0, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 4, beat: 1 }, { note: 0, beat: 1 }, { note: 0, beat: 1 },
      { note: 5, beat: 1 }, { note: 3, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 6, beat: 0.5 },
      { note: 7, beat: 1 }, { note: 0, beat: 1 }, { note: 0, beat: 1 },
      { note: 3, beat: 1 }, { note: 4, beat: 0.5 }, { note: 3, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 0.5 },
      { note: 2, beat: 1 }, { note: 3, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 0, beat: 0.5 },
      { note: 1, beat: 1 }, { note: 2, beat: 1 }, { note: 0, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },
  {
    id: "spring",
    category: "classic",
    title: "사계 중 '봄'",
    subtitle: "햇살 가득한 비발디 대표 멜로디",
    originNote: "A. 비발디, 1725 (퍼블릭 도메인)",
    bpm: 118,
    timeSig: "4/4",
    notes: [
      { note: 0, beat: 1 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 0.5 }, { note: 0, beat: 0.5 },
      { note: 4, beat: 2.5 }, { note: 4, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 0.5 }, { note: 0, beat: 0.5 },
      { note: 4, beat: 2.5 }, { note: 4, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 2, beat: 1 }, { note: 3, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 3, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 3 }
    ]
  },
  {
    id: "lullaby",
    category: "classic",
    title: "브람스 자장가",
    subtitle: "포근한 3박자 잘 자요 멜로디",
    originNote: "J. 브람스, 1868 (퍼블릭 도메인)",
    bpm: 96,
    timeSig: "3/4",
    notes: [
      { note: 2, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 4, beat: 1.5 }, { note: 2, beat: 0.5 }, { note: 2, beat: 1 },
      { note: 4, beat: 2 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 },
      { note: 7, beat: 1 }, { note: 6, beat: 1.5 }, { note: 5, beat: 0.5 },
      { note: 5, beat: 1 }, { note: 4, beat: 1 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 3, beat: 1 }, { note: 1, beat: 1 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 3, beat: 2 }, { note: 1, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 1 }, { note: 7, beat: 1 },
      { note: 5, beat: 2 }, { note: 0, beat: 0.5 }, { note: 0, beat: 0.5 },
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 0, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },

  // ==================== 4. 세계 팝·재즈 (5곡, 퍼블릭 도메인) ====================
  {
    id: "saints",
    category: "pop",
    title: "성자들의 행진",
    subtitle: "신나는 뉴올리언스 재즈 스탠더드",
    originNote: "미국 전통 영가·재즈 (퍼블릭 도메인)",
    bpm: 126,
    timeSig: "4/4",
    notes: [
      { note: 0, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 4, beat: 3.5 },
      { note: 0, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 4, beat: 3.5 },
      { note: 0, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 4, beat: 2 }, { note: 2, beat: 2 },
      { note: 0, beat: 2 }, { note: 2, beat: 2 },
      { note: 1, beat: 3 },
      { note: 2, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 0.5 },
      { note: 0, beat: 1.5 }, { note: 0, beat: 1 },
      { note: 2, beat: 2 }, { note: 4, beat: 2 }, { note: 4, beat: 1 }, { note: 3, beat: 2.5 },
      { note: 2, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 4, beat: 2 }, { note: 2, beat: 2 },
      { note: 0, beat: 2 }, { note: 1, beat: 2 }, { note: 0, beat: 4 }
    ]
  },
  {
    id: "amazing",
    category: "pop",
    title: "어메이징 그레이스",
    subtitle: "따뜻한 가스펠·팝 명곡 (5음계)",
    originNote: "미국 전래 찬송·팝 스탠더드 (퍼블릭 도메인)",
    bpm: 90,
    timeSig: "3/4",
    notes: [
      { note: 0, beat: 1 },
      { note: 3, beat: 2 }, { note: 5, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 5, beat: 2 }, { note: 4, beat: 1 },
      { note: 3, beat: 2 }, { note: 1, beat: 1 },
      { note: 0, beat: 2 }, { note: 0, beat: 1 },
      { note: 3, beat: 2 }, { note: 5, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 5, beat: 2 }, { note: 4, beat: 1 },
      { note: 7, beat: 3 },
      { note: 5, beat: 1 },
      { note: 7, beat: 1.5 }, { note: 5, beat: 0.5 }, { note: 3, beat: 1 },
      { note: 5, beat: 2 }, { note: 4, beat: 1 },
      { note: 3, beat: 2 }, { note: 1, beat: 1 },
      { note: 0, beat: 2 }, { note: 0, beat: 1 },
      { note: 3, beat: 2 }, { note: 5, beat: 0.5 }, { note: 3, beat: 0.5 },
      { note: 5, beat: 2 }, { note: 4, beat: 1 },
      { note: 3, beat: 3 }
    ]
  },
  {
    id: "santalucia",
    category: "pop",
    title: "산타 루치아",
    subtitle: "이탈리아 나폴리 뱃노래 3박자",
    originNote: "T. 코트라우 편곡, 1849 (퍼블릭 도메인)",
    bpm: 112,
    timeSig: "3/4",
    notes: [
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 7, beat: 1 },
      { note: 6, beat: 2 }, { note: 5, beat: 1 },
      { note: 4, beat: 1 }, { note: 3, beat: 1 }, { note: 2, beat: 1 },
      { note: 3, beat: 2 }, { note: 4, beat: 1 },
      { note: 2, beat: 1 }, { note: 4, beat: 1 }, { note: 3, beat: 1 },
      { note: 1, beat: 3 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 7, beat: 1 },
      { note: 6, beat: 2 }, { note: 5, beat: 1 },
      { note: 4, beat: 1 }, { note: 3, beat: 1 }, { note: 2, beat: 1 },
      { note: 3, beat: 2 }, { note: 1, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },
  {
    id: "swanee",
    category: "pop",
    title: "스완니 강",
    subtitle: "부드러운 미국 포크·팝 멜로디",
    originNote: "스티븐 포스터, 1851 (퍼블릭 도메인)",
    bpm: 100,
    timeSig: "4/4",
    notes: [
      { note: 2, beat: 2 }, { note: 1, beat: 0.5 }, { note: 0, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 0.5 },
      { note: 0, beat: 2 }, { note: 7, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 1.5 }, { note: 2, beat: 0.5 }, { note: 0, beat: 2 },
      { note: 1, beat: 3 },
      { note: 2, beat: 2 }, { note: 1, beat: 0.5 }, { note: 0, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 0.5 },
      { note: 0, beat: 2 }, { note: 7, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 1.5 }, { note: 2, beat: 0.5 }, { note: 0, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 3 }
    ]
  },
  {
    id: "camptown",
    category: "pop",
    title: "캠프타운 경마",
    subtitle: "통통 튀는 당김음 미국 팝 스탠더드",
    originNote: "스티븐 포스터, 1850 (퍼블릭 도메인)",
    bpm: 122,
    timeSig: "4/4",
    notes: [
      { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 },
      { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 1 },
      { note: 2, beat: 0.5 }, { note: 1, beat: 1.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 1.5 },
      { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 },
      { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 1 },
      { note: 1, beat: 2 }, { note: 0, beat: 2 },
      { note: 0, beat: 1.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 1 }, { note: 7, beat: 1 },
      { note: 5, beat: 2 }, { note: 7, beat: 2 },
      { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 },
      { note: 1, beat: 1 }, { note: 0, beat: 3 }
    ]
  },

  // ==================== 5. K-Pop 스타일 (4곡, 100% 자체 창작 오리지널) ====================
  {
    id: "kpop_starlight",
    category: "kpop",
    title: "네온 스타라이트",
    subtitle: "반짝이는 신스팝 당김음 후크 멜로디",
    originNote: "저작권 프리 오리지널 K-Pop 스타일",
    bpm: 124,
    timeSig: "4/4",
    notes: [
      { note: 0, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 1 }, { note: 5, beat: 0.5 }, { note: 4, beat: 1.5 },
      { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 1 }, { note: 2, beat: 2 },
      { note: 3, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 1 }, { note: 2, beat: 0.5 }, { note: 1, beat: 1.5 },
      { note: 0, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 1 }, { note: 4, beat: 2 },
      { note: 7, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 5, beat: 1 }, { note: 4, beat: 0.5 }, { note: 5, beat: 1.5 },
      { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 0, beat: 2 },
      { note: 2, beat: 0.5 }, { note: 3, beat: 0.5 }, { note: 4, beat: 1 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 1 },
      { note: 1, beat: 1 }, { note: 2, beat: 1 }, { note: 0, beat: 2 }
    ]
  },
  {
    id: "kpop_dash",
    category: "kpop",
    title: "하트비트 대시",
    subtitle: "신나는 132 BPM 아이돌 댄스 리프",
    originNote: "저작권 프리 오리지널 K-Pop 스타일",
    bpm: 132,
    timeSig: "4/4",
    notes: [
      { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 1 }, { note: 4, beat: 1 },
      { note: 2, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 2 },
      { note: 0, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 7, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 2 },
      { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 1 }, { note: 2, beat: 1 },
      { note: 3, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 1 }, { note: 0, beat: 1 },
      { note: 1, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 7, beat: 2 },
      { note: 7, beat: 1 }, { note: 4, beat: 1 }, { note: 0, beat: 2 }
    ]
  },
  {
    id: "kpop_city",
    category: "kpop",
    title: "달빛 시티팝",
    subtitle: "감성 R&B·시티팝 그루브 멜로디",
    originNote: "저작권 프리 오리지널 K-Pop 스타일",
    bpm: 110,
    timeSig: "4/4",
    notes: [
      { note: 2, beat: 1.5 }, { note: 4, beat: 0.5 }, { note: 6, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 1.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 2 },
      { note: 0, beat: 1 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 1.5 }, { note: 4, beat: 0.5 },
      { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 2 },
      { note: 5, beat: 1.5 }, { note: 7, beat: 0.5 }, { note: 6, beat: 1 }, { note: 4, beat: 1 },
      { note: 3, beat: 1.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 2 },
      { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 1 }, { note: 6, beat: 0.5 }, { note: 7, beat: 1.5 },
      { note: 6, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 2 }
    ]
  },
  {
    id: "kpop_jump",
    category: "kpop",
    title: "슈퍼노바 점프",
    subtitle: "중독성 있는 반복 훅·옥타브 도약!",
    originNote: "저작권 프리 오리지널 K-Pop 스타일",
    bpm: 128,
    timeSig: "4/4",
    notes: [
      { note: 0, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 4, beat: 1 }, { note: 2, beat: 1 },
      { note: 0, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 4, beat: 2 },
      { note: 3, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 6, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 1, beat: 2 },
      { note: 7, beat: 0.5 }, { note: 0, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 0, beat: 1 },
      { note: 1, beat: 0.5 }, { note: 3, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 6, beat: 1 }, { note: 4, beat: 1 },
      { note: 5, beat: 0.5 }, { note: 7, beat: 0.5 }, { note: 5, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 1 }, { note: 1, beat: 1 },
      { note: 0, beat: 0.5 }, { note: 2, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 7, beat: 2.5 }
    ]
  }
];
