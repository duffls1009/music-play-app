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
    id: "schoolbell",
    title: "학교종이 땡땡땡",
    subtitle: "솔·라·미·레·도 연습하기 딱 좋아요",
    bpm: 108,
    timeSig: "4/4",
    notes: [
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 5, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 2 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 2, beat: 1 },
      { note: 1, beat: 3 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 5, beat: 1 }, { note: 5, beat: 1 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 2 },
      { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 2, beat: 1 },
      { note: 0, beat: 3 }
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
    id: "threebears",
    title: "곰 세 마리",
    subtitle: "신나는 8분음표 + 높은 도 점프!",
    bpm: 112,
    timeSig: "4/4",
    notes: [
      { note: 0, beat: 1 }, { note: 0, beat: 0.5 }, { note: 0, beat: 0.5 }, { note: 0, beat: 1 }, { note: 0, beat: 1 },
      { note: 2, beat: 1 }, { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 1 }, { note: 0, beat: 1 },
      { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 1 },
      { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 2, beat: 1 },
      { note: 0, beat: 1 }, { note: 0, beat: 1 }, { note: 0, beat: 2 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 0, beat: 1 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 2 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 0, beat: 1 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 4, beat: 2 },
      { note: 4, beat: 1 }, { note: 4, beat: 1 }, { note: 2, beat: 1 }, { note: 0, beat: 1 },
      { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 }, { note: 4, beat: 0.5 },
      { note: 5, beat: 1 }, { note: 4, beat: 1 },
      { note: 7, beat: 1 }, { note: 4, beat: 1 }, { note: 7, beat: 1 }, { note: 4, beat: 1 },
      { note: 2, beat: 1 }, { note: 1, beat: 1 }, { note: 0, beat: 2 }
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
