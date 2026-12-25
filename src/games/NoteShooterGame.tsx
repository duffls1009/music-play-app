import { useCallback, useEffect, useRef, useState } from "react";
import { bgmPlayer } from "../audio/bgmPlayer";
import { soundEngine } from "../audio/soundEngine";
import { drawSymbolCanvas, SymbolSvg } from "../components/MusicNotation";
import {
  formatBeatAmount,
  getSymbolMeta,
  NOTE_SYMBOLS,
  SHOOT_STAGES
} from "../data/musicTheory";
import type { NoteSymbolId, ShootFireMode, ShootLabelMode } from "../types/music";

interface NoteShooterGameProps {
  clearedMap?: Record<number, { bestScore: number; bestCombo: number }>;
  fireMode: ShootFireMode;
  onChangeFireMode: (mode: ShootFireMode) => void;
  practiceMode: boolean;
  onTogglePractice: () => void;
  initialStage?: number;
  onAddStars: (n: number) => void;
  onRecordResult: (stage: number, score: number, combo: number) => void;
  onSymbolResult?: (id: NoteSymbolId, correct: boolean) => void;
  onQuestEvent?: (questId: string) => void;
}

interface Enemy {
  type: NoteSymbolId;
  /** 박자 계산 문제: 화면에 두 기호를 함께 보여 준다 */
  quiz?: NoteSymbolId[];
  /** 박자 계산 문제의 정답(총 박 수) */
  quizBeats?: number;
  big: boolean;
  hp: number;
  x: number;
  dx: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  phase: number;
  shakeUntil: number;
  flashUntil: number;
  dead?: boolean;
}

interface Bullet {
  type: NoteSymbolId;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  glyph: string;
  color: string;
  size: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

type OverlayAction = "start" | "resume" | "next" | "retry" | "restart1";

const BG_STARS = Array.from({ length: 100 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: 0.7 + Math.random() * 1.6,
  tw: Math.random() * 6.28
}));

