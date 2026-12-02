/* =========================================================================
   Oinklings 主遊戲邏輯引擎 (game.js)
   依賴：./data.js（必須先於本檔案載入）
   包含：PWA/手勢鎖定、Web Audio 音效、存檔系統、Canvas 繪圖引擎、雙地圖探索、
         回合制戰鬥、豬豬牧場、隨身料理鍋、技能道場與標題畫面迴圈
   ========================================================================= */

/* =========================================================================
   0. 生成 iOS Safari 專用 180×180 PNG Apple Touch Icon（免外部圖檔）
   ========================================================================= */
(function generateAppleTouchIcon() {
  try {
    const iconCanvas = document.createElement('canvas');
    iconCanvas.width = 180;
    iconCanvas.height = 180;
    const c = iconCanvas.getContext('2d');
    if (!c) return;
    c.fillStyle = '#FFF5E9';
    c.fillRect(0, 0, 180, 180);

    c.translate(90, 102);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.strokeStyle = '#4A352F';
    c.lineWidth = 6;

    // 雙耳
    c.fillStyle = '#FF92A8';
    c.beginPath(); c.ellipse(-36, -38, 14, 20, -0.4, 0, Math.PI * 2); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(36, -38, 14, 20, 0.4, 0, Math.PI * 2); c.fill(); c.stroke();

    // 圓臉
    c.fillStyle = '#FFB7C5';
    c.beginPath(); c.arc(0, 0, 52, 0, Math.PI * 2); c.fill(); c.stroke();

    // 頭頂小蘑菇
    c.fillStyle = '#FFF5E1';
    c.beginPath(); c.roundRect(-10, -64, 20, 18, 6); c.fill(); c.stroke();
    c.fillStyle = '#FF595E';
    c.beginPath(); c.arc(0, -60, 28, Math.PI, 0); c.quadraticCurveTo(28, -50, 0, -50); c.quadraticCurveTo(-28, -50, -28, -60); c.fill(); c.stroke();
    c.fillStyle = '#FFFDF5';
    c.beginPath(); c.arc(-11, -68, 5.5, 0, Math.PI * 2); c.arc(10, -71, 6, 0, Math.PI * 2); c.fill();

    // 眼睛與腮紅
    c.fillStyle = '#4A352F';
    c.beginPath(); c.arc(-20, -8, 6, 0, Math.PI * 2); c.arc(20, -8, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255, 110, 130, 0.5)';
    c.beginPath(); c.ellipse(-34, 8, 9, 5, 0, 0, Math.PI * 2); c.ellipse(34, 8, 9, 5, 0, 0, Math.PI * 2); c.fill();

    // 豬鼻子
    c.fillStyle = '#FF8EA6';
    c.beginPath(); c.ellipse(0, 14, 22, 15, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#4A352F';
    c.beginPath(); c.ellipse(-7, 14, 3.5, 5, 0, 0, Math.PI * 2); c.ellipse(7, 14, 3.5, 5, 0, 0, Math.PI * 2); c.fill();

    const link = document.getElementById('apple-touch-icon-link');
    if (link) link.href = iconCanvas.toDataURL('image/png');
  } catch (_) {}
})();

/* =========================================================================
   1. iOS Safari / 手機防誤觸鎖定（禁止雙擊縮放與下拉重新整理）
   ========================================================================= */
(function lockMobileGestures() {
  let lastTouchEnd = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
      e.preventDefault();
    }
    lastTouchEnd = now;
  }, { passive: false });

  ['gesturestart', 'gesturechange', 'gestureend'].forEach((evt) => {
    document.addEventListener(evt, (e) => e.preventDefault(), { passive: false });
  });

  document.addEventListener('touchmove', (e) => {
    const scrollable = e.target && e.target.closest ? e.target.closest('.sheet-body, .ranch-body, .dig-container, .kitchen-pig-strip') : null;
    if (scrollable && (scrollable.scrollHeight > scrollable.clientHeight || scrollable.scrollWidth > scrollable.clientWidth)) {
      return;
    }
    e.preventDefault();
  }, { passive: false });
})();

/* =========================================================================
   2. Service Worker 註冊與 PWA 新版本偵測／一鍵更新機制（使用相對路徑 ./sw.js）
   ========================================================================= */
if ('serviceWorker' in navigator) {
  (function setupPwaAutoUpdater() {
    let swRegistration = null;
    let waitingWorker = null;
    let swRefreshing = false;
    let pendingUserUpdate = false;
    const hadControllerOnLoad = Boolean(navigator.serviceWorker.controller);

    function showPwaUpdateBanner(worker) {
      if (!worker) return;
      waitingWorker = worker;
      const banner = document.getElementById('pwa-update-banner');
      if (banner) {
        banner.classList.remove('hidden');
      }
    }

    // 新版 Service Worker 正式接管頁面後，自動重新載入最新畫面
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!pendingUserUpdate && !hadControllerOnLoad) return;
      if (swRefreshing) return;
      swRefreshing = true;
      window.location.reload();
    });

    // 綁定「立即更新」按鈕：先強制寫入存檔，再通知等待中的新版 SW 立即接管
    const updateBtn = document.getElementById('btn-pwa-update');
    if (updateBtn) {
      updateBtn.addEventListener('click', () => {
        if (typeof saveGameState === 'function') {
          saveGameState(true);
        }
        const targetWorker = waitingWorker || (swRegistration && swRegistration.waiting);
        if (!targetWorker) {
          window.location.reload();
          return;
        }
        pendingUserUpdate = true;
        updateBtn.disabled = true;
        updateBtn.textContent = '更新中...';
        targetWorker.postMessage({ type: 'SKIP_WAITING' });
      });
    }

    // 註冊 Service Worker 並監聽待命版本 / 背景回前景主動檢查
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then((registration) => {
          swRegistration = registration;

          // 1) 開啟時若已有等待中的新版 SW，立刻顯示更新提示卡片
          if (registration.waiting) {
            showPwaUpdateBanner(registration.waiting);
          }

          // 2) 偵測到遠端 sw.js 有更新並開始安裝
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            if (!newWorker) return;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                showPwaUpdateBanner(newWorker);
              }
            });
          });

          // 3) 手機從背景切回前景時，主動向 GitHub 檢查是否有新版本
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && swRegistration) {
              swRegistration.update().catch(() => {});
              if (swRegistration.waiting) {
                showPwaUpdateBanner(swRegistration.waiting);
              }
            }
          });
        })
        .catch(() => {
          // 在不支援 SW 的環境或預覽沙盒內安靜略過
        });
    });
  })();
}

/* =========================================================================
   3 & 4. Web Audio API 合成可愛音效與手機震動回饋（資料由 data.js 載入）
   ========================================================================= */
function triggerHaptic(pattern = 25) {
  try {
    if (!SoundFX.isMuted() && navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch (_) {}
}

const SoundFX = (() => {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function tone(freq, duration, type = 'sine', vol = 0.08, delay = 0, endFreq = null) {
    if (muted) return;
    ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      document.querySelectorAll('.sound-toggle-btn').forEach(btn => {
        btn.textContent = muted ? '🔇' : '🔊';
      });
      return muted;
    },
    tap: () => tone(520, 0.06, 'sine', 0.05),
    oink: () => {
      if (muted) return;
      ensureCtx();
      if (!ctx) return;
      [0, 0.14].forEach((offset, idx) => {
        const now = ctx.currentTime + offset;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const base = idx === 0 ? 175 : 205;
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.65, now + 0.05);
        osc.frequency.exponentialRampToValueAtTime(base * 1.1, now + 0.095);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(720, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.09, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.105);
      });
    },
    encounter: () => { tone(440, 0.09, 'triangle', 0.08, 0); tone(587, 0.09, 'triangle', 0.08, 0.08); tone(784, 0.16, 'triangle', 0.09, 0.16); },
    battleStart: () => { tone(440, 0.09, 'triangle', 0.08, 0); tone(587, 0.09, 'triangle', 0.08, 0.08); tone(784, 0.16, 'triangle', 0.09, 0.16); },
    hit:       () => { tone(240, 0.09, 'square', 0.05, 0, 110); tone(150, 0.12, 'triangle', 0.045, 0.03, 85); },
    superHit:  () => { tone(480, 0.08, 'triangle', 0.09, 0, 720); tone(780, 0.15, 'square', 0.06, 0.06, 980); },
    combo:     () => { tone(587, 0.08, 'square', 0.07, 0, 880); tone(880, 0.1, 'triangle', 0.09, 0.06, 1240); tone(1174, 0.22, 'sawtooth', 0.055, 0.12, 1560); },
    heal:      () => { tone(523, 0.1, 'sine', 0.07, 0); tone(659, 0.1, 'sine', 0.07, 0.09); tone(784, 0.18, 'sine', 0.08, 0.18); },
    catchTry:  () => { tone(360, 0.18, 'sine', 0.075, 0, 920); tone(920, 0.16, 'sine', 0.06, 0.16, 480); },
    catchWin:  () => { tone(523, 0.1, 'triangle', 0.08, 0); tone(659, 0.1, 'triangle', 0.08, 0.11); tone(784, 0.1, 'triangle', 0.08, 0.22); tone(1046, 0.28, 'triangle', 0.09, 0.33); },
    evolve:    () => {
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => {
        tone(f, i === 5 ? 0.34 : 0.11, 'triangle', 0.085, i * 0.09);
      });
    },
    purr: (() => {
      let lastPurrAt = 0;
      return () => {
        if (muted) return;
        const nowMs = Date.now();
        if (nowMs - lastPurrAt < 180) return;
        lastPurrAt = nowMs;
        ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(165 + Math.random() * 25, now);
        osc.frequency.exponentialRampToValueAtTime(245 + Math.random() * 30, now + 0.09);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.18);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(680, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.08, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      };
    })(),
    getContext: () => {
      ensureCtx();
      return ctx;
    },
    shutter: () => {
      tone(1420, 0.035, 'square', 0.08, 0);
      tone(620, 0.045, 'triangle', 0.09, 0.03);
      tone(1980, 0.04, 'sine', 0.06, 0.06);
    },
    cheer: () => {
      tone(523.25, 0.09, 'triangle', 0.1, 0);
      tone(659.25, 0.09, 'triangle', 0.1, 0.07);
      tone(783.99, 0.12, 'triangle', 0.11, 0.14);
      tone(1046.5, 0.16, 'sine', 0.11, 0.22);
    },
    unison: () => {
      tone(392.0, 0.14, 'triangle', 0.11, 0);
      tone(523.25, 0.14, 'triangle', 0.11, 0.06);
      tone(659.25, 0.16, 'triangle', 0.11, 0.12);
      tone(783.99, 0.18, 'square', 0.07, 0.18);
      tone(1046.5, 0.28, 'sine', 0.12, 0.24);
    },
    splash: () => {
      tone(290, 0.08, 'sine', 0.08, 0, 170);
      tone(430, 0.09, 'triangle', 0.06, 0.05, 220);
    },
    bite: () => {
      tone(740, 0.07, 'square', 0.08, 0, 980);
      tone(1174, 0.14, 'triangle', 0.11, 0.06, 1396);
    },
    rhythmHit: (perfect) => {
      if (perfect) {
        tone(880, 0.07, 'triangle', 0.1, 0);
        tone(1174.66, 0.1, 'sine', 0.09, 0.045);
      } else {
        tone(659.25, 0.08, 'triangle', 0.08, 0);
      }
    },
    rhythmMiss: () => {
      tone(190, 0.1, 'sawtooth', 0.05, 0, 135);
    },
    questClear: () => {
      tone(523.25, 0.09, 'triangle', 0.09, 0);
      tone(659.25, 0.09, 'triangle', 0.09, 0.08);
      tone(783.99, 0.11, 'triangle', 0.1, 0.16);
      tone(1046.5, 0.24, 'sine', 0.11, 0.24);
    },
    coinGift: () => {
      tone(987.77, 0.07, 'sine', 0.09, 0);
      tone(1318.51, 0.16, 'sine', 0.1, 0.065);
    },
    theaterCue: (cueOrRhythm) => {
      if (cueOrRhythm && typeof cueOrRhythm === 'object' && Array.isArray(cueOrRhythm.notes)) {
        const stepSec = Math.max(0.04, (cueOrRhythm.tempoMs || 110) / 1000);
        const wave = cueOrRhythm.wave || 'triangle';
        const vol = cueOrRhythm.vol || 0.07;
        const durs = cueOrRhythm.durations || [];
        cueOrRhythm.notes.forEach((freq, i) => {
          tone(freq, durs[i] || stepSec, wave, vol, i * stepSec);
        });
        return;
      }
      const cue = cueOrRhythm;
      if (cue === 'nap') {
        tone(392, 0.16, 'sine', 0.045, 0, 330);
        tone(330, 0.22, 'sine', 0.038, 0.16, 294);
      } else if (cue === 'sparkle') {
        tone(784, 0.07, 'sine', 0.07, 0);
        tone(1046.5, 0.08, 'sine', 0.07, 0.06);
        tone(1318.5, 0.16, 'triangle', 0.08, 0.12);
      } else if (cue === 'startle') {
        tone(520, 0.06, 'triangle', 0.08, 0, 920);
        tone(960, 0.1, 'sine', 0.07, 0.06, 780);
      } else if (cue === 'inhale') {
        tone(240, 0.24, 'sine', 0.06, 0, 520);
      } else if (cue === 'sneeze') {
        tone(680, 0.05, 'triangle', 0.08, 0, 980);
        tone(220, 0.16, 'sawtooth', 0.05, 0.05, 110);
      } else if (cue === 'munch') {
        tone(440, 0.06, 'triangle', 0.07, 0, 560);
        tone(520, 0.07, 'triangle', 0.07, 0.1, 660);
      } else if (cue === 'boing') {
        tone(280, 0.15, 'sine', 0.08, 0, 620);
      } else if (cue === 'blush') {
        tone(659, 0.09, 'sine', 0.065, 0);
        tone(880, 0.14, 'sine', 0.07, 0.08);
      } else if (cue === 'splash') {
        tone(290, 0.08, 'sine', 0.08, 0, 170);
        tone(430, 0.09, 'triangle', 0.06, 0.05, 220);
      } else if (cue === 'zap') {
        tone(780, 0.06, 'square', 0.05, 0, 1240);
        tone(980, 0.09, 'triangle', 0.06, 0.05, 640);
      } else if (cue === 'purr') {
        tone(210, 0.18, 'triangle', 0.06, 0, 260);
      } else if (cue === 'oink') {
        tone(195, 0.09, 'triangle', 0.07, 0, 310);
        tone(225, 0.09, 'triangle', 0.07, 0.12, 265);
      } else {
        tone(523.25, 0.08, 'triangle', 0.08, 0);
        tone(659.25, 0.08, 'triangle', 0.08, 0.07);
        tone(783.99, 0.14, 'sine', 0.09, 0.14);
      }
    }
  };
})();

/* =========================================================================
   4.5 純 Web Audio API 動態 Chiptune 背景音樂引擎（無外部音訊檔）
   ========================================================================= */
const ChiptuneBGM = (() => {
  const BGM_STORAGE_KEY = 'oinklings_bgm_muted';
  let muted = false;
  try {
    muted = localStorage.getItem(BGM_STORAGE_KEY) === '1';
  } catch (_) {}

  let timerId = null;
  let stepIdx = 0;
  let currentTrack = 'pastoral';
  let unlocked = false;

  // 3 組 8-bit 動態循環曲譜（頻率 Hz，0 代表休止符）
  const TRACKS = {
    // 治癒田園曲（標題／村莊／牧場／果園／森林／溫泉／湖畔）
    pastoral: {
      tempoMs: 240,
      leadWave: 'triangle',
      bassWave: 'sine',
      leadVol: 0.036,
      bassVol: 0.032,
      lead: [
        523.25, 0, 659.25, 783.99, 880.00, 0, 783.99, 659.25,
        587.33, 659.25, 523.25, 0, 392.00, 0, 440.00, 523.25,
        659.25, 783.99, 880.00, 1046.50, 880.00, 783.99, 659.25, 0,
        587.33, 659.25, 587.33, 440.00, 523.25, 0, 523.25, 0
      ],
      bass: [
        261.63, 0, 196.00, 0, 220.00, 0, 196.00, 0,
        174.61, 0, 196.00, 0, 130.81, 0, 196.00, 0,
        261.63, 0, 220.00, 0, 174.61, 0, 196.00, 0,
        196.00, 0, 146.83, 0, 130.81, 0, 196.00, 0
      ]
    },
    // 神秘晶雪曲（水晶洞窟／極光冰晶雪原）
    mystic: {
      tempoMs: 265,
      leadWave: 'sine',
      bassWave: 'triangle',
      leadVol: 0.042,
      bassVol: 0.025,
      lead: [
        440.00, 523.25, 659.25, 987.77, 880.00, 0, 659.25, 523.25,
        587.33, 698.46, 880.00, 0, 783.99, 659.25, 523.25, 0,
        440.00, 659.25, 783.99, 1046.50, 987.77, 880.00, 783.99, 659.25,
        698.46, 659.25, 587.33, 523.25, 440.00, 0, 329.63, 0
      ],
      bass: [
        220.00, 0, 0, 220.00, 196.00, 0, 0, 196.00,
        174.61, 0, 0, 174.61, 164.81, 0, 196.00, 0,
        220.00, 0, 0, 220.00, 196.00, 0, 0, 196.00,
        174.61, 0, 164.81, 0, 220.00, 0, 0, 0
      ]
    },
    // 輕快戰鬥曲（野生／頭目／神殿）
    battle: {
      tempoMs: 175,
      leadWave: 'square',
      bassWave: 'triangle',
      leadVol: 0.024,
      bassVol: 0.036,
      lead: [
        659.25, 659.25, 783.99, 880.00, 987.77, 0, 880.00, 783.99,
        659.25, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 0,
        783.99, 783.99, 880.00, 1046.50, 987.77, 880.00, 783.99, 659.25,
        587.33, 659.25, 783.99, 880.00, 659.25, 0, 523.25, 0
      ],
      bass: [
        164.81, 329.63, 164.81, 329.63, 196.00, 392.00, 196.00, 392.00,
        130.81, 261.63, 146.83, 293.66, 164.81, 196.00, 220.00, 246.94,
        196.00, 392.00, 220.00, 440.00, 196.00, 392.00, 164.81, 329.63,
        146.83, 293.66, 196.00, 392.00, 164.81, 0, 130.81, 0
      ]
    }
  };

  function playNote(freq, durSec, wave, vol) {
    if (!freq || muted || document.hidden) return;
    const ctx = SoundFX.getContext();
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(wave === 'square' ? 1450 : 2100, now);
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durSec);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durSec + 0.01);
  }

  function tick() {
    if (muted || document.hidden) return;
    const tr = TRACKS[currentTrack] || TRACKS.pastoral;
    const idx = stepIdx % tr.lead.length;
    stepIdx = (stepIdx + 1) % tr.lead.length;
    const dur = (tr.tempoMs / 1000) * 0.88;
    playNote(tr.lead[idx], dur, tr.leadWave, tr.leadVol);
    playNote(tr.bass[idx], dur * 0.95, tr.bassWave, tr.bassVol);
  }

  function restartLoop() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (muted || !unlocked) return;
    const tr = TRACKS[currentTrack] || TRACKS.pastoral;
    timerId = setInterval(tick, tr.tempoMs);
  }

  function updateButtonsUI() {
    document.querySelectorAll('.music-toggle-btn').forEach(btn => {
      btn.textContent = muted ? '🔇' : '🎵';
      btn.classList.toggle('muted', muted);
      btn.setAttribute('aria-label', muted ? '開啟背景音樂' : '關閉背景音樂');
    });
  }

  function resolveDesiredTrack() {
    if (typeof state === 'undefined') return 'pastoral';
    if (state.mode === 'BATTLE' || state.currentMap === 'champion_hall') return 'battle';
    if (state.currentMap === 'crystal_cavern' || state.currentMap === 'aurora_snowfield') return 'mystic';
    return 'pastoral';
  }

  return {
    isMuted: () => muted,
    unlock: () => {
      unlocked = true;
      const ctx = SoundFX.getContext();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (!muted && !timerId) restartLoop();
    },
    toggleMute: () => {
      muted = !muted;
      try { localStorage.setItem(BGM_STORAGE_KEY, muted ? '1' : '0'); } catch (_) {}
      updateButtonsUI();
      if (muted) {
        if (timerId) { clearInterval(timerId); timerId = null; }
      } else {
        unlocked = true;
        const ctx = SoundFX.getContext();
        if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
        restartLoop();
      }
      return muted;
    },
    syncTrack: () => {
      const next = resolveDesiredTrack();
      if (next !== currentTrack) {
        currentTrack = next;
        stepIdx = 0;
        restartLoop();
      }
    },
    updateButtonsUI
  };
})();

/* =========================================================================
   5. 遊戲核心狀態、技能領悟佇列、日夜模式與 LocalStorage 自動存檔系統
   ========================================================================= */
const SAVE_KEY = 'piggy_tamer_save_v1';
const MAX_PARTY_SIZE = 3;
const TOTAL_SPECIES_COUNT = typeof SPECIES_ORDER !== 'undefined' ? SPECIES_ORDER.length : 53;
const DIG_GRID_SIZE = 25;
const DIG_ROCK_COUNT = 5;
const DIG_MAX_STAMINA = 8;
const DIG_MAX_ROCK_HITS = 2;

const state = {
  mode: 'TITLE', // 'TITLE' | 'STARTER' | 'EXPLORE' | 'BATTLE'
  currentMap: 'village', // 'village' | 'lava_spa' | 'acorn_woods' | 'starlight_lake' | 'crystal_cavern' | 'aurora_snowfield' | 'champion_hall'
  party: [],
  ranchPigs: [],
  activeIndex: 0,
  dexCaught: new Set(),
  dexSeen: new Set(),
  dexShiny: new Set(),
  bag: {
    truffles: 6,
    apples: 3,
    miracleFruits: 0,
    wildTruffles: 0,
    sweetBerries: 0,
    shinyIncense: 1,
    heldItems: { gold_truffle: 1 },
    evoStones: {}
  },
  secretOrchardUnlocked: false,
  chapter1Badge: false,
  chapter2Badge: false,
  chapter3Badge: false,
  chapter4Badge: false,
  chapter5Badge: false,
  chapter6Badge: false,
  chapter7Badge: false,
  championTrophy: false,
  hardMode: false,
  caughtAltars: [],
  digAttempts: 1,
  digStepsProgress: 0,
  digBoard: null,
  timeOverride: null, // null = 自動偵測手機時間 | 'day' | 'night'
  pendingSkillLearns: [],
  shinyIncenseUntil: 0,
  bounties: { date: '', tasks: [] },
  battleSpeed2x: false,
  battleAuto: false,
  selectedOutfit: 'default',
  unlockedOutfits: ['default'],
  unlockedAchievements: [],
  achievementDates: {},
  ranchFurnitureOwned: [],
  ranchFurniturePlaced: [],
  expedition: null,
  expeditionDiary: [],
  lastRaccoonStep: 0,
  raccoonMerchant: null,
  photoAlbum: [],
  photoRewardsClaimed: 0,
  fishDex: new Set(),
  fishBag: {},
  whalePigUnlocked: false,
  threeStarCookCount: 0,
  souffleBearUnlocked: false,
  yuyubunUnlocked: false,
  dreamMazeCleared: 0,
  customGym: {
    defenders: [],
    rule: 'regen',
    winStreak: 0,
    totalWins: 0
  },
  quests: { grandma: 0, painter: 0, traveler: 0, xiaoyou: 0 },
  stats: {
    steps: 0,
    combos: 0,
    wins: 0,
    digs: 0,
    cooks: 0,
    pets: 0,
    bounties: 0,
    catches: 0,
    racesWon: 0,
    arenaWins: 0,
    fishCaught: 0
  }
};

function getEarnedBadgeCount() {
  return [
    state.chapter1Badge,
    state.chapter2Badge,
    state.chapter3Badge,
    state.chapter4Badge,
    state.chapter5Badge,
    state.chapter6Badge,
    state.chapter7Badge
  ].filter(Boolean).length;
}

function isHardModeActive() {
  return Boolean(state.championTrophy && state.hardMode);
}

function applyHardModeLevel(baseLevel, isBoss = false) {
  if (!isHardModeActive()) return baseLevel;
  const minLv = isBoss ? 22 : 18;
  const maxLv = 25;
  const boosted = Math.max(minLv, baseLevel + (isBoss ? 6 : 5));
  return Math.min(maxLv, boosted);
}

function isNightMode() {
  if (state.timeOverride === 'night') return true;
  if (state.timeOverride === 'day') return false;
  const hour = new Date().getHours();
  return hour >= 18 || hour < 6;
}

function rollRandomTrait() {
  return TRAIT_KEYS[Math.floor(Math.random() * TRAIT_KEYS.length)];
}

function findPiggyByUid(uid) {
  return state.party.find(p => p.uid === uid) || state.ranchPigs.find(p => p.uid === uid) || null;
}

function hasGlowingCreatureInParty() {
  return state.party.some(p => {
    if (p.hp <= 0) return false;
    const sp = SPECIES_DB[p.speciesId];
    const spTrait = getSpeciesTrait(p);
    return Boolean(sp?.glowing || spTrait?.glowing || p.isShiny);
  });
}

function hasGlowOreInParty() {
  return state.party.some(p => p.hp > 0 && p.heldItem === 'glow_ore');
}

function recalcPiggyStats(pig, healFull = false) {
  const sp = SPECIES_DB[pig.speciesId] || SPECIES_DB.mushroom;
  const trait = TRAITS_DB[pig.trait] || TRAITS_DB.jolly;
  const lv = Math.max(1, pig.level || 1);
  const baseHp = sp.baseHp + (lv - 1) * 6;
  const baseAtk = sp.atk + (lv - 1) * 2;
  const baseDef = sp.def + (lv - 1) * 1.5;
  const baseSpd = (sp.spd || 11) + (lv - 1) * 1.5;

  const prevMax = pig.maxHp || baseHp;
  const newMaxHp = Math.max(12, Math.round(baseHp * trait.mods.hp));
  pig.maxHp = newMaxHp;
  if (healFull) {
    pig.hp = newMaxHp;
  } else if (typeof pig.hp === 'number') {
    const diff = newMaxHp - prevMax;
    pig.hp = Math.max(0, Math.min(newMaxHp, pig.hp + (diff > 0 ? diff : 0)));
  } else {
    pig.hp = newMaxHp;
  }

  pig.atk = Math.max(4, Math.round(baseAtk * trait.mods.atk) + (pig.bonusAtk || 0));
  pig.def = Math.max(4, Math.round(baseDef * trait.mods.def));
  pig.spd = Math.max(4, Math.round(baseSpd * trait.mods.spd) + (pig.bonusSpd || 0));
}

