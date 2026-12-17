import type { SongDef } from "../types/music";

// Note indices: 0=도, 1=레, 2=미, 3=파, 4=솔, 5=라, 6=시, 7=높은 도
export const SONGS: SongDef[] = [
  {
    id: "twinkle",
    title: "반짝반짝 작은별",
    subtitle: "가장 먼저 배우는 국민 동요",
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
    title: "메리의 어린 양",
    subtitle: "미·레·도·솔 네 음으로 시작하는 첫 동요 (1830년대 미국 전래)",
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
    title: "나비야",
    subtitle: "도~솔 다섯 손가락 기본곡",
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
    title: "비행기",
    subtitle: "떴다 떴다 비행기 (점음표 연습)",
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
    title: "오! 수재너",
    subtitle: "경쾌한 8분음표 · 도~라 넓은 음역 (스티븐 포스터, 1848)",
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
    id: "ode",
    title: "환희의 송가",
    subtitle: "베토벤 명곡을 쉽게 연주해요",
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
    id: "london",
    title: "런던 다리",
    subtitle: "라까지 올라가는 경쾌한 멜로디",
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
    title: "뻐꾸기 (3박자)",
    subtitle: "하나 둘 셋! 왈츠 리듬 익히기",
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
    title: "징글벨",
    subtitle: "신나게 연주하는 겨울 인기곡",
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
  }
];