const BG_ROCKS = Array.from({ length: 5 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: 10 + Math.random() * 16,
  sp: 0.45 + Math.random(),
  rot: Math.random() * 6.28,
  pts: Array.from({ length: 8 }, () => 0.65 + Math.random() * 0.45)
}));

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function NoteShooterGame({
  clearedMap = {},
  fireMode,
  onChangeFireMode,
  practiceMode,
  onTogglePractice,
  initialStage,
  onAddStars,
  onRecordResult,
  onSymbolResult,
  onQuestEvent
}: NoteShooterGameProps) {
  const startStage =
    initialStage && initialStage >= 1 && initialStage <= SHOOT_STAGES.length ? initialStage : 1;
  const startStageDef = SHOOT_STAGES[startStage - 1];
  const [stageNum, setStageNum] = useState(startStage);
  const [stagePage, setStagePage] = useState<0 | 1 | 2>(
    () => Math.floor((startStage - 1) / 10) as 0 | 1 | 2
  );
  const [ammo, setAmmo] = useState<NoteSymbolId>(startStageDef.pool[0]);
  const [labelMode, setLabelMode] = useState<ShootLabelMode>("name");
  const [hud, setHud] = useState({
    score: 0,
    combo: 0,
    hits: 0,
    hearts: 3,
    weaponLv: 1,
    running: false,
    paused: false
  });
  const [overlay, setOverlay] = useState<{
    visible: boolean;
    title: string;
    text: string;
    btnText: string;
    action: OverlayAction;
  }>({
    visible: true,
    title: `${startStageDef.chip} · ${startStageDef.sub}`,
    text: startStageDef.desc,
    btnText: "▶ 발사 시작!",
    action: "start"
  });
  const [msg, setMsg] = useState(
    "손가락으로 우주선을 움직이고, 아래에서 같은 음표/쉼표를 골라요."
  );

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const fireModeRef = useRef<ShootFireMode>(fireMode);
  fireModeRef.current = fireMode;
  const practiceRef = useRef(practiceMode);
  practiceRef.current = practiceMode;
  const labelModeRef = useRef<ShootLabelMode>(labelMode);
  labelModeRef.current = labelMode;
  const onSymbolResultRef = useRef(onSymbolResult);
  onSymbolResultRef.current = onSymbolResult;
  const onQuestEventRef = useRef(onQuestEvent);
  onQuestEventRef.current = onQuestEvent;

  const stateRef = useRef({
    stage: startStage,
    running: false,
    paused: false,
    finishing: null as null | "clear" | "over",
    finishAt: 0,
    score: 0,
    combo: 0,
    best: 0,
    hits: 0,
    hearts: 3,
    ammo: startStageDef.pool[0] as NoteSymbolId,
    enemies: [] as Enemy[],
    bullets: [] as Bullet[],
    particles: [] as Particle[],
    texts: [] as FloatText[],
    lastTime: 0,
    spawnIn: 350,
    fireIn: 250,
    ammoCooldownUntil: 0,
    lastLane: -1,
    lastTypes: [] as NoteSymbolId[],
    spawnCount: 0,
    shipX: 240,
    targetX: 240,
    keys: {} as Record<string, boolean>,
    invulnUntil: 0,
    hurtUntil: 0,
    w: 480,
    h: 440
  });

  const syncHud = useCallback(() => {
    const s = stateRef.current;
    const weaponLv = s.combo >= 10 ? 3 : s.combo >= 5 ? 2 : 1;
    setHud({
      score: s.score,
      combo: s.combo,
      hits: s.hits,
      hearts: s.hearts,
      weaponLv,
      running: s.running,
      paused: s.paused
    });
  }, []);

  const fireBullets = useCallback(() => {
    const s = stateRef.current;
    const lv = s.combo >= 10 ? 3 : s.combo >= 5 ? 2 : 1;
    const y = s.h - 118;
    const shots =
      lv === 1
        ? [{ dx: 0, vx: 0 }]
        : lv === 2
          ? [{ dx: -15, vx: 0 }, { dx: 15, vx: 0 }]
          : [{ dx: -18, vx: -70 }, { dx: 0, vx: 0 }, { dx: 18, vx: 70 }];
    for (const shot of shots) {
      s.bullets.push({
        type: s.ammo,
        x: s.shipX + shot.dx,
        y,
        vx: shot.vx,
        vy: s.stage >= 21 ? -700 : -560
      });
    }
    soundEngine.playPew();
  }, []);

  const selectAmmo = useCallback((id: NoteSymbolId, announce = true) => {
    const s = stateRef.current;
    const st = SHOOT_STAGES[s.stage - 1];
    if (!st.pool.includes(id)) return;
    const changed = s.ammo !== id;
    s.ammo = id;
    s.ammoCooldownUntil = performance.now() + (s.stage >= 21 ? 200 : 340);
    setAmmo(id);
    if (announce && changed) {
      soundEngine.ensureAudio();
      const meta = getSymbolMeta(id);
      soundEngine.playTone(meta.freq, 0, 0.45, 0.24);
      if (s.running) {
        setMsg(`${meta.name} (${meta.beatLabel}) 장착! 같은 기호를 노려요.`);
      }
    }
  }, []);

  const resetRun = useCallback((keepScore: boolean) => {
    const s = stateRef.current;
    s.enemies = [];
    s.bullets = [];
    s.particles = [];
    s.texts = [];
    s.combo = 0;
    s.best = 0;
    s.hits = 0;
    s.hearts = 3;
    if (!keepScore) s.score = 0;
    s.finishing = null;
    s.paused = false;
    s.spawnIn = 350;
    s.fireIn = 220;
    s.ammoCooldownUntil = 0;
    s.spawnCount = 0;
    s.lastLane = -1;
    s.lastTypes = [];
    s.invulnUntil = 0;
    s.hurtUntil = 0;
  }, []);

  const resizeCanvas = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    const s = stateRef.current;
    const first = s.w === 480 && s.shipX === 240;
    s.w = w;
    s.h = h;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (first) {
      s.shipX = w / 2;
      s.targetX = w / 2;
    } else {
      s.shipX = Math.max(44, Math.min(w - 44, s.shipX));
      s.targetX = Math.max(44, Math.min(w - 44, s.targetX));
    }
  }, []);

  const selectStage = useCallback(
    (n: number, keepScore = false) => {
      const s = stateRef.current;
      s.running = false;
      s.stage = n;
      setStageNum(n);
      setStagePage(Math.floor((n - 1) / 10) as 0 | 1 | 2);
      resetRun(keepScore);
      const st = SHOOT_STAGES[n - 1];
      if (!st.pool.includes(s.ammo)) {
        const fallback = st.pool[0];
        s.ammo = fallback;
        setAmmo(fallback);
      }
      setOverlay({
        visible: true,
        title: `${st.chip} · ${st.sub}`,
        text: st.desc,
        btnText: "▶ 발사 시작!",
        action: "start"
      });
      setMsg(
        st.quizPairs
          ? "두 기호를 더한 박자를 계산해, 같은 박자를 가진 무기를 골라 쏴요!"
          : st.stage === 4 || st.stage === 9
            ? "쉼표 우주전! 온쉼표(줄 아래)와 2분쉼표(줄 위)를 잘 구분해요."
            : "손가락으로 우주선을 움직이고, 아래에서 같은 음표를 골라요."
      );
      syncHud();
    },
    [resetRun, syncHud]
  );

  const startRun = useCallback(
    (keepScore = false) => {
      soundEngine.ensureAudio();
      resizeCanvas();
      resetRun(keepScore);
      const s = stateRef.current;
      s.running = true;
      s.lastTime = performance.now();
      setOverlay((prev) => ({ ...prev, visible: false }));
      setMsg("내려오는 기호와 같은 음표/쉼표를 골라서 맞혀요!");
      syncHud();
      wrapRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    },
    [resetRun, resizeCanvas, syncHud]
  );

  const pauseRun = useCallback(() => {
    const s = stateRef.current;
    if (!s.running) return;
    s.running = false;
    s.paused = true;
    setOverlay({
      visible: true,
      title: "잠깐 쉬어요",
      text: "준비되면 계속하기를 눌러요. 점수는 그대로예요.",
      btnText: "▶ 계속하기",
      action: "resume"
    });
    syncHud();
  }, [syncHud]);

  const resumeRun = useCallback(() => {
    soundEngine.ensureAudio();
    resizeCanvas();
    const s = stateRef.current;
    s.paused = false;
    s.running = true;
    s.lastTime = performance.now();
    setOverlay((prev) => ({ ...prev, visible: false }));
    syncHud();
  }, [resizeCanvas, syncHud]);

  // Keyboard & visibility handling
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const s = stateRef.current;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        s.keys[e.key] = true;
        return;
      }
      if (e.code === "Space" && s.running && !s.finishing) {
        e.preventDefault();
        if (!e.repeat) fireBullets();
        return;
      }
      if (e.repeat) return;
      const num = parseInt(e.key, 10);
      const st = SHOOT_STAGES[s.stage - 1];
      if (num >= 1 && num <= st.pool.length) {
        selectAmmo(st.pool[num - 1], true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      stateRef.current.keys[e.key] = false;
    };
    const onVis = () => {
      if (document.hidden && stateRef.current.running) {
        pauseRun();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [fireBullets, pauseRun, selectAmmo]);

  // Prevent browser long-press context menu on shooter canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prevent = (e: Event) => e.preventDefault();
    canvas.addEventListener("touchstart", prevent, { passive: false });
    canvas.addEventListener("contextmenu", prevent);
    return () => {
      canvas.removeEventListener("touchstart", prevent);
      canvas.removeEventListener("contextmenu", prevent);
    };
  }, []);

  // Main animation loop
  useEffect(() => {
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    let rafId = 0;

    const explode = (x: number, y: number, color: string, count: number) => {
      const glyphs = ["★", "♪", "♫", "★", "♪"];
      const s = stateRef.current;
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 60 + Math.random() * 190;
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp - 50,
          life: 0,
          max: 0.55 + Math.random() * 0.45,
          glyph: glyphs[Math.floor(Math.random() * glyphs.length)],
          color: Math.random() < 0.6 ? color : "#ffd34d",
          size: 15 + Math.random() * 15
        });
      }
    };

    const floatText = (x: number, y: number, text: string, color = "#ffd34d") => {
      stateRef.current.texts.push({ x, y, text, color, life: 0 });
    };

    const loseHeart = (reason: string, now: number) => {
      const s = stateRef.current;
      if (s.finishing) return;
      if (practiceRef.current) {
        // 연습 모드: 하트가 닳지 않고 콤보도 그대로
        s.hurtUntil = now + 240;
        setMsg(`${reason} 괜찮아요, 연습 모드라 하트는 그대로예요.`);
        syncHud();
        return;
      }
      s.hearts = Math.max(0, s.hearts - 1);
      s.combo = 0;
      s.hurtUntil = now + 420;
      s.invulnUntil = now + 1300;
      soundEngine.playTone(164.81, 0, 0.35, 0.3, "piano");
      soundEngine.playTone(110, 0.13, 0.45, 0.3, "piano");
      setMsg(reason + (s.hearts > 0 ? ` 하트가 ${s.hearts}개 남았어요.` : ""));
      syncHud();
      if (s.hearts <= 0) {
        s.finishing = "over";
        s.finishAt = now + 780;
        bgmPlayer.stop();
      }
    };

    const spawnEnemy = () => {
      const s = stateRef.current;
      const st = SHOOT_STAGES[s.stage - 1];
      let typeId: NoteSymbolId = st.pool[0];
      let quiz: NoteSymbolId[] | undefined;
      let quizBeats: number | undefined;

      if (st.quizPairs && st.quizPairs.length > 0 && Math.random() < (st.quizRate ?? 0.8)) {
        quiz = st.quizPairs[Math.floor(Math.random() * st.quizPairs.length)];
        quizBeats = quiz.reduce((sum, id) => sum + getSymbolMeta(id).beats, 0);
        typeId = quiz[0];
      } else {
        let guard = 0;
        do {
          typeId = st.pool[Math.floor(Math.random() * st.pool.length)];
          guard++;
        } while (
          s.lastTypes.length >= 2 &&
          s.lastTypes[s.lastTypes.length - 1] === typeId &&
          s.lastTypes[s.lastTypes.length - 2] === typeId &&
          guard < 20
        );
      }
      s.lastTypes.push(typeId);
      const lanes = s.w < 480 ? 4 : 5;
      const laneW = s.w / lanes;
      let lane = 0;
      do {
        lane = Math.floor(Math.random() * lanes);
      } while (lane === s.lastLane && lanes > 1 && Math.random() < 0.7);
      s.lastLane = lane;
      s.spawnCount++;

      const big = s.stage >= 2 && s.spawnCount % (st.bossEvery ?? 7) === 0;
      const maxQuizW =
        quiz && quiz.length >= 4
          ? 148
          : quiz && quiz.length >= 3
            ? 156
            : quiz
              ? 132
              : 104;
      const ew =
        Math.min(maxQuizW, laneW - (quiz && quiz.length >= 3 ? 6 : 10)) * (big ? 1.12 : 1);
      const accelMul = st.speedAccel && !practiceRef.current ? 1 + s.hits * st.speedAccel : 1;
      s.enemies.push({
        type: typeId,
        quiz,
        quizBeats,
        big,
        hp: big ? (st.bossHp ?? 2) : 1,
        x: laneW * lane + laneW / 2 + (Math.random() * 14 - 7),
        dx: 0,
        y: -52,
        w: ew,
        h: quiz && quiz.length >= 4 ? ew * 1.08 : ew * 1.02,
        speed:
          (st.speed + Math.random() * 18) *
          accelMul *
          (big ? 0.82 : 1) *
          (practiceRef.current ? 0.42 : 1),
        phase: Math.random() * Math.PI * 2,
        shakeUntil: 0,
        flashUntil: 0
      });
    };

    const endRun = () => {
      const s = stateRef.current;
      const cleared = s.finishing === "clear";
      s.running = false;
      s.finishing = null;
      if (cleared) {
        onAddStars(3);
        onRecordResult(s.stage, s.score, s.best);
        onQuestEventRef.current?.("shoot_clear");
        soundEngine.playFanfare();
        if (s.stage < SHOOT_STAGES.length) {
          setOverlay({
            visible: true,
            title: `${s.stage}단계 성공! ★`,
            text: `${s.score}점 · 최고 ${s.best}콤보 · 별 3개를 받았어요. 다음 단계로 가볼까요?`,
            btnText: `▶ ${s.stage + 1}단계로!`,
            action: "next"
          });
          setMsg(`${s.stage}단계를 깼어요! 정말 대단해요 ★`);
        } else {
          setOverlay({
            visible: true,
            title: "30단계 우주 신화 정복! 🌌👑★★★",
            text: `${s.score}점 · 최고 ${s.best}콤보. 전설을 넘어선 4항 암산·HP4 보스·270 광속 신화가 됐어요!`,
            btnText: "↻ 1단계부터 다시 하기",
            action: "restart1"
          });
          setMsg("온음표부터 4항 암산·270 광속 가속 우주 신화까지 모두 정복했어요!");
        }
      } else {
        const st = SHOOT_STAGES[s.stage - 1];
        const stars = s.hits >= st.goal * 0.6 ? 2 : s.hits >= 4 ? 1 : 0;
        if (stars > 0) onAddStars(stars);
        onRecordResult(s.stage, s.score, s.best);
        setOverlay({
          visible: true,
          title: "아쉬워요, 하트가 다 닳았어요",
          text: `${s.hits}개를 맞혔어요${stars ? ` · 별 ${stars}개를 받았어요.` : "."} 같은 기호를 골랐는지 확인하고 다시 도전해요!`,
          btnText: "↻ 다시 도전하기",
          action: "retry"
        });
        setMsg("괜찮아요. 스마트 발사 모드로 천천히 노리면 더 잘 맞아요!");
      }
      syncHud();
    };

    const hitEnemy = (e: Enemy, bullet: Bullet, now: number) => {
      const s = stateRef.current;
      const meta = getSymbolMeta(e.type);
      const bulletMeta = getSymbolMeta(bullet.type);
      const isQuiz = e.quizBeats !== undefined;
      const isCorrect = isQuiz
        ? Math.abs(bulletMeta.beats - (e.quizBeats ?? 0)) < 1e-6
        : bullet.type === e.type;
      const quizLabel = isQuiz
        ? `${e.quiz?.map((id) => getSymbolMeta(id).name).join(" + ")} = ${formatBeatAmount(
            e.quizBeats ?? 0
          )}`
        : "";
      if (!isCorrect) {
        if (!practiceRef.current) {
          s.combo = 0;
          if (isQuiz && e.quiz) {
            for (const id of e.quiz) onSymbolResultRef.current?.(id, false);
          } else {
            onSymbolResultRef.current?.(e.type, false);
          }
        }
        e.shakeUntil = now + 360;
        e.flashUntil = now + 150;
        soundEngine.playWrong();
        explode(bullet.x, bullet.y, "#c9d2ff", 5);
        setMsg(
          isQuiz
            ? `앗, 그 박자가 아니에요! 두 기호의 박자를 다시 더해 봐요. (지금 무기 ${bulletMeta.beatLabel})`
            : `앗, 저건 ${meta.name}예요! 아래에서 ${meta.name}를 골라요.`
        );
        syncHud();
        return;
      }

      e.hp--;
      e.flashUntil = now + 140;
      s.combo++;
      s.best = Math.max(s.best, s.combo);

      if (e.hp > 0) {
        s.score += 50;
        floatText(e.x + e.dx, e.y - e.h / 2 - 8, "한 번 더! +50", "#ffffff");
        setMsg(`큰 ${meta.name}예요. 한 번 더 맞혀요!`);
      } else {
        s.hits++;
        if (isQuiz && e.quiz) {
          for (const id of e.quiz) onSymbolResultRef.current?.(id, true);
        } else {
          onSymbolResultRef.current?.(e.type, true);
        }
        const gained = (e.big ? 250 : 100) + Math.min(100, (s.combo - 1) * 10);
        s.score += gained;
        explode(e.x + e.dx, e.y, meta.color, e.big ? 22 : 14);
        floatText(e.x + e.dx, e.y - 14, `+${gained}`, "#ffd34d");
        const lv = s.combo >= 10 ? 3 : s.combo >= 5 ? 2 : 1;
        setMsg(
          s.combo >= 5 && s.combo % 5 === 0
            ? `${s.combo}콤보! 무기가 Lv.${lv}로 강해졌어요 ★`
            : isQuiz
              ? `${quizLabel} → ${bulletMeta.name} 정답! ★`
              : `${meta.name} (${meta.beatLabel}) 정답이에요 ★`
        );
        e.dead = true;
      }

      soundEngine.playTone(meta.freq * (1 + Math.min(10, s.combo) * 0.03), 0, 0.7, 0.42);
      syncHud();
      const st = SHOOT_STAGES[s.stage - 1];
      if (s.hits >= st.goal && !s.finishing) {
        s.finishing = "clear";
        s.finishAt = now + 820;
        bgmPlayer.stop();
        explode(s.shipX, s.h - 165, "#ffd34d", 26);
      }
    };

    const update = (dt: number, now: number) => {
      const s = stateRef.current;
      if (s.keys.ArrowLeft) s.targetX -= 430 * dt;
      if (s.keys.ArrowRight) s.targetX += 430 * dt;
      s.targetX = Math.max(44, Math.min(s.w - 44, s.targetX));
      s.shipX += (s.targetX - s.shipX) * (1 - Math.exp(-dt * 16));

      s.particles = s.particles.filter((p) => {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        return p.life < p.max;
      });
      s.texts = s.texts.filter((t) => {
        t.life += dt;
        t.y -= 46 * dt;
        return t.life < 0.95;
      });

      if (!s.running) return;

      if (!s.finishing) {
        s.spawnIn -= dt * 1000;
        const st = SHOOT_STAGES[s.stage - 1];
        const maxEnemies = Math.min(10, Math.max(5, Math.ceil(s.stage * 0.45) + 4));
        if (s.spawnIn <= 0 && s.enemies.length < maxEnemies) {
          spawnEnemy();
          s.spawnIn = st.spawnMs * (0.85 + Math.random() * 0.3) * (practiceRef.current ? 1.8 : 1);
        }

        const fMode = fireModeRef.current;
        if (fMode !== "manual" && now >= s.ammoCooldownUntil) {
          s.fireIn -= dt * 1000;
          if (s.fireIn <= 0) {
            if (fMode === "auto") {
              fireBullets();
              s.fireIn = s.stage >= 21 ? 285 : 370;
            } else {
              // Smart fire: only fire when horizontally lined up with a matching enemy
              const ammoBeats = getSymbolMeta(s.ammo).beats;
              const isMatch = (en: Enemy) =>
                en.quizBeats !== undefined
                  ? Math.abs(ammoBeats - en.quizBeats) < 1e-6
                  : en.type === s.ammo;
              const alignedMatching = s.enemies.some(
                (en) => isMatch(en) && en.y > 0 && Math.abs(en.x + en.dx - s.shipX) <= en.w * 0.62
              );
              if (alignedMatching) {
                fireBullets();
                s.fireIn = s.stage >= 21 ? 260 : 340;
              } else {
                s.fireIn = 60;
              }
            }
          }
        }
      }

      s.bullets = s.bullets.filter((b) => {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        return b.y > -60 && b.x > -30 && b.x < s.w + 30;
      });

      const shipY = s.h - 56;
      const curStageDef = SHOOT_STAGES[s.stage - 1];
      const sway = curStageDef?.swayScale ?? 1;
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        e.y += e.speed * dt * (s.finishing ? 0.25 : 1);
        e.dx = Math.sin(now / (sway > 1.2 ? 420 : 520) + e.phase) * 7 * sway;
        if (e.dead) {
          s.enemies.splice(i, 1);
          continue;
        }
        if (!s.finishing && e.y > s.h - 102) {
          explode(e.x + e.dx, s.h - 82, "#fb7185", 12);
          s.enemies.splice(i, 1);
          if (e.quiz) {
            for (const id of e.quiz) onSymbolResultRef.current?.(id, false);
          } else {
            onSymbolResultRef.current?.(e.type, false);
          }
          loseHeart(
            e.quizBeats !== undefined ? "박자 계산 문제를 놓쳤어요!" : `${getSymbolMeta(e.type).name}를 놓쳤어요!`,
            now
          );
          continue;
        }
        if (
          !s.finishing &&
          !practiceRef.current &&
          now > s.invulnUntil &&
          Math.abs(e.x + e.dx - s.shipX) < e.w / 2 + 20 &&
          Math.abs(e.y - shipY) < e.h / 2 + 22
        ) {
          explode(e.x + e.dx, e.y, "#fb7185", 16);
          s.enemies.splice(i, 1);
          loseHeart("기호와 부딪혔어요!", now);
        }
      }

      if (!s.finishing) {
        for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
          const b = s.bullets[bi];
          let consumed = false;
          for (let ei = s.enemies.length - 1; ei >= 0; ei--) {
            const en = s.enemies[ei];
            const nx = (b.x - (en.x + en.dx)) / (en.w / 2 + 7);
            const ny = (b.y - en.y) / (en.h / 2 + 7);
            if (nx * nx + ny * ny < 1) {
              hitEnemy(en, b, now);
              if (en.dead) s.enemies.splice(ei, 1);
              consumed = true;
              break;
            }
          }
          if (consumed) s.bullets.splice(bi, 1);
          if (s.finishing) break;
        }
      }

      if (s.finishing && now >= s.finishAt) {
        endRun();
      }
    };

    const draw = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const s = stateRef.current;
      const w = s.w;
      const h = s.h;

      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, "#070b24");
      grad.addColorStop(0.55, "#141b4d");
      grad.addColorStop(1, "#2a1450");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const nebulae: Array<[number, number, number, string]> = [
        [0.2, 0.26, 0.5, "rgba(131,56,236,0.34)"],
        [0.85, 0.16, 0.42, "rgba(56,189,248,0.26)"],
        [0.68, 0.66, 0.46, "rgba(236,72,153,0.20)"]
      ];
      for (const [nx, ny, nr, col] of nebulae) {
        const rg = ctx.createRadialGradient(w * nx, h * ny, 0, w * nx, h * ny, w * nr);
        rg.addColorStop(0, col);
        rg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, w, h);
      }

      for (const st of BG_STARS) {
        ctx.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(now / 900 + st.tw));
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(st.x * w, st.y * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const rk of BG_ROCKS) {
        const ry = ((rk.y * h + now * 0.012 * rk.sp) % (h + 90)) - 45;
        ctx.save();
        ctx.translate(rk.x * w, ry);
        ctx.rotate(rk.rot + now * 0.00005 * rk.sp);
        ctx.fillStyle = "rgba(148,140,170,0.34)";
        ctx.beginPath();
        rk.pts.forEach((p, idx) => {
          const a = (idx / rk.pts.length) * Math.PI * 2;
          const px = Math.cos(a) * rk.r * p;
          const py = Math.sin(a) * rk.r * p;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const pr = w * 0.66;
      const pcx = w * 0.5;
      const pcy = h + pr - 56;
      const pg = ctx.createRadialGradient(pcx - pr * 0.3, pcy - pr * 0.75, pr * 0.1, pcx, pcy, pr);
      pg.addColorStop(0, "#2dd4bf");
      pg.addColorStop(0.45, "#2563eb");
      pg.addColorStop(1, "#3b1470");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(pcx, pcy, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(125,240,255,0.65)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pcx, pcy, pr - 1.5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      const ammoMeta = getSymbolMeta(s.ammo);
      if (s.running && !s.finishing) {
        ctx.save();
        ctx.strokeStyle = ammoMeta.color;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 3;
        ctx.setLineDash([3, 11]);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.shipX, h - 124);
        ctx.lineTo(s.shipX, h - 226);
        ctx.stroke();
        ctx.restore();
      }

      const drawStageDef = SHOOT_STAGES[s.stage - 1];
      const effectiveLabelMode =
        drawStageDef?.forceHiddenLabel && !practiceRef.current ? "hidden" : labelModeRef.current;
      for (const e of s.enemies) {
        const meta = getSymbolMeta(e.type);
        const shake = now < e.shakeUntil ? Math.random() * 10 - 5 : 0;
        const x = e.x + e.dx + shake;
        const y = e.y;

        ctx.save();
        ctx.shadowColor = meta.color;
        ctx.shadowBlur = 16;
        roundedRect(ctx, x - e.w / 2, y - e.h / 2, e.w, e.h, 20);
        ctx.fillStyle = now < e.flashUntil ? "rgba(255,255,255,0.92)" : "rgba(11,16,44,0.9)";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();

        const ns = Math.max(0.8, e.w / 100);
        if (e.quiz && e.quiz.length >= 4) {
          // 4항 박자 계산 문제: 2×2 격자로 4개 기호와 + 표시
          const qs = Math.min(0.46, ns * 0.44);
          const shiftUp = effectiveLabelMode === "hidden" ? 0 : -10;
          const rowGap = e.h * 0.21;
          const colGap = e.w * 0.24;
          const topY = y + shiftUp - rowGap;
          const botY = y + shiftUp + rowGap;
          drawSymbolCanvas(ctx, x - colGap, topY, e.quiz[0], qs, getSymbolMeta(e.quiz[0]).color, true);
          drawSymbolCanvas(ctx, x + colGap, topY, e.quiz[1], qs, getSymbolMeta(e.quiz[1]).color, true);
          drawSymbolCanvas(ctx, x - colGap, botY, e.quiz[2], qs, getSymbolMeta(e.quiz[2]).color, true);
          drawSymbolCanvas(ctx, x + colGap, botY, e.quiz[3], qs, getSymbolMeta(e.quiz[3]).color, true);
          ctx.font = '700 14px "Jua", "Noto Sans KR", sans-serif';
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("+", x, topY);
          ctx.fillText("+", x, botY);
          ctx.fillText("+", x, y + shiftUp);
        } else if (e.quiz && e.quiz.length >= 3) {
          // 3항 박자 계산 문제: 세 기호를 나란히 그리고 사이에 + 두 개 표시
          const qs = Math.min(0.56, ns * 0.52);
          const qy = effectiveLabelMode === "hidden" ? y : y - 6;
          drawSymbolCanvas(ctx, x - e.w * 0.31, qy, e.quiz[0], qs, getSymbolMeta(e.quiz[0]).color, true);
          drawSymbolCanvas(ctx, x, qy, e.quiz[1], qs, getSymbolMeta(e.quiz[1]).color, true);
          drawSymbolCanvas(ctx, x + e.w * 0.31, qy, e.quiz[2], qs, getSymbolMeta(e.quiz[2]).color, true);
          ctx.font = '700 15px "Jua", "Noto Sans KR", sans-serif';
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("+", x - e.w * 0.155, qy);
          ctx.fillText("+", x + e.w * 0.155, qy);
        } else if (e.quiz && e.quiz.length > 0) {
          // 박자 계산 문제: 두 기호를 나란히 보여 주고 사이에 + 를 그린다
          const qs = Math.min(0.72, ns * 0.66);
          drawSymbolCanvas(ctx, x - e.w * 0.26, y - 4, e.quiz[0], qs, getSymbolMeta(e.quiz[0]).color, true);
          drawSymbolCanvas(
            ctx,
            x + e.w * 0.26,
            y - 4,
            e.quiz[1],
            Math.min(0.72, ns * 0.66),
            getSymbolMeta(e.quiz[1]).color,
            true
          );
          ctx.font = '700 19px "Jua", "Noto Sans KR", sans-serif';
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("+", x, y - 4);
        } else {
          const symbolY =
            effectiveLabelMode === "hidden"
              ? y
              : e.type === "whole" || e.type.endsWith("Rest")
                ? y - e.h * 0.14
                : y - e.h * 0.02;
          drawSymbolCanvas(
            ctx,
            x - (meta.kind === "note" && e.type !== "whole" ? 4 : 0),
            symbolY,
            e.type,
            ns,
            meta.color,
            true
          );
        }

        if (effectiveLabelMode !== "hidden") {
          const pillLabel =
            e.quiz ? "합은 몇 박?" : effectiveLabelMode === "name" ? meta.name : meta.beatLabel;
          ctx.font = '700 14px "Noto Sans KR", sans-serif';
          const tw = ctx.measureText(pillLabel).width + 18;
          roundedRect(ctx, x - tw / 2, y + e.h / 2 - 28, tw, 23, 11.5);
          ctx.fillStyle = "#070b24";
          ctx.fill();
          ctx.strokeStyle = e.quiz ? "#ffd34d" : meta.color;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(pillLabel, x, y + e.h / 2 - 16.5);
        }

        if (e.big) {
          for (let i = 0; i < e.hp; i++) {
            ctx.fillStyle = "#fb7185";
            ctx.beginPath();
            ctx.arc(x - ((e.hp - 1) * 16) / 2 + i * 16, y - e.h / 2 - 11, 5.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      for (const b of s.bullets) {
        const meta = getSymbolMeta(b.type);
        ctx.save();
        ctx.strokeStyle = meta.color;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(b.x, b.y + 16);
        ctx.lineTo(b.x - b.vx * 0.05, b.y + 40);
        ctx.stroke();
        ctx.restore();
        drawSymbolCanvas(ctx, b.x, b.y, b.type, 0.58, meta.color, true);
      }

      const sx = s.shipX;
      const sy = h - 56 + Math.sin(now / 380) * 3;
      ctx.save();
      if (now < s.invulnUntil && Math.floor(now / 130) % 2 === 0) ctx.globalAlpha = 0.35;

      const fl = 17 + Math.sin(now / 45) * 5;
      ctx.fillStyle = "#ff8c42";
      ctx.beginPath();
      ctx.moveTo(sx - 11, sy + 22);
      ctx.lineTo(sx + 11, sy + 22);
      ctx.lineTo(sx, sy + 22 + fl);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ffd34d";
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy + 22);
      ctx.lineTo(sx + 6, sy + 22);
      ctx.lineTo(sx, sy + 22 + fl * 0.62);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#ff5d73";
      ctx.beginPath();
      ctx.moveTo(sx - 24, sy + 4);
      ctx.lineTo(sx - 50, sy + 24);
      ctx.lineTo(sx - 22, sy + 24);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#06b6a4";
      ctx.beginPath();
      ctx.moveTo(sx + 24, sy + 4);
      ctx.lineTo(sx + 50, sy + 24);
      ctx.lineTo(sx + 22, sy + 24);
      ctx.closePath();
      ctx.fill();

      // Barrel with current note/rest badge
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(sx, sy - 18);
      ctx.lineTo(sx, sy - 54);
      ctx.stroke();
      ctx.strokeStyle = ammoMeta.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 18);
      ctx.lineTo(sx, sy - 54);
      ctx.stroke();

      ctx.fillStyle = ammoMeta.color;
      ctx.shadowColor = ammoMeta.color;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(sx, sy - 56, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(sx, sy - 56, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(sx, sy, 34, 26, -0.22, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = ammoMeta.color;
      ctx.lineWidth = 4.5;
      ctx.stroke();

      ctx.fillStyle = "#1d2a4a";
      ctx.beginPath();
      ctx.arc(sx - 10, sy - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(sx + 10, sy - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1d2a4a";
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(sx, sy + 3, 7.5, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.restore();

      ctx.font = '700 12.5px "Noto Sans KR", sans-serif';
      const aw = ctx.measureText(`${ammoMeta.name} 장착`).width + 20;
      const ax = Math.max(aw / 2 + 4, Math.min(w - aw / 2 - 4, sx));
      roundedRect(ctx, ax - aw / 2, h - 26, aw, 21, 10.5);
      ctx.fillStyle = "rgba(7,11,36,0.85)";
      ctx.fill();
      ctx.strokeStyle = ammoMeta.color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${ammoMeta.name} 장착`, ax, h - 15.5);

      for (const p of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.font = `${p.size}px "Noto Sans KR", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.glyph, p.x, p.y);
        ctx.restore();
      }

      for (const t of s.texts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - t.life / 0.95);
        ctx.font = '23px "Jua", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "rgba(7,11,36,0.75)";
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
        ctx.restore();
      }

      if (now < s.hurtUntil) {
        ctx.fillStyle = `rgba(255,60,80,${(0.22 * (s.hurtUntil - now)) / 420})`;
        ctx.fillRect(0, 0, w, h);
      }
    };

    const frame = (now: number) => {
      const s = stateRef.current;
      const dt = Math.min(0.033, Math.max(0, (now - s.lastTime) / 1000));
      s.lastTime = now;
      if (s.w > 0) update(dt, now);
      draw(now);
      rafId = window.requestAnimationFrame(frame);
    };

    stateRef.current.lastTime = performance.now();
    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);
      bgmPlayer.stop();
    };
  }, [fireBullets, onAddStars, onRecordResult, resizeCanvas, syncHud]);

  useEffect(() => {
    if (hud.running && !hud.paused && !stateRef.current.finishing) {
      bgmPlayer.play("shoot");
    } else {
      bgmPlayer.stop();
    }
  }, [hud.paused, hud.running]);

  const currentStage = SHOOT_STAGES[stageNum - 1];
  const currentAmmoMeta = getSymbolMeta(ammo);
  const pct = Math.min(100, Math.round((hud.hits / currentStage.goal) * 100));

  const updatePointerX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    stateRef.current.targetX = Math.max(44, Math.min(stateRef.current.w - 44, clientX - r.left));
  };

  return (
    <div className="panel on">
      <div className="row spread">
        <div>
          <h2>음표·쉼표 슈팅</h2>
          <p className="lead" style={{ margin: 0 }}>
            음표·쉼표·4항 박자 암산부터 무한 신화까지 도전하는 <b>30단계</b>!
          </p>
        </div>
        <div className="row">
          <button
            type="button"
            className={`ghost-btn${practiceMode ? " active-pill" : ""}`}
            aria-pressed={practiceMode}
            onClick={() => {
              soundEngine.ensureAudio();
              onTogglePractice();
            }}
          >
            {practiceMode ? "🌱 연습 모드 켜짐" : "🌱 연습 모드"}
          </button>
          <button
            type="button"
            className="big-btn purple"
            onClick={() => {
              if (hud.running) pauseRun();
              else if (hud.paused) resumeRun();
              else startRun(false);
            }}
          >
            {hud.running
              ? "■ 잠깐 멈추기"
              : hud.paused
                ? "▶ 계속하기"
                : overlay.action === "retry"
                  ? "↻ 다시 하기"
                  : "▶ 시작하기"}
          </button>
        </div>
      </div>

      {practiceMode && (
        <p className="msg" style={{ marginTop: 0 }}>
          🌱 연습 모드: 기호가 아주 천천히 내려오고, 하트가 닳지 않아요. 틀려도 콤보가 끊기지 않아요!
        </p>
      )}

      <div className="stage-page-tabs" role="tablist" aria-label="슈팅 단계 구간 고르기">
        {[
          { page: 0 as const, label: "1~10 기초·응용", mythic: false },
          { page: 1 as const, label: "11~20 테트리스", mythic: false },
          { page: 2 as const, label: "21~30 🌌 신화·무한", mythic: true }
        ].map((p) => {
          const clearedCnt = SHOOT_STAGES.slice(p.page * 10, p.page * 10 + 10).filter((st) =>
            Boolean(clearedMap[st.stage])
          ).length;
          return (
            <button
              key={p.page}
              type="button"
              role="tab"
              aria-selected={stagePage === p.page}
              className={`stage-page-tab${p.mythic ? " page-mythic" : ""}${stagePage === p.page ? " active" : ""}`}
              onClick={() => {
                soundEngine.ensureAudio();
                setStagePage(p.page);
              }}
            >
              <span>{p.label}</span>
              <small>({clearedCnt}/10)</small>
            </button>
          );
        })}
      </div>

      <div className="chips shoot-stages" role="group" aria-label="단계 고르기">
        {SHOOT_STAGES.slice(stagePage * 10, stagePage * 10 + 10).map((st) => {
          const cleared = Boolean(clearedMap[st.stage]);
          return (
            <button
              key={st.stage}
              type="button"
              className={`chip${st.tier ? ` tier-${st.tier}` : ""}${stageNum === st.stage ? " active" : ""}`}
              onClick={() => {
                soundEngine.ensureAudio();
                selectStage(st.stage, false);
              }}
            >
              {cleared ? "★ " : ""}
              {st.chip}
              <small>{st.sub}</small>
            </button>
          );
        })}
      </div>

      <div className="row spread" style={{ marginBottom: 10 }}>
        <div className="seg" role="group" aria-label="발사 방식">
          <button
            type="button"
            className={fireMode === "smart" ? "active" : ""}
            onClick={() => onChangeFireMode("smart")}
          >
            스마트 발사
          </button>
          <button
            type="button"
            className={fireMode === "auto" ? "active" : ""}
            onClick={() => onChangeFireMode("auto")}
          >
            자동 발사
          </button>
          <button
            type="button"
            className={fireMode === "manual" ? "active" : ""}
            onClick={() => onChangeFireMode("manual")}
          >
            수동 발사
          </button>
        </div>

        <div className="seg" role="group" aria-label="기호 표시">
          <button
            type="button"
            className={labelMode === "name" ? "active" : ""}
            onClick={() => setLabelMode("name")}
          >
            이름 보기
          </button>
          <button
            type="button"
            className={labelMode === "beat" ? "active" : ""}
            onClick={() => setLabelMode("beat")}
          >
            박자 보기
          </button>
          <button
            type="button"
            className={labelMode === "hidden" ? "active" : ""}
            onClick={() => setLabelMode("hidden")}
          >
            숨기기
          </button>
        </div>
      </div>

      <div className="shoot-hud">
        <span className="pill">
          점수 <b>{hud.score}</b>
        </span>
        <div className="shoot-goal">
          <div className="goal-label">
            {stageNum}단계 목표 {hud.hits} / {currentStage.goal}
          </div>
          <div className="goal-bar">
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
        <span className="pill">
          콤보 <b>{hud.combo}</b>
        </span>
        <span className="pill">
          무기 <b>Lv.{hud.weaponLv}</b>
        </span>
        {currentStage.forceHiddenLabel && !practiceMode && (
          <span className="pill blind-pill">🙈 라벨 숨김</span>
        )}
        <span className="pill shoot-hearts" aria-label={`남은 하트 ${hud.hearts}개`}>
          {"♥♥♥".slice(0, hud.hearts) + "♡♡♡".slice(0, 3 - hud.hearts)}
        </span>
      </div>

      <div
        className="shoot-wrap"
        ref={wrapRef}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="우주에서 음표를 발사하는 게임 화면. 손가락으로 우주선을 좌우로 움직여요."
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.preventDefault();
            soundEngine.ensureAudio();
            if (e.currentTarget.setPointerCapture) {
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
            updatePointerX(e.clientX);
            if (stateRef.current.running && !stateRef.current.finishing && fireMode === "manual") {
              fireBullets();
            }
          }}
          onPointerMove={(e) => {
            if (e.buttons || e.pointerType === "touch") updatePointerX(e.clientX);
          }}
        />
        {overlay.visible && (
          <div className="shoot-overlay">
            <div className="box">
              <div className="big-note" aria-hidden="true">
                {currentStage.quizPairs
                  ? "＋"
                  : currentStage.stage === 4 || currentStage.stage === 9 || currentStage.stage === 22
                    ? "𝄽"
                    : "♩"}
              </div>
              <h3>{overlay.title}</h3>
              <p>{overlay.text}</p>
              <button
                type="button"
                className="big-btn purple"
                onClick={() => {
                  if (overlay.action === "resume") resumeRun();
                  else if (overlay.action === "next") {
                    selectStage(stageNum + 1, true);
                    startRun(true);
                  } else if (overlay.action === "restart1") {
                    selectStage(1, false);
                    startRun(false);
                  } else {
                    startRun(false);
                  }
                }}
              >
                {overlay.btnText}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="row spread" style={{ marginTop: 12 }}>
        <p className="ammo-label" style={{ margin: 0 }}>
          발사할 기호 고르기 · 지금 무기: <b>{currentAmmoMeta.name}</b> ({currentAmmoMeta.beatLabel})
        </p>
        {fireMode === "manual" && hud.running && (
          <button type="button" className="ghost-btn" onClick={() => fireBullets()}>
            🚀 발사! (Space)
          </button>
        )}
      </div>

      <div className="ammo-row" role="group" aria-label="발사할 기호 고르기">
        {currentStage.pool.map((id) => {
          const meta = getSymbolMeta(id);
          return (
            <button
              key={id}
              type="button"
              className={`ammo-btn${ammo === id ? " active" : ""}`}
              style={{ "--ammo": meta.color } as React.CSSProperties}
              aria-label={`${meta.name} 장착`}
              onClick={() => selectAmmo(id, true)}
            >
              <SymbolSvg id={id} />
              <span className="anm">{meta.name}</span>
              <span className="abeat">{meta.beatLabel}</span>
            </button>
          );
        })}
      </div>

      <p className="msg" aria-live="polite">
        {msg}
      </p>
    </div>
  );
}

export { NOTE_SYMBOLS };