function syncPiggyLearnedPool(pig) {
  const sp = SPECIES_DB[pig.speciesId] || SPECIES_DB.mushroom;
  const set = new Set();
  (pig.skills || []).forEach(id => { if (SKILLS_DB[id]) set.add(id); });
  (pig.learnedSkills || []).forEach(id => { if (SKILLS_DB[id]) set.add(id); });
  (sp.skills || []).forEach(id => { if (SKILLS_DB[id]) set.add(id); });
  const learnMap = LEVEL_LEARN_SKILLS[sp.id] || {};
  [5, 8, 12].forEach(reqLv => {
    if ((pig.level || 1) >= reqLv && learnMap[reqLv] && SKILLS_DB[learnMap[reqLv]]) {
      set.add(learnMap[reqLv]);
    }
  });
  pig.learnedSkills = Array.from(set);
  if (!Array.isArray(pig.skills) || pig.skills.length === 0) {
    pig.skills = sp.skills.slice(0, 4);
  } else {
    pig.skills = pig.skills.filter(id => SKILLS_DB[id]).slice(0, 4);
  }
}

function migratePiggyInstance(raw) {
  const sp = SPECIES_DB[raw.speciesId] ? SPECIES_DB[raw.speciesId] : SPECIES_DB.mushroom;
  const pig = {
    ...raw,
    uid: raw.uid || Math.random().toString(36).slice(2, 9),
    speciesId: sp.id,
    speciesGroup: sp.speciesGroup || 'pig',
    name: raw.name || sp.name,
    element: sp.element,
    subElement: sp.subElement || null,
    level: Math.max(1, raw.level || 3),
    xp: typeof raw.xp === 'number' ? raw.xp : 0,
    xpNext: typeof raw.xpNext === 'number' ? raw.xpNext : Math.max(1, raw.level || 3) * 20,
    skills: Array.isArray(raw.skills) && raw.skills.length > 0 ? [...raw.skills] : [...sp.skills],
    learnedSkills: Array.isArray(raw.learnedSkills) ? [...raw.learnedSkills] : [...sp.skills],
    isShiny: Boolean(raw.isShiny),
    trait: TRAITS_DB[raw.trait] ? raw.trait : rollRandomTrait(),
    bonusAtk: typeof raw.bonusAtk === 'number' ? raw.bonusAtk : 0,
    bonusSpd: typeof raw.bonusSpd === 'number' ? raw.bonusSpd : 0,
    accessory: ACCESSORIES_DB[raw.accessory] ? raw.accessory : null,
    heldItem: HELD_ITEMS_DB[raw.heldItem] ? raw.heldItem : null,
    affection: typeof raw.affection === 'number' ? Math.max(0, Math.min(5, raw.affection)) : 0,
    lastPetDate: typeof raw.lastPetDate === 'string' ? raw.lastPetDate : '',
    isGiant: Boolean(raw.isGiant),
    rainbowHue: typeof raw.rainbowHue === 'number' ? raw.rainbowHue : 0,
    diyAccessoryDataUrl: typeof raw.diyAccessoryDataUrl === 'string' ? raw.diyAccessoryDataUrl : null,
    diyAccessorySlot: raw.diyAccessorySlot === 'cheek' ? 'cheek' : 'hat',
    status: null,
    shieldTurns: 0
  };
  syncPiggyLearnedPool(pig);
  const wasFull = typeof raw.hp === 'number' && typeof raw.maxHp === 'number' && raw.hp >= raw.maxHp;
  recalcPiggyStats(pig, wasFull);
  return pig;
}

function createPiggyInstance(speciesId, level = 3, isShiny = false, traitId = null, heldItem = null) {
  const sp = SPECIES_DB[speciesId] || SPECIES_DB.mushroom;
  const trait = TRAITS_DB[traitId] ? traitId : rollRandomTrait();
  const pig = {
    uid: Math.random().toString(36).slice(2, 9),
    speciesId: sp.id,
    speciesGroup: sp.speciesGroup || 'pig',
    name: sp.name,
    element: sp.element,
    subElement: sp.subElement || null,
    level,
    xp: 0,
    xpNext: level * 20,
    maxHp: sp.baseHp,
    hp: sp.baseHp,
    atk: sp.atk,
    def: sp.def,
    spd: sp.spd || 11,
    trait,
    bonusAtk: 0,
    bonusSpd: 0,
    accessory: null,
    heldItem: HELD_ITEMS_DB[heldItem] ? heldItem : null,
    affection: 0,
    lastPetDate: '',
    isGiant: false,
    rainbowHue: 0,
    diyAccessoryDataUrl: null,
    diyAccessorySlot: 'hat',
    status: null,
    shieldTurns: 0,
    skills: [...sp.skills],
    learnedSkills: [...sp.skills],
    isShiny: Boolean(isShiny)
  };
  syncPiggyLearnedPool(pig);
  recalcPiggyStats(pig, true);
  return pig;
}

function getPigRenderOpts(pig, extra = {}) {
  if (!pig) return { ...extra };
  return {
    speciesId: pig.speciesId || null,
    isShiny: Boolean(pig.isShiny),
    accessory: pig.accessory || null,
    isGiant: Boolean(pig.isGiant),
    rainbowHue: pig.rainbowHue || 0,
    diyAccessoryDataUrl: pig.diyAccessoryDataUrl || null,
    diyAccessorySlot: pig.diyAccessorySlot || 'hat',
    ...extra
  };
}

function getLeadPiggy() {
  return state.party[state.activeIndex] || state.party[0];
}

function getSpeciesGroup(creatureOrId) {
  const spId = typeof creatureOrId === 'string' ? creatureOrId : creatureOrId?.speciesId;
  return SPECIES_DB[spId]?.speciesGroup || 'pig';
}

function getSpeciesTrait(creatureOrId) {
  return SPECIES_TRAITS_DB[getSpeciesGroup(creatureOrId)] || SPECIES_TRAITS_DB.pig;
}

function getCreatureElements(creatureOrSp) {
  if (!creatureOrSp) return ['grass'];
  const sp = SPECIES_DB[creatureOrSp.speciesId || creatureOrSp.id] || creatureOrSp;
  const els = [creatureOrSp.element || sp.element];
  const sub = creatureOrSp.subElement !== undefined ? creatureOrSp.subElement : sp.subElement;
  if (sub && !els.includes(sub)) els.push(sub);
  return els;
}

function formatElementLabels(creatureOrSp) {
  return getCreatureElements(creatureOrSp).map(e => ELEMENT_INFO[e]?.label || e).join('/');
}

function formatElementBadgesHtml(creatureOrSp) {
  return getCreatureElements(creatureOrSp).map(e => {
    const info = ELEMENT_INFO[e];
    return info ? `<span class="skill-type-label ${info.badgeClass}">${info.label}</span>` : '';
  }).join('');
}

function getTypeEffectiveness(atkElement, defender) {
  const defElements = getCreatureElements(defender);
  let mult = 1.0;
  defElements.forEach(defEl => {
    if (TYPE_ADVANTAGE[atkElement]?.includes(defEl)) mult *= 1.5;
    else if (TYPE_ADVANTAGE[defEl]?.includes(atkElement)) mult *= 0.75;
  });
  return mult;
}

function applyHealingWithTrait(pig, rawHealAmount) {
  const trait = getSpeciesTrait(pig);
  const mult = trait.healBoostMult || 1.0;
  const finalHeal = Math.max(1, Math.round(rawHealAmount * mult));
  pig.hp = Math.min(pig.maxHp, pig.hp + finalHeal);
  return { healAmount: finalHeal, boosted: mult > 1.0, traitIcon: trait.icon, traitName: trait.traitName };
}

function awardPiggyXp(pig, amount, queueSkillModal = true) {
  pig.xp += amount;
  let leveledUp = false;
  let evolvedToName = null;
  const newlyLearned = [];

  if (!Array.isArray(pig.learnedSkills)) syncPiggyLearnedPool(pig);

  const tryLearnMilestone = (lv) => {
    const learnMap = LEVEL_LEARN_SKILLS[pig.speciesId];
    const skId = learnMap && learnMap[lv];
    if (!skId || !SKILLS_DB[skId]) return;
    if (!pig.learnedSkills.includes(skId)) {
      pig.learnedSkills.push(skId);
      if (pig.skills.length < 4 && !pig.skills.includes(skId)) {
        pig.skills.push(skId);
        newlyLearned.push({ skillId: skId, autoEquipped: true, level: lv });
      } else if (queueSkillModal) {
        state.pendingSkillLearns.push({ pigUid: pig.uid, skillId: skId, level: lv });
        newlyLearned.push({ skillId: skId, autoEquipped: false, level: lv });
      }
    }
  };

  while (pig.xp >= pig.xpNext) {
    pig.xp -= pig.xpNext;
    pig.level += 1;
    pig.xpNext = pig.level * 20;
    leveledUp = true;

    const curSp = SPECIES_DB[pig.speciesId];
    if (curSp && curSp.evolveTo && pig.level >= (curSp.evolveLevel || 7)) {
      const nextSp = SPECIES_DB[curSp.evolveTo];
      if (nextSp) {
        const oldPrimary = curSp.skills[1];
        const nextPrimary = nextSp.skills[1];
        pig.speciesId = nextSp.id;
        pig.speciesGroup = nextSp.speciesGroup || pig.speciesGroup || 'pig';
        pig.name = nextSp.name;
        pig.element = nextSp.element;
        pig.subElement = nextSp.subElement || null;
        nextSp.skills.forEach(s => {
          if (!pig.learnedSkills.includes(s)) pig.learnedSkills.push(s);
        });
        if (oldPrimary && nextPrimary && pig.skills.includes(oldPrimary) && !pig.skills.includes(nextPrimary)) {
          const idx = pig.skills.indexOf(oldPrimary);
          pig.skills[idx] = nextPrimary;
        }
        state.dexCaught.add(nextSp.id);
        state.dexSeen.add(nextSp.id);
        if (pig.isShiny) state.dexShiny.add(nextSp.id);
        evolvedToName = nextSp.name;
        recalcPiggyStats(pig, true);
        tryLearnMilestone(pig.level);
        continue;
      }
    }
    recalcPiggyStats(pig, false);
    pig.hp = Math.min(pig.maxHp, pig.hp + 8);
    tryLearnMilestone(pig.level);
  }

  return { leveledUp, evolvedToName, newlyLearned };
}

function evolvePiggyByStone(pig, stoneId) {
  const stone = EVO_STONES_DB[stoneId];
  const sp = SPECIES_DB[pig.speciesId];
  if (!stone || !sp) return null;
  const targetId = sp.stoneEvolutions?.[stoneId];
  if (!targetId || !SPECIES_DB[targetId]) return null;
  if ((state.bag.evoStones[stoneId] || 0) <= 0) return null;

  state.bag.evoStones[stoneId] -= 1;
  const nextSp = SPECIES_DB[targetId];
  const prevName = pig.name;
  pig.speciesId = nextSp.id;
  pig.speciesGroup = nextSp.speciesGroup || pig.speciesGroup;
  pig.name = nextSp.name;
  pig.element = nextSp.element;
  pig.subElement = nextSp.subElement || null;
  if (!Array.isArray(pig.learnedSkills)) pig.learnedSkills = [];
  nextSp.skills.forEach((sk, idx) => {
    if (!pig.learnedSkills.includes(sk)) pig.learnedSkills.push(sk);
    if (idx < 2 && !pig.skills.includes(sk)) {
      if (pig.skills.length < 4) pig.skills.push(sk);
      else pig.skills[idx] = sk;
    }
  });
  syncPiggyLearnedPool(pig);
  recalcPiggyStats(pig, true);
  state.dexCaught.add(nextSp.id);
  state.dexSeen.add(nextSp.id);
  if (pig.isShiny) state.dexShiny.add(nextSp.id);
  if (typeof checkAchievements === 'function') checkAchievements();
  return { prevName, nextSp, stone };
}

let saveTimer = null;
function saveGameState(immediate = false) {
  if (state.party.length === 0) return;
  const write = () => {
    try {
      const safeParty = battle?.customGymBackup ? battle.customGymBackup.party : state.party;
      const safeRanch = battle?.customGymBackup ? battle.customGymBackup.ranchPigs : state.ranchPigs;
      const safeActive = battle?.customGymBackup ? battle.customGymBackup.activeIndex : state.activeIndex;
      const payload = {
        version: 6,
        currentMap: state.currentMap,
        party: safeParty.map(p => ({ ...p, status: null, shieldTurns: 0, statStage: 0 })),
        ranchPigs: safeRanch.map(p => ({ ...p, status: null, shieldTurns: 0, statStage: 0 })),
        activeIndex: safeActive,
        dexCaught: Array.from(state.dexCaught),
        dexSeen: Array.from(state.dexSeen),
        dexShiny: Array.from(state.dexShiny),
        bag: {
          ...state.bag,
          heldItems: { ...(state.bag.heldItems || {}) },
          evoStones: { ...(state.bag.evoStones || {}) }
        },
        playerPos: {
          x: Math.round(player.x),
          y: Math.round(player.y),
          facing: player.facing
        },
        buddySteps: player.buddySteps || 0,
        buddyGiftReady: Boolean(player.buddyGiftReady),
        secretOrchardUnlocked: state.secretOrchardUnlocked,
        chapter1Badge: state.chapter1Badge,
        chapter2Badge: state.chapter2Badge,
        chapter3Badge: state.chapter3Badge,
        chapter4Badge: state.chapter4Badge,
        chapter5Badge: state.chapter5Badge,
        chapter6Badge: state.chapter6Badge,
        chapter7Badge: state.chapter7Badge,
        championTrophy: state.championTrophy,
        hardMode: state.hardMode,
        caughtAltars: [...(state.caughtAltars || [])],
        digAttempts: state.digAttempts,
        digStepsProgress: state.digStepsProgress,
        digBoard: state.digBoard,
        timeOverride: state.timeOverride,
        shinyIncenseUntil: state.shinyIncenseUntil || 0,
        bounties: state.bounties,
        battleSpeed2x: Boolean(state.battleSpeed2x),
        battleAuto: Boolean(state.battleAuto),
        selectedOutfit: state.selectedOutfit || 'default',
        unlockedOutfits: [...(state.unlockedOutfits || ['default'])],
        unlockedAchievements: [...(state.unlockedAchievements || [])],
        achievementDates: { ...(state.achievementDates || {}) },
        ranchFurnitureOwned: [...(state.ranchFurnitureOwned || [])],
        ranchFurniturePlaced: [...(state.ranchFurniturePlaced || [])],
        expedition: state.expedition ? { ...state.expedition, pigUids: [...(state.expedition.pigUids || [])] } : null,
        expeditionDiary: [...(state.expeditionDiary || [])],
        lastRaccoonStep: state.lastRaccoonStep || 0,
        raccoonMerchant: state.raccoonMerchant ? { ...state.raccoonMerchant } : null,
        photoAlbum: (state.photoAlbum || []).map(p => ({ ...p })),
        photoRewardsClaimed: state.photoRewardsClaimed || 0,
        fishDex: Array.from(state.fishDex || []),
        fishBag: { ...(state.fishBag || {}) },
        whalePigUnlocked: Boolean(state.whalePigUnlocked),
        threeStarCookCount: state.threeStarCookCount || 0,
        souffleBearUnlocked: Boolean(state.souffleBearUnlocked),
        yuyubunUnlocked: Boolean(state.yuyubunUnlocked),
        dreamMazeCleared: state.dreamMazeCleared || 0,
        customGym: {
          defenders: [...(state.customGym?.defenders || [])],
          rule: state.customGym?.rule || 'regen',
          winStreak: state.customGym?.winStreak || 0,
          totalWins: state.customGym?.totalWins || 0
        },
        quests: { ...(state.quests || { grandma: 0, painter: 0, traveler: 0, xiaoyou: 0 }) },
        stats: { ...(state.stats || {}) }
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch (_) {}
  };
  if (immediate) {
    clearTimeout(saveTimer);
    write();
  } else {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(write, 250);
  }
}

const VALID_MAPS = new Set([
  'village', 'lava_spa', 'acorn_woods', 'starlight_lake',
  'crystal_cavern', 'aurora_snowfield', 'champion_hall'
]);

function loadGameState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.party) || data.party.length === 0) return false;

    const loadedParty = data.party.map(migratePiggyInstance);
    const loadedRanch = Array.isArray(data.ranchPigs)
      ? data.ranchPigs.map(migratePiggyInstance)
      : [];

    let savedActive = Math.min(data.activeIndex || 0, loadedParty.length - 1);
    if (loadedParty.length > MAX_PARTY_SIZE) {
      if (savedActive >= MAX_PARTY_SIZE) {
        const leadPig = loadedParty.splice(savedActive, 1)[0];
        loadedParty.unshift(leadPig);
        savedActive = 0;
      }
      const overflow = loadedParty.splice(MAX_PARTY_SIZE);
      loadedRanch.unshift(...overflow);
    }

    state.party = loadedParty;
    state.ranchPigs = loadedRanch;
    state.activeIndex = Math.min(savedActive, state.party.length - 1);
    state.currentMap = VALID_MAPS.has(data.currentMap) ? data.currentMap : 'village';
    state.dexCaught = new Set(data.dexCaught || []);
    state.dexSeen = new Set(data.dexSeen || []);
    state.dexShiny = new Set(data.dexShiny || []);

    const hadHeldObj = data.bag && data.bag.heldItems && typeof data.bag.heldItems === 'object';
    const loadedHeld = hadHeldObj ? { ...data.bag.heldItems } : { gold_truffle: 1 };
    const loadedStones = data.bag && data.bag.evoStones && typeof data.bag.evoStones === 'object' ? { ...data.bag.evoStones } : {};

    state.bag = {
      truffles: typeof data.bag?.truffles === 'number' ? data.bag.truffles : 6,
      apples: typeof data.bag?.apples === 'number' ? data.bag.apples : 3,
      miracleFruits: typeof data.bag?.miracleFruits === 'number' ? data.bag.miracleFruits : 0,
      wildTruffles: typeof data.bag?.wildTruffles === 'number' ? data.bag.wildTruffles : 0,
      sweetBerries: typeof data.bag?.sweetBerries === 'number' ? data.bag.sweetBerries : 0,
      shinyIncense: typeof data.bag?.shinyIncense === 'number' ? data.bag.shinyIncense : 1,
      heldItems: loadedHeld,
      evoStones: loadedStones
    };

    if (data.playerPos && typeof data.playerPos.x === 'number' && typeof data.playerPos.y === 'number') {
      player.x = data.playerPos.x;
      player.y = data.playerPos.y;
      player.facing = data.playerPos.facing || 1;
    }
    player.buddySteps = typeof data.buddySteps === 'number' ? data.buddySteps : 0;
    player.buddyGiftReady = Boolean(data.buddyGiftReady);
    state.secretOrchardUnlocked = Boolean(data.secretOrchardUnlocked) || (state.currentMap === 'village' && player.x > 14 * TILE_SIZE && player.y < 16 * TILE_SIZE);
    state.chapter1Badge = Boolean(data.chapter1Badge);
    state.chapter2Badge = Boolean(data.chapter2Badge);
    state.chapter3Badge = Boolean(data.chapter3Badge);
    state.chapter4Badge = Boolean(data.chapter4Badge);
    state.chapter5Badge = Boolean(data.chapter5Badge);
    state.chapter6Badge = Boolean(data.chapter6Badge);
    state.chapter7Badge = Boolean(data.chapter7Badge);
    state.championTrophy = Boolean(data.championTrophy);
    state.hardMode = Boolean(data.hardMode);
    state.caughtAltars = Array.isArray(data.caughtAltars) ? [...data.caughtAltars] : [];
    state.digAttempts = typeof data.digAttempts === 'number' ? data.digAttempts : 1;
    state.digStepsProgress = typeof data.digStepsProgress === 'number' ? data.digStepsProgress : 0;
    state.digBoard = data.digBoard && Array.isArray(data.digBoard.cells) ? data.digBoard : null;
    state.timeOverride = data.timeOverride === 'day' || data.timeOverride === 'night' ? data.timeOverride : null;
    state.shinyIncenseUntil = typeof data.shinyIncenseUntil === 'number' ? data.shinyIncenseUntil : 0;
    state.bounties = data.bounties && Array.isArray(data.bounties.tasks)
      ? { date: data.bounties.date || '', tasks: data.bounties.tasks.map(t => ({ ...t })) }
      : { date: '', tasks: [] };
    state.battleSpeed2x = Boolean(data.battleSpeed2x);
    state.battleAuto = Boolean(data.battleAuto);
    state.unlockedOutfits = Array.isArray(data.unlockedOutfits) && data.unlockedOutfits.length > 0
      ? Array.from(new Set(['default', ...data.unlockedOutfits]))
      : ['default'];
    state.selectedOutfit = OUTFITS_DB[data.selectedOutfit] && state.unlockedOutfits.includes(data.selectedOutfit)
      ? data.selectedOutfit
      : 'default';
    state.unlockedAchievements = Array.isArray(data.unlockedAchievements) ? [...data.unlockedAchievements] : [];
    state.achievementDates = data.achievementDates && typeof data.achievementDates === 'object' ? { ...data.achievementDates } : {};
    state.ranchFurnitureOwned = Array.isArray(data.ranchFurnitureOwned) ? [...data.ranchFurnitureOwned] : [];
    state.ranchFurniturePlaced = Array.isArray(data.ranchFurniturePlaced) ? [...data.ranchFurniturePlaced] : [];
    state.expedition = data.expedition && data.expedition.routeId && Array.isArray(data.expedition.pigUids)
      ? {
          routeId: data.expedition.routeId,
          pigUids: [...data.expedition.pigUids],
          startTime: data.expedition.startTime || Date.now(),
          endTime: data.expedition.endTime || Date.now()
        }
      : null;
    state.expeditionDiary = Array.isArray(data.expeditionDiary) ? [...data.expeditionDiary] : [];
    state.lastRaccoonStep = typeof data.lastRaccoonStep === 'number' ? data.lastRaccoonStep : 0;
    state.raccoonMerchant = data.raccoonMerchant && VALID_MAPS.has(data.raccoonMerchant.mapId)
      ? { ...data.raccoonMerchant }
      : null;
    state.photoAlbum = Array.isArray(data.photoAlbum) ? data.photoAlbum.map(p => ({ ...p })) : [];
    state.photoRewardsClaimed = typeof data.photoRewardsClaimed === 'number' ? data.photoRewardsClaimed : 0;
    const rawFishDex = Array.isArray(data.fishDex) ? data.fishDex.filter(fid => Boolean(FISH_DB[fid])) : [];
    state.fishDex = new Set(rawFishDex);
    const cleanedFishBag = {};
    if (data.fishBag && typeof data.fishBag === 'object') {
      Object.entries(data.fishBag).forEach(([fid, cnt]) => {
        if (FISH_DB[fid] && cnt > 0) cleanedFishBag[fid] = cnt;
      });
    }
    state.fishBag = cleanedFishBag;
    state.whalePigUnlocked = Boolean(data.whalePigUnlocked) || state.dexCaught.has('whalepig');
    state.threeStarCookCount = typeof data.threeStarCookCount === 'number' ? data.threeStarCookCount : 0;
    state.souffleBearUnlocked = Boolean(data.souffleBearUnlocked) || state.dexCaught.has('soufflebear');
    state.yuyubunUnlocked = Boolean(data.yuyubunUnlocked) || state.dexCaught.has('yuyubun');
    state.dreamMazeCleared = typeof data.dreamMazeCleared === 'number' ? data.dreamMazeCleared : 0;
    const allOwnedUids = new Set([...loadedParty, ...loadedRanch].map(p => p.uid));
    const savedDefenders = Array.isArray(data.customGym?.defenders)
      ? data.customGym.defenders.filter(uid => allOwnedUids.has(uid)).slice(0, 3)
      : [];
    state.customGym = {
      defenders: savedDefenders,
      rule: CUSTOM_GYM_RULES_DB[data.customGym?.rule] ? data.customGym.rule : 'regen',
      winStreak: typeof data.customGym?.winStreak === 'number' ? data.customGym.winStreak : 0,
      totalWins: typeof data.customGym?.totalWins === 'number' ? data.customGym.totalWins : 0
    };
    state.quests = {
      grandma: typeof data.quests?.grandma === 'number' ? data.quests.grandma : 0,
      painter: typeof data.quests?.painter === 'number' ? data.quests.painter : 0,
      traveler: typeof data.quests?.traveler === 'number' ? data.quests.traveler : 0,
      xiaoyou: typeof data.quests?.xiaoyou === 'number' ? data.quests.xiaoyou : 0
    };
    state.stats = {
      steps: data.stats?.steps || 0,
      combos: data.stats?.combos || 0,
      wins: data.stats?.wins || 0,
      digs: data.stats?.digs || 0,
      cooks: data.stats?.cooks || 0,
      pets: data.stats?.pets || 0,
      bounties: data.stats?.bounties || 0,
      catches: data.stats?.catches || 0,
      racesWon: data.stats?.racesWon || 0,
      arenaWins: data.stats?.arenaWins || 0,
      fishCaught: data.stats?.fishCaught || 0
    };
    applySecretOrchardPassage(state.secretOrchardUnlocked);
    state.mode = 'TITLE';
    return true;
  } catch (_) {
    return false;
  }
}

