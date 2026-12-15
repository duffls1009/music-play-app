import { useState } from "react";
import { MOLE_LEVELS, SHOOT_STAGES } from "../data/musicTheory";
import { SONGS } from "../data/songs";
import type { AppProgress, AppSettings, InstrumentTimbre, ShootFireMode, ThemeMode } from "../types/music";

interface SettingsModalProps {
  open: boolean;
  progress: AppProgress;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onResetProgress: () => void;
}

export function SettingsModal({
  open,
  progress,
  onClose,
  onUpdateSettings,
  onResetProgress
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!open) return null;

  const { settings } = progress;
  const moleCount = Object.keys(progress.moleCleared).length;
  const shootCount = Object.keys(progress.shootCleared).length;
  const songCount = Object.keys(progress.songsCleared).length;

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
              <span>동요 완성</span>
              <strong>
                {songCount} / {SONGS.length}곡
              </strong>
            </div>
            <div className="stat-tile">
              <span>소리 맞히기 최고</span>
              <strong>
                {Math.max(progress.earBest["5"], progress.earBest["7"], progress.earBest["8"])} / 10
              </strong>
            </div>
            <div className="stat-tile">
              <span>박자 퀴즈 최고</span>
              <strong>{progress.rhythmBest.beatQuizBest} / 10</strong>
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
