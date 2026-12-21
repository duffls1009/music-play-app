import { useRef, useState, type ChangeEvent } from "react";
import { computeEarAbility } from "../data/earTraining";
import { MOLE_LEVELS, SHOOT_STAGES } from "../data/musicTheory";
import { RHYTHM_STAGES } from "../data/rhythmPatterns";
import { SONGS } from "../data/songs";
import { parseBackup } from "../store/useAppStore";
import type { AppProgress, AppSettings, InstrumentTimbre, ShootFireMode, ThemeMode } from "../types/music";

interface SettingsModalProps {
  open: boolean;
  progress: AppProgress;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetProgress: () => void;
  onImportProgress: (next: AppProgress) => void;
}

export function SettingsModal({
  open,
  progress,
  onClose,
  onUpdateSettings,
  onResetProgress,
  onImportProgress
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [backupNote, setBackupNote] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    next: AppProgress;
    stars: number;
    exportedAt: string | null;
  } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleExport = () => {
    try {
      const payload = {
        app: "piano-playroom",
        type: "piano-playroom-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        progress
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json"
      });
      const url = URL.createObjectURL(blob);
      const d = new Date();
      const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
        d.getDate()
      ).padStart(2, "0")}-${String(d.getHours()).padStart(2, "0")}${String(
        d.getMinutes()
      ).padStart(2, "0")}`;
      const filename = `piano-playroom-backup-${stamp}.json`;
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setBackupNote(`✓ 기록 파일을 저장했어요 · ${filename} (별 ${progress.totalStars}개)`);
    } catch {
      setBackupNote("파일을 만들지 못했어요. 브라우저 저장 공간을 확인해 주세요.");
    }
  };

  const handleFilePicked = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const json = JSON.parse(await file.text()) as unknown;
      const next = parseBackup(json);
      if (!next) {
        setPendingImport(null);
        setBackupNote("이 파일에서는 피아노 놀이방 기록을 찾지 못했어요.");
        return;
      }
      const exportedAt =
        json && typeof json === "object" && typeof (json as { exportedAt?: unknown }).exportedAt === "string"
          ? ((json as { exportedAt: string }).exportedAt)
          : null;
      setBackupNote(null);
      setPendingImport({ next, stars: next.totalStars, exportedAt });
    } catch {
      setPendingImport(null);
      setBackupNote("JSON 파일을 읽지 못했어요. 백업 파일이 맞는지 확인해 주세요.");
    }
  };

  const { settings } = progress;
  const moleCount = Object.keys(progress.moleCleared).length;
  const shootCount = Object.keys(progress.shootCleared).length;
  const songCount = Object.keys(progress.songsCleared).length;
  const rhythmCount = Object.keys(progress.rhythmBest.stageClears ?? {}).length;
  const earAbility = computeEarAbility(progress.earSkill);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="row spread">
          <h2 id="settings-title" style={{ margin: 0 }}>
            ⚙ 설정 &amp; 내 기록
          </h2>
          <button type="button" className="ghost-btn" onClick={onClose} aria-label="닫기">
            닫기 ✕
          </button>
        </div>

        <div className="settings-section">
          <h3>내 음악 성장 기록</h3>
          <div className="stats-grid">
            <div className="stat-tile">
              <span>모은 별</span>
              <strong>★ {progress.totalStars}</strong>
            </div>
            <div className="stat-tile">
              <span>두더지 잡기</span>
              <strong>
                {moleCount} / {MOLE_LEVELS.length}단계
              </strong>
            </div>
            <div className="stat-tile">
              <span>음표 슈팅</span>
              <strong>
                {shootCount} / {SHOOT_STAGES.length}단계
              </strong>
            </div>
            <div className="stat-tile">
              <span>리듬 따라 치기</span>
              <strong>
                {rhythmCount} / {RHYTHM_STAGES.length}단계
              </strong>
            </div>
            <div className="stat-tile">
              <span>동요 완성</span>
              <strong>
                {songCount} / {SONGS.length}곡
              </strong>
            </div>
            <div className="stat-tile">
              <span>청음 능력치</span>
              <strong>
                {earAbility.grade.emoji} {earAbility.grade.label} · {earAbility.overall}점
              </strong>
            </div>
            <div className="stat-tile">
              <span>박자 퀴즈 최고</span>
              <strong>{progress.rhythmBest.beatQuizBest} / 10</strong>
            </div>
            <div className="stat-tile">
              <span>음악 챌린지 최고</span>
              <strong>
                {Math.max(
                  progress.challengeBest?.interval ?? 0,
                  progress.challengeBest?.chord ?? 0,
                  progress.challengeBest?.keysig ?? 0,
                  progress.challengeBest?.symbols ?? 0
                )}{" "}
                / 10
              </strong>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h3>소리 &amp; 악기</h3>
          <div className="setting-row">
            <span>소리 크기 ({Math.round(settings.volume * 100)}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.muted ? 0 : Math.round(settings.volume * 100)}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                onUpdateSettings({ volume: v, muted: v === 0 });
              }}
              aria-label="소리 크기"
            />
          </div>

          <div className="setting-row">
            <span>기본 악기 음색</span>
            <div className="seg">
              {[
                { id: "piano" as InstrumentTimbre, label: "피아노" },
                { id: "marimba" as InstrumentTimbre, label: "실로폰" },
                { id: "organ" as InstrumentTimbre, label: "오르간" }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={settings.timbre === t.id ? "active" : ""}
                  onClick={() => onUpdateSettings({ timbre: t.id })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <span>배경음악 (BGM)</span>
            <div className="seg">
              <button
                type="button"
                className={settings.bgmEnabled ? "active" : ""}
                onClick={() => onUpdateSettings({ bgmEnabled: true })}
              >
                켜기
              </button>
              <button
                type="button"
                className={!settings.bgmEnabled ? "active" : ""}
                onClick={() => onUpdateSettings({ bgmEnabled: false })}
              >
                끄기
              </button>
            </div>
          </div>

          <div className="setting-row">
            <span>
              배경음악 크기 ({settings.bgmEnabled ? Math.round(settings.bgmVolume * 100) : 0}%)
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.bgmEnabled ? Math.round(settings.bgmVolume * 100) : 0}
              onChange={(e) => {
                const v = Number(e.target.value) / 100;
                onUpdateSettings({ bgmVolume: v, bgmEnabled: v > 0 });
              }}
              aria-label="배경음악 크기"
            />
          </div>
          <p style={{ margin: "6px 0 0", fontSize: 12.5, color: "var(--sub)", lineHeight: 1.45 }}>
            두더지 잡기·슈팅·리듬 게임 중 경쾌한 배경음악이 재생되며, 소리 맞히기·동요·자유 연주에서는 자동으로 꺼집니다.
          </p>
        </div>

        <div className="settings-section">
          <h3>화면 &amp; 게임 방식</h3>
          <div className="setting-row">
            <span>화면 테마</span>
            <div className="seg">
              {[
                { id: "auto" as ThemeMode, label: "자동" },
                { id: "light" as ThemeMode, label: "밝게" },
                { id: "dark" as ThemeMode, label: "어둡게" }
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={settings.theme === t.id ? "active" : ""}
                  onClick={() => onUpdateSettings({ theme: t.id })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="setting-row">
            <span>슈팅 발사 방식</span>
            <div className="seg">
              {[
                { id: "smart" as ShootFireMode, label: "스마트" },
                { id: "auto" as ShootFireMode, label: "자동" },
                { id: "manual" as ShootFireMode, label: "수동" }
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={settings.shootFireMode === m.id ? "active" : ""}
                  onClick={() => onUpdateSettings({ shootFireMode: m.id })}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div className="setting-row">
            <span>연습 모드 (두더지·슈팅)</span>
            <div className="seg">
              <button
                type="button"
                className={settings.practiceMode ? "active" : ""}
                onClick={() => onUpdateSettings({ practiceMode: true })}
              >
                켜기
              </button>
              <button
                type="button"
                className={!settings.practiceMode ? "active" : ""}
                onClick={() => onUpdateSettings({ practiceMode: false })}
              >
                끄기
              </button>
            </div>
          </div>

          <div className="setting-row">
            <span>아무 건반 모드 (동요 입문)</span>
            <div className="seg">
              <button
                type="button"
                className={settings.anyKeyMode ? "active" : ""}
                onClick={() => onUpdateSettings({ anyKeyMode: true })}
              >
                켜기
              </button>
              <button
                type="button"
                className={!settings.anyKeyMode ? "active" : ""}
                onClick={() => onUpdateSettings({ anyKeyMode: false })}
              >
                끄기
              </button>
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h3>기록 백업 &amp; 복원</h3>
          <p style={{ margin: "0 0 8px", fontSize: 12.5, color: "var(--sub)", lineHeight: 1.45 }}>
            별·클리어한 단계·최고 점수·도감·미션·설정·청음 능력치를 JSON 파일 하나로 저장해 두고,
            다른 기기나 새로 설치한 앱에서 그대로 되살릴 수 있어요.
          </p>
          <div className="row">
            <button type="button" className="ghost-btn" onClick={handleExport}>
              ⬇ 기록 파일로 저장(백업)
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => fileRef.current?.click()}
            >
              ⬆ 기록 파일에서 복원
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              style={{ display: "none" }}
              onChange={handleFilePicked}
            />
          </div>

          {pendingImport && (
            <div className="row" style={{ marginTop: 10, alignItems: "center" }}>
              <span style={{ fontSize: 13.5, fontWeight: 700 }}>
                이 파일로 지금 기록을 바꿀까요? (별 {pendingImport.stars}개
                {pendingImport.exportedAt
                  ? ` · ${new Date(pendingImport.exportedAt).toLocaleString("ko-KR")} 저장`
                  : ""}
                )
              </span>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => {
                  onImportProgress(pendingImport.next);
                  setBackupNote(`✓ 기록을 복원했어요 (별 ${pendingImport.stars}개)`);
                  setPendingImport(null);
                }}
              >
                네, 복원할래요
              </button>
              <button type="button" className="ghost-btn" onClick={() => setPendingImport(null)}>
                취소
              </button>
            </div>
          )}

          {backupNote && (
            <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "var(--sub)" }}>{backupNote}</p>
          )}
        </div>

        <div className="settings-section" style={{ borderBottom: "none", paddingBottom: 0 }}>
          {!confirmReset ? (
            <button
              type="button"
              className="ghost-btn danger-btn"
              onClick={() => setConfirmReset(true)}
            >
              기록 초기화하기
            </button>
          ) : (
            <div className="row">
              <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--coral)" }}>
                모은 별과 기록을 모두 지울까요?
              </span>
              <button
                type="button"
                className="ghost-btn danger-btn"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
              >
                네, 지울래요
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setConfirmReset(false)}
              >
                취소
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