function resetGameState() {
  try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
  state.party = [];
  state.ranchPigs = [];
  state.activeIndex = 0;
  state.currentMap = 'village';
  state.dexCaught = new Set();
  state.dexSeen = new Set();
  state.dexShiny = new Set();
  state.bag = {
    truffles: 6, apples: 3, miracleFruits: 0, wildTruffles: 0, sweetBerries: 0,
    shinyIncense: 1, heldItems: { gold_truffle: 1 }, evoStones: {}
  };
  state.secretOrchardUnlocked = false;
  state.chapter1Badge = false;
  state.chapter2Badge = false;
  state.chapter3Badge = false;
  state.chapter4Badge = false;
  state.chapter5Badge = false;
  state.chapter6Badge = false;
  state.chapter7Badge = false;
  state.championTrophy = false;
  state.hardMode = false;
  state.caughtAltars = [];
  state.digAttempts = 1;
  state.digStepsProgress = 0;
  state.digBoard = null;
  state.pendingSkillLearns = [];
  state.shinyIncenseUntil = 0;
  state.bounties = { date: '', tasks: [] };
  state.battleSpeed2x = false;
  state.battleAuto = false;
  state.selectedOutfit = 'default';
  state.unlockedOutfits = ['default'];
  state.unlockedAchievements = [];
  state.achievementDates = {};
  state.ranchFurnitureOwned = [];
  state.ranchFurniturePlaced = [];
  state.expedition = null;
  state.expeditionDiary = [];
  state.lastRaccoonStep = 0;
  state.raccoonMerchant = null;
  state.photoAlbum = [];
  state.photoRewardsClaimed = 0;
  state.fishDex = new Set();
  state.fishBag = {};
  state.whalePigUnlocked = false;
  state.threeStarCookCount = 0;
  state.souffleBearUnlocked = false;
  state.yuyubunUnlocked = false;
  state.dreamMazeCleared = 0;
  state.customGym = { defenders: [], rule: 'regen', winStreak: 0, totalWins: 0 };
  state.quests = { grandma: 0, painter: 0, traveler: 0, xiaoyou: 0 };
  state.stats = { steps: 0, combos: 0, wins: 0, digs: 0, cooks: 0, pets: 0, bounties: 0, catches: 0, racesWon: 0, arenaWins: 0, fishCaught: 0 };
  state.mode = 'STARTER';
  applySecretOrchardPassage(false);
  secretPassageFx = null;
  miracleTreeCooldowns['15,5'] = 0;
  miracleTreeCooldowns['18,12'] = 0;

  player.x = 7 * TILE_SIZE + TILE_SIZE / 2;
  player.y = 14 * TILE_SIZE + TILE_SIZE / 2;
  player.facing = 1;
  player.path = [];
  player.targetPin = null;
  player.trail = [];
  player.orchardCooldown = 0;
  player.orchardStepCount = 0;
  player.orchardStepLock = 0;
  player.villageNightStepCount = 0;
  player.spaStepCount = 0;
  player.forestStepCount = 0;
  player.lakeStepCount = 0;
  player.cavernStepCount = 0;
  player.snowStepCount = 0;
  player.bossPromptCooldown = 0;
  player.ranchPromptCooldown = 0;
  player.dojoPromptCooldown = 0;
  player.raccoonPromptCooldown = 0;
  player.arenaPromptCooldown = 0;
  player.customGymPromptCooldown = 0;
  player.warpCooldown = 0;
  player.buddySteps = 0;
  player.buddyGiftReady = false;
  player.buddyJumpTimer = 0;
  player.buddyHearts = [];

  if (typeof toggleCameraMode === 'function') toggleCameraMode(false);
  if (typeof toggleDeskMode === 'function') toggleDeskMode(false);
  spawnWildPiggies();
  refreshTitleScreen();
  updateDayNightUI();
  if (typeof updateBattleSpeedAutoUI === 'function') updateBattleSpeedAutoUI();
  if (typeof updateShinyRadarUI === 'function') updateShinyRadarUI();
  if (typeof updateBountyBadgeUI === 'function') updateBountyBadgeUI();
  if (typeof updateRanchExpBadge === 'function') updateRanchExpBadge();
  ChiptuneBGM.syncTrack();
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('party-modal').classList.add('hidden');
  document.getElementById('ranch-modal').classList.add('hidden');
  document.getElementById('dex-modal').classList.add('hidden');
  document.getElementById('dex-detail-modal').classList.add('hidden');
  document.getElementById('theater-modal').classList.add('hidden');
  if (typeof closeCreatureTheater === 'function') closeCreatureTheater(true);
  document.getElementById('kitchen-modal').classList.add('hidden');
  document.getElementById('dojo-modal').classList.add('hidden');
  document.getElementById('held-item-modal').classList.add('hidden');
  document.getElementById('evo-stone-modal').classList.add('hidden');
  document.getElementById('skill-forget-modal').classList.add('hidden');
  document.getElementById('reset-modal').classList.add('hidden');
  document.getElementById('boss-dialog-modal').classList.add('hidden');
  document.getElementById('chapter-clear-modal').classList.add('hidden');
  document.getElementById('bounty-modal').classList.add('hidden');
  document.getElementById('petting-modal').classList.add('hidden');
  document.getElementById('achievements-modal').classList.add('hidden');
  document.getElementById('raccoon-modal').classList.add('hidden');
  document.getElementById('photo-result-modal').classList.add('hidden');
  document.getElementById('album-modal').classList.add('hidden');
  document.getElementById('race-modal').classList.add('hidden');
  document.getElementById('arena-modal').classList.add('hidden');
  document.getElementById('fishing-modal').classList.add('hidden');
  document.getElementById('fish-dex-modal').classList.add('hidden');
  document.getElementById('cooking-rhythm-modal').classList.add('hidden');
  document.getElementById('quest-modal').classList.add('hidden');
  document.getElementById('battle-screen').classList.add('hidden');
  document.getElementById('explore-screen').classList.remove('hidden');
  document.getElementById('starter-modal').classList.remove('hidden');
  resizeCanvases();
  showToast('🔄 已重置存檔，請重新選擇夥伴！');
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveGameState(true);
  } else {
    ChiptuneBGM.syncTrack();
  }
});
window.addEventListener('pagehide', () => saveGameState(true));


/* =========================================================================
   7. 七大冒險區域＋冠軍神殿 2D 探索系統
   ========================================================================= */
const miracleTreeCooldowns = { '15,5': 0, '18,12': 0 };
let miracleMsgCooldown = 0;
let secretPassageFx = null;

function getActiveMap(mapId = state.currentMap) {
  if (mapId === 'lava_spa') return LAVA_SPA_MAP;
  if (mapId === 'acorn_woods') return ACORN_WOODS_MAP;
  if (mapId === 'starlight_lake') return STARLIGHT_LAKE_MAP;
  if (mapId === 'crystal_cavern') return CRYSTAL_CAVERN_MAP;
  if (mapId === 'aurora_snowfield') return AURORA_SNOWFIELD_MAP;
  if (mapId === 'champion_hall') return CHAMPION_HALL_MAP;
  return VILLAGE_MAP;
}

function applySecretOrchardPassage(open) {
  const tile = open ? 1 : 3;
  VILLAGE_MAP[8][14] = tile;
  VILLAGE_MAP[9][14] = tile;
}

function isWalkable(tx, ty, mapId = state.currentMap) {
  if (tx < 0 || ty < 0 || tx >= MAP_COLS || ty >= MAP_ROWS) return false;
  const grid = getActiveMap(mapId);
  const t = grid[ty][tx];
  if (typeof VILLAGER_QUESTS_DB !== 'undefined') {
    for (const qId of VILLAGER_QUESTS_ORDER) {
      const q = VILLAGER_QUESTS_DB[qId];
      if (q && q.mapId === mapId && tx === q.tx && ty === q.ty) return false;
    }
  }
  if (mapId === 'lava_spa') {
    if ((tx === AMEI_POS.tx || tx === AMEI_POS.tx + 1) && ty === AMEI_POS.ty) return false;
    return t === 1 || t === 18 || t === 19 || t === 30;
  }
  if (mapId === 'acorn_woods') {
    if ((tx === LEO_POS.tx || tx === LEO_POS.tx + 1) && ty === LEO_POS.ty) return false;
    return t === 1 || t === 25 || t === 26 || t === 28;
  }
  if (mapId === 'starlight_lake') {
    if ((tx === AHAI_POS.tx || tx === AHAI_POS.tx + 1) && ty === AHAI_POS.ty) return false;
    return t === 1 || t === 32 || t === 33 || t === 35 || t === 41;
  }
  if (mapId === 'crystal_cavern') {
    if ((tx === PROF_POS.tx || tx === PROF_POS.tx + 1) && ty === PROF_POS.ty) return false;
    return t === 1 || t === 37 || t === 38 || t === 40;
  }
  if (mapId === 'aurora_snowfield') {
    if ((tx === SHERRY_POS.tx || tx === SHERRY_POS.tx + 1) && ty === SHERRY_POS.ty) return false;
    return t === 1 || t === 43 || t === 44 || t === 46;
  }
  if (mapId === 'champion_hall') {
    if ((tx === CHAMPION_THRONE_POS.tx || tx === CHAMPION_THRONE_POS.tx + 1) && ty === CHAMPION_THRONE_POS.ty) return false;
    return t === 1 || t === 49 || t === 50;
  }
  if ((tx === BOBBI_POS.tx || tx === BOBBI_POS.tx + 1) && ty === BOBBI_POS.ty) return false;
  if (typeof BOUNTY_BOARD_POS !== 'undefined' && tx === BOUNTY_BOARD_POS.tx && ty === BOUNTY_BOARD_POS.ty) return false;
  if (typeof ARENA_NPC_POS !== 'undefined' && mapId === 'village' && tx === ARENA_NPC_POS.tx && ty === ARENA_NPC_POS.ty) return false;
  if (typeof CUSTOM_GYM_BOUNDS !== 'undefined' && mapId === 'village' && tx >= CUSTOM_GYM_BOUNDS.minTx && tx <= CUSTOM_GYM_BOUNDS.maxTx && ty >= CUSTOM_GYM_BOUNDS.minTy && ty <= CUSTOM_GYM_BOUNDS.maxTy) return false;
  if (state.raccoonMerchant && state.raccoonMerchant.mapId === mapId && tx === state.raccoonMerchant.tx && ty === state.raccoonMerchant.ty) return false;
  return t === 0 || t === 1 || t === 5 || t === 8 || t === 9 || t === 12 || t === 14 || t === 15 || t === 22 || t === 29 || t === 48;
}

const player = {
  x: 7 * TILE_SIZE + TILE_SIZE / 2,
  y: 14 * TILE_SIZE + TILE_SIZE / 2,
  facing: 1,
  isMoving: false,
  path: [],
  targetPin: null,
  trail: [],
  fountainCooldown: 0,
  orchardCooldown: 0,
  orchardStepCount: 0,
  orchardStepLock: 0,
  villageNightStepCount: 0,
  spaStepCount: 0,
  forestStepCount: 0,
  lakeStepCount: 0,
  cavernStepCount: 0,
  snowStepCount: 0,
  bossPromptCooldown: 0,
  ranchPromptCooldown: 0,
  dojoPromptCooldown: 0,
  raccoonPromptCooldown: 0,
  arenaPromptCooldown: 0,
  customGymPromptCooldown: 0,
  warpCooldown: 0,
  buddySteps: 0,
  buddyGiftReady: false,
  buddyJumpTimer: 0,
  buddyHearts: []
};

function isShinyRadarActive() {
  return (state.shinyIncenseUntil || 0) > Date.now();
}

function rollShinyInWild() {
  if (isShinyRadarActive()) {
    return Math.random() < SHINY_INCENSE_INFO.shinyRate;
  }
  return isNightMode() && Math.random() < 0.08;
}

function rollOrchardSpeciesAndLevel() {
  const night = isNightMode();
  const r = Math.random();
  let speciesId;
  if (night) {
    speciesId = r < 0.65 ? 'crystal' : r < 0.90 ? 'truffle' : (Math.random() < 0.5 ? 'mushroom' : 'cloud');
  } else {
    speciesId = r < 0.78 ? 'truffle' : r < 0.90 ? 'crystal' : (Math.random() < 0.5 ? 'mushroom' : 'cloud');
  }
  const level = applyHardModeLevel(6 + Math.floor(Math.random() * 3), false);
  return { speciesId, level, isShiny: rollShinyInWild() };
}

function rollVillageNightEncounter() {
  const r = Math.random();
  const speciesId = r < 0.48 ? 'crystal' : r < 0.74 ? 'mushroom' : r < 0.88 ? 'cloud' : (Math.random() < 0.5 ? 'bubble' : 'chili');
  const baseLv = Math.max(3, Math.min(6, (getLeadPiggy()?.level || 3) + Math.floor(Math.random() * 2)));
  return { speciesId, level: applyHardModeLevel(baseLv, false), isShiny: rollShinyInWild() };
}

function rollLavaSpaEncounter() {
  const night = isNightMode();
  const r = Math.random();
  let speciesId;
  if (night && r < 0.18) {
    speciesId = 'crystal';
  } else if (r < 0.34) {
    speciesId = 'onsenpig';
  } else if (r < 0.60) {
    speciesId = 'sulfboar';
  } else if (r < 0.84) {
    speciesId = 'magmapig';
  } else if (r < 0.95) {
    speciesId = 'lava_boar';
  } else {
    speciesId = 'flamegriff';
  }
  const level = applyHardModeLevel(9 + Math.floor(Math.random() * 3), false);
  return { speciesId, level, isShiny: rollShinyInWild() };
}

function rollAcornWoodsEncounter() {
  const r = Math.random();
  let speciesId;
  if (r < 0.32) {
    speciesId = 'acornrel';
  } else if (r < 0.64) {
    speciesId = 'dandebun';
  } else if (r < 0.90) {
    speciesId = 'chesthog';
  } else if (r < 0.96) {
    speciesId = 'truffle';
  } else {
    speciesId = 'jadeturtle';
  }
  const level = applyHardModeLevel(11 + Math.floor(Math.random() * 3), false);
  return { speciesId, level, isShiny: rollShinyInWild() };
}

function rollStarlightLakeEncounter() {
  const night = isNightMode();
  const r = Math.random();
  let speciesId;
  if (night && r < 0.34) {
    speciesId = 'starowl';
  } else if (r < 0.50) {
    speciesId = 'shellotter';
  } else if (r < 0.92) {
    speciesId = 'bubbfrog';
  } else {
    speciesId = 'volticorn';
  }
  const level = applyHardModeLevel(13 + Math.floor(Math.random() * 3), false);
  return { speciesId, level, isShiny: rollShinyInWild() };
}

function rollCrystalCavernEncounter() {
  const night = isNightMode();
  const r = Math.random();
  let speciesId;
  if (night && r < 0.12) {
    speciesId = 'starcat';
  } else if (r < 0.36) {
    speciesId = 'echobat';
  } else if (r < 0.68) {
    speciesId = 'drillmole';
  } else if (r < 0.90) {
    speciesId = 'glowsnail';
  } else {
    speciesId = 'crystal';
  }
  const level = applyHardModeLevel(14 + Math.floor(Math.random() * 3), false);
  return { speciesId, level, isShiny: rollShinyInWild() };
}

function rollAuroraSnowfieldEncounter() {
  const night = isNightMode();
  const r = Math.random();
  let speciesId;
  if (night && r < 0.14) {
    speciesId = 'starcat';
  } else if (r < 0.42) {
    speciesId = 'snowfox';
  } else if (r < 0.74) {
    speciesId = 'scarfpeng';
  } else {
    speciesId = 'honeybear';
  }
  const level = applyHardModeLevel(15 + Math.floor(Math.random() * 3), false);
  return { speciesId, level, isShiny: rollShinyInWild() };
}

const wildPiggiesByMap = {
  village: [],
  lava_spa: [],
  acorn_woods: [],
  starlight_lake: [],
  crystal_cavern: [],
  aurora_snowfield: [],
  champion_hall: []
};

function getActiveWildPiggies() {
  return wildPiggiesByMap[state.currentMap] || [];
}

function makeWildSpawnEntry(mapId, z, idx, zoneFlag, rolledOverride = null) {
  const night = isNightMode();
  const spId = rolledOverride ? rolledOverride.speciesId : z.speciesId;
  const lv = applyHardModeLevel(rolledOverride ? rolledOverride.level : z.level, false);
  const isShiny = rolledOverride ? rolledOverride.isShiny : rollShinyInWild();
  return {
    id: `${mapId}_wild_${idx}`,
    mapId,
    speciesId: spId,
    isShiny,
    orchardZone: zoneFlag === 'orchardZone',
    spaZone: zoneFlag === 'spaZone',
    forestZone: zoneFlag === 'forestZone',
    lakeZone: zoneFlag === 'lakeZone',
    cavernZone: zoneFlag === 'cavernZone',
    snowZone: zoneFlag === 'snowZone',
    nightOnly: Boolean(z.nightOnly),
    homeTx: z.homeTx,
    homeTy: z.homeTy,
    x: z.homeTx * TILE_SIZE + TILE_SIZE / 2,
    y: z.homeTy * TILE_SIZE + TILE_SIZE / 2,
    targetX: z.homeTx * TILE_SIZE + TILE_SIZE / 2,
    targetY: z.homeTy * TILE_SIZE + TILE_SIZE / 2,
    facing: idx % 2 === 0 ? 1 : -1,
    level: lv,
    waitTimer: 1 + idx * 0.65,
    respawnTimer: 0,
    specialAction: null,
    specialActionTimer: 0,
    specialActionCooldown: 3 + Math.random() * 5,
    active: z.nightOnly ? night : true
  };
}

function spawnWildPiggies() {
  wildPiggiesByMap.village = WILD_SPAWN_ZONES.map((z, idx) => {
    const rolled = z.orchardZone
      ? rollOrchardSpeciesAndLevel()
      : z.nightOnly
      ? rollVillageNightEncounter()
      : { speciesId: z.speciesId, level: z.level, isShiny: rollShinyInWild() };
    return makeWildSpawnEntry('village', z, idx, z.orchardZone ? 'orchardZone' : '', rolled);
  });

  wildPiggiesByMap.lava_spa = SPA_WILD_SPAWN_ZONES.map((z, idx) => {
    const isNightRoll = z.nightOnly ? rollLavaSpaEncounter() : null;
    return makeWildSpawnEntry('lava_spa', z, idx, 'spaZone', isNightRoll);
  });

  wildPiggiesByMap.acorn_woods = FOREST_WILD_SPAWN_ZONES.map((z, idx) =>
    makeWildSpawnEntry('acorn_woods', z, idx, 'forestZone')
  );

  wildPiggiesByMap.starlight_lake = LAKE_WILD_SPAWN_ZONES.map((z, idx) =>
    makeWildSpawnEntry('starlight_lake', z, idx, 'lakeZone')
  );

  wildPiggiesByMap.crystal_cavern = CAVERN_WILD_SPAWN_ZONES.map((z, idx) =>
    makeWildSpawnEntry('crystal_cavern', z, idx, 'cavernZone')
  );

  wildPiggiesByMap.aurora_snowfield = SNOW_WILD_SPAWN_ZONES.map((z, idx) =>
    makeWildSpawnEntry('aurora_snowfield', z, idx, 'snowZone')
  );

  wildPiggiesByMap.champion_hall = [];
}

function refreshWildEcologyForTime() {
  const night = isNightMode();
  wildPiggiesByMap.village.forEach(wp => {
    if (wp.nightOnly) {
      wp.active = night;
      if (night) {
        const rolled = rollVillageNightEncounter();
        wp.speciesId = rolled.speciesId;
        wp.level = rolled.level;
        wp.isShiny = rolled.isShiny;
        wp.x = wp.homeTx * TILE_SIZE + TILE_SIZE / 2;
        wp.y = wp.homeTy * TILE_SIZE + TILE_SIZE / 2;
        wp.targetX = wp.x;
        wp.targetY = wp.y;
      }
    } else if (wp.orchardZone && wp.active) {
      const rolled = rollOrchardSpeciesAndLevel();
      wp.speciesId = rolled.speciesId;
      wp.level = rolled.level;
      wp.isShiny = rolled.isShiny;
    } else if (wp.active) {
      wp.isShiny = rollShinyInWild();
    }
  });

  ['lava_spa', 'acorn_woods', 'starlight_lake', 'crystal_cavern', 'aurora_snowfield'].forEach(mapId => {
    (wildPiggiesByMap[mapId] || []).forEach(wp => {
      if (wp.nightOnly) {
        wp.active = night;
        if (night) {
          wp.isShiny = rollShinyInWild();
          wp.x = wp.homeTx * TILE_SIZE + TILE_SIZE / 2;
          wp.y = wp.homeTy * TILE_SIZE + TILE_SIZE / 2;
          wp.targetX = wp.x;
          wp.targetY = wp.y;
        }
      } else if (wp.active) {
        wp.isShiny = rollShinyInWild();
      }
    });
  });
}

function findPath(startTx, startTy, goalTx, goalTy) {
  let targetX = Math.max(0, Math.min(MAP_COLS - 1, goalTx));
  let targetY = Math.max(0, Math.min(MAP_ROWS - 1, goalTy));

  if (!isWalkable(targetX, targetY)) {
    const candidates = [];
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = targetX + dx, ny = targetY + dy;
        if (isWalkable(nx, ny)) {
          candidates.push({ tx: nx, ty: ny, dist: Math.abs(dx) + Math.abs(dy) });
        }
      }
    }
    if (candidates.length === 0) return [];
    candidates.sort((a, b) => a.dist - b.dist);
    targetX = candidates[0].tx;
    targetY = candidates[0].ty;
  }

  if (startTx === targetX && startTy === targetY) return [];

  const queue = [{ tx: startTx, ty: startTy }];
  const visited = new Set([`${startTx},${startTy}`]);
  const parent = new Map();
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];

  while (queue.length > 0) {
    const curr = queue.shift();
    if (curr.tx === targetX && curr.ty === targetY) {
      const result = [];
      let key = `${targetX},${targetY}`;
      while (key !== `${startTx},${startTy}`) {
        const [cx, cy] = key.split(',').map(Number);
        result.unshift({ tx: cx, ty: cy });
        key = parent.get(key);
      }
      return result;
    }
    for (const [dx, dy] of dirs) {
      const nx = curr.tx + dx;
      const ny = curr.ty + dy;
      const nKey = `${nx},${ny}`;
      if (isWalkable(nx, ny) && !visited.has(nKey)) {
        visited.add(nKey);
        parent.set(nKey, `${curr.tx},${curr.ty}`);
        queue.push({ tx: nx, ty: ny });
      }
    }
  }
  return [];
}

function getBuddyRenderPos() {
  return player.trail[Math.min(10, player.trail.length - 1)] || {
    x: player.x - player.facing * 28,
    y: player.y + 4,
    facing: player.facing
  };
}

function handleBuddyTap() {
  const lead = getLeadPiggy();
  if (!lead) return;
  player.buddyJumpTimer = 0.55;
  SoundFX.oink();
  triggerHaptic(22);

  for (let i = 0; i < 3; i++) {
    player.buddyHearts.push({
      xOff: (Math.random() - 0.5) * 26,
      yOff: -14 - Math.random() * 10,
      vy: -24 - Math.random() * 12,
      life: 0.95
    });
  }

  if (player.buddyGiftReady) {
    player.buddyGiftReady = false;
    player.buddySteps = 0;
    const roll = Math.random();
    if (roll < 0.36) {
      state.bag.wildTruffles += 1;
      showToast(`🎁 ${lead.name} 嗅到了地面寶物！獲得【🌰 野生松露 ×1】！`);
    } else if (roll < 0.72) {
      state.bag.sweetBerries += 1;
      showToast(`🎁 ${lead.name} 搖搖尾巴送出【🫐 香甜漿果 ×1】！`);
    } else {
      const xpGain = 26;
      const res = awardPiggyXp(lead, xpGain, true);
      if (res.evolvedToName) {
        SoundFX.evolve();
        showToast(`✨ ${lead.name} 散步領悟經驗值並進化成【${res.evolvedToName}】！`);
      } else if (res.leveledUp) {
        SoundFX.evolve();
        showToast(`🎁 與夥伴散步獲得 ${xpGain} EXP，${lead.name} 升到 Lv.${lead.level}！`);
      } else {
        showToast(`🎁 與 ${lead.name} 開心散步，獲得 +${xpGain} 經驗值！`);
      }
      processPendingSkillLearns();
    }
    updateExploreHud();
    saveGameState(true);
  }
}

function switchMap(targetMap) {
  if (state.currentMap === targetMap) return;
  if (targetMap === 'champion_hall' && getEarnedBadgeCount() < 7) {
    player.warpCooldown = 1.6;
    player.path = [];
    player.y = Math.max(player.y, TILE_SIZE * 1.5);
    SoundFX.hit();
    showToast(`🔒 需集齊 7 枚大師徽章才能踏入冠軍神殿！（目前 ${getEarnedBadgeCount()}/7）`);
    return;
  }

  const prevMap = state.currentMap;
  player.path = [];
  player.targetPin = null;
  player.trail = [];
  player.warpCooldown = 1.6;

  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  SoundFX.tap();

  setTimeout(() => {
    state.currentMap = targetMap;
    if (targetMap === 'lava_spa') {
      if (prevMap === 'crystal_cavern') {
        player.x = SPA_CAVERN_EXIT.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (SPA_CAVERN_EXIT.ty - 1) * TILE_SIZE + TILE_SIZE / 2;
      } else {
        player.x = (SPA_VILLAGE_EXIT.tx + 1) * TILE_SIZE + TILE_SIZE / 2;
        player.y = SPA_VILLAGE_EXIT.ty * TILE_SIZE + TILE_SIZE / 2;
        player.facing = 1;
      }
      showToast('♨️ 抵達第二章區域【熔岩溫泉鄉】！');
    } else if (targetMap === 'acorn_woods') {
      player.x = (FOREST_VILLAGE_EXIT.tx - 1) * TILE_SIZE + TILE_SIZE / 2;
      player.y = FOREST_VILLAGE_EXIT.ty * TILE_SIZE + TILE_SIZE / 2;
      player.facing = -1;
      showToast('🌲 踏入第三章區域【迷霧橡果森林】！');
    } else if (targetMap === 'starlight_lake') {
      if (prevMap === 'aurora_snowfield') {
        player.x = LAKE_SNOW_EXIT.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (LAKE_SNOW_EXIT.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
      } else {
        player.x = LAKE_VILLAGE_EXIT.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (LAKE_VILLAGE_EXIT.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
      }
      showToast('🌙 抵達第五章區域【星光靜謐湖畔】！');
    } else if (targetMap === 'crystal_cavern') {
      player.x = CAVERN_SPA_EXIT.tx * TILE_SIZE + TILE_SIZE / 2;
      player.y = (CAVERN_SPA_EXIT.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
      showToast('💎 深入第六章區域【水晶地底洞窟】！');
    } else if (targetMap === 'aurora_snowfield') {
      player.x = SNOW_LAKE_EXIT.tx * TILE_SIZE + TILE_SIZE / 2;
      player.y = (SNOW_LAKE_EXIT.ty - 1) * TILE_SIZE + TILE_SIZE / 2;
      showToast('❄️ 踏入第七章區域【極光冰晶雪原】！');
    } else if (targetMap === 'champion_hall') {
      player.x = CHAMPION_VILLAGE_EXIT.tx * TILE_SIZE + TILE_SIZE / 2;
      player.y = (CHAMPION_VILLAGE_EXIT.ty - 1) * TILE_SIZE + TILE_SIZE / 2;
      showToast('👑 踏入最終殿堂【Oinklings 冠軍神殿】！');
    } else {
      if (prevMap === 'acorn_woods') {
        player.x = (VILLAGE_FOREST_EXIT.tx + 1) * TILE_SIZE + TILE_SIZE / 2;
        player.y = VILLAGE_FOREST_EXIT.ty * TILE_SIZE + TILE_SIZE / 2;
        player.facing = 1;
      } else if (prevMap === 'starlight_lake') {
        player.x = VILLAGE_LAKE_EXIT.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (VILLAGE_LAKE_EXIT.ty - 1) * TILE_SIZE + TILE_SIZE / 2;
      } else if (prevMap === 'champion_hall') {
        player.x = VILLAGE_CHAMPION_EXIT.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (VILLAGE_CHAMPION_EXIT.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
      } else {
        player.x = (VILLAGE_SPA_EXIT.tx - 1) * TILE_SIZE + TILE_SIZE / 2;
        player.y = VILLAGE_SPA_EXIT.ty * TILE_SIZE + TILE_SIZE / 2;
        player.facing = -1;
      }
      showToast('🏡 返回【蘑菇新手村】！');
    }
    const mapW = MAP_COLS * TILE_SIZE;
    const mapH = MAP_ROWS * TILE_SIZE;
    camera.x = Math.max(0, Math.min(mapW - camera.width, player.x - camera.width / 2));
    camera.y = Math.max(0, Math.min(mapH - camera.height, player.y - camera.height / 2));
    ChiptuneBGM.syncTrack();
    updateExploreHud();
    saveGameState(true);
    flash.classList.remove('active');
  }, 200);
}

const keysDown = new Set();
window.addEventListener('keydown', (e) => {
  if (state.mode !== 'EXPLORE') return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(e.key)) {
    e.preventDefault();
    keysDown.add(e.key.toLowerCase());
  }
});
window.addEventListener('keyup', (e) => {
  keysDown.delete(e.key.toLowerCase());
});



function anyExploreModalOpen() {
  return (
    !document.getElementById('boss-dialog-modal').classList.contains('hidden') ||
    !document.getElementById('chapter-clear-modal').classList.contains('hidden') ||
    !document.getElementById('party-modal').classList.contains('hidden') ||
    !document.getElementById('ranch-modal').classList.contains('hidden') ||
    !document.getElementById('kitchen-modal').classList.contains('hidden') ||
    !document.getElementById('dojo-modal').classList.contains('hidden') ||
    !document.getElementById('held-item-modal').classList.contains('hidden') ||
    !document.getElementById('evo-stone-modal').classList.contains('hidden') ||
    !document.getElementById('skill-forget-modal').classList.contains('hidden') ||
    !document.getElementById('reset-modal').classList.contains('hidden') ||
    !document.getElementById('dex-modal').classList.contains('hidden') ||
    !document.getElementById('dex-detail-modal').classList.contains('hidden') ||
    !document.getElementById('theater-modal').classList.contains('hidden') ||
    !document.getElementById('bounty-modal').classList.contains('hidden') ||
    !document.getElementById('petting-modal').classList.contains('hidden') ||
    !document.getElementById('achievements-modal').classList.contains('hidden') ||
    !document.getElementById('raccoon-modal').classList.contains('hidden') ||
    !document.getElementById('photo-result-modal').classList.contains('hidden') ||
    !document.getElementById('album-modal').classList.contains('hidden') ||
    !document.getElementById('race-modal').classList.contains('hidden') ||
    !document.getElementById('arena-modal').classList.contains('hidden') ||
    !document.getElementById('fishing-modal').classList.contains('hidden') ||
    !document.getElementById('fish-dex-modal').classList.contains('hidden') ||
    !document.getElementById('cooking-rhythm-modal').classList.contains('hidden') ||
    !document.getElementById('quest-modal').classList.contains('hidden') ||
    !document.getElementById('dream-maze-modal').classList.contains('hidden') ||
    !document.getElementById('custom-gym-modal').classList.contains('hidden') ||
    !document.getElementById('yuyubun-join-modal').classList.contains('hidden')
  );
}

let pendingQuestId = null;

mapCanvas.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'EXPLORE' || anyExploreModalOpen()) return;

  const rect = mapCanvas.getBoundingClientRect();
  const lx = e.clientX - rect.left;
  const ly = e.clientY - rect.top;

  // v5.0 桌面生態缸觀賞模式：點擊中央禮物收集
  if (typeof deskMode !== 'undefined' && deskMode) {
    if (typeof handleDeskCanvasTap === 'function') handleDeskCanvasTap(lx, ly, rect.width, rect.height);
    return;
  }

  const worldX = lx + camera.x;
  const worldY = ly + camera.y;
  const goalTx = Math.floor(worldX / TILE_SIZE);
  const goalTy = Math.floor(worldY / TILE_SIZE);

  // v4.0 生態拍立得相機模式：點擊野生動物即可拍照！
  if (typeof cameraMode !== 'undefined' && cameraMode) {
    const activeWilds = getActiveWildPiggies();
    const targetWild = activeWilds.find(wp =>
      wp.active && Math.hypot(worldX - wp.x, worldY - (wp.y - 4)) < 44
    );
    if (targetWild && typeof snapWildPhoto === 'function') {
      snapWildPhoto(targetWild);
      return;
    }
  }

  // v1.6 點擊身旁的跟隨小豬夥伴：跳躍冒愛心＋領取散步驚喜
  const buddyPos = getBuddyRenderPos();
  if (Math.hypot(worldX - buddyPos.x, worldY - (buddyPos.y - 6)) < 28) {
    handleBuddyTap();
    return;
  }

  const curTx = Math.floor(player.x / TILE_SIZE);
  const curTy = Math.floor(player.y / TILE_SIZE);
  pendingQuestId = null;

  // v5.0 村民支線故事 NPC 點擊互動
  if (typeof VILLAGER_QUESTS_DB !== 'undefined') {
    const clickedQuestNpc = VILLAGER_QUESTS_ORDER
      .map(id => VILLAGER_QUESTS_DB[id])
      .find(q => q && q.mapId === state.currentMap && goalTx === q.tx && goalTy === q.ty);
    if (clickedQuestNpc) {
      const qx = (clickedQuestNpc.tx + 0.5) * TILE_SIZE;
      const qy = (clickedQuestNpc.ty + 0.5) * TILE_SIZE;
      if (Math.hypot(player.x - qx, player.y - qy) < TILE_SIZE * 2.2) {
        if (typeof openQuestModal === 'function') openQuestModal(clickedQuestNpc.id);
        return;
      }
      // 從遠處點擊時自動尋路到旁側並打開對話
      const adj = [[0,1],[1,0],[-1,0],[0,-1]]
        .map(([dx, dy]) => ({ tx: clickedQuestNpc.tx + dx, ty: clickedQuestNpc.ty + dy }))
        .find(pt => isWalkable(pt.tx, pt.ty));
      if (adj) {
        const path = findPath(curTx, curTy, adj.tx, adj.ty);
        if (path.length > 0) {
          pendingQuestId = clickedQuestNpc.id;
          player.path = path;
          const last = path[path.length - 1];
          player.targetPin = { x: last.tx * TILE_SIZE + TILE_SIZE / 2, y: last.ty * TILE_SIZE + TILE_SIZE / 2, life: 1.0 };
          SoundFX.tap();
          return;
        }
      }
    }
  }

  // v4.0 神秘旅行浣熊商人點擊互動
  if (state.raccoonMerchant && state.raccoonMerchant.mapId === state.currentMap) {
    const rm = state.raccoonMerchant;
    if (goalTx === rm.tx && goalTy === rm.ty) {
      const distRm = Math.hypot(player.x - (rm.tx + 0.5) * TILE_SIZE, player.y - (rm.ty + 0.5) * TILE_SIZE);
      if (distRm < TILE_SIZE * 2.4 && typeof openRaccoonModal === 'function') {
        openRaccoonModal();
        return;
      }
    }
  }

  // v2.8 四大季節傳說神獸祭壇點擊互動（集齊 7 枚徽章後開啟）
  if (getEarnedBadgeCount() >= 7) {
    const clickedAltar = LEGENDARY_ALTARS.find(a =>
      a.map === state.currentMap &&
      !state.caughtAltars.includes(a.key) &&
      goalTx === a.tx && goalTy === a.ty
    );
    if (clickedAltar && Math.hypot(player.x - (clickedAltar.tx + 0.5) * TILE_SIZE, player.y - (clickedAltar.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.2) {
      openAltarDialog(clickedAltar);
      return;
    }
  }

  if (state.currentMap === 'village') {
    if (typeof ARENA_NPC_POS !== 'undefined' && goalTx === ARENA_NPC_POS.tx && goalTy === ARENA_NPC_POS.ty) {
      const distArena = Math.hypot(player.x - (ARENA_NPC_POS.tx + 0.5) * TILE_SIZE, player.y - (ARENA_NPC_POS.ty + 0.5) * TILE_SIZE);
      if (distArena < TILE_SIZE * 2.4 && typeof openArenaModal === 'function') {
        openArenaModal();
        return;
      }
    }
    if (typeof CUSTOM_GYM_BOUNDS !== 'undefined') {
      const inCustomGym = (goalTx >= CUSTOM_GYM_BOUNDS.minTx && goalTx <= CUSTOM_GYM_BOUNDS.maxTx && goalTy >= CUSTOM_GYM_BOUNDS.minTy && goalTy <= CUSTOM_GYM_BOUNDS.maxTy) ||
        (goalTx === CUSTOM_GYM_DOOR_POS.tx && goalTy === CUSTOM_GYM_DOOR_POS.ty);
      if (inCustomGym) {
        const distGym = Math.hypot(player.x - (CUSTOM_GYM_DOOR_POS.tx + 0.5) * TILE_SIZE, player.y - (CUSTOM_GYM_DOOR_POS.ty + 0.5) * TILE_SIZE);
        if (distGym < TILE_SIZE * 2.4 && typeof openCustomGymModal === 'function') {
          openCustomGymModal();
          return;
        }
      }
    }
    if (typeof BOUNTY_BOARD_POS !== 'undefined' && goalTx === BOUNTY_BOARD_POS.tx && goalTy === BOUNTY_BOARD_POS.ty) {
      const distBoard = Math.hypot(player.x - (BOUNTY_BOARD_POS.tx + 0.5) * TILE_SIZE, player.y - (BOUNTY_BOARD_POS.ty + 0.5) * TILE_SIZE);
      if (distBoard < TILE_SIZE * 2.3) {
        if (typeof openBountyModal === 'function') openBountyModal();
        return;
      }
    }

    if (goalTx === 7 && goalTy === 2 && Math.hypot(player.x - 7.5 * TILE_SIZE, player.y - 2.5 * TILE_SIZE) < TILE_SIZE * 2) {
      triggerHealingFountain();
      return;
    }

    if (goalTx === 19 && goalTy === 9 && state.secretOrchardUnlocked && Math.hypot(player.x - 19.5 * TILE_SIZE, player.y - 9.5 * TILE_SIZE) < TILE_SIZE * 1.8 && player.orchardCooldown <= 0) {
      triggerOrchardHarvest();
      return;
    }

    const clickedMiracle = MIRACLE_TREES.find(t => t.tx === goalTx && t.ty === goalTy);
    if (clickedMiracle && state.secretOrchardUnlocked && Math.hypot(player.x - (clickedMiracle.tx + 0.5) * TILE_SIZE, player.y - (clickedMiracle.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.65) {
      triggerMiracleTreeHarvest(clickedMiracle.key);
      return;
    }

    if ((goalTx === BOBBI_POS.tx || goalTx === BOBBI_POS.tx + 1) && goalTy === BOBBI_POS.ty && state.secretOrchardUnlocked) {
      const distBobbi = Math.hypot(player.x - (BOBBI_POS.tx + 0.5) * TILE_SIZE, player.y - (BOBBI_POS.ty + 0.5) * TILE_SIZE);
      if (distBobbi < TILE_SIZE * 2.1) {
        openBossDialog('bobbi');
        return;
      }
    }

    const inRanchArea = goalTx >= RANCH_BOUNDS.minTx && goalTx <= RANCH_BOUNDS.maxTx && goalTy >= RANCH_BOUNDS.minTy && goalTy <= RANCH_BOUNDS.maxTy;
    if (inRanchArea) {
      const distGate = Math.hypot(player.x - (RANCH_GATE_POS.tx + 0.5) * TILE_SIZE, player.y - (RANCH_GATE_POS.ty + 0.5) * TILE_SIZE);
      if (distGate < TILE_SIZE * 1.9) {
        openRanchModal();
        return;
      }
    }

    const inDojoArea = goalTx >= DOJO_BOUNDS.minTx && goalTx <= DOJO_BOUNDS.maxTx && goalTy >= DOJO_BOUNDS.minTy && goalTy <= DOJO_BOUNDS.maxTy + 1;
    if (inDojoArea) {
      const distDoor = Math.hypot(player.x - (DOJO_DOOR_POS.tx + 0.5) * TILE_SIZE, player.y - (DOJO_DOOR_POS.ty + 0.5) * TILE_SIZE);
      if (distDoor < TILE_SIZE * 2.0) {
        openDojoModal();
        return;
      }
    }
  } else if (state.currentMap === 'lava_spa') {
    if (goalTx === SPA_HEAL_POS.tx && goalTy === SPA_HEAL_POS.ty && Math.hypot(player.x - (SPA_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (SPA_HEAL_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.2) {
      triggerSpaHealingPool();
      return;
    }
    if ((goalTx === AMEI_POS.tx || goalTx === AMEI_POS.tx + 1) && goalTy === AMEI_POS.ty) {
      const distAmei = Math.hypot(player.x - (AMEI_POS.tx + 0.5) * TILE_SIZE, player.y - (AMEI_POS.ty + 0.5) * TILE_SIZE);
      if (distAmei < TILE_SIZE * 2.1) {
        openBossDialog('amei');
        return;
      }
    }
  } else if (state.currentMap === 'acorn_woods') {
    if (goalTx === FOREST_HEAL_POS.tx && goalTy === FOREST_HEAL_POS.ty && Math.hypot(player.x - (FOREST_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (FOREST_HEAL_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.2) {
      triggerForestHealingSpring();
      return;
    }
    if ((goalTx === LEO_POS.tx || goalTx === LEO_POS.tx + 1) && goalTy === LEO_POS.ty) {
      const distLeo = Math.hypot(player.x - (LEO_POS.tx + 0.5) * TILE_SIZE, player.y - (LEO_POS.ty + 0.5) * TILE_SIZE);
      if (distLeo < TILE_SIZE * 2.1) {
        openBossDialog('leo');
        return;
      }
    }
  } else if (state.currentMap === 'starlight_lake') {
    if (goalTx === LAKE_HEAL_POS.tx && goalTy === LAKE_HEAL_POS.ty && Math.hypot(player.x - (LAKE_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (LAKE_HEAL_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.2) {
      triggerLakeHealingSpring();
      return;
    }
    if ((goalTx === AHAI_POS.tx || goalTx === AHAI_POS.tx + 1) && goalTy === AHAI_POS.ty) {
      const distAhai = Math.hypot(player.x - (AHAI_POS.tx + 0.5) * TILE_SIZE, player.y - (AHAI_POS.ty + 0.5) * TILE_SIZE);
      if (distAhai < TILE_SIZE * 2.1) {
        openBossDialog('ahai');
        return;
      }
    }
  } else if (state.currentMap === 'crystal_cavern') {
    if (goalTx === CAVERN_HEAL_POS.tx && goalTy === CAVERN_HEAL_POS.ty && Math.hypot(player.x - (CAVERN_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (CAVERN_HEAL_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.2) {
      triggerCavernHealingSpring();
      return;
    }
    if ((goalTx === PROF_POS.tx || goalTx === PROF_POS.tx + 1) && goalTy === PROF_POS.ty) {
      const distProf = Math.hypot(player.x - (PROF_POS.tx + 0.5) * TILE_SIZE, player.y - (PROF_POS.ty + 0.5) * TILE_SIZE);
      if (distProf < TILE_SIZE * 2.1) {
        openBossDialog('prof');
        return;
      }
    }
  } else if (state.currentMap === 'aurora_snowfield') {
    if (goalTx === SNOW_HEAL_POS.tx && goalTy === SNOW_HEAL_POS.ty && Math.hypot(player.x - (SNOW_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (SNOW_HEAL_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.2) {
      triggerSnowHealingSpring();
      return;
    }
    if ((goalTx === SHERRY_POS.tx || goalTx === SHERRY_POS.tx + 1) && goalTy === SHERRY_POS.ty) {
      const distSherry = Math.hypot(player.x - (SHERRY_POS.tx + 0.5) * TILE_SIZE, player.y - (SHERRY_POS.ty + 0.5) * TILE_SIZE);
      if (distSherry < TILE_SIZE * 2.1) {
        openBossDialog('sherry');
        return;
      }
    }
  } else if (state.currentMap === 'champion_hall') {
    if ((goalTx === CHAMPION_THRONE_POS.tx || goalTx === CHAMPION_THRONE_POS.tx + 1) && goalTy === CHAMPION_THRONE_POS.ty) {
      const distChamp = Math.hypot(player.x - (CHAMPION_THRONE_POS.tx + 0.5) * TILE_SIZE, player.y - (CHAMPION_THRONE_POS.ty + 0.5) * TILE_SIZE);
      if (distChamp < TILE_SIZE * 2.2) {
        openBossDialog('champion');
        return;
      }
    }
  }

  const path = findPath(curTx, curTy, goalTx, goalTy);
  if (path.length > 0) {
    player.path = path;
    const last = path[path.length - 1];
    player.targetPin = { x: last.tx * TILE_SIZE + TILE_SIZE / 2, y: last.ty * TILE_SIZE + TILE_SIZE / 2, life: 1.0 };
    SoundFX.tap();
  }
});

function triggerHealingFountain() {
  state.party.forEach(p => { p.hp = p.maxHp; p.status = null; });
  if (state.bag.truffles < 6) state.bag.truffles = 6;
  if (state.bag.apples < 3) state.bag.apples = 3;
  SoundFX.heal();
  if (typeof trackBountyProgress === 'function') trackBountyProgress('heal_spring', 1);
  updateExploreHud();
  saveGameState(true);
  showToast('✨ 治癒泉水讓全隊元氣滿滿，松露與蘋果也補齊了！');
}

function triggerSpaHealingPool() {
  state.party.forEach(p => { p.hp = p.maxHp; p.status = null; });
  if (state.bag.truffles < 6) state.bag.truffles = 6;
  if (state.bag.apples < 3) state.bag.apples = 3;
  SoundFX.heal();
  if (typeof trackBountyProgress === 'function') trackBountyProgress('heal_spring', 1);
  updateExploreHud();
  saveGameState(true);
  showToast('♨️ 浸泡奇蹟溫泉，全隊夥伴體力與異常狀態完全回復！');
}

function triggerForestHealingSpring() {
  state.party.forEach(p => { p.hp = p.maxHp; p.status = null; });
  if (state.bag.truffles < 6) state.bag.truffles = 6;
  if (state.bag.apples < 3) state.bag.apples = 3;
  SoundFX.heal();
  if (typeof trackBountyProgress === 'function') trackBountyProgress('heal_spring', 1);
  updateExploreHud();
  saveGameState(true);
  showToast('🌿 飲用清澈的林間湧泉，全隊夥伴元氣百倍、狀態全滿！');
}

function triggerLakeHealingSpring() {
  state.party.forEach(p => { p.hp = p.maxHp; p.status = null; });
  if (state.bag.truffles < 6) state.bag.truffles = 6;
  if (state.bag.apples < 3) state.bag.apples = 3;
  SoundFX.heal();
  if (typeof trackBountyProgress === 'function') trackBountyProgress('heal_spring', 1);
  updateExploreHud();
  saveGameState(true);
  showToast('🌙 汲取星光許願泉的能量，全隊體力與道具完全補充！');
}

function triggerCavernHealingSpring() {
  state.party.forEach(p => { p.hp = p.maxHp; p.status = null; });
  if (state.bag.truffles < 6) state.bag.truffles = 6;
  if (state.bag.apples < 3) state.bag.apples = 3;
  SoundFX.heal();
  if (typeof trackBountyProgress === 'function') trackBountyProgress('heal_spring', 1);
  updateExploreHud();
  saveGameState(true);
  showToast('💎 沐浴在地底靈泉光芒中，全隊夥伴恢復至最佳狀態！');
}

function triggerSnowHealingSpring() {
  state.party.forEach(p => { p.hp = p.maxHp; p.status = null; });
  if (state.bag.truffles < 6) state.bag.truffles = 6;
  if (state.bag.apples < 3) state.bag.apples = 3;
  SoundFX.heal();
  if (typeof trackBountyProgress === 'function') trackBountyProgress('heal_spring', 1);
  updateExploreHud();
  saveGameState(true);
  showToast('❄️ 極光冰晶湧泉洗去寒意，全隊體力與補給完全回復！');
}

function triggerOrchardHarvest() {
  state.bag.apples += 2;
  state.bag.truffles += 1;
  const gotBerry = 1 + (Math.random() < 0.6 ? 1 : 0);
  const gotWildTruffle = Math.random() < 0.7 ? 1 : 0;
  state.bag.sweetBerries += gotBerry;
  state.bag.wildTruffles += gotWildTruffle;
  player.orchardCooldown = 45;
  SoundFX.heal();
  updateExploreHud();
  saveGameState(true);
  const extra = (gotWildTruffle ? ` 🌰×${gotWildTruffle}` : '') + ` 🫐×${gotBerry}`;
  showToast(`🍎 在秘密果園採收了 蘋果×2 松露×1${extra}！`);
}

function triggerMiracleTreeHarvest(treeKey) {
  const rem = miracleTreeCooldowns[treeKey] || 0;
  if (rem > 0) {
    if (miracleMsgCooldown <= 0) {
      miracleMsgCooldown = 2.5;
      showToast(`🌟 這棵奇蹟果樹正在蓄能中（還需 ${Math.ceil(rem)} 秒）`);
    }
    return;
  }
  state.bag.miracleFruits += 1;
  const dropTruffle = 1 + (Math.random() < 0.45 ? 1 : 0);
  const dropBerry = 1 + (Math.random() < 0.55 ? 1 : 0);
  state.bag.wildTruffles += dropTruffle;
  state.bag.sweetBerries += dropBerry;
  miracleTreeCooldowns[treeKey] = 90;
  miracleMsgCooldown = 2.5;
  SoundFX.evolve();
  triggerHaptic([25, 30, 45]);
  updateExploreHud();
  saveGameState(true);
  showToast(`🌟 採集到【奇蹟果實】＋ 🌰野生松露×${dropTruffle} 🫐香甜漿果×${dropBerry}！`);
}


function updateOverworldLogic(dt) {
  let kdx = 0, kdy = 0;
  if (keysDown.has('arrowleft') || keysDown.has('a')) kdx -= 1;
  if (keysDown.has('arrowright') || keysDown.has('d')) kdx += 1;
  if (keysDown.has('arrowup') || keysDown.has('w')) kdy -= 1;
  if (keysDown.has('arrowdown') || keysDown.has('s')) kdy += 1;

  const prevTx = Math.floor(player.x / TILE_SIZE);
  const prevTy = Math.floor(player.y / TILE_SIZE);
  const speed = 155;
  const wasMoving = player.isMoving;
  player.isMoving = false;

  const dialogOpen = anyExploreModalOpen();

  if (!dialogOpen && !(typeof deskMode !== 'undefined' && deskMode) && (kdx !== 0 || kdy !== 0)) {
    pendingQuestId = null;
    player.path = [];
    player.targetPin = null;
    const len = Math.hypot(kdx, kdy);
    const nx = player.x + (kdx / len) * speed * dt;
    const ny = player.y + (kdy / len) * speed * dt;
    if (kdx !== 0) player.facing = kdx > 0 ? 1 : -1;

    if (isWalkable(Math.floor(nx / TILE_SIZE), Math.floor(player.y / TILE_SIZE))) {
      player.x = nx;
      player.isMoving = true;
    }
    if (isWalkable(Math.floor(player.x / TILE_SIZE), Math.floor(ny / TILE_SIZE))) {
      player.y = ny;
      player.isMoving = true;
    }
  } else if (!dialogOpen && player.path.length > 0) {
    const nextNode = player.path[0];
    const tx = nextNode.tx * TILE_SIZE + TILE_SIZE / 2;
    const ty = nextNode.ty * TILE_SIZE + TILE_SIZE / 2;
    const dx = tx - player.x;
    const dy = ty - player.y;
    const dist = Math.hypot(dx, dy);

    if (Math.abs(dx) > 2) player.facing = dx > 0 ? 1 : -1;

    if (dist <= speed * dt + 2) {
      player.x = tx;
      player.y = ty;
      player.path.shift();
    } else {
      player.x += (dx / dist) * speed * dt;
      player.y += (dy / dist) * speed * dt;
    }
    player.isMoving = true;
  }

  if (player.isMoving) {
    const last = player.trail[0];
    if (!last || Math.hypot(player.x - last.x, player.y - last.y) >= 3) {
      player.trail.unshift({ x: player.x, y: player.y, facing: player.facing });
      if (player.trail.length > 18) player.trail.pop();
    }
  } else if (wasMoving && state.mode === 'EXPLORE') {
    saveGameState(false);
  }

  if (player.buddyJumpTimer > 0) player.buddyJumpTimer = Math.max(0, player.buddyJumpTimer - dt);
  for (let i = player.buddyHearts.length - 1; i >= 0; i--) {
    const h = player.buddyHearts[i];
    h.life -= dt;
    h.yOff += h.vy * dt;
    if (h.life <= 0) player.buddyHearts.splice(i, 1);
  }

  const curTxNow = Math.floor(player.x / TILE_SIZE);
  const curTyNow = Math.floor(player.y / TILE_SIZE);
  if (player.warpCooldown > 0) player.warpCooldown -= dt;
  if (player.orchardStepLock > 0) player.orchardStepLock -= dt;
  if (player.fountainCooldown > 0) player.fountainCooldown -= dt;
  if (player.orchardCooldown > 0) player.orchardCooldown -= dt;
  if (miracleMsgCooldown > 0) miracleMsgCooldown -= dt;
  if (player.bossPromptCooldown > 0) player.bossPromptCooldown -= dt;
  if (player.ranchPromptCooldown > 0) player.ranchPromptCooldown -= dt;
  if (player.dojoPromptCooldown > 0) player.dojoPromptCooldown -= dt;
  if (player.raccoonPromptCooldown > 0) player.raccoonPromptCooldown -= dt;
  if (player.arenaPromptCooldown > 0) player.arenaPromptCooldown -= dt;
  if (player.customGymPromptCooldown > 0) player.customGymPromptCooldown -= dt;

  // 步數累計：夥伴 40 步驚喜彩蛋 ＋ 每 25 步補充 1 次牧場挖寶機會 ＋ 每 80 步旅行浣熊商人隨機現身 ＋ 成就統計
  if (state.mode === 'EXPLORE' && !dialogOpen && (curTxNow !== prevTx || curTyNow !== prevTy)) {
    state.stats.steps = (state.stats.steps || 0) + 1;
    const hitStepMilestone = typeof ACHIEVEMENTS_DB !== 'undefined' && ACHIEVEMENTS_DB.some(a => a.metric === 'steps' && a.target === state.stats.steps);
    if ((state.stats.steps % 10 === 0 || hitStepMilestone) && typeof checkAchievements === 'function') {
      checkAchievements();
    }
    if (state.stats.steps - (state.lastRaccoonStep || 0) >= 80 && typeof RACCOON_SPAWN_POINTS !== 'undefined' && RACCOON_SPAWN_POINTS[state.currentMap]) {
      const candidates = RACCOON_SPAWN_POINTS[state.currentMap].filter(pt => pt.tx !== curTxNow || pt.ty !== curTyNow);
      const pickPt = candidates[Math.floor(Math.random() * candidates.length)] || RACCOON_SPAWN_POINTS[state.currentMap][0];
      if (pickPt) {
        state.raccoonMerchant = { mapId: state.currentMap, tx: pickPt.tx, ty: pickPt.ty, spawnTime: Date.now() };
        state.lastRaccoonStep = state.stats.steps;
        saveGameState(true);
        SoundFX.combo();
        showToast('🦝 神秘旅行浣熊商人帶著搞怪稀有商品出現在地圖角落了！');
      }
    }
    if (!player.buddyGiftReady) {
      player.buddySteps += 1;
      if (player.buddySteps >= 40) {
        player.buddyGiftReady = true;
        const lead = getLeadPiggy();
        if (lead) {
          SoundFX.oink();
          showToast(`❗ ${lead.name} 似乎發現了散步禮物！點擊小豬看看吧！`);
        }
      }
    }
    if (state.digAttempts < 5) {
      state.digStepsProgress += 1;
      if (state.digStepsProgress >= 25) {
        state.digStepsProgress = 0;
        state.digAttempts += 1;
        updateExploreHud();
        showToast(`⛏️ 冒險步數累積滿 25 步！獲得 1 次牧場挖寶機會（現有 ${state.digAttempts} 次）`);
      }
    }
  }

  // v5.0 遠端點擊村民 NPC 走到身旁時自動開啟支線故事
  if (state.mode === 'EXPLORE' && !dialogOpen && pendingQuestId && typeof VILLAGER_QUESTS_DB !== 'undefined') {
    const qNpc = VILLAGER_QUESTS_DB[pendingQuestId];
    if (qNpc && qNpc.mapId === state.currentMap) {
      const distQ = Math.hypot(player.x - (qNpc.tx + 0.5) * TILE_SIZE, player.y - (qNpc.ty + 0.5) * TILE_SIZE);
      if (distQ < TILE_SIZE * 1.85) {
        const targetId = pendingQuestId;
        pendingQuestId = null;
        player.path = [];
        player.targetPin = null;
        if (typeof openQuestModal === 'function') openQuestModal(targetId);
        return true;
      }
    } else {
      pendingQuestId = null;
    }
  }

  // v4.0 神秘旅行浣熊商人靠近自動互動
  if (state.mode === 'EXPLORE' && !dialogOpen && state.raccoonMerchant && state.raccoonMerchant.mapId === state.currentMap && player.raccoonPromptCooldown <= 0) {
    const rm = state.raccoonMerchant;
    if (Math.hypot(player.x - (rm.tx + 0.5) * TILE_SIZE, player.y - (rm.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.4 && typeof openRaccoonModal === 'function') {
      openRaccoonModal();
      return true;
    }
  }

  // 四大季節傳說神獸祭壇靠近觸發
  if (state.mode === 'EXPLORE' && !dialogOpen && getEarnedBadgeCount() >= 7 && player.bossPromptCooldown <= 0) {
    const nearAltar = LEGENDARY_ALTARS.find(a =>
      a.map === state.currentMap &&
      !state.caughtAltars.includes(a.key) &&
      Math.hypot(player.x - (a.tx + 0.5) * TILE_SIZE, player.y - (a.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.35
    );
    if (nearAltar) {
      openAltarDialog(nearAltar);
      return true;
    }
  }

  if (state.currentMap === 'village') {
    if (state.mode === 'EXPLORE' && !dialogOpen && typeof ARENA_NPC_POS !== 'undefined' && player.arenaPromptCooldown <= 0) {
      if (Math.hypot(player.x - (ARENA_NPC_POS.tx + 0.5) * TILE_SIZE, player.y - (ARENA_NPC_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.45 && typeof openArenaModal === 'function') {
        openArenaModal();
        return true;
      }
    }
    if (!state.secretOrchardUnlocked) {
      if (Math.hypot(player.x - 13.5 * TILE_SIZE, player.y - 7.5 * TILE_SIZE) < TILE_SIZE * 1.45) {
        state.secretOrchardUnlocked = true;
        applySecretOrchardPassage(true);
        secretPassageFx = { timer: 1.8, maxTimer: 1.8 };
        SoundFX.combo();
        triggerHaptic([30, 25, 50]);
        saveGameState(true);
        showToast('🌳 走過奇異果樹時樹叢分開了！通往「秘密果園」的新通路開啟！');
      }
    }

    if (Math.hypot(player.x - 7.5 * TILE_SIZE, player.y - 2.5 * TILE_SIZE) < TILE_SIZE * 1.45 && player.fountainCooldown <= 0) {
      const needHeal = state.party.some(p => p.hp < p.maxHp || p.status) || state.bag.truffles < 6 || state.bag.apples < 3;
      if (needHeal) {
        triggerHealingFountain();
        player.fountainCooldown = 4.0;
      }
    }

    if (state.secretOrchardUnlocked && Math.hypot(player.x - 19.5 * TILE_SIZE, player.y - 9.5 * TILE_SIZE) < TILE_SIZE * 1.1 && player.orchardCooldown <= 0) {
      triggerOrchardHarvest();
    }

    for (const mt of MIRACLE_TREES) {
      if (miracleTreeCooldowns[mt.key] > 0) {
        miracleTreeCooldowns[mt.key] = Math.max(0, miracleTreeCooldowns[mt.key] - dt);
      }
      if (state.secretOrchardUnlocked && Math.hypot(player.x - (mt.tx + 0.5) * TILE_SIZE, player.y - (mt.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.32) {
        if (miracleTreeCooldowns[mt.key] <= 0) triggerMiracleTreeHarvest(mt.key);
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && (curTxNow !== prevTx || curTyNow !== prevTy)) {
      const curTile = VILLAGE_MAP[curTyNow]?.[curTxNow];
      const nearBobbi = Math.hypot(player.x - (BOBBI_POS.tx + 0.5) * TILE_SIZE, player.y - (BOBBI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.1;
      if (state.secretOrchardUnlocked && curTxNow >= 15 && (curTile === 9 || curTile === 5) && !nearBobbi && player.orchardStepLock <= 0) {
        player.orchardStepCount += 1;
        if (player.orchardStepCount >= 10 && Math.random() < 0.30) {
          player.orchardStepCount = 0;
          player.orchardStepLock = 4.5;
          const rolled = rollOrchardSpeciesAndLevel();
          startBattle({ speciesId: rolled.speciesId, level: rolled.level, isShiny: rolled.isShiny, active: true });
          return true;
        }
      } else if (isNightMode() && curTxNow < 14 && (curTile === 0 || curTile === 5) && player.orchardStepLock <= 0) {
        player.villageNightStepCount += 1;
        if (player.villageNightStepCount >= 12 && Math.random() < 0.25) {
          player.villageNightStepCount = 0;
          player.orchardStepLock = 5.0;
          const rolled = rollVillageNightEncounter();
          startBattle({ speciesId: rolled.speciesId, level: rolled.level, isShiny: rolled.isShiny, active: true });
          return true;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.ranchPromptCooldown <= 0 && curTxNow === RANCH_GATE_POS.tx && curTyNow === RANCH_GATE_POS.ty) {
      openRanchModal();
      return true;
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.dojoPromptCooldown <= 0 && curTxNow === DOJO_DOOR_POS.tx && curTyNow === DOJO_DOOR_POS.ty) {
      openDojoModal();
      return true;
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && typeof CUSTOM_GYM_DOOR_POS !== 'undefined' && player.customGymPromptCooldown <= 0 && curTxNow === CUSTOM_GYM_DOOR_POS.tx && curTyNow === CUSTOM_GYM_DOOR_POS.ty) {
      if (typeof openCustomGymModal === 'function') openCustomGymModal();
      return true;
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && state.secretOrchardUnlocked && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (BOBBI_POS.tx + 0.5) * TILE_SIZE, player.y - (BOBBI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('bobbi');
        return true;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0) {
      if (curTxNow === VILLAGE_SPA_EXIT.tx && curTyNow === VILLAGE_SPA_EXIT.ty) { switchMap('lava_spa'); return true; }
      if (curTxNow === VILLAGE_FOREST_EXIT.tx && curTyNow === VILLAGE_FOREST_EXIT.ty) { switchMap('acorn_woods'); return true; }
      if (curTxNow === VILLAGE_LAKE_EXIT.tx && curTyNow === VILLAGE_LAKE_EXIT.ty) { switchMap('starlight_lake'); return true; }
      if (curTxNow === VILLAGE_CHAMPION_EXIT.tx && curTyNow === VILLAGE_CHAMPION_EXIT.ty) { switchMap('champion_hall'); return true; }
    }
  } else if (state.currentMap === 'lava_spa') {
    const distPool = Math.hypot(player.x - (SPA_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (SPA_HEAL_POS.ty + 0.5) * TILE_SIZE);
    if (distPool < TILE_SIZE * 1.7 && player.fountainCooldown <= 0) {
      const needHeal = state.party.some(p => p.hp < p.maxHp || p.status) || state.bag.truffles < 6 || state.bag.apples < 3;
      if (needHeal) {
        triggerSpaHealingPool();
        player.fountainCooldown = 4.0;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && (curTxNow !== prevTx || curTyNow !== prevTy)) {
      const curTile = LAVA_SPA_MAP[curTyNow]?.[curTxNow];
      const nearAmei = Math.hypot(player.x - (AMEI_POS.tx + 0.5) * TILE_SIZE, player.y - (AMEI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.1;
      if (curTile === 18 && !nearAmei && player.orchardStepLock <= 0) {
        player.spaStepCount += 1;
        if (player.spaStepCount >= 9 && Math.random() < 0.24) {
          player.spaStepCount = 0;
          player.orchardStepLock = 4.5;
          const rolled = rollLavaSpaEncounter();
          startBattle({ speciesId: rolled.speciesId, level: rolled.level, isShiny: rolled.isShiny, active: true });
          return true;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (AMEI_POS.tx + 0.5) * TILE_SIZE, player.y - (AMEI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('amei');
        return true;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0) {
      if (curTxNow === SPA_VILLAGE_EXIT.tx && curTyNow === SPA_VILLAGE_EXIT.ty) { switchMap('village'); return true; }
      if (curTxNow === SPA_CAVERN_EXIT.tx && curTyNow === SPA_CAVERN_EXIT.ty) { switchMap('crystal_cavern'); return true; }
    }
  } else if (state.currentMap === 'acorn_woods') {
    const distSpring = Math.hypot(player.x - (FOREST_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (FOREST_HEAL_POS.ty + 0.5) * TILE_SIZE);
    if (distSpring < TILE_SIZE * 1.65 && player.fountainCooldown <= 0) {
      const needHeal = state.party.some(p => p.hp < p.maxHp || p.status) || state.bag.truffles < 6 || state.bag.apples < 3;
      if (needHeal) {
        triggerForestHealingSpring();
        player.fountainCooldown = 4.0;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && (curTxNow !== prevTx || curTyNow !== prevTy)) {
      const curTile = ACORN_WOODS_MAP[curTyNow]?.[curTxNow];
      const nearLeo = Math.hypot(player.x - (LEO_POS.tx + 0.5) * TILE_SIZE, player.y - (LEO_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.1;
      if ((curTile === 25 || curTile === 26) && !nearLeo && player.orchardStepLock <= 0) {
        player.forestStepCount += 1;
        if (player.forestStepCount >= 9 && Math.random() < 0.24) {
          player.forestStepCount = 0;
          player.orchardStepLock = 4.5;
          const rolled = rollAcornWoodsEncounter();
          startBattle({ speciesId: rolled.speciesId, level: rolled.level, isShiny: rolled.isShiny, active: true });
          return true;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (LEO_POS.tx + 0.5) * TILE_SIZE, player.y - (LEO_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('leo');
        return true;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0 && curTxNow === FOREST_VILLAGE_EXIT.tx && curTyNow === FOREST_VILLAGE_EXIT.ty) {
      switchMap('village');
      return true;
    }
  } else if (state.currentMap === 'starlight_lake') {
    const distSpring = Math.hypot(player.x - (LAKE_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (LAKE_HEAL_POS.ty + 0.5) * TILE_SIZE);
    if (distSpring < TILE_SIZE * 1.65 && player.fountainCooldown <= 0) {
      const needHeal = state.party.some(p => p.hp < p.maxHp || p.status) || state.bag.truffles < 6 || state.bag.apples < 3;
      if (needHeal) {
        triggerLakeHealingSpring();
        player.fountainCooldown = 4.0;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && (curTxNow !== prevTx || curTyNow !== prevTy)) {
      const curTile = STARLIGHT_LAKE_MAP[curTyNow]?.[curTxNow];
      const nearAhai = Math.hypot(player.x - (AHAI_POS.tx + 0.5) * TILE_SIZE, player.y - (AHAI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.1;
      if ((curTile === 32 || curTile === 33) && !nearAhai && player.orchardStepLock <= 0) {
        player.lakeStepCount += 1;
        if (player.lakeStepCount >= 9 && Math.random() < 0.25) {
          player.lakeStepCount = 0;
          player.orchardStepLock = 4.5;
          const rolled = rollStarlightLakeEncounter();
          startBattle({ speciesId: rolled.speciesId, level: rolled.level, isShiny: rolled.isShiny, active: true });
          return true;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (AHAI_POS.tx + 0.5) * TILE_SIZE, player.y - (AHAI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('ahai');
        return true;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0) {
      if (curTxNow === LAKE_VILLAGE_EXIT.tx && curTyNow === LAKE_VILLAGE_EXIT.ty) { switchMap('village'); return true; }
      if (curTxNow === LAKE_SNOW_EXIT.tx && curTyNow === LAKE_SNOW_EXIT.ty) { switchMap('aurora_snowfield'); return true; }
    }
  } else if (state.currentMap === 'crystal_cavern') {
    const distSpring = Math.hypot(player.x - (CAVERN_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (CAVERN_HEAL_POS.ty + 0.5) * TILE_SIZE);
    if (distSpring < TILE_SIZE * 1.65 && player.fountainCooldown <= 0) {
      const needHeal = state.party.some(p => p.hp < p.maxHp || p.status) || state.bag.truffles < 6 || state.bag.apples < 3;
      if (needHeal) {
        triggerCavernHealingSpring();
        player.fountainCooldown = 4.0;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && (curTxNow !== prevTx || curTyNow !== prevTy)) {
      const curTile = CRYSTAL_CAVERN_MAP[curTyNow]?.[curTxNow];
      const nearProf = Math.hypot(player.x - (PROF_POS.tx + 0.5) * TILE_SIZE, player.y - (PROF_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.1;
      if ((curTile === 37 || curTile === 38) && !nearProf && player.orchardStepLock <= 0) {
        player.cavernStepCount += 1;
        if (player.cavernStepCount >= 9 && Math.random() < 0.25) {
          player.cavernStepCount = 0;
          player.orchardStepLock = 4.5;
          const rolled = rollCrystalCavernEncounter();
          startBattle({ speciesId: rolled.speciesId, level: rolled.level, isShiny: rolled.isShiny, active: true });
          return true;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (PROF_POS.tx + 0.5) * TILE_SIZE, player.y - (PROF_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('prof');
        return true;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0 && curTxNow === CAVERN_SPA_EXIT.tx && curTyNow === CAVERN_SPA_EXIT.ty) {
      switchMap('lava_spa');
      return true;
    }
  } else if (state.currentMap === 'aurora_snowfield') {
    const distSpring = Math.hypot(player.x - (SNOW_HEAL_POS.tx + 0.5) * TILE_SIZE, player.y - (SNOW_HEAL_POS.ty + 0.5) * TILE_SIZE);
    if (distSpring < TILE_SIZE * 1.65 && player.fountainCooldown <= 0) {
      const needHeal = state.party.some(p => p.hp < p.maxHp || p.status) || state.bag.truffles < 6 || state.bag.apples < 3;
      if (needHeal) {
        triggerSnowHealingSpring();
        player.fountainCooldown = 4.0;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && (curTxNow !== prevTx || curTyNow !== prevTy)) {
      const curTile = AURORA_SNOWFIELD_MAP[curTyNow]?.[curTxNow];
      const nearSherry = Math.hypot(player.x - (SHERRY_POS.tx + 0.5) * TILE_SIZE, player.y - (SHERRY_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 2.1;
      if ((curTile === 43 || curTile === 44) && !nearSherry && player.orchardStepLock <= 0) {
        player.snowStepCount += 1;
        if (player.snowStepCount >= 9 && Math.random() < 0.25) {
          player.snowStepCount = 0;
          player.orchardStepLock = 4.5;
          const rolled = rollAuroraSnowfieldEncounter();
          startBattle({ speciesId: rolled.speciesId, level: rolled.level, isShiny: rolled.isShiny, active: true });
          return true;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (SHERRY_POS.tx + 0.5) * TILE_SIZE, player.y - (SHERRY_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('sherry');
        return true;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0 && curTxNow === SNOW_LAKE_EXIT.tx && curTyNow === SNOW_LAKE_EXIT.ty) {
      switchMap('starlight_lake');
      return true;
    }
  } else if (state.currentMap === 'champion_hall') {
    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (CHAMPION_THRONE_POS.tx + 0.5) * TILE_SIZE, player.y - (CHAMPION_THRONE_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.65) {
        openBossDialog('champion');
        return true;
      }
    }
    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0 && curTxNow === CHAMPION_VILLAGE_EXIT.tx && curTyNow === CHAMPION_VILLAGE_EXIT.ty) {
      switchMap('village');
      return true;
    }
  }

  // 更新當前地圖野生明雷夥伴巡邏
  const activeWilds = getActiveWildPiggies();
  for (const wp of activeWilds) {
    if (!wp.active) {
      if (wp.nightOnly && !isNightMode()) continue;
      wp.respawnTimer -= dt;
      if (wp.respawnTimer <= 0) {
        wp.active = true;
        wp.x = wp.homeTx * TILE_SIZE + TILE_SIZE / 2;
        wp.y = wp.homeTy * TILE_SIZE + TILE_SIZE / 2;
        wp.targetX = wp.x;
        wp.targetY = wp.y;
        if (wp.snowZone) {
          const rolled = rollAuroraSnowfieldEncounter();
          wp.speciesId = wp.nightOnly ? 'starcat' : rolled.speciesId;
          wp.level = rolled.level;
          wp.isShiny = rolled.isShiny;
        } else if (wp.cavernZone) {
          const rolled = rollCrystalCavernEncounter();
          wp.speciesId = wp.nightOnly ? 'starcat' : rolled.speciesId;
          wp.level = rolled.level;
          wp.isShiny = rolled.isShiny;
        } else if (wp.lakeZone) {
          const rolled = rollStarlightLakeEncounter();
          wp.speciesId = wp.nightOnly ? 'starowl' : rolled.speciesId;
          wp.level = rolled.level;
          wp.isShiny = rolled.isShiny;
        } else if (wp.forestZone) {
          const rolled = rollAcornWoodsEncounter();
          wp.speciesId = rolled.speciesId;
          wp.level = rolled.level;
          wp.isShiny = rolled.isShiny;
        } else if (wp.spaZone) {
          const rolled = rollLavaSpaEncounter();
          wp.speciesId = wp.nightOnly ? 'crystal' : rolled.speciesId;
          wp.level = rolled.level;
          wp.isShiny = rolled.isShiny;
        } else if (wp.orchardZone) {
          const rolled = rollOrchardSpeciesAndLevel();
          wp.speciesId = rolled.speciesId;
          wp.level = rolled.level;
          wp.isShiny = rolled.isShiny;
        } else if (wp.nightOnly) {
          const rolled = rollVillageNightEncounter();
          wp.speciesId = rolled.speciesId;
          wp.level = rolled.level;
          wp.isShiny = rolled.isShiny;
        } else {
          wp.level = applyHardModeLevel(Math.max(2, Math.min(6, (getLeadPiggy()?.level || 3) + Math.floor(Math.random() * 2))), false);
          wp.isShiny = rollShinyInWild();
        }
      }
      continue;
    }

    if (wp.specialAction) {
      wp.specialActionTimer -= dt;
      if (wp.specialActionTimer <= 0) {
        wp.specialAction = null;
        wp.specialActionCooldown = 6 + Math.random() * 5;
      }
    } else {
      wp.specialActionCooldown = (wp.specialActionCooldown ?? 4) - dt;
      const dxT = wp.targetX - wp.x;
      const dyT = wp.targetY - wp.y;
      const dT = Math.hypot(dxT, dyT);
      if (dT > 2) {
        const wSpeed = 38;
        wp.x += (dxT / dT) * wSpeed * dt;
        wp.y += (dyT / dT) * wSpeed * dt;
        if (Math.abs(dxT) > 1) wp.facing = dxT > 0 ? 1 : -1;
      } else if (wp.specialActionCooldown <= 0 && typeof WILD_SPECIAL_ACTION_KEYS !== 'undefined') {
        wp.specialAction = WILD_SPECIAL_ACTION_KEYS[Math.floor(Math.random() * WILD_SPECIAL_ACTION_KEYS.length)];
        wp.specialActionTimer = 2.6 + Math.random() * 1.4;
      } else {
        wp.waitTimer -= dt;
        if (wp.waitTimer <= 0) {
          const ox = wp.homeTx + Math.floor(Math.random() * 3) - 1;
          const oy = wp.homeTy + Math.floor(Math.random() * 3) - 1;
          if (isWalkable(ox, oy)) {
            wp.targetX = ox * TILE_SIZE + TILE_SIZE / 2;
            wp.targetY = oy * TILE_SIZE + TILE_SIZE / 2;
          }
          wp.waitTimer = 1.6 + Math.random() * 2.0;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && Math.hypot(player.x - wp.x, player.y - wp.y) < 30) {
      startBattle(wp);
      return true;
    }
  }

  return false;
}

function updateAndDrawOverworld(dt, time) {
  if (updateOverworldLogic(dt)) return;
  drawOverworldScene(dt, time);
}

/* =========================================================================
   9. UI 互動視窗（隊伍、豬豬牧場＋挖寶探險、攜帶道具、進化石、料理鍋、技能道場、圖鑑與困難模式）
   ========================================================================= */
function updateExploreHud() {
  const lead = getLeadPiggy();
  if (!lead) return;
  renderPiggyPortrait(document.getElementById('hud-lead-icon'), lead.speciesId, 36, lead.isShiny, lead.accessory, getPigRenderOpts(lead));
  document.getElementById('hud-lead-name').textContent = (lead.isShiny ? '✨' : '') + lead.name;

  const badgeEl = document.getElementById('hud-master-badge');
  const badges =
    (state.chapter1Badge ? '🏅' : '') +
    (state.chapter2Badge ? '♨️' : '') +
    (state.chapter3Badge ? '🌰' : '') +
    (state.chapter4Badge ? '🥋' : '') +
    (state.chapter5Badge ? '🌊' : '') +
    (state.chapter6Badge ? '💎' : '') +
    (state.chapter7Badge ? '❄️' : '') +
    (state.championTrophy ? '👑' : '');
  badgeEl.textContent = badges;
  badgeEl.classList.toggle('hidden', badges.length === 0);

  document.getElementById('hud-lead-lv').textContent = `Lv.${lead.level}`;
  const pct = Math.max(0, Math.round((lead.hp / lead.maxHp) * 100));
  const bar = document.getElementById('hud-lead-hp-bar');
  bar.style.width = pct + '%';
  bar.style.background = pct > 50 ? '#55B874' : pct > 25 ? '#F2B84B' : '#E56343';
  document.getElementById('hud-lead-hp-text').textContent = `HP ${lead.hp}/${lead.maxHp}`;
  document.getElementById('hud-party-count').textContent = state.party.length;

  const totalStones = EVO_STONE_ORDER.reduce((sum, id) => sum + (state.bag.evoStones?.[id] || 0), 0);
  const chips = [
    `🍙×${state.bag.truffles}`,
    `🍯×${state.bag.apples}`
  ];
  if (state.bag.wildTruffles > 0) chips.push(`🌰×${state.bag.wildTruffles}`);
  if (state.bag.sweetBerries > 0) chips.push(`🫐×${state.bag.sweetBerries}`);
  if (state.bag.miracleFruits > 0) chips.push(`🌟×${state.bag.miracleFruits}`);
  if (totalStones > 0) chips.push(`💎×${totalStones}`);
  if (state.digAttempts > 0) chips.push(`⛏️×${state.digAttempts}`);
  document.getElementById('explore-bag-summary').innerHTML = chips
    .map(c => `<span class="bag-chip">${c}</span>`)
    .join('');

  const hintEl = document.getElementById('explore-hint');
  if (hintEl) {
    const hints = {
      acorn_woods: '🌲 迷霧橡果森林 · 中央治癒湧泉<br>北方挑戰管理員里歐 · 東側回新手村',
      lava_spa: '🌋 熔岩溫泉鄉 · 中央治癒泉 · 北方挑戰阿梅<br>西側回新手村 · 南側進水晶地底洞窟',
      starlight_lake: '🌊 星光靜謐湖畔 · 西側淨水泉 · 棧橋挑戰阿海<br>北側回新手村 · 北東入口進極光雪原',
      crystal_cavern: '💎 水晶地底洞窟 · 帶發光夥伴/礦石擴大照明<br>左下角挑戰考古博士 · 北側回溫泉鄉',
      aurora_snowfield: '❄️ 極光冰晶雪原 · 中央極光湧泉<br>北方冰屋挑戰雪莉 · 南側回星光湖畔',
      champion_hall: '👑 Oinklings 冠軍神殿<br>沿紅毯北上王座挑戰四大天王與總冠軍',
      village: '點地圖移動 · 村北治癒泉/道場/神殿<br>村西牧場/森林 · 村東果園/溫泉 · 村南湖畔'
    };
    hintEl.innerHTML = hints[state.currentMap] || hints.village;
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast-banner');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

function buildStarterPicker() {
  const grid = document.getElementById('starter-grid');
  grid.innerHTML = '';
  STARTER_SPECIES.forEach(spId => {
    const sp = SPECIES_DB[spId];
    const spTrait = getSpeciesTrait(spId);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'starter-card';
    card.innerHTML = `
      <canvas width="72" height="72" style="width:72px;height:72px;"></canvas>
      <div style="font-size:15px;font-weight:800;">${sp.name}</div>
      <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:center;">
        ${formatElementBadgesHtml(sp)}
        <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
      </div>
      <div style="font-size:11px;color:var(--ink-muted);line-height:1.3;">${sp.habitat}</div>
    `;
    renderPiggyPortrait(card.querySelector('canvas'), spId, 72);

    card.addEventListener('click', () => {
      SoundFX.oink();
      setTimeout(() => SoundFX.catchWin(), 180);
      const starter = createPiggyInstance(spId, 3);
      state.party = [starter];
      state.activeIndex = 0;
      state.dexCaught.add(spId);
      state.dexSeen.add(spId);
      state.stats.catches = Math.max(1, (state.stats.catches || 0) + 1);
      state.mode = 'EXPLORE';

      document.getElementById('starter-modal').classList.add('hidden');
      updateExploreHud();
      saveGameState(true);
      if (typeof checkAchievements === 'function') checkAchievements();
      const tr = TRAITS_DB[starter.trait];
      showToast(`🐷 與【${tr.icon}${tr.name}】的 ${sp.name} 出發探索吧！`);
    });
    grid.appendChild(card);
  });
}

function renderAffectionHearts(aff = 0) {
  const n = Math.max(0, Math.min(5, Math.floor(aff || 0)));
  return '❤️'.repeat(n) + '🤍'.repeat(5 - n);
}

let forcedSwitchMode = false;
function openPartyModal(forceSwitch = false) {
  forcedSwitchMode = forceSwitch;
  const modal = document.getElementById('party-modal');
  const list = document.getElementById('party-list');
  document.getElementById('party-modal-count').textContent = state.party.length;
  document.getElementById('btn-close-party').style.visibility = forceSwitch ? 'hidden' : 'visible';
  document.getElementById('party-modal-footer').style.display = state.mode === 'BATTLE' ? 'none' : 'flex';
  document.getElementById('party-miracle-hint').textContent = `🌟 奇蹟果實 ×${state.bag.miracleFruits}`;
  document.getElementById('party-ranch-count').textContent = state.ranchPigs.length;
  list.innerHTML = '';

  const totalStones = EVO_STONE_ORDER.reduce((s, k) => s + (state.bag.evoStones?.[k] || 0), 0);

  state.party.forEach((pig, idx) => {
    const isLead = idx === state.activeIndex;
    const trait = TRAITS_DB[pig.trait] || TRAITS_DB.jolly;
    const spTrait = getSpeciesTrait(pig);
    const acc = pig.accessory ? ACCESSORIES_DB[pig.accessory] : null;
    const held = pig.heldItem ? HELD_ITEMS_DB[pig.heldItem] : null;
    const sp = SPECIES_DB[pig.speciesId];
    const row = document.createElement('div');
    row.className = 'party-row' + (isLead ? ' active' : '');

    row.innerHTML = `
      <canvas width="48" height="48" style="width:48px;height:48px;flex-shrink:0;"></canvas>
      <div class="party-info">
        <div class="party-name-line" style="flex-wrap:wrap;">
          <span>${pig.name}</span>
          ${pig.isShiny ? '<span class="shiny-pill">✨ 閃光</span>' : ''}
          ${formatElementBadgesHtml(pig)}
          <span class="species-trait-pill" title="${spTrait.desc}">${spTrait.icon} ${spTrait.traitName}</span>
          <span class="trait-pill" title="${trait.desc}">${trait.icon} ${trait.name}</span>
          ${acc ? `<span class="accessory-pill">${acc.icon} ${acc.name}</span>` : ''}
          ${held ? `<span class="held-item-pill" title="${held.desc}">${held.icon} ${held.name}</span>` : ''}
          <span class="tabular-nums" style="font-size:12px;color:var(--ink-muted);">Lv.${pig.level}</span>
          <span class="affection-hearts-inline" title="親密度 ${pig.affection || 0}/5">${renderAffectionHearts(pig.affection || 0)}</span>
        </div>
        <div class="hud-hp-track" style="width:100%;max-width:140px;margin-bottom:3px;">
          <div class="hud-hp-fill" style="width:${Math.round((pig.hp/pig.maxHp)*100)}%;"></div>
        </div>
        <div class="tabular-nums" style="font-size:11px;color:var(--ink-muted);font-weight:700;">
          HP ${pig.hp}/${pig.maxHp} · 攻${pig.atk} 防${pig.def} 速${pig.spd} · EXP ${pig.xp}/${pig.xpNext}${isLead ? ' · 出戰中' : ''}
        </div>
      </div>
      <div class="party-actions" style="flex-wrap:wrap;justify-content:flex-end;"></div>
    `;

    renderPiggyPortrait(row.querySelector('canvas'), pig.speciesId, 48, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
    const actions = row.querySelector('.party-actions');

    if (state.mode !== 'BATTLE') {
      const petBtn = document.createElement('button');
      petBtn.type = 'button';
      petBtn.className = 'mini-action-btn pet';
      petBtn.textContent = '💕 互動撫摸';
      petBtn.addEventListener('click', () => {
        SoundFX.tap();
        openPettingModal(pig.uid);
      });
      actions.appendChild(petBtn);

      const dojoBtn = document.createElement('button');
      dojoBtn.type = 'button';
      dojoBtn.className = 'mini-action-btn dojo';
      dojoBtn.textContent = '⚡ 技能';
      dojoBtn.addEventListener('click', () => {
        SoundFX.tap();
        modal.classList.add('hidden');
        openDojoModal(pig.uid);
      });
      actions.appendChild(dojoBtn);

      const itemBtn = document.createElement('button');
      itemBtn.type = 'button';
      itemBtn.className = 'mini-action-btn item';
      itemBtn.textContent = '🎒 道具';
      itemBtn.addEventListener('click', () => {
        SoundFX.tap();
        openHeldItemModal(pig.uid);
      });
      actions.appendChild(itemBtn);

      if (sp?.stoneEvolutions || totalStones > 0) {
        const stoneBtn = document.createElement('button');
        stoneBtn.type = 'button';
        stoneBtn.className = 'mini-action-btn stone';
        stoneBtn.textContent = '💎 進化石';
        stoneBtn.addEventListener('click', () => {
          SoundFX.tap();
          openEvoStoneModal(pig.uid);
        });
        actions.appendChild(stoneBtn);
      }
    }

    if (state.mode !== 'BATTLE' && state.bag.miracleFruits > 0) {
      const miracleBtn = document.createElement('button');
      miracleBtn.type = 'button';
      miracleBtn.className = 'mini-action-btn miracle';
      miracleBtn.textContent = '🌟 餵果實';
      miracleBtn.addEventListener('click', () => {
        state.bag.miracleFruits -= 1;
        pig.hp = pig.maxHp;
        pig.status = null;
        const res = awardPiggyXp(pig, 65, true);
        updateExploreHud();
        saveGameState(true);
        openPartyModal(false);
        if (res.evolvedToName) {
          SoundFX.evolve();
          triggerHaptic([40, 30, 40, 30, 80]);
          showToast(`✨ 餵食奇蹟果實！夥伴進化成了【${res.evolvedToName}】(Lv.${pig.level}) 並回復滿血！`);
        } else {
          SoundFX.evolve();
          triggerHaptic([25, 30, 45]);
          showToast(`🌟 ${pig.name} 獲得大量經驗值升至 Lv.${pig.level}，體力全滿！`);
        }
        processPendingSkillLearns();
      });
      actions.appendChild(miracleBtn);
    }

    const healBtn = document.createElement('button');
    healBtn.type = 'button';
    healBtn.className = 'mini-action-btn heal';
    healBtn.textContent = '🍯 回復';
    healBtn.disabled = state.bag.apples <= 0 || pig.hp >= pig.maxHp || pig.hp <= 0;
    healBtn.addEventListener('click', () => {
      state.bag.apples -= 1;
      const hRes = applyHealingWithTrait(pig, 28);
      pig.status = null;
      SoundFX.heal();
      if (typeof trackBountyProgress === 'function') trackBountyProgress('use_apple', 1);
      updateExploreHud();
      saveGameState(true);
      if (state.mode === 'BATTLE') {
        renderBattleUI();
        setBattleLog(`🍯 使用蜂蜜蘋果！${pig.name} 回復了 ${hRes.healAmount} 點體力${hRes.boosted ? `（${hRes.traitIcon} ${hRes.traitName}加成）` : ''}！`);
        modal.classList.add('hidden');
        battle.phase = 'ANIMATING';
        setTimeout(() => runEnemyTurn(), battleDelay(850));
      } else {
        if (hRes.boosted) showToast(`${hRes.traitIcon} ${hRes.traitName}發動！${pig.name} 額外回復體力（共 +${hRes.healAmount}）！`);
        openPartyModal(false);
      }
    });
    actions.appendChild(healBtn);

    if (!isLead && pig.hp > 0 && !(state.mode === 'BATTLE' && battle.isDreamMaze)) {
      const switchBtn = document.createElement('button');
      switchBtn.type = 'button';
      switchBtn.className = 'mini-action-btn lead';
      switchBtn.textContent = '上場';
      switchBtn.addEventListener('click', () => {
        state.activeIndex = idx;
        SoundFX.oink();
        modal.classList.add('hidden');
        updateExploreHud();
        saveGameState(true);
        if (state.mode === 'BATTLE') {
          renderBattleUI();
          setBattleLog(`上吧，【${pig.name}】！`);
          if (!forcedSwitchMode) {
            battle.phase = 'ANIMATING';
            setTimeout(() => runEnemyTurn(), battleDelay(850));
          } else {
            battle.phase = 'PLAYER_INPUT';
            renderBattleUI();
          }
        } else {
          showToast(`🐷 已將【${pig.name}】設為領隊跟班！`);
        }
      });
      actions.appendChild(switchBtn);
    }

    list.appendChild(row);
  });

  modal.classList.remove('hidden');
}


/* -------------------------------------------------------------------------
   9.3 技能道場（自由配招 ＋ 第四徽章館主挑戰）與技能領悟遺忘系統
   ------------------------------------------------------------------------- */
let selectedDojoPigUid = null;

function openDojoModal(preferredUid = null) {
  player.path = [];
  player.targetPin = null;
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length === 0) return;
  if (preferredUid && findPiggyByUid(preferredUid)) {
    selectedDojoPigUid = preferredUid;
  } else if (!allPigs.some(p => p.uid === selectedDojoPigUid)) {
    selectedDojoPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  renderDojoModal();
  document.getElementById('dojo-modal').classList.remove('hidden');
}

function renderDojoModal() {
  const allPigs = [...state.party, ...state.ranchPigs];
  const pig = findPiggyByUid(selectedDojoPigUid) || allPigs[0];
  if (!pig) return;
  selectedDojoPigUid = pig.uid;
  syncPiggyLearnedPool(pig);

  const dojoStatusEl = document.getElementById('dojo-challenge-status');
  const dojoBossBtn = document.getElementById('btn-dojo-master-challenge');
  const dojoLv = applyHardModeLevel(13, true);
  if (dojoStatusEl) {
    dojoStatusEl.textContent = state.chapter4Badge
      ? `✅ 已獲得【道場大師徽章】· 可重複切磋 Lv.${dojoLv} 三打三`
      : `Lv.${dojoLv} 三打三 · 勝出獲得【道場大師徽章】`;
  }
  if (dojoBossBtn) {
    dojoBossBtn.textContent = state.chapter4Badge ? '⚔️ 再次切磋' : '⚔️ 挑戰館主';
  }

  const strip = document.getElementById('dojo-pig-strip');
  strip.innerHTML = '';
  allPigs.forEach(p => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (p.uid === pig.uid ? ' selected' : '');
    chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${p.isShiny ? '✨' : ''}${p.name}</span>`;
    renderPiggyPortrait(chip.querySelector('canvas'), p.speciesId, 40, p.isShiny, p.accessory, getPigRenderOpts(p));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      selectedDojoPigUid = p.uid;
      renderDojoModal();
    });
    strip.appendChild(chip);
  });

  renderPiggyPortrait(document.getElementById('dojo-preview-canvas'), pig.speciesId, 68, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
  const spTrait = getSpeciesTrait(pig);
  document.getElementById('dojo-preview-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <strong style="font-size:15px;">${pig.isShiny ? '✨' : ''}${pig.name}</strong>
      ${formatElementBadgesHtml(pig)}
      <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
      <span style="font-size:12px;font-weight:800;color:var(--ink-muted);">Lv.${pig.level}</span>
    </div>
    <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">
      已裝備 ${pig.skills.length}/4 招 · 技能池共 ${pig.learnedSkills.length} 招（達 Lv.5 / Lv.8 / Lv.12 會領悟新招）
    </div>
  `;

  const eqGrid = document.getElementById('dojo-equipped-grid');
  eqGrid.innerHTML = '';
  pig.skills.forEach((skId, idx) => {
    const sk = SKILLS_DB[skId];
    if (!sk) return;
    const sel = ELEMENT_INFO[sk.element];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'dojo-skill-card equipped';
    card.innerHTML = `
      <div class="skill-top">
        <span class="skill-name" style="font-size:13.5px;">${sk.name}</span>
        <span class="dojo-slot-pill">招式 ${idx + 1}</span>
      </div>
      <div style="display:flex;align-items:center;gap:4px;">
        <span class="skill-type-label ${sel.badgeClass}">${sel.label}</span>
        <span style="font-size:11px;color:var(--ink-muted);font-weight:700;">點擊卸下</span>
      </div>
      <div class="skill-desc" style="font-size:11px;">${sk.desc}</div>
    `;
    card.addEventListener('click', () => {
      if (pig.skills.length <= 1) {
        showToast('至少必須保留 1 個戰鬥技能喔！');
        return;
      }
      pig.skills.splice(idx, 1);
      SoundFX.tap();
      saveGameState(true);
      renderDojoModal();
    });
    eqGrid.appendChild(card);
  });

  const poolGrid = document.getElementById('dojo-pool-grid');
  poolGrid.innerHTML = '';
  pig.learnedSkills.forEach(skId => {
    const sk = SKILLS_DB[skId];
    if (!sk) return;
    const sel = ELEMENT_INFO[sk.element];
    const isEq = pig.skills.includes(skId);
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'dojo-skill-card' + (isEq ? ' equipped' : '');
    card.disabled = isEq;
    card.innerHTML = `
      <div class="skill-top">
        <span class="skill-name" style="font-size:13.5px;">${sk.name}</span>
        <span class="skill-type-label ${sel.badgeClass}">${sel.label}</span>
      </div>
      <div class="skill-desc" style="font-size:11px;">${sk.desc}</div>
      <div style="font-size:10.5px;font-weight:800;color:${isEq ? '#2D7A47' : '#1F4788'};">
        ${isEq ? '✔ 已裝備' : '＋ 點擊裝備'}
      </div>
    `;
    card.addEventListener('click', () => {
      if (pig.skills.includes(skId)) return;
      if (pig.skills.length >= 4) {
        showToast('已裝備滿 4 招！請先點擊上方任一招式卸下後再裝備。');
        return;
      }
      pig.skills.push(skId);
      SoundFX.catchWin();
      saveGameState(true);
      renderDojoModal();
    });
    poolGrid.appendChild(card);
  });
}

document.getElementById('btn-dojo-master-challenge').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('dojo-modal').classList.add('hidden');
  openBossDialog('dojo');
});

let activeSkillLearnItem = null;
function processPendingSkillLearns() {
  const modal = document.getElementById('skill-forget-modal');
  if (!modal.classList.contains('hidden')) return;
  while (state.pendingSkillLearns.length > 0) {
    const item = state.pendingSkillLearns.shift();
    const pig = findPiggyByUid(item.pigUid);
    const newSk = SKILLS_DB[item.skillId];
    if (!pig || !newSk || pig.skills.includes(item.skillId)) continue;
    if (pig.skills.length < 4) {
      pig.skills.push(item.skillId);
      saveGameState(true);
      showToast(`💡 ${pig.name} 升到 Lv.${item.level} 學會了【${newSk.name}】！`);
      continue;
    }

    activeSkillLearnItem = item;
    const newEl = ELEMENT_INFO[newSk.element];
    document.getElementById('skill-forget-desc').textContent =
      `【${pig.name}】達到了 Lv.${item.level}，領悟了全新技能！`;
    document.getElementById('skill-forget-new-card').innerHTML = `
      <div class="dojo-skill-card equipped" style="width:100%;">
        <div class="skill-top">
          <span class="skill-name">✨ ${newSk.name}</span>
          <span class="skill-type-label ${newEl.badgeClass}">${newEl.label}</span>
        </div>
        <div class="skill-desc">${newSk.desc}</div>
      </div>
    `;

    const slotsEl = document.getElementById('skill-forget-slots');
    slotsEl.innerHTML = '';
    pig.skills.forEach((oldId, idx) => {
      const oldSk = SKILLS_DB[oldId];
      if (!oldSk) return;
      const oldEl = ELEMENT_INFO[oldSk.element];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dojo-skill-card';
      btn.innerHTML = `
        <div class="skill-top">
          <span class="skill-name" style="font-size:13.5px;">${oldSk.name}</span>
          <span class="skill-type-label ${oldEl.badgeClass}">${oldEl.label}</span>
        </div>
        <div class="skill-desc" style="font-size:11px;">${oldSk.desc}</div>
        <div style="font-size:10.5px;font-weight:800;color:#C94524;">點擊遺忘此招</div>
      `;
      btn.addEventListener('click', () => {
        pig.skills[idx] = item.skillId;
        SoundFX.evolve();
        modal.classList.add('hidden');
        activeSkillLearnItem = null;
        saveGameState(true);
        showToast(`💡 ${pig.name} 忘記了「${oldSk.name}」，裝備了新技能【${newSk.name}】！`);
        processPendingSkillLearns();
      });
      slotsEl.appendChild(btn);
    });

    modal.classList.remove('hidden');
    SoundFX.evolve();
    return;
  }
}

document.getElementById('btn-skill-forget-skip').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('skill-forget-modal').classList.add('hidden');
  if (activeSkillLearnItem) {
    const newSk = SKILLS_DB[activeSkillLearnItem.skillId];
    activeSkillLearnItem = null;
    if (newSk) showToast(`📜 【${newSk.name}】已收錄至技能道場，隨時可前往替換！`);
  }
  saveGameState(true);
  processPendingSkillLearns();
});

/* -------------------------------------------------------------------------
   9.4 圖鑑抽屜 (/50 · 7大徽章＋冠軍獎盃) 與日夜切換
   ------------------------------------------------------------------------- */
function openDexModal() {
  const modal = document.getElementById('dex-modal');
  const list = document.getElementById('dex-list');
  document.getElementById('dex-count').textContent = state.dexCaught.size;
  list.innerHTML = '';

  const badgeEntries = [
    { got: state.chapter1Badge, icon: '🏅', name: '松露大師徽章', done: '第一章通關榮耀 · 已擊敗老農波比', todo: '第一章：秘密果園挑戰「老農波比」' },
    { got: state.chapter2Badge, icon: '♨️', name: '溫泉大師徽章', done: '第二章通關榮耀 · 已擊敗溫泉老闆娘阿梅', todo: '第二章：熔岩溫泉鄉挑戰「阿梅」' },
    { got: state.chapter3Badge, icon: '🌰', name: '橡果大師徽章', done: '第三章通關榮耀 · 已擊敗森林管理員里歐', todo: '第三章：迷霧橡果森林挑戰「里歐」' },
    { got: state.chapter4Badge, icon: '🥋', name: '道場大師徽章', done: '道場試煉榮耀 · 已擊敗道場館主阿拳', todo: '第四徽章：新手村技能道場挑戰「館主阿拳」' },
    { got: state.chapter5Badge, icon: '🌊', name: '星湖大師徽章', done: '第五章通關榮耀 · 已擊敗湖畔尋寶客阿海', todo: '第五章：星光靜謐湖畔挑戰「阿海」' },
    { got: state.chapter6Badge, icon: '💎', name: '晶洞大師徽章', done: '第六章通關榮耀 · 已擊敗考古學家博士', todo: '第六章：水晶地底洞窟挑戰「博士」' },
    { got: state.chapter7Badge, icon: '❄️', name: '極光大師徽章', done: '第七章通關榮耀 · 已擊敗極光守護者雪莉', todo: '第七章：極光冰晶雪原挑戰「雪莉」' },
    { got: state.championTrophy, icon: '👑', name: 'Oinklings 總冠軍獎盃', done: '最高殿堂榮耀 · 已制霸四大天王與總冠軍', todo: '集齊 7 枚徽章後前往村北【冠軍神殿】挑戰聯盟！' }
  ];

  badgeEntries.forEach(b => {
    const el = document.createElement('div');
    el.className = 'master-badge-banner' + (b.got ? '' : ' locked');
    el.innerHTML = b.got
      ? `<span style="font-size:21px;">${b.icon}</span><div><div>已獲得【${b.name}】</div><div style="font-size:11px;font-weight:700;opacity:0.85;">${b.done}</div></div>`
      : `<span style="font-size:19px;">🔒</span><div><div>${b.todo}</div><div style="font-size:11px;font-weight:700;">勝出可獲得【${b.name}】</div></div>`;
    list.appendChild(el);
  });

  SPECIES_ORDER.forEach((spId) => {
    const sp = SPECIES_DB[spId];
    const caught = state.dexCaught.has(spId);
    const seen = state.dexSeen.has(spId);
    const hasShiny = state.dexShiny.has(spId);
    const spTrait = getSpeciesTrait(spId);

    const card = document.createElement('div');
    const canInspect = caught || seen;
    card.className = 'dex-card' + (canInspect ? ' clickable' : ' locked');
    card.innerHTML = `
      <canvas width="56" height="56" style="width:56px;height:56px;flex-shrink:0;"></canvas>
      <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
          <span style="font-size:12px;font-weight:800;color:var(--ink-muted);" class="tabular-nums">${sp.dexNo}</span>
          <span style="font-size:15px;font-weight:800;">${canInspect ? sp.name : '？？？'}</span>
          ${formatElementBadgesHtml(sp)}
          <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
          ${hasShiny ? '<span class="shiny-pill">✨ 閃光</span>' : ''}
          <span style="margin-left:auto;font-size:11px;font-weight:800;color:${caught ? '#2D7A47' : 'var(--ink-muted)'};">
            ${caught ? '★ 已收服' : seen ? '已遇見' : '未發現'}
          </span>
        </div>
        <div style="font-size:12px;color:var(--ink-muted);line-height:1.4;">
          ${caught ? sp.lore : sp.habitat}
        </div>
        ${caught ? '<div style="margin-top:5px;"><span class="dex-card-cta-tag">🎭 點擊看詳情 &amp; 生態小劇場</span></div>' : seen ? '<div style="margin-top:5px;"><span class="dex-card-cta-tag" style="background:#F3EFEA;color:#6E5A52;border-color:rgba(59,46,42,0.18);">🔍 點擊查看詳細情報</span></div>' : ''}
      </div>
    `;
    renderPiggyPortrait(card.querySelector('canvas'), spId, 56, hasShiny);
    card.addEventListener('click', () => {
      if (!canInspect) {
        SoundFX.tap();
        showToast('🔒 尚未遇見這隻奇幻夥伴，快去地圖草叢探險尋找牠吧！');
        return;
      }
      SoundFX.tap();
      openDexDetailModal(spId);
    });
    list.appendChild(card);
  });

  modal.classList.remove('hidden');
}

/* -------------------------------------------------------------------------
   9.4B 圖鑑詳細資訊彈窗 & 「💬 動物生態小劇場」(v5.13)
   ------------------------------------------------------------------------- */
let dexDetailState = { speciesId: null, previewShiny: false };
const theaterState = {
  speciesId: null,
  isShiny: false,
  actIdx: 0,
  actTime: 0,
  autoPlay: false,
  autoTimer: null
};

function renderDexDetailPortrait() {
  const spId = dexDetailState.speciesId;
  if (!spId) return;
  const cvs = document.getElementById('dex-detail-canvas');
  if (cvs) renderPiggyPortrait(cvs, spId, 80, dexDetailState.previewShiny);
  const shinyBtn = document.getElementById('btn-dex-detail-shiny');
  if (shinyBtn) {
    shinyBtn.classList.toggle('active', dexDetailState.previewShiny);
    shinyBtn.textContent = dexDetailState.previewShiny ? '✨ 閃光形態中' : '✨ 切換閃光造型';
  }
}

function openDexDetailModal(speciesId) {
  const sp = SPECIES_DB[speciesId];
  if (!sp) return;
  const caught = state.dexCaught.has(speciesId);
  const seen = state.dexSeen.has(speciesId);
  const hasShiny = state.dexShiny.has(speciesId);
  const spTrait = getSpeciesTrait(speciesId);

  dexDetailState.speciesId = speciesId;
  dexDetailState.previewShiny = hasShiny;

  document.getElementById('dex-detail-header-title').textContent = `📖 ${sp.dexNo} ${sp.name}`;
  document.getElementById('dex-detail-no').textContent = sp.dexNo;
  document.getElementById('dex-detail-name').textContent = (caught || seen) ? sp.name : '？？？';
  document.getElementById('dex-detail-badges').innerHTML = `
    ${formatElementBadgesHtml(sp)}
    <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
    ${sp.isLegendary ? '<span class="shiny-pill">👑 傳說</span>' : ''}
  `;
  const statusEl = document.getElementById('dex-detail-status');
  statusEl.textContent = caught ? '★ 已收服夥伴' : '👀 已遇見';
  statusEl.style.color = caught ? '#2D7A47' : 'var(--ink-muted)';

  const shinyBtn = document.getElementById('btn-dex-detail-shiny');
  if (shinyBtn) shinyBtn.classList.toggle('hidden', !hasShiny);

  document.getElementById('dex-detail-stats').innerHTML = `
    <div class="dex-stat-cell"><div class="dex-stat-label">體力 HP</div><div class="dex-stat-val">${sp.baseHp}</div></div>
    <div class="dex-stat-cell"><div class="dex-stat-label">攻擊 ATK</div><div class="dex-stat-val">${sp.atk}</div></div>
    <div class="dex-stat-cell"><div class="dex-stat-label">防禦 DEF</div><div class="dex-stat-val">${sp.def}</div></div>
    <div class="dex-stat-cell"><div class="dex-stat-label">速度 SPD</div><div class="dex-stat-val">${sp.spd}</div></div>
  `;

  document.getElementById('dex-detail-habitat').textContent = sp.habitat;
  document.getElementById('dex-detail-lore').textContent = caught ? sp.lore : '收服後即可解鎖完整圖鑑小百科與生態小劇場！';

  const skillsEl = document.getElementById('dex-detail-skills');
  skillsEl.innerHTML = (sp.skills || []).map(skId => {
    const sk = SKILLS_DB[skId];
    return sk ? `<span class="dex-skill-chip">${sk.name}</span>` : '';
  }).join('');

  const openTheaterBtn = document.getElementById('btn-open-theater');
  const lockedHint = document.getElementById('dex-detail-theater-locked');
  if (openTheaterBtn) openTheaterBtn.classList.toggle('hidden', !caught);
  if (lockedHint) lockedHint.classList.toggle('hidden', caught);

  renderDexDetailPortrait();
  document.getElementById('dex-detail-modal').classList.remove('hidden');
}

function clearTheaterAutoTimer() {
  if (theaterState.autoTimer) {
    clearTimeout(theaterState.autoTimer);
    theaterState.autoTimer = null;
  }
}

function scheduleTheaterAutoStep() {
  clearTheaterAutoTimer();
  if (!theaterState.autoPlay) return;
  const modal = document.getElementById('theater-modal');
  if (!modal || modal.classList.contains('hidden')) return;
  theaterState.autoTimer = setTimeout(() => {
    if (!theaterState.autoPlay) return;
    if (theaterState.actIdx >= 2) {
      theaterState.autoPlay = false;
      updateTheaterAutoButtonUI();
      return;
    }
    advanceTheaterAct(true);
  }, 3200);
}

function updateTheaterAutoButtonUI() {
  const autoBtn = document.getElementById('btn-theater-auto');
  if (!autoBtn) return;
  autoBtn.classList.toggle('active', theaterState.autoPlay);
  autoBtn.textContent = theaterState.autoPlay ? '⏸️ 自動播放：開' : '⏯️ 自動播放：關';
}

function renderTheaterUI(playSound = true) {
  const sp = SPECIES_DB[theaterState.speciesId];
  const script = getCreatureTheater(theaterState.speciesId);
  if (!sp || !script) return;

  const acts = script.acts || [];
  const idx = Math.max(0, Math.min(acts.length - 1, theaterState.actIdx));
  const act = acts[idx];

  document.getElementById('theater-title').textContent = script.title;
  document.getElementById('theater-act-badge').textContent = `第 ${idx + 1} / ${acts.length} 幕`;
  document.getElementById('theater-speaker-name').textContent = `${sp.name} (${sp.dexNo})${theaterState.isShiny ? ' ✨' : ''}`;
  document.getElementById('theater-act-mood').textContent = idx === acts.length - 1 ? '🌟 圓滿謝幕' : `🎬 第 ${idx + 1} 幕開演`;
  document.getElementById('theater-dialogue-text').textContent = act ? act.text : '';

  const dotsEl = document.getElementById('theater-act-dots');
  if (dotsEl) {
    dotsEl.innerHTML = acts.map((_, i) =>
      `<span class="theater-act-dot${i === idx ? ' active' : i < idx ? ' done' : ''}"></span>`
    ).join('');
  }

  const nextBtn = document.getElementById('btn-theater-next');
  if (nextBtn) {
    nextBtn.textContent = idx < acts.length - 1 ? '下一幕 ▶' : '🔄 再演一次';
  }

  updateTheaterAutoButtonUI();

  if (playSound && act && (act.audioRhythm || act.sfx)) {
    SoundFX.theaterCue(act.audioRhythm || act.sfx);
  }
  if (theaterState.autoPlay) {
    scheduleTheaterAutoStep();
  }
}

function openCreatureTheater(speciesId, isShiny = false) {
  if (!SPECIES_DB[speciesId]) return;
  clearTheaterAutoTimer();
  theaterState.speciesId = speciesId;
  theaterState.isShiny = Boolean(isShiny);
  theaterState.actIdx = 0;
  theaterState.actTime = 0;
  theaterState.autoPlay = false;

  const modal = document.getElementById('theater-modal');
  modal.classList.remove('hidden');
  if (typeof resizeCanvases === 'function') resizeCanvases();
  renderTheaterUI(true);
}

function advanceTheaterAct(fromAuto = false) {
  const script = getCreatureTheater(theaterState.speciesId);
  const total = script && script.acts ? script.acts.length : 3;
  if (!fromAuto) SoundFX.tap();
  if (theaterState.actIdx < total - 1) {
    theaterState.actIdx += 1;
  } else {
    theaterState.actIdx = 0;
  }
  theaterState.actTime = 0;
  renderTheaterUI(true);
}

function toggleTheaterAuto() {
  SoundFX.tap();
  theaterState.autoPlay = !theaterState.autoPlay;
  updateTheaterAutoButtonUI();
  if (theaterState.autoPlay) {
    if (theaterState.actIdx >= 2) {
      theaterState.actIdx = 0;
      theaterState.actTime = 0;
      renderTheaterUI(true);
    } else {
      scheduleTheaterAutoStep();
    }
  } else {
    clearTheaterAutoTimer();
  }
}

function closeCreatureTheater(silent = false) {
  clearTheaterAutoTimer();
  theaterState.autoPlay = false;
  const modal = document.getElementById('theater-modal');
  if (modal) modal.classList.add('hidden');
  if (!silent) SoundFX.tap();
}

function updateDayNightUI() {
  const night = isNightMode();
  document.getElementById('title-screen').classList.toggle('night-mode', night);
  document.querySelectorAll('.daynight-toggle-btn').forEach(btn => {
    btn.classList.toggle('night-active', night);
    btn.textContent = night ? '🌙' : '☀️';
  });
}

function toggleDayNight() {
  SoundFX.tap();
  state.timeOverride = isNightMode() ? 'day' : 'night';
  updateDayNightUI();
  refreshWildEcologyForTime();
  saveGameState(true);
  showToast(isNightMode()
    ? '🌙 已切換為夜晚模式！螢火蟲與極光綻放，夜行系（星星夜梟/星辰幻影貓）與 ✨閃光夥伴出沒！'
    : '☀️ 已切換為白天模式！陽光暖暖灑落七大奇幻地圖！');
}

/* -------------------------------------------------------------------------
   9.5 每日懸賞布告欄 & 閃光香薰雷達系統 (v3.0)
   ------------------------------------------------------------------------- */
function getTodayDateKey() {
  return new Date().toDateString();
}

function ensureDailyBounties() {
  const today = getTodayDateKey();
  if (state.bounties && state.bounties.date === today && Array.isArray(state.bounties.tasks) && state.bounties.tasks.length === 3) {
    return;
  }
  const pool = [...DAILY_BOUNTIES_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  state.bounties = {
    date: today,
    tasks: pool.slice(0, 3).map(t => ({
      id: t.id,
      title: t.title,
      desc: t.desc,
      eventType: t.eventType,
      target: t.target,
      progress: 0,
      claimed: false,
      reward: { ...t.reward }
    }))
  };
}

function updateBountyBadgeUI() {
  ensureDailyBounties();
  const hasReady = (state.bounties.tasks || []).some(t => !t.claimed && t.progress >= t.target);
  const dot = document.getElementById('bounty-ready-dot');
  if (dot) dot.classList.toggle('hidden', !hasReady);
  const bagDot = document.getElementById('bag-menu-dot');
  if (bagDot) bagDot.classList.toggle('hidden', !hasReady);
}

function trackBountyProgress(eventType, amount = 1) {
  ensureDailyBounties();
  let changed = false;
  let newlyCompleted = null;
  state.bounties.tasks.forEach(t => {
    if (t.eventType === eventType && !t.claimed && t.progress < t.target) {
      t.progress = Math.min(t.target, t.progress + amount);
      changed = true;
      if (t.progress >= t.target) newlyCompleted = t;
    }
  });
  if (changed) {
    updateBountyBadgeUI();
    if (newlyCompleted) {
      showToast(`📋 每日懸賞【${newlyCompleted.title}】已達成！可前往布告欄領取獎勵！`);
    }
    const bountyModal = document.getElementById('bounty-modal');
    if (bountyModal && !bountyModal.classList.contains('hidden')) {
      renderBountyModal();
    }
    saveGameState(true);
  }
}

let lastRadarText = '';
function updateShinyRadarUI() {
  const pill = document.getElementById('shiny-radar-pill');
  if (!pill) return;
  const remMs = (state.shinyIncenseUntil || 0) - Date.now();
  if (remMs > 0) {
    const totalSec = Math.ceil(remMs / 1000);
    const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');
    const txt = `✨ 閃光雷達倒數中（${mm}:${ss}）`;
    if (txt !== lastRadarText) {
      lastRadarText = txt;
      pill.textContent = txt;
    }
    pill.classList.remove('hidden');
  } else {
    if (state.shinyIncenseUntil > 0) {
      state.shinyIncenseUntil = 0;
      lastRadarText = '';
    }
    pill.classList.add('hidden');
  }
}

function useShinyIncense() {
  if ((state.bag.shinyIncense || 0) <= 0) {
    showToast('🌸 背包內沒有閃光香薰！完成每日懸賞任務即可獲得喔！');
    return;
  }
  state.bag.shinyIncense -= 1;
  state.shinyIncenseUntil = Date.now() + SHINY_INCENSE_INFO.durationSec * 1000;
  SoundFX.evolve();
  triggerHaptic([25, 25, 45]);
  updateShinyRadarUI();
  updateExploreHud();
  renderBountyModal();
  saveGameState(true);
  showToast('✨ 已點燃【閃光香薰】！10 分鐘內野外遇見 ✨異色夥伴機率大幅提升至 20%！');
}

function claimBountyReward(taskIdx) {
  ensureDailyBounties();
  const task = state.bounties.tasks[taskIdx];
  if (!task || task.claimed || task.progress < task.target) return;
  task.claimed = true;

  const rw = task.reward || {};
  let rewardMsg = rw.label || '獎勵';
  if (rw.type === 'shinyIncense') {
    state.bag.shinyIncense = (state.bag.shinyIncense || 0) + (rw.qty || 1);
  } else if (rw.type === 'evoStone') {
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    const st = EVO_STONES_DB[stId];
    state.bag.evoStones[stId] = (state.bag.evoStones[stId] || 0) + (rw.qty || 1);
    if (st) rewardMsg = `${st.icon} ${st.name} ×${rw.qty || 1}`;
  } else if (rw.type === 'heldItem') {
    const itemId = rw.id || 'gold_truffle';
    state.bag.heldItems[itemId] = (state.bag.heldItems[itemId] || 0) + (rw.qty || 1);
  } else if (rw.type) {
    state.bag[rw.type] = (state.bag[rw.type] || 0) + (rw.qty || 1);
  }

  state.stats.bounties = (state.stats.bounties || 0) + 1;
  SoundFX.catchWin();
  triggerHaptic([25, 30, 50]);
  updateBountyBadgeUI();
  updateExploreHud();
  checkAchievements();
  renderBountyModal();
  saveGameState(true);
  showToast(`🎁 已領取懸賞獎勵：【${rewardMsg}】！`);
}

function renderBountyModal() {
  ensureDailyBounties();
  const d = new Date();
  const dateLabel = document.getElementById('bounty-date-label');
  if (dateLabel) {
    dateLabel.textContent = `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} · 每日 00:00 自動刷新 3 項任務`;
  }

  const incenseCard = document.getElementById('bounty-incense-card');
  if (incenseCard) {
    const count = state.bag.shinyIncense || 0;
    const remMs = Math.max(0, (state.shinyIncenseUntil || 0) - Date.now());
    const active = remMs > 0;
    const totalSec = Math.ceil(remMs / 1000);
    const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const ss = String(totalSec % 60).padStart(2, '0');

    incenseCard.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div style="font-size:14.5px;font-weight:900;color:#7B3E00;">${SHINY_INCENSE_INFO.icon} ${SHINY_INCENSE_INFO.name} ×${count}</div>
        <span style="font-size:11.5px;font-weight:800;color:${active ? '#8A1C46' : 'var(--ink-muted)'};">
          ${active ? `✨ 閃光雷達啟動中（${mm}:${ss}）` : '異色保底雷達尚未啟動'}
        </span>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--ink-muted);line-height:1.45;">${SHINY_INCENSE_INFO.desc}</div>
      <button type="button" class="cook-btn" id="btn-use-shiny-incense" ${count <= 0 ? 'disabled' : ''}>
        ${count > 0 ? (active ? '🌸 追加點燃閃光香薰（重置 10 分鐘）' : '🌸 使用閃光香薰（10 分鐘 20% 異色）') : '🌸 閃光香薰已用完（完成每日懸賞可獲得）'}
      </button>
    `;
    const useBtn = incenseCard.querySelector('#btn-use-shiny-incense');
    if (useBtn) useBtn.addEventListener('click', useShinyIncense);
  }

  const list = document.getElementById('bounty-list');
  if (!list) return;
  list.innerHTML = '';
  state.bounties.tasks.forEach((task, idx) => {
    const done = task.progress >= task.target;
    const pct = Math.min(100, Math.round((task.progress / Math.max(1, task.target)) * 100));
    const card = document.createElement('div');
    card.className = 'bounty-card' + (task.claimed ? ' claimed' : done ? ' completed' : '');
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="font-size:14px;font-weight:900;">${done ? '✅' : '📌'} ${task.title}</div>
        <span class="tabular-nums" style="font-size:12px;font-weight:800;color:${done ? '#2D7A47' : 'var(--ink-muted)'};">${task.progress}/${task.target}</span>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--ink-muted);">${task.desc}</div>
      <div class="bounty-progress-track"><div class="bounty-progress-fill" style="width:${pct}%;"></div></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px;">
        <span style="font-size:12px;font-weight:800;color:#8F5B00;">獎勵：${task.reward?.label || ''}</span>
        <button type="button" class="mini-action-btn ${done && !task.claimed ? 'heal' : ''}" ${!done || task.claimed ? 'disabled' : ''}>
          ${task.claimed ? '已領取' : done ? '🎁 領取獎勵' : '進行中'}
        </button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => claimBountyReward(idx));
    list.appendChild(card);
  });
}

function openBountyModal() {
  player.path = [];
  player.targetPin = null;
  SoundFX.tap();
  renderBountyModal();
  document.getElementById('bounty-modal').classList.remove('hidden');
}


/* -------------------------------------------------------------------------
   9.7 成就勳章牆（20 個里程碑）與主角換裝系統 (v3.5)
   ------------------------------------------------------------------------- */
function getAchievementMetric(metric) {
  switch (metric) {
    case 'catches': return Math.max(state.stats?.catches || 0, state.dexCaught.size);
    case 'steps': return state.stats?.steps || 0;
    case 'wins': return state.stats?.wins || 0;
    case 'combos': return state.stats?.combos || 0;
    case 'digs': return state.stats?.digs || 0;
    case 'cooks': return state.stats?.cooks || 0;
    case 'pets': return state.stats?.pets || 0;
    case 'bounties': return state.stats?.bounties || 0;
    case 'dexCaught': return state.dexCaught.size;
    case 'dexShiny': return state.dexShiny.size;
    case 'badges': return getEarnedBadgeCount();
    case 'champion': return state.championTrophy ? 1 : 0;
    case 'furniture': return (state.ranchFurnitureOwned || []).length;
    case 'maxAffection': {
      const all = [...state.party, ...state.ranchPigs];
      return all.reduce((m, p) => Math.max(m, p.affection || 0), 0);
    }
    default: return 0;
  }
}

const achieveBannerQueue = [];
let achieveBannerShowing = false;
function pumpAchievementBannerQueue() {
  const banner = document.getElementById('achieve-unlock-banner');
  if (!banner || achieveBannerShowing || achieveBannerQueue.length === 0) return;
  const ach = achieveBannerQueue.shift();
  achieveBannerShowing = true;
  const outfit = ach.rewardOutfit ? OUTFITS_DB[ach.rewardOutfit] : null;
  banner.innerHTML = `
    <div style="font-size:26px;flex-shrink:0;">${ach.icon}</div>
    <div style="min-width:0;flex:1;">
      <div style="font-size:13px;font-weight:900;color:#7A4900;">🏆 成就解鎖！【${ach.title}】</div>
      <div style="font-size:11.5px;font-weight:700;color:#5C3A06;margin-top:2px;">
        ${outfit ? `解鎖主角新外觀：${outfit.icon} ${outfit.name}！` : ach.desc}
      </div>
    </div>
  `;
  banner.classList.add('show');
  SoundFX.evolve();
  triggerHaptic([25, 25, 45]);
  setTimeout(() => {
    banner.classList.remove('show');
    setTimeout(() => {
      achieveBannerShowing = false;
      pumpAchievementBannerQueue();
    }, 280);
  }, 3100);
}

let achieveFilterMode = 'all';

function checkAchievements(silent = false) {
  if (typeof ACHIEVEMENTS_DB === 'undefined') return;
  if (!state.achievementDates || typeof state.achievementDates !== 'object') {
    state.achievementDates = {};
  }
  let unlockedAny = false;
  const nowDate = new Date();
  const dateTag = `${nowDate.getMonth() + 1}/${nowDate.getDate()}`;
  ACHIEVEMENTS_DB.forEach(ach => {
    if (state.unlockedAchievements.includes(ach.id)) return;
    if (getAchievementMetric(ach.metric) >= ach.target) {
      state.unlockedAchievements.push(ach.id);
      state.achievementDates[ach.id] = dateTag;
      if (ach.rewardOutfit && !state.unlockedOutfits.includes(ach.rewardOutfit)) {
        state.unlockedOutfits.push(ach.rewardOutfit);
      }
      unlockedAny = true;
      if (!silent) achieveBannerQueue.push(ach);
    }
  });
  if (unlockedAny) {
    saveGameState(true);
    if (!silent) pumpAchievementBannerQueue();
  }
}

function renderAchievementsModal() {
  const totalAch = typeof ACHIEVEMENTS_DB !== 'undefined' ? ACHIEVEMENTS_DB.length : 0;
  const unlockedSet = new Set(state.unlockedAchievements || []);
  const unlockedCount = typeof ACHIEVEMENTS_DB !== 'undefined'
    ? ACHIEVEMENTS_DB.filter(a => unlockedSet.has(a.id)).length
    : unlockedSet.size;
  const countEl = document.getElementById('achieve-count');
  if (countEl) countEl.textContent = unlockedCount;
  const totalEl = document.getElementById('achieve-total');
  if (totalEl) totalEl.textContent = totalAch;

  // 1. 冒險數據總覽牆（追蹤捕捉數量、行走步數與戰鬥連鎖次數）
  const statsWall = document.getElementById('achieve-stats-wall');
  if (statsWall) {
    const catchCount = getAchievementMetric('catches');
    const stepCount = getAchievementMetric('steps');
    const comboCount = getAchievementMetric('combos');
    const pct = totalAch > 0 ? Math.round((unlockedCount / totalAch) * 100) : 0;
    statsWall.innerHTML = `
      <div class="achieve-stats-grid">
        <div class="achieve-stat-box">
          <div style="font-size:18px;">🍙</div>
          <div class="achieve-stat-val tabular-nums" id="stat-val-catches">${catchCount}</div>
          <div class="achieve-stat-label">捕捉數量</div>
          <div class="achieve-stat-sub tabular-nums">圖鑑 ${state.dexCaught.size}/${TOTAL_SPECIES_COUNT} 種</div>
        </div>
        <div class="achieve-stat-box">
          <div style="font-size:18px;">👣</div>
          <div class="achieve-stat-val tabular-nums" id="stat-val-steps">${stepCount}</div>
          <div class="achieve-stat-label">行走步數</div>
          <div class="achieve-stat-sub tabular-nums">勝場 ${state.stats?.wins || 0} 次</div>
        </div>
        <div class="achieve-stat-box">
          <div style="font-size:18px;">⚡</div>
          <div class="achieve-stat-val tabular-nums" id="stat-val-combos">${comboCount}</div>
          <div class="achieve-stat-label">戰鬥連鎖</div>
          <div class="achieve-stat-sub tabular-nums">屬性＆合體技</div>
        </div>
      </div>
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;color:#6E4706;">
          <span>🏅 成就牆完成進度</span>
          <span class="tabular-nums">${unlockedCount} / ${totalAch}（${pct}%）</span>
        </div>
        <div class="achieve-progress-track" style="height:8px;margin-top:4px;">
          <div class="achieve-progress-fill" style="width:${pct}%;"></div>
        </div>
      </div>
    `;
  }

  // 2. 已完成成就陳列牆
  const completedWall = document.getElementById('achieve-completed-wall');
  const completedList = typeof ACHIEVEMENTS_DB !== 'undefined'
    ? ACHIEVEMENTS_DB.filter(a => unlockedSet.has(a.id))
    : [];
  if (completedWall) {
    completedWall.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <strong style="font-size:12.5px;color:#7A4900;">✨ 已完成的成就徽章牆（${completedList.length}）</strong>
        <span style="font-size:10.5px;font-weight:700;color:var(--ink-muted);">點擊徽章查看詳情</span>
      </div>
    `;
    if (completedList.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.style.cssText = 'font-size:11.5px;font-weight:700;color:var(--ink-muted);text-align:center;padding:10px 6px;background:rgba(255,255,255,0.65);border-radius:12px;';
      emptyEl.textContent = '目前尚未解鎖成就，快去地圖散步、捕捉夥伴或觸發戰鬥連鎖吧！';
      completedWall.appendChild(emptyEl);
    } else {
      const grid = document.createElement('div');
      grid.className = 'achieve-wall-grid';
      completedList.forEach(ach => {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'achieve-badge-tile';
        tile.title = `${ach.title}：${ach.desc}`;
        tile.innerHTML = `
          <span class="achieve-badge-tile-icon">${ach.icon}</span>
          <span class="achieve-badge-tile-name">${ach.title}</span>
        `;
        tile.addEventListener('click', () => {
          SoundFX.tap();
          const dateTag = state.achievementDates?.[ach.id];
          showToast(`${ach.icon} 【${ach.title}】${dateTag ? `(${dateTag} 達成)` : '✅ 已完成'} — ${ach.desc}`);
        });
        grid.appendChild(tile);
      });
      completedWall.appendChild(grid);
    }
  }

  // 3. 篩選分頁更新
  const lockedCount = totalAch - completedList.length;
  document.querySelectorAll('#achieve-filter-tabs .achieve-filter-btn').forEach(btn => {
    const mode = btn.getAttribute('data-achieve-filter');
    btn.classList.toggle('active', mode === achieveFilterMode);
    if (mode === 'all') btn.textContent = `全部 (${totalAch})`;
    else if (mode === 'completed') btn.textContent = `✅ 已完成 (${completedList.length})`;
    else if (mode === 'locked') btn.textContent = `🔒 進行中 (${lockedCount})`;
  });

  // 4. 主角換裝預覽與衣櫥
  const previewCvs = document.getElementById('outfit-preview-canvas');
  if (previewCvs) {
    const dpr = window.devicePixelRatio || 1;
    previewCvs.width = 68 * dpr;
    previewCvs.height = 68 * dpr;
    const c = previewCvs.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, 68, 68);
    c.save();
    c.translate(34, 42);
    c.scale(1.5, 1.5);
    drawTrainer(c, 0, 0, 0.3, false, 1, state.selectedOutfit);
    c.restore();
  }

  const curOutfit = OUTFITS_DB[state.selectedOutfit] || OUTFITS_DB.default;
  const previewInfo = document.getElementById('outfit-preview-info');
  if (previewInfo) {
    previewInfo.innerHTML = `
      <div style="font-size:14.5px;font-weight:900;color:var(--ink-main);">${curOutfit.icon} 目前穿搭：${curOutfit.name}</div>
      <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);margin-top:3px;line-height:1.4;">${curOutfit.desc}</div>
    `;
  }

  const outfitGrid = document.getElementById('outfit-grid');
  if (outfitGrid) {
    outfitGrid.innerHTML = '';
    OUTFIT_ORDER.forEach(oid => {
      const o = OUTFITS_DB[oid];
      if (!o) return;
      const unlocked = state.unlockedOutfits.includes(oid);
      const selected = state.selectedOutfit === oid;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'outfit-chip' + (selected ? ' selected' : '') + (!unlocked ? ' locked' : '');
      btn.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
          <span>${o.icon} ${o.name}</span>
          <span style="font-size:10.5px;color:${selected ? '#2D7A47' : 'var(--ink-muted)'};">${selected ? '✔ 穿戴中' : unlocked ? '點擊換裝' : '🔒'}</span>
        </div>
        <div style="font-size:10.5px;font-weight:700;color:var(--ink-muted);line-height:1.3;">${unlocked ? o.desc : o.unlockHint}</div>
      `;
      btn.addEventListener('click', () => {
        if (!unlocked) {
          showToast(`🔒 ${o.unlockHint}`);
          return;
        }
        state.selectedOutfit = oid;
        SoundFX.catchWin();
        saveGameState(true);
        renderAchievementsModal();
        showToast(`👒 已換上主角外觀【${o.icon} ${o.name}】！`);
      });
      outfitGrid.appendChild(btn);
    });
  }

  // 5. 成就進度列表（支援全部 / 已完成 / 進行中篩選）
  const listEl = document.getElementById('achievements-list');
  if (listEl && typeof ACHIEVEMENTS_DB !== 'undefined') {
    listEl.innerHTML = '';
    const filtered = ACHIEVEMENTS_DB.filter(ach => {
      const isDone = unlockedSet.has(ach.id);
      if (achieveFilterMode === 'completed') return isDone;
      if (achieveFilterMode === 'locked') return !isDone;
      return true;
    });
    if (filtered.length === 0) {
      const emptyMsg = document.createElement('div');
      emptyMsg.style.cssText = 'font-size:12px;font-weight:700;color:var(--ink-muted);text-align:center;padding:16px 8px;';
      emptyMsg.textContent = achieveFilterMode === 'completed'
        ? '還沒有已完成的成就，加油探索吧！'
        : '太厲害了！所有成就都已全部達成！🎉';
      listEl.appendChild(emptyMsg);
    } else {
      filtered.forEach(ach => {
        const unlocked = unlockedSet.has(ach.id);
        const rawVal = getAchievementMetric(ach.metric);
        const curVal = Math.min(ach.target, rawVal);
        const ratio = Math.min(100, Math.round((curVal / Math.max(1, ach.target)) * 100));
        const outfitReward = ach.rewardOutfit ? OUTFITS_DB[ach.rewardOutfit] : null;
        const dateTag = state.achievementDates?.[ach.id];
        const card = document.createElement('div');
        card.className = 'achieve-card ' + (unlocked ? 'unlocked' : 'locked');
        card.innerHTML = `
          <div class="achieve-icon-box">${unlocked ? ach.icon : '🔒'}</div>
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
              <strong style="font-size:13.5px;">${ach.title}</strong>
              <span class="tabular-nums" style="font-size:11px;font-weight:800;color:${unlocked ? '#8F5B00' : 'var(--ink-muted)'};">
                ${unlocked ? `✅ ${dateTag ? dateTag + ' 達成' : '已完成'}` : `${curVal}/${ach.target}`}
              </span>
            </div>
            <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${ach.desc}</div>
            <div class="achieve-progress-track">
              <div class="achieve-progress-fill" style="width:${unlocked ? 100 : ratio}%;"></div>
            </div>
            ${outfitReward ? `<div style="font-size:11px;font-weight:800;color:#2D7A47;margin-top:4px;">🎁 解鎖外觀：${outfitReward.icon} ${outfitReward.name}</div>` : ''}
          </div>
        `;
        listEl.appendChild(card);
      });
    }
  }
}

function openAchievementsModal() {
  player.path = [];
  player.targetPin = null;
  checkAchievements(true);
  SoundFX.tap();
  renderAchievementsModal();
  document.getElementById('achievements-modal').classList.remove('hidden');
}

// UI 按鈕綁定
document.getElementById('hud-lead-card').addEventListener('click', () => { SoundFX.oink(); });
document.getElementById('btn-open-party').addEventListener('click', () => { SoundFX.tap(); openPartyModal(false); });

document.getElementById('btn-close-party').addEventListener('click', () => {
  if (!forcedSwitchMode) {
    document.getElementById('party-modal').classList.add('hidden');
    if (state.mode === 'BATTLE' && battle.phase === 'PLAYER_INPUT' && state.battleAuto) {
      scheduleAutoBattleTurn();
    }
  }
});


document.getElementById('btn-open-dex').addEventListener('click', () => { SoundFX.tap(); openDexModal(); });
document.getElementById('btn-close-dex').addEventListener('click', () => {
  document.getElementById('dex-modal').classList.add('hidden');
});
document.getElementById('btn-close-dex-detail').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('dex-detail-modal').classList.add('hidden');
});
document.getElementById('btn-dex-detail-shiny').addEventListener('click', () => {
  SoundFX.tap();
  dexDetailState.previewShiny = !dexDetailState.previewShiny;
  renderDexDetailPortrait();
});
document.getElementById('btn-open-theater').addEventListener('click', () => {
  if (!dexDetailState.speciesId) return;
  SoundFX.tap();
  openCreatureTheater(dexDetailState.speciesId, dexDetailState.previewShiny);
});
document.getElementById('btn-close-theater').addEventListener('click', () => closeCreatureTheater(false));
document.getElementById('btn-theater-next').addEventListener('click', () => advanceTheaterAct(false));
document.getElementById('btn-theater-auto').addEventListener('click', toggleTheaterAuto);



document.getElementById('btn-close-dojo').addEventListener('click', () => {
  SoundFX.tap();
  player.dojoPromptCooldown = 3.2;
  document.getElementById('dojo-modal').classList.add('hidden');
  updateExploreHud();
  saveGameState(true);
});

const openBountyBtn = document.getElementById('btn-open-bounty');
if (openBountyBtn) openBountyBtn.addEventListener('click', openBountyModal);
const closeBountyBtn = document.getElementById('btn-close-bounty');
if (closeBountyBtn) {
  closeBountyBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('bounty-modal').classList.add('hidden');
  });
}
const shinyRadarPill = document.getElementById('shiny-radar-pill');
if (shinyRadarPill) shinyRadarPill.addEventListener('click', openBountyModal);


const openAchieveBtn = document.getElementById('btn-open-achievements');
if (openAchieveBtn) openAchieveBtn.addEventListener('click', openAchievementsModal);
const closeAchieveBtn = document.getElementById('btn-close-achievements');
if (closeAchieveBtn) {
  closeAchieveBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('achievements-modal').classList.add('hidden');
  });
}
document.querySelectorAll('#achieve-filter-tabs .achieve-filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.getAttribute('data-achieve-filter');
    if (!mode || mode === achieveFilterMode) return;
    SoundFX.tap();
    achieveFilterMode = mode;
    renderAchievementsModal();
  });
});


document.querySelectorAll('.daynight-toggle-btn').forEach(btn => {
  btn.addEventListener('click', toggleDayNight);
});

document.querySelectorAll('.sound-toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const muted = SoundFX.toggleMute();
    if (!muted) SoundFX.tap();
  });
});

document.querySelectorAll('.music-toggle-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const muted = ChiptuneBGM.toggleMute();
    if (!muted) SoundFX.tap();
    showToast(muted ? '🔇 背景音樂已靜音' : '🎵 已開啟背景音樂！');
  });
});

['pointerdown', 'keydown'].forEach(evt => {
  window.addEventListener(evt, () => ChiptuneBGM.unlock(), { passive: true });
});


const bagMenuToggleBtn = document.getElementById('btn-toggle-bag-menu');
const bagMenuPopover = document.getElementById('bag-menu-popover');
function closeBagMenu() {
  if (!bagMenuPopover || !bagMenuToggleBtn) return;
  bagMenuPopover.classList.add('hidden');
  bagMenuToggleBtn.classList.remove('active');
  bagMenuToggleBtn.setAttribute('aria-expanded', 'false');
}
if (bagMenuToggleBtn && bagMenuPopover) {
  bagMenuToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    SoundFX.tap();
    const willOpen = bagMenuPopover.classList.contains('hidden');
    bagMenuPopover.classList.toggle('hidden', !willOpen);
    bagMenuToggleBtn.classList.toggle('active', willOpen);
    bagMenuToggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  });
  bagMenuPopover.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => closeBagMenu());
  });
  document.addEventListener('pointerdown', (e) => {
    if (bagMenuPopover.classList.contains('hidden')) return;
    if (!bagMenuPopover.contains(e.target) && !bagMenuToggleBtn.contains(e.target)) {
      closeBagMenu();
    }
  });
}

const hintToggleBtn = document.getElementById('btn-toggle-hint');
const exploreHintEl = document.getElementById('explore-hint');
if (hintToggleBtn && exploreHintEl) {
  hintToggleBtn.addEventListener('click', () => {
    SoundFX.tap();
    const willShow = exploreHintEl.classList.contains('hidden');
    exploreHintEl.classList.toggle('hidden', !willShow);
    hintToggleBtn.classList.toggle('active', willShow);
    hintToggleBtn.setAttribute('aria-expanded', willShow ? 'true' : 'false');
  });
}

function openResetConfirm() {
  SoundFX.tap();
  document.getElementById('reset-modal').classList.remove('hidden');
}
const partyResetBtn = document.getElementById('btn-party-reset');
if (partyResetBtn) partyResetBtn.addEventListener('click', openResetConfirm);
const titleResetBtn = document.getElementById('btn-title-reset');
if (titleResetBtn) titleResetBtn.addEventListener('click', openResetConfirm);
document.getElementById('btn-cancel-reset').addEventListener('click', () => {
  document.getElementById('reset-modal').classList.add('hidden');
});
document.getElementById('btn-confirm-reset').addEventListener('click', resetGameState);

(function setupPWAInstallPrompt() {
  const installBtn = document.getElementById('btn-install-pwa');
  const iosGuideModal = document.getElementById('ios-guide-modal');
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  let deferredPrompt = null;

  if (isStandalone) {
    installBtn.classList.add('hidden');
    return;
  }
  if (isIOS) installBtn.classList.remove('hidden');

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installBtn.classList.add('hidden');
  });

  installBtn.addEventListener('click', async () => {
    SoundFX.tap();
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') installBtn.classList.add('hidden');
      deferredPrompt = null;
    } else {
      iosGuideModal.classList.remove('hidden');
    }
  });

  document.getElementById('btn-close-ios-guide').addEventListener('click', () => {
    iosGuideModal.classList.add('hidden');
  });
})();


titleCanvas.addEventListener('pointerdown', () => { SoundFX.oink(); });

function toggleHardMode() {
  if (!state.championTrophy) return;
  state.hardMode = !state.hardMode;
  spawnWildPiggies();
  saveGameState(true);
  refreshTitleScreen();
  const clearHardBtn = document.getElementById('btn-champion-hardmode-toggle');
  if (clearHardBtn) {
    clearHardBtn.classList.toggle('active', Boolean(state.hardMode));
    clearHardBtn.textContent = state.hardMode
      ? '🔥 二週目困難模式：已開啟 (Lv.18-25)'
      : '🔥 開啟二週目困難模式 (Lv.18-25)';
  }
  SoundFX.evolve();
  showToast(state.hardMode
    ? '🔥 已開啟二週目困難模式！七大區域野生夥伴與道館頭目全面強化至 Lv.18–25！'
    : '🌿 已關閉二週目困難模式，恢復標準冒險難度。');
}

document.getElementById('btn-title-hardmode').addEventListener('click', toggleHardMode);
document.getElementById('btn-champion-hardmode-toggle').addEventListener('click', toggleHardMode);

function refreshTitleScreen() {
  const startBtn = document.getElementById('btn-title-start');
  const resetBtn = document.getElementById('btn-title-reset');
  const saveInfo = document.getElementById('title-save-info');
  const badgeEl = document.getElementById('title-master-badge');
  const hardBtn = document.getElementById('btn-title-hardmode');
  const hasSave = state.party.length > 0;

  const badgeParts = [];
  if (state.chapter1Badge) badgeParts.push('🏅 松露');
  if (state.chapter2Badge) badgeParts.push('♨️ 溫泉');
  if (state.chapter3Badge) badgeParts.push('🌰 橡果');
  if (state.chapter4Badge) badgeParts.push('🥋 道場');
  if (state.chapter5Badge) badgeParts.push('🌊 星湖');
  if (state.chapter6Badge) badgeParts.push('💎 晶洞');
  if (state.chapter7Badge) badgeParts.push('❄️ 極光');
  if (state.championTrophy) badgeParts.push('👑 總冠軍');
  badgeEl.classList.toggle('hidden', badgeParts.length === 0);
  if (badgeParts.length > 0) {
    badgeEl.textContent = badgeParts.join(' · ');
  }

  if (hardBtn) {
    hardBtn.classList.toggle('hidden', !state.championTrophy);
    hardBtn.classList.toggle('active', Boolean(state.hardMode));
    hardBtn.textContent = state.hardMode
      ? '🔥 二週目困難模式：已開啟 (Lv.18-25)'
      : '🔥 二週目困難模式：關閉 (Lv.18-25)';
  }

  if (hasSave) {
    const lead = getLeadPiggy();
    startBtn.textContent = '繼續遊戲';
    resetBtn.classList.remove('hidden');
    saveInfo.textContent = `冒險紀錄：${lead.name} Lv.${lead.level} · 已收服 ${state.dexCaught.size}/${TOTAL_SPECIES_COUNT} 種`;
  } else {
    startBtn.textContent = '點擊開始冒險';
    resetBtn.classList.add('hidden');
    saveInfo.textContent = `帶著奇幻小豬與 ${TOTAL_SPECIES_COUNT} 種夥伴探索七大冒險區域`;
  }
}

document.getElementById('btn-title-start').addEventListener('click', () => {
  ChiptuneBGM.unlock();
  SoundFX.catchWin();
  document.getElementById('title-screen').classList.add('hidden');
  document.getElementById('explore-screen').classList.remove('hidden');

  if (state.party.length > 0) {
    state.mode = 'EXPLORE';
    ChiptuneBGM.syncTrack();
    updateExploreHud();
    resizeCanvases();
    showToast('💾 歡迎回到 Oinklings！已讀取冒險進度');
  } else {
    state.mode = 'STARTER';
    ChiptuneBGM.syncTrack();
    document.getElementById('starter-modal').classList.remove('hidden');
    resizeCanvases();
  }
});


function grantSpecialCreature(speciesId, level, toastText) {
  const sp = SPECIES_DB[speciesId];
  if (!sp) return null;
  const newPig = createPiggyInstance(speciesId, level, Math.random() < 0.08);
  state.dexSeen.add(speciesId);
  state.dexCaught.add(speciesId);
  state.stats.catches = (state.stats.catches || 0) + 1;
  if (newPig.isShiny) state.dexShiny.add(speciesId);
  if (state.party.length < MAX_PARTY_SIZE) {
    state.party.push(newPig);
  } else {
    state.ranchPigs.push(newPig);
  }
  SoundFX.evolve();
  triggerHaptic([40, 30, 60]);
  if (typeof checkAchievements === 'function') checkAchievements();
  updateExploreHud();
  refreshTitleScreen();
  saveGameState(true);
  showToast(toastText || `🌟 傳說夥伴 ${sp.dexNo}【${sp.name}】加入了！`);
  return newPig;
}


/* -------------------------------------------------------------------------
   9.15 v5.0「村民溫馨短篇支線故事」系統
   ------------------------------------------------------------------------- */
let activeQuestId = null;

function isQuestStageReady(questId, stageIdx) {
  if (questId === 'grandma') {
    if (stageIdx === 0) return state.fishDex.has('rainbow_water_fruit');
    if (stageIdx === 1) return (state.threeStarCookCount || 0) >= 1;
    if (stageIdx === 2) return (state.stats?.cooks || 0) >= 3 && (state.threeStarCookCount || 0) >= 2;
  } else if (questId === 'painter') {
    if (stageIdx === 0) return (state.photoAlbum || []).length >= 2;
    if (stageIdx === 1) return state.fishDex.size >= 4;
    if (stageIdx === 2) return Boolean(state.chapter2Badge) || state.dexCaught.size >= 15;
  } else if (questId === 'traveler') {
    if (stageIdx === 0) return state.fishDex.has('aurora_prism');
    if (stageIdx === 1) return state.party.some(p => ['aurofox', 'glaciopeng', 'frostseal'].includes(p.speciesId));
    if (stageIdx === 2) return Boolean(state.chapter7Badge) || state.fishDex.size >= 8;
  } else if (questId === 'xiaoyou') {
    if (stageIdx === 0) return (state.threeStarCookCount || 0) >= 1;
    if (stageIdx === 1) {
      return (state.fishBag?.glow_pearl || 0) >= 1 ||
        (state.fishBag?.star_bottle || 0) >= 1 ||
        state.fishDex.has('glow_pearl') ||
        state.fishDex.has('star_bottle');
    }
    if (stageIdx === 2) return (state.dreamMazeCleared || 0) >= 1;
  }
  return false;
}

function openQuestModal(questId) {
  const q = VILLAGER_QUESTS_DB[questId];
  if (!q) return;
  activeQuestId = questId;
  player.path = [];
  player.targetPin = null;

  const doneCount = Math.min(3, state.quests?.[questId] || 0);
  const completedAll = doneCount >= 3;
  const stageObj = completedAll ? q.stages[2] : q.stages[doneCount];
  const ready = !completedAll && isQuestStageReady(questId, doneCount);

  document.getElementById('quest-npc-name').textContent = `${q.icon} ${q.name}`;
  document.getElementById('quest-npc-subtitle').textContent = q.title;

  const npcCanvas = document.getElementById('quest-npc-canvas');
  if (npcCanvas) {
    const dpr = window.devicePixelRatio || 1;
    npcCanvas.width = 64 * dpr;
    npcCanvas.height = 64 * dpr;
    const c = npcCanvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, 64, 64);
    drawQuestVillagerNpc(c, questId, 32, 38, 0.4, 1.35);
  }

  document.getElementById('quest-stage-pills').innerHTML = [0, 1, 2].map(idx => {
    const cls = idx < doneCount ? 'done' : idx === doneCount && !completedAll ? 'active' : '';
    const txt = idx < doneCount ? `第${idx + 1}話✔` : `第${idx + 1}話`;
    return `<span class="quest-stage-pill ${cls}">${txt}</span>`;
  }).join('');

  if (completedAll) {
    document.getElementById('quest-goal-title').textContent = q.isYuyubunQuest ? '🌸 星願花田的約定圓滿達成！' : '💝 溫馨支線全篇圓滿完結！';
    document.getElementById('quest-story-box').textContent = stageObj.completeText;
    document.getElementById('quest-hint-box').textContent = q.isYuyubunQuest
      ? '專屬傳說神獸【#053 鈺鈺兔 (Yuyubun)】已經成為你永遠的奇幻夥伴囉！帶著牠一起在星願花田散步吧～'
      : `已贈予牧場紀念家具【${RANCH_FURNITURE_DB[q.rewardFurniture]?.name || ''}】，隨時可以到牧場欣賞喔！`;
    document.getElementById('quest-reward-preview').textContent = '✨ 本段故事已全部完成';
    const actBtn = document.getElementById('btn-quest-action');
    actBtn.disabled = true;
    actBtn.textContent = q.isYuyubunQuest ? '🐰 鈺鈺兔已成為永遠的夥伴' : '💝 溫馨故事已圓滿完成';
  } else {
    document.getElementById('quest-goal-title').textContent = `第 ${stageObj.stage} 話：${stageObj.goalTitle}`;
    document.getElementById('quest-story-box').textContent = stageObj.intro;
    document.getElementById('quest-hint-box').textContent = `💡 提示：${stageObj.hint}`;
    document.getElementById('quest-reward-preview').textContent = `🎁 階段謝禮：${stageObj.rewardText}`;
    const actBtn = document.getElementById('btn-quest-action');
    actBtn.disabled = !ready;
    actBtn.textContent = ready ? '✨ 交付委託・領取溫馨謝禮！' : '⏳ 條件尚未達成（完成提示後再回來吧）';
  }

  SoundFX.tap();
  document.getElementById('quest-modal').classList.remove('hidden');
}

function completeActiveQuestStage() {
  if (!activeQuestId) return;
  const q = VILLAGER_QUESTS_DB[activeQuestId];
  const stageIdx = state.quests?.[activeQuestId] || 0;
  if (!q || stageIdx >= 3 || !isQuestStageReady(activeQuestId, stageIdx)) return;

  if (activeQuestId === 'grandma') {
    if (stageIdx === 0) { state.bag.truffles += 3; state.bag.wildTruffles += 2; }
    else if (stageIdx === 1) { state.bag.miracleFruits += 2; }
    else if (stageIdx === 2) {
      if (!state.ranchFurnitureOwned.includes('grandma_teapot')) state.ranchFurnitureOwned.push('grandma_teapot');
      if (!state.ranchFurniturePlaced.includes('grandma_teapot')) state.ranchFurniturePlaced.push('grandma_teapot');
      state.bag.evoStones.light_stone = (state.bag.evoStones.light_stone || 0) + 1;
    }
  } else if (activeQuestId === 'painter') {
    if (stageIdx === 0) { state.bag.sweetBerries += 3; state.bag.apples += 3; }
    else if (stageIdx === 1) { state.bag.shinyIncense = (state.bag.shinyIncense || 0) + 1; }
    else if (stageIdx === 2) {
      if (!state.ranchFurnitureOwned.includes('painter_easel')) state.ranchFurnitureOwned.push('painter_easel');
      if (!state.ranchFurniturePlaced.includes('painter_easel')) state.ranchFurniturePlaced.push('painter_easel');
      state.bag.evoStones.thunder_stone = (state.bag.evoStones.thunder_stone || 0) + 1;
      state.bag.evoStones.dark_stone = (state.bag.evoStones.dark_stone || 0) + 1;
    }
  } else if (activeQuestId === 'traveler') {
    if (stageIdx === 0) { state.bag.truffles += 4; }
    else if (stageIdx === 1) { state.bag.miracleFruits += 2; }
    else if (stageIdx === 2) {
      if (!state.ranchFurnitureOwned.includes('aurora_lantern')) state.ranchFurnitureOwned.push('aurora_lantern');
      if (!state.ranchFurniturePlaced.includes('aurora_lantern')) state.ranchFurniturePlaced.push('aurora_lantern');
      state.bag.evoStones.ice_stone = (state.bag.evoStones.ice_stone || 0) + 1;
    }
  } else if (activeQuestId === 'xiaoyou') {
    if (stageIdx === 0) {
      state.bag.sweetBerries += 3;
      state.bag.truffles += 3;
    } else if (stageIdx === 1) {
      state.bag.miracleFruits += 2;
      state.bag.shinyIncense = (state.bag.shinyIncense || 0) + 1;
    } else if (stageIdx === 2) {
      state.quests.xiaoyou = 3;
      SoundFX.evolve();
      triggerHaptic([35, 30, 55, 30, 80]);
      updateExploreHud();
      saveGameState(true);
      document.getElementById('quest-modal').classList.add('hidden');
      openYuyubunJoinModal();
      return;
    }
  }

  const stageObj = q.stages[stageIdx];
  state.quests[activeQuestId] = stageIdx + 1;
  SoundFX.questClear();
  triggerHaptic([30, 25, 60]);
  if (typeof checkAchievements === 'function') checkAchievements();
  updateExploreHud();
  saveGameState(true);
  openQuestModal(activeQuestId);
  showToast(`💝 完成【${q.name}】第 ${stageObj.stage} 話！獲得 ${stageObj.rewardText}`);
}


function openYuyubunJoinModal() {
  document.getElementById('yuyubun-join-modal').classList.remove('hidden');
  resizeCanvases();
  SoundFX.evolve();
}


const closeQuestBtn = document.getElementById('btn-close-quest');
if (closeQuestBtn) {
  closeQuestBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('quest-modal').classList.add('hidden');
  });
}
const questActionBtn = document.getElementById('btn-quest-action');
if (questActionBtn) {
  questActionBtn.addEventListener('click', () => {
    completeActiveQuestStage();
  });
}


const confirmYuyubunJoinBtn = document.getElementById('btn-confirm-yuyubun-join');
if (confirmYuyubunJoinBtn) {
  confirmYuyubunJoinBtn.addEventListener('click', () => {
    document.getElementById('yuyubun-join-modal').classList.add('hidden');
    if (!state.yuyubunUnlocked) {
      state.yuyubunUnlocked = true;
      const yuyu = grantSpecialCreature('yuyubun', 20, '🐰 專屬傳說神獸 #053【鈺鈺兔】帶著小皇冠正式加入你的奇幻旅程！');
      if (yuyu) {
        yuyu.accessory = 'crown';
        yuyu.affection = 5;
        saveGameState(true);
      }
    }
    if (typeof checkAchievements === 'function') checkAchievements();
  });
}


let lastTime = performance.now();
let lastExpUiTick = 0;
function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  const time = now / 1000;
  lastTime = now;

  updateShinyRadarUI();
  if (now - lastExpUiTick > 420) {
    lastExpUiTick = now;
    updateRanchExpBadge();
    if (state.expedition && !document.getElementById('ranch-modal').classList.contains('hidden')) {
      updateExpeditionCountdownUI();
    }
  }

  const petModal = document.getElementById('petting-modal');
  const raceModal = document.getElementById('race-modal');
  const arenaModal = document.getElementById('arena-modal');
  const fishingModal = document.getElementById('fishing-modal');
  const rhythmModal = document.getElementById('cooking-rhythm-modal');
  const yuyubunJoinModal = document.getElementById('yuyubun-join-modal');
  const theaterModal = document.getElementById('theater-modal');

  if (theaterModal && !theaterModal.classList.contains('hidden')) {
    updateAndDrawTheater(dt, time);
  } else if (yuyubunJoinModal && !yuyubunJoinModal.classList.contains('hidden')) {
    updateAndDrawYuyubunJoin(dt, time);
  } else if (petModal && !petModal.classList.contains('hidden')) {
    updateAndDrawPetting(dt, time);
  } else if (raceModal && !raceModal.classList.contains('hidden')) {
    updateAndDrawRace(dt, time);
  } else if (arenaModal && !arenaModal.classList.contains('hidden')) {
    updateAndDrawArena(dt, time);
  } else if (fishingModal && !fishingModal.classList.contains('hidden')) {
    updateAndDrawFishing(dt, time);
  } else if (rhythmModal && !rhythmModal.classList.contains('hidden')) {
    updateAndDrawRhythm(dt, time);
  } else if (state.mode === 'TITLE') {
    updateAndDrawTitle(time);
  } else if (state.mode === 'EXPLORE' || state.mode === 'STARTER') {
    if (!document.getElementById('ranch-modal').classList.contains('hidden')) {
      updateAndDrawRanch(dt, time);
    } else {
      updateAndDrawOverworld(dt, time);
    }
  } else if (state.mode === 'BATTLE') {
    updateAndDrawBattle(dt, time);
  }

  requestAnimationFrame(gameLoop);
}

// 遊戲啟動初始化
spawnWildPiggies();
buildStarterPicker();
loadGameState();
state.mode = 'TITLE';
ensureDailyBounties();
updateDayNightUI();
ChiptuneBGM.updateButtonsUI();
ChiptuneBGM.syncTrack();
updateBattleSpeedAutoUI();
updateBountyBadgeUI();
updateShinyRadarUI();
updateRanchExpBadge();
updateCameraUI();
checkAchievements(true);
refreshTitleScreen();
resizeCanvases();
requestAnimationFrame(gameLoop);
