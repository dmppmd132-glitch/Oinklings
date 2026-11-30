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
   6. 高精緻度 Canvas Q版奇幻生物繪製引擎（豬豬/松鼠/兔子/刺蝟、NPC 與三章大師徽章）
   ========================================================================= */
const diyImageCache = new Map();
function getCachedDiyImage(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  let img = diyImageCache.get(dataUrl);
  if (!img) {
    img = new Image();
    img.src = dataUrl;
    diyImageCache.set(dataUrl, img);
  }
  return img;
}

function drawCreatureEffectsAndAccessory(ctx, outline, time, opts, accYOffset = 0) {
  ctx.filter = 'none';
  const status = opts.status || null;

  // 閃光異色版環繞星芒
  if (opts.isShiny) {
    for (let i = 0; i < 4; i++) {
      const a = time * 2.6 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * 28;
      const sy = -6 + Math.sin(a * 1.4) * 18;
      const r = 2.8 + 1.4 * Math.sin(time * 6 + i);
      ctx.fillStyle = i % 2 === 0 ? '#FFF3A1' : '#FFCCE5';
      ctx.beginPath();
      ctx.moveTo(sx, sy - r * 1.6);
      ctx.lineTo(sx + r * 0.5, sy - r * 0.5);
      ctx.lineTo(sx + r * 1.6, sy);
      ctx.lineTo(sx + r * 0.5, sy + r * 0.5);
      ctx.lineTo(sx, sy + r * 1.6);
      ctx.lineTo(sx - r * 0.5, sy + r * 0.5);
      ctx.lineTo(sx - r * 1.6, sy);
      ctx.lineTo(sx - r * 0.5, sy - r * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 護盾光環
  if ((opts.shieldTurns || 0) > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 138, 60, ${0.55 + 0.25 * Math.sin(time * 6)})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 31, 25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 異常狀態粒子
  if (status) {
    if (status.type === 'wet') {
      ctx.fillStyle = 'rgba(72, 185, 240, 0.75)';
      ctx.beginPath();
      ctx.arc(-14, -12 + Math.sin(time * 5) * 2, 3, 0, Math.PI * 2);
      ctx.arc(16, -15 + Math.cos(time * 5) * 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (status.type === 'flammable') {
      ctx.fillStyle = 'rgba(105, 195, 110, 0.85)';
      ctx.beginPath();
      ctx.arc(-16, -8 + Math.sin(time * 4) * 3, 3.2, 0, Math.PI * 2);
      ctx.arc(18, -12 + Math.cos(time * 4) * 3, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (status.type === 'paralyzed') {
      ctx.strokeStyle = '#FFB703';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-18, -22); ctx.lineTo(-12, -17); ctx.lineTo(-16, -14);
      ctx.moveTo(15, -23); ctx.lineTo(20, -18); ctx.lineTo(16, -15);
      ctx.stroke();
    } else if (status.type === 'poison') {
      ctx.fillStyle = 'rgba(155, 81, 224, 0.85)';
      ctx.beginPath();
      ctx.arc(-15, -10 - ((time * 12) % 10), 3.1, 0, Math.PI * 2);
      ctx.arc(17, -14 - ((time * 12 + 5) % 10), 2.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (status.type === 'slowed') {
      ctx.fillStyle = 'rgba(115, 195, 95, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-15, -8 + Math.sin(time * 3) * 3, 3.8, 2.0, -0.4, 0, Math.PI * 2);
      ctx.ellipse(17, -12 + Math.cos(time * 3) * 3, 3.4, 1.8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (status.type === 'sleep') {
      ctx.save();
      ctx.fillStyle = '#B89EFF';
      ctx.strokeStyle = '#3B2E2A';
      ctx.lineWidth = 2.2;
      ctx.font = '900 12px "PingFang TC", sans-serif';
      const floatZ = (time * 1.4) % 1;
      ctx.strokeText('Z', 16 + floatZ * 4, -20 - floatZ * 10);
      ctx.fillText('Z', 16 + floatZ * 4, -20 - floatZ * 10);
      ctx.font = '900 9px "PingFang TC", sans-serif';
      ctx.strokeText('z', 24 + floatZ * 5, -28 - floatZ * 12);
      ctx.fillText('z', 24 + floatZ * 5, -28 - floatZ * 12);
      ctx.restore();
    } else if (status.type === 'frost') {
      ctx.fillStyle = 'rgba(130, 230, 255, 0.88)';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      [-18, 19].forEach((fx, i) => {
        const fy = -10 + Math.sin(time * 3.5 + i * 2) * 4;
        ctx.beginPath(); ctx.arc(fx, fy, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    } else if (status.type === 'frozen') {
      ctx.save();
      ctx.fillStyle = 'rgba(128, 232, 255, 0.42)';
      ctx.strokeStyle = '#E0FAFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-25, 18); ctx.lineTo(-27, -14); ctx.lineTo(-10, -28);
      ctx.lineTo(14, -26); ctx.lineTo(27, -11); ctx.lineTo(25, 18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.moveTo(-18, -16); ctx.lineTo(-6, -24); ctx.lineTo(-2, -14); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 可愛飾品（小廚師帽／粉色蝴蝶結／小皇冠）
  const skipDuplicateCrown = opts.speciesId === 'yuyubun' && opts.accessory === 'crown';
  if (opts.accessory && !skipDuplicateCrown) {
    ctx.save();
    ctx.translate(0, accYOffset);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    if (opts.accessory === 'pink_bow') {
      ctx.translate(12, -19);
      ctx.rotate(0.32);
      ctx.fillStyle = '#FF75A0';
      ctx.beginPath();
      ctx.ellipse(-5.5, 0, 5.5, 3.8, -0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(5.5, 0, 5.5, 3.8, 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, 2); ctx.lineTo(-5, 9); ctx.lineTo(-1, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 2); ctx.lineTo(5, 9); ctx.lineTo(1, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFB8D0';
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (opts.accessory === 'chef_hat') {
      ctx.translate(7, -21);
      ctx.rotate(0.24);
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.arc(-5, -10, 6.2, 0, Math.PI * 2);
      ctx.arc(5, -10, 6.2, 0, Math.PI * 2);
      ctx.arc(0, -13.5, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.bezierCurveTo(-12, -10, -8, -19, 0, -20);
      ctx.bezierCurveTo(8, -19, 12, -10, 8, -3);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#EFE4CF';
      ctx.beginPath();
      ctx.roundRect(-8.5, -5, 17, 6.5, 2.5);
      ctx.fill(); ctx.stroke();
    } else if (opts.accessory === 'crown') {
      ctx.translate(6, -21);
      ctx.rotate(0.22);
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.moveTo(-8.5, 1);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-4.5, -5);
      ctx.lineTo(0, -13);
      ctx.lineTo(4.5, -5);
      ctx.lineTo(10, -10);
      ctx.lineTo(8.5, 1);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF595E';
      ctx.beginPath();
      ctx.arc(0, -3.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#72EFDD';
      ctx.beginPath();
      ctx.arc(-5.2, -3, 1.4, 0, Math.PI * 2);
      ctx.arc(5.2, -3, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 互動撫摸時開心臉紅與漂浮閃光
  if (opts.happyPet) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 110, 145, ${0.42 + 0.16 * Math.sin(time * 8)})`;
    ctx.beginPath();
    ctx.ellipse(-11, 4, 5.2, 3.1, 0, 0, Math.PI * 2);
    ctx.ellipse(15, 4, 5.2, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // v4.5 DIY 奇幻美容院手繪飾品
  if (opts.diyAccessoryDataUrl) {
    const diyImg = getCachedDiyImage(opts.diyAccessoryDataUrl);
    if (diyImg && diyImg.complete && diyImg.naturalWidth > 0) {
      ctx.save();
      if (opts.diyAccessorySlot === 'cheek') {
        ctx.drawImage(diyImg, 5, -4, 15, 15);
      } else {
        ctx.drawImage(diyImg, -14, -40 + accYOffset, 28, 28);
      }
      ctx.restore();
    }
  }

  // v4.0 野生動物可愛特別動作（抱果子吃 / 吹大泡泡 / 打瞌睡）
  if (opts.specialAction === 'eat_berry') {
    ctx.save();
    const munch = Math.sin(time * 12) * 1.4;
    ctx.fillStyle = '#FF597B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(14, 10 + munch, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#55B874';
    ctx.beginPath();
    ctx.ellipse(14, 3.5 + munch, 4, 2.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (opts.specialAction === 'blow_bubble') {
    ctx.save();
    const br = 8.5 + Math.sin(time * 4.5) * 2.5;
    ctx.fillStyle = 'rgba(150, 236, 255, 0.56)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(23, -1 + Math.sin(time * 3) * 1.5, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(20, -4, br * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (opts.specialAction === 'nap_sleep') {
    ctx.save();
    ctx.fillStyle = '#B89EFF';
    ctx.strokeStyle = '#3B2E2A';
    ctx.lineWidth = 2.2;
    ctx.font = '900 12px "PingFang TC", sans-serif';
    const floatZ = (time * 1.2) % 1;
    ctx.strokeText('Z', 16 + floatZ * 4, -20 - floatZ * 10);
    ctx.fillText('Z', 16 + floatZ * 4, -20 - floatZ * 10);
    ctx.font = '900 9px "PingFang TC", sans-serif';
    ctx.strokeText('z', 24 + floatZ * 5, -28 - floatZ * 12);
    ctx.fillText('z', 24 + floatZ * 5, -28 - floatZ * 12);
    ctx.restore();
  }
}

function drawSquirrelCreature(ctx, speciesId, outline, time, blink, opts) {
  const isKing = speciesId === 'flufflord';
  const isGlide = speciesId === 'glidehog';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny
    ? (isGlide ? '#A0E8FF' : isKing ? '#F5C469' : '#FFD97D')
    : (isGlide ? '#E89B4A' : isKing ? '#C77838' : '#E08E45');
  const belly = shiny ? '#FFF9E6' : '#FFF1D6';
  const tailCol = shiny
    ? (isGlide ? '#FFE670' : isKing ? '#FFE599' : '#FFF0B3')
    : (isGlide ? '#FFD24C' : isKing ? '#DE893E' : '#F2A359');

  // 超大捲曲蓬鬆尾巴
  const tailSway = Math.sin(time * 4.5 + (opts.phase || 0)) * 2.5;
  ctx.save();
  ctx.translate(0, tailSway);
  ctx.fillStyle = tailCol;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (isKing) {
    ctx.moveTo(-11, 14);
    ctx.bezierCurveTo(-40, 14, -44, -22, -24, -30);
    ctx.bezierCurveTo(-12, -35, -3, -24, -10, -12);
    ctx.bezierCurveTo(-22, -16, -24, -2, -12, 6);
  } else {
    ctx.moveTo(-10, 12);
    ctx.bezierCurveTo(-36, 12, -38, -18, -21, -24);
    ctx.bezierCurveTo(-11, -28, -5, -18, -10, -8);
    ctx.bezierCurveTo(-19, -11, -20, 0, -10, 6);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255, 250, 225, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-24, -12, isKing ? 6.5 : 5, isKing ? 9 : 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 蓬尾大將軍：秋葉披風
  if (isKing) {
    ctx.fillStyle = shiny ? '#52B788' : '#4E945B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.quadraticCurveTo(-24, 10, -17, 20);
    ctx.quadraticCurveTo(-6, 18, -2, 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // 後腳
  ctx.fillStyle = fur;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-7, 19, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9, 19, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 圓滾身體與頭部
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, 5, isKing ? 19 : 16.5, isKing ? 16.5 : 15, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(4, 8, 10, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 尖尖小耳朵
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(-7, -19, 4.5, 8, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8, -19, 4.5, 8, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 圓臉與鼓鼓頰囊
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(2, -7, 15.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(8, -2, 8.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 110, 130, 0.48)';
  ctx.beginPath();
  ctx.ellipse(1, -2, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(15, -2, 3.2, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(2, -9); ctx.lineTo(6.5, -9); ctx.moveTo(11.5, -9); ctx.lineTo(15.5, -9); ctx.stroke();
  } else {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(4.2, -9, 2.8, 0, Math.PI * 2); ctx.arc(13.5, -9, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(5, -10.2, 1.0, 0, Math.PI * 2); ctx.arc(14.1, -10.2, 0.9, 0, Math.PI * 2); ctx.fill();
  }

  // 小鼻頭與可愛門牙
  ctx.fillStyle = '#6D3B2A';
  ctx.beginPath(); ctx.ellipse(10.5, -5, 2.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(7.5, -2.5, 3.2, 3.8, 1);
  ctx.roundRect(10.7, -2.5, 3.2, 3.8, 1);
  ctx.fill(); ctx.stroke();

  if (isKing) {
    // 樹葉頭盔與金色徽紋
    ctx.fillStyle = shiny ? '#68D89B' : '#4CA66B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, -13, 15.5, Math.PI * 1.04, -Math.PI * 0.04);
    ctx.quadraticCurveTo(18, -11, 2, -13);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(7, -18, 3.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // 頭盔葉脈芽
    ctx.strokeStyle = '#3D7A4C';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -27); ctx.quadraticCurveTo(-5, -35, 3, -37); ctx.stroke();
  } else if (isGlide) {
    // 飛鼠滑翔俠：流線滑翔翼膜、帥氣護目防風鏡與電光火花
    ctx.fillStyle = shiny ? '#72EFDD' : '#FFDC5E';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-30, 14, -18, 22); ctx.lineTo(-4, 14); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, 0); ctx.quadraticCurveTo(30, 10, 18, 19); ctx.lineTo(6, 12); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 護目防風鏡
    ctx.fillStyle = '#48CAE4';
    ctx.beginPath();
    ctx.roundRect(1, -18, 15, 7, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(3, -16.5, 4, 2);
  } else {
    // 前爪抱著一顆香甜橡果
    ctx.fillStyle = '#C9894B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.ellipse(12, 8, 6.2, 7.2, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6B4226';
    ctx.beginPath(); ctx.ellipse(13.5, 3, 6.8, 3.6, 0.25, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(6.5, 8, 4.2, 3.1, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(16, 9, 4.0, 2.9, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, (isKing || isGlide) ? -7 : -3);
}

function drawRabbitCreature(ctx, speciesId, outline, time, blink, opts) {
  const isEvo = speciesId === 'lunabun' || speciesId === 'jadebun';
  const isJade = speciesId === 'jadebun';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny
    ? (isJade ? '#E8FFF6' : isEvo ? '#D9EBFF' : '#FFE4EF')
    : (isJade ? '#FFFFFF' : isEvo ? '#FAF3FF' : '#FFFDF8');
  const innerEar = shiny ? '#FFB5D0' : (isJade ? '#FF9EB8' : isEvo ? '#C8B6FF' : '#FFB5C5');

  if (isJade) {
    // 玉兔仙子背後飄浮的金色神聖月華仙環
    ctx.save();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -3, 27, 21, Math.sin(time * 2) * 0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 190, 220, 0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -3, 31, 24, -Math.sin(time * 2) * 0.08, 0.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.restore();
  } else if (isEvo) {
    // 月光疾風兔微風光環
    const windRot = time * 2.4;
    ctx.save();
    ctx.strokeStyle = `rgba(130, 235, 225, ${0.55 + 0.25 * Math.sin(time * 4)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 29, 14, Math.sin(windRot) * 0.12, 0.3, Math.PI * 1.65);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 222, 110, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 25, 11, -0.15, Math.PI * 0.8, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
  }

  // 蓬鬆蒲公英／月華尾巴
  ctx.fillStyle = isEvo ? '#FFE89E' : '#FFFFFF';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (!isEvo) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + time * 0.6;
      ctx.arc(-18 + Math.cos(a) * 3.5, 10 + Math.sin(a) * 3.5, 4.5, 0, Math.PI * 2);
    }
  } else {
    ctx.arc(-18, 9, 7, 0, Math.PI * 2);
  }
  ctx.fill(); ctx.stroke();

  // 腳掌
  ctx.fillStyle = fur;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-7, 19, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9, 19, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 身體
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, 6, isEvo ? 16.5 : 17.5, isEvo ? 15.5 : 14.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  if (isEvo) {
    // 優雅長豎耳 + 金色月牙印記
    [-6, 7].forEach((ex, i) => {
      const tilt = i === 0 ? -0.18 : 0.15;
      ctx.save();
      ctx.translate(ex, -16);
      ctx.rotate(tilt + Math.sin(time * 4 + i) * 0.04);
      ctx.fillStyle = fur;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, -12, 5.2, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = innerEar;
      ctx.beginPath(); ctx.ellipse(0, -11, 2.6, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath(); ctx.arc(0, -18, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  } else {
    // 蒲公英兔：兩根長長軟萌垂耳
    const earFlop = Math.sin(time * 4.2 + (opts.phase || 0)) * 0.08;
    ctx.save();
    ctx.translate(-12, -12);
    ctx.rotate(0.45 + earFlop);
    ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 9, 5.5, 13.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = innerEar;
    ctx.beginPath(); ctx.ellipse(0, 9, 2.8, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(14, -11);
    ctx.rotate(-0.42 - earFlop);
    ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 9, 5.2, 12.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = innerEar;
    ctx.beginPath(); ctx.ellipse(0, 9, 2.5, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 圓滾頭臉
  ctx.fillStyle = fur;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(2, -6, 15.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  if (isEvo) {
    // 額前金色月牙印記
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(7, -13, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.arc(8.4, -13.6, 2.9, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 125, 155, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, -1, 3.8, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(14.5, -1, 3.0, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛與三瓣嘴
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(2, -7); ctx.lineTo(6.5, -7); ctx.moveTo(11, -7); ctx.lineTo(15, -7); ctx.stroke();
  } else {
    ctx.fillStyle = isEvo ? '#4A3B8C' : outline;
    ctx.beginPath(); ctx.arc(4.2, -7, 2.8, 0, Math.PI * 2); ctx.arc(13, -7, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(5, -8.2, 1.0, 0, Math.PI * 2); ctx.arc(13.6, -8.2, 0.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF758F';
  ctx.beginPath(); ctx.ellipse(9.5, -3.5, 2.3, 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(9.5, -1.8); ctx.quadraticCurveTo(7, 1, 5.5, -0.5);
  ctx.moveTo(9.5, -1.8); ctx.quadraticCurveTo(12, 1, 13.5, -0.5);
  ctx.stroke();

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isEvo ? -9 : -2);
}

function drawHedgehogCreature(ctx, speciesId, outline, time, blink, opts) {
  const isKing = speciesId === 'spikeking';
  const shiny = Boolean(opts.isShiny);
  const skin = shiny ? '#FFF0D6' : '#F3D2B3';
  const shell = shiny
    ? (isKing ? '#7C65A8' : '#58B498')
    : (isKing ? '#697A8E' : '#8D5524');
  const spikeTip = shiny
    ? (isKing ? '#FFD166' : '#A7F5DC')
    : (isKing ? '#DCE5EE' : '#B57338');

  // 背後尖刺外殼／金屬鋼針
  ctx.fillStyle = shell;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const spikes = 9;
  const cxS = -3, cyS = 2, baseR = isKing ? 22 : 20;
  for (let i = 0; i <= spikes * 2; i++) {
    const a = Math.PI * 0.72 + (i / (spikes * 2)) * Math.PI * 1.18;
    const r = i % 2 === 0 ? baseR + (isKing ? 8.5 : 5.5) : baseR - 2;
    const px = cxS + Math.cos(a) * r;
    const py = cyS + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // 尖刺金屬亮片／栗子高光
  ctx.fillStyle = spikeTip;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 1.0 + i * 0.36;
    ctx.beginPath();
    ctx.arc(cxS + Math.cos(a) * (baseR - 2), cyS + Math.sin(a) * (baseR - 2), isKing ? 3.2 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 圓滾刺蝟臉與肚皮
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(6, 4, 16, 14.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 圓小耳朵
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-4, -9, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(11, -11, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 小腳掌
  ctx.fillStyle = isKing ? '#4E5D6C' : '#6B4226';
  ctx.beginPath(); ctx.roundRect(-6, 15, 8, 7, 3); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(10, 15, 8, 7, 3); ctx.fill(); ctx.stroke();

  // 腮紅與眼睛
  ctx.fillStyle = 'rgba(255, 110, 130, 0.45)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 3.8, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(17, 5, 3.0, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();

  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(8.5, -2); ctx.moveTo(13, -2); ctx.lineTo(17, -2); ctx.stroke();
  } else {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(6.5, -2, 2.8, 0, Math.PI * 2); ctx.arc(15, -2, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(7.3, -3.1, 1.0, 0, Math.PI * 2); ctx.arc(15.7, -3.1, 0.9, 0, Math.PI * 2); ctx.fill();
  }

  // 圓潤黑鼻頭
  ctx.fillStyle = '#3B2E2A';
  ctx.beginPath(); ctx.arc(19.5, 2, 3.0, 0, Math.PI * 2); ctx.fill();

  if (isKing) {
    // 鋼針刺蝟王的小金王冠
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-1, -13); ctx.lineTo(-3, -23); ctx.lineTo(3, -18);
    ctx.lineTo(7, -25); ctx.lineTo(11, -18); ctx.lineTo(17, -23);
    ctx.lineTo(15, -13); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF595E';
    ctx.beginPath(); ctx.arc(7, -16.5, 2.1, 0, Math.PI * 2); ctx.fill();
  }

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isKing ? -7 : 0);
}

function drawYuyubunCreature(ctx, outline, time, blink, opts) {
  const shiny = Boolean(opts.isShiny);

  // 周身金色星光光環與飄浮櫻花花瓣粒子
  ctx.save();
  ctx.strokeStyle = `rgba(255, 214, 112, ${0.65 + 0.25 * Math.sin(time * 3.5)})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -2, 31, 23, Math.sin(time * 1.8) * 0.1, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const ang = time * 1.4 + (i * Math.PI * 2) / 6;
    const px = Math.cos(ang) * 30;
    const py = -4 + Math.sin(ang * 1.3) * 20;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang + time);
    if (i % 2 === 0) {
      // 粉色櫻花花瓣
      ctx.fillStyle = shiny ? '#D9C2FF' : '#FFB5D5';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 2.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 金色閃耀星芒
      ctx.fillStyle = '#FFE07D';
      const r = 3.2 + 0.8 * Math.sin(time * 5 + i);
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.35, -r * 0.35);
      ctx.lineTo(r, 0); ctx.lineTo(r * 0.35, r * 0.35);
      ctx.lineTo(0, r); ctx.lineTo(-r * 0.35, r * 0.35);
      ctx.lineTo(-r, 0); ctx.lineTo(-r * 0.35, -r * 0.35);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  // 蓬鬆粉白棉球尾巴
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-18, 9, 7.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 小腳掌
  ctx.fillStyle = '#FFF7FB';
  ctx.beginPath(); ctx.ellipse(-7, 19, 6.5, 4.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9, 19, 6.8, 4.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 粉白漸層絨毛圓滾滾身體
  const bodyGrad = ctx.createRadialGradient(-3, -4, 3, 2, 7, 22);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(0.58, shiny ? '#F4E8FF' : '#FFE3F0');
  bodyGrad.addColorStop(1, shiny ? '#D5B8FF' : '#FFAACF');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 6, 18.2, 15.6, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 胸口小蝴蝶結點綴
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(8, 12, 2.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 兩根長長的垂耳 ＋ 耳根金色星星蝴蝶結
  const earFlop = Math.sin(time * 3.8 + (opts.phase || 0)) * 0.08;
  const drawStarBowEar = (ex, ey, baseRot, dir) => {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(baseRot + dir * earFlop);
    const earGrad = ctx.createLinearGradient(0, 0, 0, 22);
    earGrad.addColorStop(0, '#FFFFFF');
    earGrad.addColorStop(1, shiny ? '#E3CCFF' : '#FFC4DF');
    ctx.fillStyle = earGrad;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 10, 5.8, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF99C4';
    ctx.beginPath(); ctx.ellipse(0, 10.5, 2.8, 9.5, 0, 0, Math.PI * 2); ctx.fill();
    // 繫在耳根的閃亮金色星星蝴蝶結
    ctx.fillStyle = '#FFD166';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(-4.5, -1, 4.2, 2.8, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(4.5, -1, 4.2, 2.8, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF5B8';
    ctx.beginPath(); ctx.arc(0, -1, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  drawStarBowEar(-13, -12, 0.44, 1);
  drawStarBowEar(15, -11, -0.40, -1);

  // 圓滾粉白頭臉
  const headGrad = ctx.createRadialGradient(0, -10, 2, 2, -6, 17);
  headGrad.addColorStop(0, '#FFFFFF');
  headGrad.addColorStop(0.65, shiny ? '#F5EBFF' : '#FFEAF4');
  headGrad.addColorStop(1, shiny ? '#DCBEFF' : '#FFB5D7');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(2, -6, 16, 14, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 頭頂精緻金色小皇冠
  ctx.save();
  ctx.translate(2, -20);
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-7.5, 1.5);
  ctx.lineTo(-9, -7.5);
  ctx.lineTo(-4, -3.5);
  ctx.lineTo(0, -10.5);
  ctx.lineTo(4, -3.5);
  ctx.lineTo(9, -7.5);
  ctx.lineTo(7.5, 1.5);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF5D8F';
  ctx.beginPath(); ctx.arc(0, -2.5, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#80EDFF';
  ctx.beginPath(); ctx.arc(-4.8, -2, 1.3, 0, Math.PI * 2); ctx.arc(4.8, -2, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 粉嫩腮紅
  ctx.fillStyle = 'rgba(255, 110, 155, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-0.5, -1, 4.0, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(14.5, -1, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛與三瓣兔嘴
  if (blink || opts.joinSmile) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(4.5, -6.2, 2.8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13, -6.2, 2.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#6B245B';
    ctx.beginPath(); ctx.arc(4.4, -7, 3.0, 0, Math.PI * 2); ctx.arc(13, -7, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(5.2, -8.2, 1.1, 0, Math.PI * 2); ctx.arc(13.7, -8.2, 1.0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF6B9D';
  ctx.beginPath(); ctx.ellipse(9.5, -3.5, 2.4, 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(7.8, -1.3, 2, 0.1, Math.PI - 0.1);
  ctx.arc(11.2, -1.3, 2, 0.1, Math.PI - 0.1);
  ctx.stroke();

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -7);
}

function drawPiggy(ctx, speciesId, cx, cy, scale = 1, opts = {}) {
  const time = opts.time || 0;
  const facing = opts.facing || 1;
  const finalScale = scale * (opts.isGiant ? 1.3 : 1);
  const bob = Math.sin(time * 3.8 + (opts.phase || 0)) * 2.5;
  const squashX = 1 + Math.sin(time * 3.8 + (opts.phase || 0)) * 0.03;
  const squashY = 1 - Math.sin(time * 3.8 + (opts.phase || 0)) * 0.03;
  const blink = Math.sin(time * 1.4 + (opts.phase || 0)) > 0.96 || Boolean(opts.happyPet) || opts.specialAction === 'nap_sleep';

  ctx.save();
  ctx.translate(cx, cy + bob * finalScale);
  ctx.scale(finalScale * facing * squashX, finalScale * squashY);
  if (opts.rainbowHue) {
    ctx.filter = `hue-rotate(${opts.rainbowHue}deg) saturate(1.18)`;
  }

  const outline = '#4A352F';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.save();
  ctx.scale(1 / squashX, 1 / squashY);
  ctx.fillStyle = 'rgba(59, 46, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 25 - bob, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (speciesId === 'yuyubun') {
    drawYuyubunCreature(ctx, outline, time, blink, { ...opts, speciesId: 'yuyubun' });
    ctx.restore();
    return;
  }
  if (speciesId === 'acornrel' || speciesId === 'flufflord' || speciesId === 'glidehog') {
    drawSquirrelCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'dandebun' || speciesId === 'lunabun' || speciesId === 'jadebun') {
    drawRabbitCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'chesthog' || speciesId === 'spikeking') {
    drawHedgehogCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'shellotter' || speciesId === 'bladeotter' || speciesId === 'frostseal') {
    drawOtterCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'bubbfrog' || speciesId === 'thundtoad') {
    drawFrogCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'starowl' || speciesId === 'mystowl') {
    drawOwlCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'echobat' || speciesId === 'amethybat') {
    drawBatCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'drillmole' || speciesId === 'gemmole') {
    drawMoleCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'glowsnail' || speciesId === 'magmasnail') {
    drawSnailCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'snowfox' || speciesId === 'aurofox' || speciesId === 'starcat') {
    drawFoxCatCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'scarfpeng' || speciesId === 'glaciopeng') {
    drawPenguinCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'honeybear' || speciesId === 'frostbear' || speciesId === 'soufflebear') {
    drawBearCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (['flamegriff', 'volticorn', 'jadeturtle', 'floradeer', 'solaleo', 'zephyhawk', 'genepig', 'whalepig'].includes(speciesId)) {
    drawMythicCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }

  const palettes = {
    mushroom:      { body: '#FFB7C5', belly: '#FFDCE4', ear: '#FF92A8', snout: '#FF8EA6', hoof: '#9C6B60' },
    mushroom_king: { body: '#F79CB3', belly: '#FFE3EC', ear: '#E56B8D', snout: '#FF86A3', hoof: '#784F45' },
    chili:         { body: '#FF8C5A', belly: '#FFD5BD', ear: '#E6492D', snout: '#FFAE82', hoof: '#693B2C' },
    lava_boar:     { body: '#C9422D', belly: '#FF9D5C', ear: '#6D241C', snout: '#FF7D4D', hoof: '#3F1D18' },
    bubble:        { body: '#82E2F5', belly: '#D6F8FF', ear: '#4DC4E0', snout: '#AEEFFF', hoof: '#4C8EA8' },
    wave_pig:      { body: '#4FAFE3', belly: '#CFF2FF', ear: '#257EB5', snout: '#86D6FA', hoof: '#2D6282' },
    cloud:         { body: '#FFF1A6', belly: '#FFFBE0', ear: '#FFD24C', snout: '#FFE082', hoof: '#AD8845' },
    thunder_cloud: { body: '#FDE068', belly: '#FFF8D6', ear: '#D99B16', snout: '#FFD043', hoof: '#7A5922' },
    truffle:       { body: '#B98B68', belly: '#E6CCB2', ear: '#8C5E3C', snout: '#D4A373', hoof: '#5C3D28' },
    crystal:       { body: '#E5D4FA', belly: '#FAF5FF', ear: '#C9A4F5', snout: '#F5B8DA', hoof: '#8C62B8' },
    onsenpig:      { body: '#FFF7E8', belly: '#FFFFFF', ear: '#FFCEB5', snout: '#FFB5A7', hoof: '#D4A373' },
    sulfboar:      { body: '#C99B3B', belly: '#F4DF9B', ear: '#8C6422', snout: '#F2C14E', hoof: '#593F14' },
    magmapig:      { body: '#FF6B35', belly: '#FFB87A', ear: '#E63946', snout: '#FF9F68', hoof: '#9C2B1E' },
    steamhog:      { body: '#75C9E3', belly: '#E4F8FF', ear: '#4B97B8', snout: '#9DE0F5', hoof: '#3A6F87' },
    magepig:       { body: '#D9A8FF', belly: '#F7E8FF', ear: '#9D6CE0', snout: '#FFB5D8', hoof: '#5D3D8C' }
  };

  const shinyPalettes = {
    mushroom:      { body: '#FFE599', belly: '#FFF9DB', ear: '#FFB5C5', snout: '#FFA3B5', hoof: '#9C7B56' },
    mushroom_king: { body: '#FFE07D', belly: '#FFF8D6', ear: '#FF99B8', snout: '#FF8FB1', hoof: '#82633D' },
    chili:         { body: '#98D9FF', belly: '#E6F7FF', ear: '#4CA6FF', snout: '#FFB7C5', hoof: '#476A8A' },
    lava_boar:     { body: '#5A7DFF', belly: '#C7D8FF', ear: '#2B4299', snout: '#91B4FF', hoof: '#222F5E' },
    bubble:        { body: '#FFB8DF', belly: '#FFEBF6', ear: '#F279B8', snout: '#FFD6EE', hoof: '#9E4D7B' },
    wave_pig:      { body: '#FF91C8', belly: '#FFE3F2', ear: '#D94D94', snout: '#FFC2E2', hoof: '#822F5B' },
    cloud:         { body: '#C8F7DC', belly: '#F2FFF7', ear: '#7AD9A3', snout: '#FFE599', hoof: '#569E74' },
    thunder_cloud: { body: '#A4F0C8', belly: '#EAFFF4', ear: '#4FC989', snout: '#FFD966', hoof: '#3A7D5A' },
    truffle:       { body: '#FFF0B8', belly: '#FFFBE6', ear: '#E0B84C', snout: '#F7D070', hoof: '#8F7128' },
    crystal:       { body: '#FFF3BF', belly: '#FFFFFF', ear: '#FF99C8', snout: '#FFB5DA', hoof: '#B87A9E' },
    onsenpig:      { body: '#FFD9EC', belly: '#FFF5FA', ear: '#FF9EBB', snout: '#FFB5CC', hoof: '#C27494' },
    sulfboar:      { body: '#7CE3C4', belly: '#E0FFF4', ear: '#3AA68A', snout: '#A7F5DC', hoof: '#2B6E5B' },
    magmapig:      { body: '#66A3FF', belly: '#C7E0FF', ear: '#3366CC', snout: '#99C2FF', hoof: '#254380' },
    steamhog:      { body: '#F7B2D9', belly: '#FFF0F8', ear: '#D170A8', snout: '#FFCBE8', hoof: '#8A446D' },
    magepig:       { body: '#FFE599', belly: '#FFFBE8', ear: '#B892FF', snout: '#FFC2E0', hoof: '#6A4C93' }
  };
  const pal = (opts.isShiny ? shinyPalettes[speciesId] : palettes[speciesId]) || palettes.mushroom;

  // 尾巴繪製
  if (speciesId === 'mushroom' || speciesId === 'mushroom_king') {
    ctx.strokeStyle = outline;
    ctx.fillStyle = speciesId === 'mushroom_king' ? '#4CA66B' : '#6CC27B';
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.quadraticCurveTo(-35, -5, -31, -12);
    ctx.quadraticCurveTo(-24, -10, -22, 0);
    ctx.fill();
    ctx.stroke();
    if (speciesId === 'mushroom_king') {
      ctx.fillStyle = '#52A96B';
      ctx.beginPath();
      ctx.moveTo(-19, -8);
      ctx.quadraticCurveTo(-29, 2, -23, 14);
      ctx.quadraticCurveTo(-13, 12, -11, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (speciesId === 'chili' || speciesId === 'lava_boar') {
    ctx.fillStyle = speciesId === 'lava_boar' ? '#FF5400' : '#E63946';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-21, 5);
    ctx.quadraticCurveTo(-37, 2, -34, -14);
    ctx.quadraticCurveTo(-25, -4, -20, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = speciesId === 'lava_boar' ? '#FFD166' : '#52B788';
    ctx.beginPath();
    ctx.arc(-22, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'bubble' || speciesId === 'wave_pig' || speciesId === 'onsenpig' || speciesId === 'steamhog') {
    ctx.strokeStyle = outline;
    ctx.fillStyle = (speciesId === 'wave_pig' || speciesId === 'steamhog') ? '#9EE6FF' : 'transparent';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.bezierCurveTo(-33, 0, -35, -11, -27, -11);
    ctx.bezierCurveTo(-23, -11, -24, -4, -28, -5);
    if (speciesId === 'wave_pig' || speciesId === 'steamhog') ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.6;
  } else if (speciesId === 'cloud' || speciesId === 'thunder_cloud') {
    const twitch = Math.sin(time * 9) * 1.5;
    ctx.fillStyle = speciesId === 'thunder_cloud' ? '#FFB703' : '#FFD13B';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-21, 3);
    ctx.lineTo(-33, -4 + twitch);
    ctx.lineTo(-27, -6 + twitch);
    ctx.lineTo(-37, -17 + twitch);
    ctx.lineTo(-24, -10 + twitch);
    ctx.lineTo(-28, -8 + twitch);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'truffle' || speciesId === 'sulfboar') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.bezierCurveTo(-30, 1, -31, -8, -25, -8);
    ctx.stroke();
    ctx.lineWidth = 2.6;
  } else if (speciesId === 'crystal') {
    ctx.fillStyle = '#B892FF';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-21, 3);
    ctx.lineTo(-33, -3);
    ctx.lineTo(-28, -9);
    ctx.lineTo(-21, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'magmapig') {
    ctx.fillStyle = opts.isShiny ? '#66A3FF' : '#FF5400';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-21, 5);
    ctx.quadraticCurveTo(-35, 3, -30, -10);
    ctx.quadraticCurveTo(-24, -6, -21, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 後腳蹄
  ctx.fillStyle = pal.hoof;
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.roundRect(-14, 15, 9, 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(6, 15, 9, 10, 4);
  ctx.fill();
  ctx.stroke();

  // 身體繪製
  if (speciesId === 'cloud' || speciesId === 'thunder_cloud') {
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.arc(-14, -6, 12, 0, Math.PI * 2);
    ctx.arc(13, -7, 12, 0, Math.PI * 2);
    ctx.arc(-15, 7, 11, 0, Math.PI * 2);
    ctx.arc(14, 7, 11, 0, Math.PI * 2);
    ctx.arc(0, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.bezierCurveTo(-29, -4, -27, 14, -13, 19);
    ctx.bezierCurveTo(-4, 23, 10, 23, 18, 17);
    ctx.bezierCurveTo(28, 10, 27, -7, 18, -14);
    ctx.bezierCurveTo(10, -26, -12, -26, -20, -12);
    ctx.stroke();
  } else if (speciesId === 'magmapig') {
    // 岩漿史萊姆豬：半透明果凍與內部滾燙氣泡
    ctx.save();
    ctx.fillStyle = pal.body;
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.ellipse(0, 2, 25, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();

    ctx.fillStyle = pal.belly;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(2, 6, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 體內浮動熔岩氣泡
    const mb1 = (time * 0.95) % 1;
    const mb2 = (time * 0.75 + 0.45) % 1;
    ctx.fillStyle = opts.isShiny ? '#D9EBFF' : '#FFE066';
    ctx.beginPath();
    ctx.arc(-8, 12 - mb1 * 22, 3.2, 0, Math.PI * 2);
    ctx.arc(5, 10 - mb2 * 18, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // 果凍亮面
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-9, -8, 6.5, 3.2, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    const rx = speciesId === 'steamhog' ? 27 : 24;
    const ry = speciesId === 'steamhog' ? 22 : speciesId === 'onsenpig' ? 21 : 20;
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.ellipse(0, 1, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.ellipse(3, 7, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (speciesId === 'bubble' || speciesId === 'wave_pig') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-7, -9, 7, 4, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (speciesId === 'sulfboar') {
      // 硫磺野豬肩頸蓬鬆毛領
      ctx.fillStyle = opts.isShiny ? '#5CD4B3' : '#B38024';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-10, -10, 7, 0, Math.PI * 2);
      ctx.arc(-3, -12, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 雙耳
  ctx.fillStyle = pal.ear;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(-11, -17, 6.5, 9, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(8, -18, 6.5, 9, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 前腳蹄
  ctx.fillStyle = pal.hoof;
  ctx.beginPath();
  ctx.roundRect(-7, 17, 8, 9, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(12, 16, 8, 9, 4);
  ctx.fill();
  ctx.stroke();

  // 腮紅
  ctx.fillStyle = 'rgba(255, 110, 130, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-2, 3, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(19, 3, 3.8, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -4); ctx.lineTo(5, -4);
    ctx.moveTo(13, -4); ctx.lineTo(18, -4);
    ctx.stroke();
  } else {
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(3, -4, 3.1, 0, Math.PI * 2);
    ctx.arc(15.5, -4, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4, -5.2, 1.1, 0, Math.PI * 2);
    ctx.arc(16.3, -5.2, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (speciesId === 'chili' || speciesId === 'lava_boar' || speciesId === 'sulfboar') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, -7.5);
    ctx.moveTo(18, -9); ctx.lineTo(13, -7.5);
    ctx.stroke();
  }

  // 豬鼻子
  ctx.lineWidth = 2.3;
  ctx.fillStyle = pal.snout;
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.ellipse(11, 2.5, 7.8, 5.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.ellipse(8.8, 2.5, 1.3, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(13.2, 2.5, 1.3, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (speciesId === 'lava_boar' || speciesId === 'sulfboar' || speciesId === 'steamhog') {
    // 捲曲白獠牙
    ctx.fillStyle = '#FFFDF0';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.quadraticCurveTo(2, -1, 6, -1);
    ctx.quadraticCurveTo(6, 4, 7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, 6);
    ctx.quadraticCurveTo(20, -1, 18, -2);
    ctx.quadraticCurveTo(15, 2, 14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 頭頂／背部專屬奇幻裝飾
  if (speciesId === 'mushroom' || speciesId === 'mushroom_king') {
    const isKing = speciesId === 'mushroom_king';
    const glow = 0.25 + 0.15 * Math.sin(time * 4);
    ctx.fillStyle = isKing ? `rgba(255, 230, 120, ${glow + 0.1})` : `rgba(180, 255, 170, ${glow})`;
    ctx.beginPath();
    ctx.arc(-1, -27, isKing ? 21 : 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF5E1';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.roundRect(isKing ? -6 : -4.5, -24, isKing ? 10 : 7, 9, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isKing ? '#E63946' : '#FF595E';
    ctx.beginPath();
    const capR = isKing ? 15.5 : 12;
    ctx.arc(-1, -24, capR, Math.PI, 0);
    ctx.quadraticCurveTo(capR - 1, -20, -1, -20);
    ctx.quadraticCurveTo(-capR - 1, -20, -capR - 1, -24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isKing ? '#FFE27A' : '#FFFDF5';
    ctx.beginPath();
    ctx.arc(-6, -28, 2.7, 0, Math.PI * 2);
    ctx.arc(4, -31, 3.0, 0, Math.PI * 2);
    ctx.arc(8, -25, 2.0, 0, Math.PI * 2);
    ctx.fill();

    if (isKing) {
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -38);
      ctx.lineTo(-7, -45);
      ctx.lineTo(-2, -41);
      ctx.lineTo(0, -47);
      ctx.lineTo(3, -41);
      ctx.lineTo(7, -45);
      ctx.lineTo(6, -38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (speciesId === 'chili' || speciesId === 'lava_boar') {
    const sparkT = (time * 2.2) % 1;
    ctx.fillStyle = sparkT < 0.5 ? '#FFD166' : '#FF595E';
    ctx.beginPath();
    ctx.arc(17 + sparkT * 9, 1 - sparkT * 5, 3 * (1 - sparkT * 0.5), 0, Math.PI * 2);
    ctx.arc(15 + sparkT * 6, 4 + sparkT * 3, 2 * (1 - sparkT * 0.5), 0, Math.PI * 2);
    ctx.fill();
    if (speciesId === 'lava_boar') {
      ctx.fillStyle = '#FF9E00';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-12, -16);
      ctx.lineTo(-9, -27);
      ctx.lineTo(-4, -20);
      ctx.lineTo(0, -31);
      ctx.lineTo(5, -20);
      ctx.lineTo(10, -25);
      ctx.lineTo(8, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (speciesId === 'bubble' || speciesId === 'wave_pig') {
    const isWave = speciesId === 'wave_pig';
    ctx.fillStyle = isWave ? 'rgba(95, 205, 255, 0.92)' : 'rgba(130, 230, 255, 0.85)';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-9, -19);
    ctx.lineTo(isWave ? -12 : -9, isWave ? -31 : -28);
    ctx.lineTo(-4, -23);
    ctx.lineTo(0, isWave ? -36 : -32);
    ctx.lineTo(4, -23);
    ctx.lineTo(isWave ? 12 : 10, isWave ? -31 : -28);
    ctx.lineTo(9, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const b1 = (time * 0.9) % 1;
    const b2 = (time * 0.9 + 0.5) % 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.fillStyle = 'rgba(170, 240, 255, 0.45)';
    ctx.lineWidth = 1.6;
    [
      { x: -20, y: -10 - b1 * 22, r: 4.5 },
      { x: 22,  y: -14 - b2 * 20, r: 3.5 }
    ].forEach(b => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (speciesId === 'cloud' || speciesId === 'thunder_cloud') {
    if (speciesId === 'thunder_cloud') {
      ctx.fillStyle = '#FFB703';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-8, -21); ctx.lineTo(-13, -33); ctx.lineTo(-3, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5, -22); ctx.lineTo(9, -34); ctx.lineTo(11, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (Math.sin(time * 7) > 0.25 || speciesId === 'thunder_cloud') {
      ctx.strokeStyle = '#FFBE0B';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-22, -16);
      ctx.lineTo(-27, -21);
      ctx.lineTo(-23, -22);
      ctx.lineTo(-28, -28);
      ctx.stroke();
    }
  } else if (speciesId === 'truffle') {
    ctx.fillStyle = '#4A342B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-6, -18, 9.5, 7, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#755344';
    ctx.beginPath();
    ctx.arc(-8, -20, 2.2, 0, Math.PI * 2);
    ctx.arc(-3, -17, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6CC27B';
    ctx.beginPath();
    ctx.ellipse(5, -23, 4.5, 2.4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'crystal') {
    const nightBoost = opts.nightMode ? 0.32 : 0.14;
    const glowPulse = 0.25 + 0.18 * Math.sin(time * 4.5);
    ctx.fillStyle = `rgba(255, 130, 195, ${glowPulse + nightBoost})`;
    ctx.beginPath();
    ctx.arc(-1, -24, opts.nightMode ? 24 : 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    const crystals = opts.isShiny
      ? [
          { x: -10, y: -19, w: 6, h: 14, rot: -0.35, c: '#72EFDD' },
          { x: -1,  y: -21, w: 7.5, h: 18, rot: 0.05, c: '#FF85B3' },
          { x: 8,   y: -18, w: 5.5, h: 13, rot: 0.4,  c: '#FFD166' }
        ]
      : [
          { x: -10, y: -19, w: 6, h: 14, rot: -0.35, c: '#FF70A6' },
          { x: -1,  y: -21, w: 7.5, h: 18, rot: 0.05, c: '#FF99C8' },
          { x: 8,   y: -18, w: 5.5, h: 13, rot: 0.4,  c: '#F45B9A' }
        ];
    crystals.forEach(cr => {
      ctx.save();
      ctx.translate(cr.x, cr.y);
      ctx.rotate(cr.rot);
      ctx.fillStyle = cr.c;
      ctx.beginPath();
      ctx.moveTo(-cr.w / 2, 0);
      ctx.lineTo(0, -cr.h);
      ctx.lineTo(cr.w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-cr.w / 5, -1);
      ctx.lineTo(0, -cr.h + 2);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    const spk = 0.45 + 0.55 * Math.abs(Math.sin(time * 4));
    ctx.fillStyle = `rgba(255, 225, 245, ${spk})`;
    ctx.beginPath();
    ctx.arc(-18, -25, 2.8, 0, Math.PI * 2);
    ctx.arc(17, -21, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'onsenpig') {
    // 頭頂摺好的溫暖小毛巾與上升熱氣
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -25, 18, 7.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF758F';
    ctx.fillRect(-5, -24, 8, 2);
    // 溫泉熱氣絲
    const st = (time * 0.9) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 - st * 0.7})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, -18 - st * 10);
    ctx.quadraticCurveTo(-18, -23 - st * 10, -13, -27 - st * 10);
    ctx.stroke();
  } else if (speciesId === 'sulfboar') {
    // 鼻孔噗噗飄出的淡黃色硫磺小煙霧
    const sf1 = (time * 1.4) % 1;
    const sf2 = (time * 1.4 + 0.5) % 1;
    ctx.fillStyle = `rgba(235, 224, 90, ${0.8 - sf1 * 0.7})`;
    ctx.beginPath();
    ctx.arc(19 + sf1 * 9, -2 - sf1 * 10, 3.2 + sf1 * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(215, 198, 60, ${0.7 - sf2 * 0.6})`;
    ctx.beginPath();
    ctx.arc(17 + sf2 * 7, 1 - sf2 * 8, 2.5 + sf2 * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'steamhog') {
    // 背上雙茶壺蓋式蒸氣閥＋大浴巾＋節奏蒸氣噴發
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    [-12, -2].forEach((vx, idx) => {
      const lift = Math.abs(Math.sin(time * 5 + idx)) * 2.5;
      ctx.fillStyle = '#C9D6DF';
      ctx.beginPath();
      ctx.roundRect(vx - 4, -25, 8, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.ellipse(vx, -26 - lift, 6.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const puff = (time * 1.2 + idx * 0.5) % 1;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.85 - puff * 0.8})`;
      ctx.beginPath();
      ctx.arc(vx - puff * 4, -32 - puff * 14, 3.5 + puff * 3, 0, Math.PI * 2);
      ctx.fill();
    });
    // 額前溫泉毛巾
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.roundRect(1, -24, 15, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3B98C6';
    ctx.fillRect(4, -22, 9, 2);
  } else if (speciesId === 'magepig') {
    // 幻夢巫師豬：星辰尖頂巫師帽＋發光魔法杖
    ctx.fillStyle = '#5B3491';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, -19, 19, 5.5, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -20); ctx.quadraticCurveTo(-5, -44, 6, -42); ctx.quadraticCurveTo(9, -30, 12, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(-10, -24, 20, 3);
    ctx.beginPath(); ctx.arc(1, -31, 2.5, 0, Math.PI * 2); ctx.fill();
    // 魔杖與發光寶石
    ctx.strokeStyle = '#7F5539'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(21, 14); ctx.lineTo(27, -14); ctx.stroke();
    ctx.fillStyle = '#D58BFF'; ctx.strokeStyle = outline; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(28, -16, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, speciesId === 'magepig' ? -10 : 0);

  ctx.restore();
}

// === v2.2 ~ v2.9 新增動物與神獸 Canvas 繪圖函式（#021 ～ #050）===
function drawOtterCreature(ctx, speciesId, outline, time, blink, opts) {
  const isBlade = speciesId === 'bladeotter';
  const isSeal = speciesId === 'frostseal';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny
    ? (isSeal ? '#FFE5F4' : isBlade ? '#78B4E8' : '#F2C69D')
    : (isSeal ? '#D8F3FF' : isBlade ? '#7A99B8' : '#C89B72');
  const belly = shiny ? '#FFFDF8' : (isSeal ? '#FFFFFF' : '#F8EAD4');

  // 流線水獺／海豹尾
  ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-12, 8); ctx.quadraticCurveTo(-32, 16, -28, 3); ctx.quadraticCurveTo(-20, -2, -12, 4);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // 身體與肚皮
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(0, 5, isSeal ? 20 : 17, isSeal ? 16 : 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(4, 7, 11, 10.5, 0, 0, Math.PI * 2); ctx.fill();

  // 圓頭與小圓耳
  ctx.fillStyle = fur;
  if (!isSeal) {
    ctx.beginPath(); ctx.arc(-9, -15, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(10, -15, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(2, -7, 16, 13.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isBlade) {
    // 藍色浪花頭帶
    ctx.fillStyle = '#2B8CBE';
    ctx.beginPath(); ctx.roundRect(-13, -17, 29, 5.5, 2.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E0F7FF';
    ctx.beginPath(); ctx.arc(13, -14.2, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (isSeal) {
    // 雪花絨圍巾與冰晶皇冠
    ctx.fillStyle = '#FF758F';
    ctx.beginPath(); ctx.roundRect(-12, 0, 25, 6.5, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8CF2FF';
    ctx.beginPath();
    ctx.moveTo(-6, -19); ctx.lineTo(-4, -29); ctx.lineTo(1, -23); ctx.lineTo(4, -32);
    ctx.lineTo(8, -23); ctx.lineTo(12, -28); ctx.lineTo(11, -19); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // 臉蛋、鬍鬚與眼睛
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(8, -2, 8.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.strokeStyle = outline; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(1, -8); ctx.lineTo(5.5, -8); ctx.moveTo(11, -8); ctx.lineTo(15, -8); ctx.stroke();
  } else {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(3.5, -8, 2.8, 0, Math.PI * 2); ctx.arc(13, -8, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(4.3, -9, 1, 0, Math.PI * 2); ctx.arc(13.6, -9, 0.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#593A2E';
  ctx.beginPath(); ctx.ellipse(9.5, -4, 2.6, 1.9, 0, 0, Math.PI * 2); ctx.fill();

  if (isBlade) {
    // 雙貝殼劍
    ctx.fillStyle = '#FDECF2'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, 7); ctx.lineTo(29, -4); ctx.lineTo(24, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-11, 8); ctx.lineTo(-24, -2); ctx.lineTo(-17, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (!isSeal) {
    // 抱著粉紅扇貝
    ctx.fillStyle = '#FF9EBB'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(10, 9, 7, Math.PI * 0.95, Math.PI * 0.05); ctx.lineTo(10, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isSeal ? -8 : -4);
}

function drawFrogCreature(ctx, speciesId, outline, time, blink, opts) {
  const isToad = speciesId === 'thundtoad';
  const shiny = Boolean(opts.isShiny);
  const skin = shiny ? (isToad ? '#9BE8FF' : '#B8F2E6') : (isToad ? '#4EA87E' : '#65C470');
  const belly = shiny ? '#FFF3D6' : '#EBF9D9';

  // 後腳
  ctx.fillStyle = skin; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-12, 16, 8, 5, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(12, 16, 8, 5, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 圓潤身體
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(0, 3, isToad ? 22 : 18, isToad ? 17 : 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(4, 7, isToad ? 15 : 12, 9.5, 0, 0, Math.PI * 2); ctx.fill();

  if (isToad) {
    // 背部金色閃電花紋＋鼓脹大聲囊
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(-9, -9); ctx.lineTo(-12, -3); ctx.lineTo(-5, -8); ctx.lineTo(-10, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFE89E';
    ctx.beginPath(); ctx.ellipse(9, 4, 9.5, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    // 臉頰藍色水泡
    ctx.fillStyle = 'rgba(110, 215, 255, 0.85)';
    ctx.beginPath(); ctx.arc(14, 2, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 頭頂大眼睛
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-4, -12, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(11, -12, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.arc(-4, -12, 4, 0, Math.PI * 2); ctx.arc(11, -12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isToad ? '#D97706' : outline;
    ctx.beginPath(); ctx.arc(-3.2, -12, 2.2, 0, Math.PI * 2); ctx.arc(11.8, -12, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -5);
}

function drawOwlCreature(ctx, speciesId, outline, time, blink, opts) {
  const isMyst = speciesId === 'mystowl';
  const shiny = Boolean(opts.isShiny);
  const bodyCol = shiny ? '#8F6AD9' : (isMyst ? '#374785' : '#2C3E7B');
  const bellyCol = shiny ? '#FFF3D6' : '#DCE4FA';

  const wingFlap = Math.sin(time * 6 + (opts.phase || 0)) * 3;
  ctx.fillStyle = bodyCol; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-18, 2 + wingFlap, 6, 12, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(18, 2 - wingFlap, 6, 12, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 蛋型圓身
  ctx.beginPath(); ctx.ellipse(0, 1, isMyst ? 20 : 18, isMyst ? 20 : 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = bellyCol;
  ctx.beginPath(); ctx.ellipse(2, 6, 12, 11, 0, 0, Math.PI * 2); ctx.fill();

  if (isMyst) {
    // 胸前金色彎月與頭頂星紋巫師帽
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(2, 6, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = bellyCol;
    ctx.beginPath(); ctx.arc(4, 5, 4.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#5C3C92'; ctx.strokeStyle = outline;
    ctx.beginPath(); ctx.ellipse(0, -17, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -18); ctx.lineTo(0, -37); ctx.lineTo(10, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(0, -26, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  // 金色星星眼與小鳥喙
  ctx.fillStyle = '#FFD166';
  if (blink) {
    ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(-1, -6); ctx.moveTo(6, -6); ctx.lineTo(12, -6); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(-4, -6, 4.2, 0, Math.PI * 2); ctx.arc(9, -6, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3B2E2A';
    ctx.beginPath(); ctx.arc(-3.5, -6, 1.9, 0, Math.PI * 2); ctx.arc(9.5, -6, 1.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF9F43'; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(1, -4); ctx.lineTo(5, -4); ctx.lineTo(3, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isMyst ? -11 : -4);
}

function drawBatCreature(ctx, speciesId, outline, time, blink, opts) {
  const isAmeth = speciesId === 'amethybat';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny ? '#7AD9C7' : (isAmeth ? '#8D5CC9' : '#B99CE8');
  const wingFlap = Math.sin(time * 8 + (opts.phase || 0)) * 5;

  // 翅膀（紫晶翼蝠鑲嵌發光水晶）
  ctx.fillStyle = isAmeth ? '#5B3491' : '#7E5BB0';
  ctx.strokeStyle = outline; ctx.lineWidth = 2.2;
  [-1, 1].forEach(dir => {
    ctx.beginPath();
    ctx.moveTo(dir * 8, -2);
    ctx.quadraticCurveTo(dir * 28, -16 + wingFlap, dir * 32, 4 + wingFlap);
    ctx.quadraticCurveTo(dir * 20, 6 + wingFlap, dir * 10, 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (isAmeth) {
      ctx.fillStyle = '#E08BFF';
      ctx.beginPath(); ctx.arc(dir * 25, -4 + wingFlap, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5B3491';
    }
  });

  // 大招風耳
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(-11, -17, 7, 11, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(12, -17, 7, 11, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 圓身體與虎牙
  ctx.beginPath(); ctx.ellipse(1, 0, 16, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = '#FFE066';
    ctx.beginPath(); ctx.arc(-4, -3, 2.8, 0, Math.PI * 2); ctx.arc(8, -3, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-2, 4); ctx.lineTo(0, 8); ctx.lineTo(2, 4);
  ctx.moveTo(5, 4); ctx.lineTo(7, 8); ctx.lineTo(9, 4);
  ctx.fill();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -6);
}

function drawMoleCreature(ctx, speciesId, outline, time, blink, opts) {
  const isGem = speciesId === 'gemmole';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny ? '#D9A87E' : (isGem ? '#6D5B57' : '#8A7066');

  ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 4, isGem ? 21 : 18, isGem ? 17 : 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F2DCC6';
  ctx.beginPath(); ctx.ellipse(5, 6, 11, 10, 0, 0, Math.PI * 2); ctx.fill();

  // 強壯掘土爪（寶石礦工鼴有鑽石爪）
  ctx.fillStyle = isGem ? '#72EFDD' : '#E2D4C8';
  ctx.beginPath(); ctx.ellipse(-10, 13, 6.5, 4.5, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(14, 13, 6.5, 4.5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isGem) {
    // 黃色礦工安全帽＋探照燈
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(2, -10, 15, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF0';
    ctx.beginPath(); ctx.arc(12, -16, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 銀色螺旋小鑽頭鼻子
  ctx.fillStyle = '#D9E4EC';
  ctx.beginPath(); ctx.moveTo(11, -3); ctx.lineTo(25, 1); ctx.lineTo(11, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(2, -4, 2.3, 0, Math.PI * 2); ctx.arc(10, -4, 2.3, 0, Math.PI * 2); ctx.fill();
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isGem ? -9 : -4);
}

function drawSnailCreature(ctx, speciesId, outline, time, blink, opts) {
  const isMagma = speciesId === 'magmasnail';
  const shiny = Boolean(opts.isShiny);
  const bodyCol = shiny ? '#FFE099' : (isMagma ? '#FFB87A' : '#A9F0D1');
  const shellCol = shiny ? '#80D8FF' : (isMagma ? '#E63946' : '#40D9A8');

  // 柔軟身體
  ctx.fillStyle = bodyCol; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(2, 12, 22, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 觸角眼睛
  ctx.beginPath(); ctx.moveTo(14, 5); ctx.lineTo(17, -7); ctx.moveTo(20, 6); ctx.lineTo(24, -6); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(17, -8, 2.5, 0, Math.PI * 2); ctx.arc(24, -7, 2.5, 0, Math.PI * 2); ctx.fill();

  // 發光螺旋背殼 / 火山晶螺殼
  ctx.fillStyle = shellCol;
  ctx.beginPath(); ctx.arc(-4, -1, isMagma ? 17 : 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = isMagma ? '#FFD166' : '#E6FFF6'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(-4, -1, 8, 0, Math.PI * 1.5); ctx.stroke();
  if (isMagma) {
    ctx.fillStyle = '#FF9F43';
    ctx.beginPath(); ctx.moveTo(-9, -15); ctx.lineTo(-4, -24); ctx.lineTo(1, -15); ctx.closePath(); ctx.fill();
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -6);
}

function drawFoxCatCreature(ctx, speciesId, outline, time, blink, opts) {
  const isAuro = speciesId === 'aurofox';
  const isCat = speciesId === 'starcat';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny
    ? (isCat ? '#52408C' : '#FFE8F2')
    : (isCat ? '#2E3A6E' : isAuro ? '#F0FAFF' : '#FFFDF9');
  const earInner = isCat ? '#9BE8FF' : isAuro ? '#7CF5D4' : '#FFB5C5';

  // 尾巴（九尾極光尾 / 星塵雙尾 / 雪球尾）
  ctx.strokeStyle = outline; ctx.lineWidth = 2.1;
  if (isAuro) {
    [-0.5, -0.2, 0.1, 0.4].forEach((ang, i) => {
      ctx.save(); ctx.translate(-12, 8); ctx.rotate(ang + Math.sin(time * 3 + i) * 0.08);
      ctx.fillStyle = i % 2 === 0 ? '#7EF2C6' : '#B892FF';
      ctx.beginPath(); ctx.ellipse(-12, -2, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
  } else if (isCat) {
    [-0.25, 0.25].forEach((ang, i) => {
      ctx.save(); ctx.translate(-12, 8); ctx.rotate(ang + Math.sin(time * 4 + i) * 0.1);
      ctx.fillStyle = '#5664B3';
      ctx.beginPath(); ctx.ellipse(-11, -3, 12, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-18, 6, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 身體與尖耳頭臉
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(0, 6, 15, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(-15, -28); ctx.lineTo(-2, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -18); ctx.lineTo(15, -28); ctx.lineTo(14, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = earInner;
  ctx.beginPath(); ctx.moveTo(-10, -15); ctx.lineTo(-13, -24); ctx.lineTo(-5, -18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, -18); ctx.lineTo(13, -24); ctx.lineTo(12, -15); ctx.closePath(); ctx.fill();

  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(2, -7, 15, 12.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = isCat ? '#72EFDD' : isAuro ? '#7A5AF8' : outline;
    ctx.beginPath(); ctx.arc(-2, -7, 2.7, 0, Math.PI * 2); ctx.arc(10, -7, 2.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF758F';
  ctx.beginPath(); ctx.arc(5, -3.5, 1.9, 0, Math.PI * 2); ctx.fill();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -7);
}

function drawPenguinCreature(ctx, speciesId, outline, time, blink, opts) {
  const isGent = speciesId === 'glaciopeng';
  const shiny = Boolean(opts.isShiny);
  const backCol = shiny ? '#7E65B8' : (isGent ? '#2E4C78' : '#4C89C4');

  // 企鵝身體與白肚皮
  ctx.fillStyle = backCol; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 2, isGent ? 18 : 16, isGent ? 21 : 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(2, 5, 11.5, 14, 0, 0, Math.PI * 2); ctx.fill();

  // 小鰭翅與橘色腳掌
  ctx.fillStyle = backCol;
  ctx.beginPath(); ctx.ellipse(-16, 4, 4.5, 10, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(16, 4, 4.5, 10, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF9F43';
  ctx.beginPath(); ctx.ellipse(-7, 21, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8, 21, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isGent) {
    // 冰晶領結與黑色小禮帽
    ctx.fillStyle = '#72EFDD';
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(3, 3); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(3, 3); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2B2D42';
    ctx.beginPath(); ctx.roundRect(-12, -21, 26, 4, 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-7, -33, 16, 12, 2); ctx.fill(); ctx.stroke();
  } else {
    // 紅色暖呼呼毛線圍巾
    ctx.fillStyle = '#E63946';
    ctx.beginPath(); ctx.roundRect(-12, -2, 26, 6.5, 3); ctx.fill(); ctx.stroke();
  }

  if (!blink) {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-2, -10, 2.5, 0, Math.PI * 2); ctx.arc(9, -10, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FFB703';
  ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(11, -6); ctx.lineTo(2, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isGent ? -12 : -5);
}

function drawBearCreature(ctx, speciesId, outline, time, blink, opts) {
  const isFrost = speciesId === 'frostbear';
  const isSouffle = speciesId === 'soufflebear';
  const shiny = Boolean(opts.isShiny);
  const fur = isSouffle
    ? (shiny ? '#FFEAA0' : '#F4BA62')
    : shiny ? (isFrost ? '#D6ECFF' : '#FFD9A8') : (isFrost ? '#EDF8FF' : '#B57B4C');

  ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(-11, -18, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(11, -18, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 4, isFrost ? 22 : 19.5, isFrost ? 20 : 18.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isFrost) {
    // 極地冰晶鎧甲肩甲
    ctx.fillStyle = '#7CE0F4';
    ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(-14, -14); ctx.lineTo(-8, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -4); ctx.lineTo(14, -14); ctx.lineTo(8, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (isSouffle) {
    // 舒芙蕾蓬鬆鮮奶油圍領與頭頂鮮紅草莓
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(-8, -16, 6.5, 0, Math.PI * 2);
    ctx.arc(0, -18, 7.2, 0, Math.PI * 2);
    ctx.arc(8, -16, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // 頭頂草莓
    ctx.fillStyle = '#FF476F';
    ctx.beginPath();
    ctx.moveTo(-6, -21);
    ctx.quadraticCurveTo(0, -34, 6, -21);
    ctx.quadraticCurveTo(0, -17, -6, -21);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#52B788';
    ctx.beginPath(); ctx.ellipse(-2.5, -28, 3.5, 1.8, -0.4, 0, Math.PI * 2); ctx.ellipse(2.5, -28, 3.5, 1.8, 0.4, 0, Math.PI * 2); ctx.fill();
    // 焦糖烘焙腮紅
    ctx.fillStyle = 'rgba(255, 120, 140, 0.55)';
    ctx.beginPath(); ctx.arc(-7, -5, 3, 0, Math.PI * 2); ctx.arc(13, -5, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    // 發光蜂蜜罐
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.roundRect(5, 3, 13, 14, 4); ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = '#FFF3DF';
  ctx.beginPath(); ctx.ellipse(5, -4, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (!blink) {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-2, -10, 2.7, 0, Math.PI * 2); ctx.arc(10, -10, 2.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.ellipse(6, -5, 2.8, 2, 0, 0, Math.PI * 2); ctx.fill();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isSouffle ? -14 : -7);
}

function drawMythicCreature(ctx, speciesId, outline, time, blink, opts) {
  const shiny = Boolean(opts.isShiny);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;

  if (speciesId === 'flamegriff' || speciesId === 'zephyhawk') {
    const isHawk = speciesId === 'zephyhawk';
    const wingCol = shiny ? '#A0E8FF' : (isHawk ? '#E57A44' : '#FFB703');
    const bodyCol = shiny ? '#FFF3BF' : (isHawk ? '#5C4D9C' : '#FF7B47');
    const flap = Math.sin(time * 7) * 5;
    ctx.fillStyle = wingCol;
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.quadraticCurveTo(-32, -24 + flap, -30, 4 + flap); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -4); ctx.quadraticCurveTo(32, -24 + flap, 30, 4 + flap); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(0, 3, 16, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE082';
    ctx.beginPath(); ctx.arc(2, -10, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF9F1C';
    ctx.beginPath(); ctx.moveTo(10, -11); ctx.lineTo(20, -8); ctx.lineTo(10, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!blink) {
      ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(6, -12, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (speciesId === 'volticorn') {
    const bodyCol = shiny ? '#FFE6F2' : '#F4F8FF';
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(-28, -12); ctx.lineTo(-22, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(0, 5, 17, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(6, -10, 11, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 雷霆螺旋聖角
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.moveTo(5, -18); ctx.lineTo(13, -34); ctx.lineTo(12, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!blink) {
      ctx.fillStyle = '#4A3B8C'; ctx.beginPath(); ctx.arc(10, -11, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (speciesId === 'jadeturtle') {
    const shellCol = shiny ? '#7CE0F4' : '#3E9C66';
    ctx.fillStyle = '#99E2B4';
    ctx.beginPath(); ctx.ellipse(-12, 16, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(10, 16, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = shellCol;
    ctx.beginPath(); ctx.arc(-2, 4, 19, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A8E6CF';
    ctx.beginPath(); ctx.arc(17, 4, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!blink) { ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(20, 2, 2.2, 0, Math.PI * 2); ctx.fill(); }
  } else if (speciesId === 'floradeer') {
    const fur = shiny ? '#FFE6F2' : '#FFEAD2';
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(0, 6, 16, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(5, -9, 11, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 櫻花翡翠鹿角
    ctx.strokeStyle = '#6B4226'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(-8, -32); ctx.moveTo(8, -18); ctx.lineTo(16, -32); ctx.stroke();
    ctx.fillStyle = '#FF9EBB';
    ctx.beginPath(); ctx.arc(-9, -32, 4.2, 0, Math.PI * 2); ctx.arc(16, -32, 4.2, 0, Math.PI * 2); ctx.arc(3, -29, 3.5, 0, Math.PI * 2); ctx.fill();
    if (!blink) { ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(9, -10, 2.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (speciesId === 'solaleo') {
    const fur = shiny ? '#FFE0A3' : '#FF9F43';
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(-3, 5, 18, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 烈日鬃毛
    ctx.fillStyle = '#FF5400';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const r = i % 2 === 0 ? 18 : 13;
      const px = 6 + Math.cos(a) * r, py = -8 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE082';
    ctx.beginPath(); ctx.arc(7, -8, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!blink) { ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(11, -9, 2.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (speciesId === 'whalepig') {
    // #051 深海珍珠鯨豬 (Whalepig)：藍鯨小豬＋頭頂噴泉頂著發光珍珠！
    const bodyCol = shiny ? '#88E8FF' : '#4597D1';
    const bellyCol = shiny ? '#F0FDFF' : '#DFF5FF';
    // 鯨魚尾鰭
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.quadraticCurveTo(-29, -8, -28, -14);
    ctx.quadraticCurveTo(-22, -4, -18, 2);
    ctx.quadraticCurveTo(-28, 10, -27, 16);
    ctx.quadraticCurveTo(-20, 8, -15, 7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 圓滾滾藍鯨身體
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(1, 3, 21, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 條紋白肚皮
    ctx.fillStyle = bellyCol;
    ctx.beginPath(); ctx.ellipse(3, 10, 16, 7.5, 0, 0, Math.PI); ctx.fill();
    // 小小水豚豬鼻
    ctx.fillStyle = '#FFACC7';
    ctx.beginPath(); ctx.ellipse(15, 2, 7.5, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(13, 2, 1.3, 0, Math.PI * 2); ctx.arc(17, 2, 1.3, 0, Math.PI * 2); ctx.fill();
    if (!blink) {
      ctx.beginPath(); ctx.arc(7, -4, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    // 頭頂小噴泉水柱
    const spoutBob = Math.sin(time * 5.5) * 2;
    ctx.strokeStyle = '#72EFDD';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.quadraticCurveTo(-6, -24 + spoutBob, -10, -21 + spoutBob);
    ctx.moveTo(0, -13); ctx.quadraticCurveTo(6, -24 + spoutBob, 10, -21 + spoutBob);
    ctx.stroke();
    // 浮在噴泉頂端的發光深海珍珠
    const pGlow = 0.5 + 0.5 * Math.sin(time * 4.5);
    ctx.fillStyle = `rgba(255, 245, 195, ${0.42 + pGlow * 0.35})`;
    ctx.beginPath(); ctx.arc(0, -27 + spoutBob, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#72EFDD';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -27 + spoutBob, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    // #050 冬之創世玄武豬 (Genepig)：玄武冰甲 + 背負發光冰晶世界樹！
    const bodyCol = shiny ? '#FFF0C2' : '#90E0EF';
    ctx.fillStyle = '#2A6F97';
    ctx.beginPath(); ctx.arc(0, 2, 22, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 背上世界樹
    ctx.fillStyle = '#6B4226'; ctx.fillRect(-3, -24, 6, 10);
    ctx.fillStyle = '#72EFDD';
    ctx.beginPath(); ctx.arc(0, -28, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(2, 6, 20, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#CAF0F8';
    ctx.beginPath(); ctx.ellipse(12, 6, 7.5, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(10, 6, 1.3, 0, Math.PI * 2); ctx.arc(14, 6, 1.3, 0, Math.PI * 2); ctx.fill();
    if (!blink) { ctx.beginPath(); ctx.arc(6, 0, 2.7, 0, Math.PI * 2); ctx.arc(15, 0, 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, speciesId === 'whalepig' ? -12 : -9);
}

function drawFarmerBobbi(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.5) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#3F2D27';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  ctx.fillStyle = '#5B463E';
  ctx.beginPath();
  ctx.roundRect(-8, 10, 6.5, 8, 3);
  ctx.roundRect(1.5, 10, 6.5, 8, 3);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#4B79A1';
  ctx.beginPath();
  ctx.roundRect(-12, -3, 24, 16, 8);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#E57A44';
  ctx.beginPath();
  ctx.roundRect(-10, -4, 20, 6, 3);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#FFE0C4';
  ctx.beginPath();
  ctx.arc(0, -13, 11.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.ellipse(0, -6.5, 9, 5.5, 0, 0, Math.PI);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-4, -14, 1.8, 0, Math.PI * 2);
  ctx.arc(4, -14, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F6C453';
  ctx.beginPath();
  ctx.ellipse(0, -21.5, 18, 5.8, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -22, 10, Math.PI, 0);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#D94F3D';
  ctx.fillRect(-9.5, -24.5, 19, 3);

  ctx.restore();
}

// 第二章 NPC「溫泉老闆娘・阿梅」
function drawOnsenAmei(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.7 + 0.8) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#3F2D27';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  // 木屐
  ctx.fillStyle = '#A47148';
  ctx.beginPath();
  ctx.roundRect(-8, 11, 6, 7, 2);
  ctx.roundRect(2, 11, 6, 7, 2);
  ctx.fill(); ctx.stroke();

  // 可愛粉紅與靛青溫泉浴衣
  ctx.fillStyle = '#FF8FA3';
  ctx.beginPath();
  ctx.roundRect(-12, -4, 24, 17, 7);
  ctx.fill(); ctx.stroke();
  // 腰帶與白圍裙
  ctx.fillStyle = '#3B98C6';
  ctx.fillRect(-10, 2, 20, 4.5);
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(-8, 5, 16, 8, 3);
  ctx.fill(); ctx.stroke();

  // 頭髮後髮髻與髮簪
  ctx.fillStyle = '#4A352F';
  ctx.beginPath();
  ctx.arc(0, -24, 6.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#FF595E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-9, -27);
  ctx.lineTo(9, -22);
  ctx.stroke();

  // 臉蛋與瀏海
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#FFE3CE';
  ctx.beginPath();
  ctx.arc(0, -13, 11.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#4A352F';
  ctx.beginPath();
  ctx.arc(0, -16, 11.2, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 110, 130, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-6, -10.5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(6, -10.5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-3.8, -12.5, 1.7, 0, Math.PI * 2);
  ctx.arc(3.8, -12.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 第三章 NPC「森林管理員・里歐」
function drawRangerLeo(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.6 + 0.4) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#3F2D27';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  // 探險靴
  ctx.fillStyle = '#6B4E3D';
  ctx.beginPath();
  ctx.roundRect(-8, 10, 6.5, 8, 2.5);
  ctx.roundRect(1.5, 10, 6.5, 8, 2.5);
  ctx.fill(); ctx.stroke();

  // 橡果森林巡林員綠背心與卡其褲
  ctx.fillStyle = '#4E945B';
  ctx.beginPath();
  ctx.roundRect(-12, -4, 24, 17, 7);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E6C280';
  ctx.fillRect(-10, 4, 20, 4);
  ctx.fillStyle = '#FFE8C2';
  ctx.beginPath();
  ctx.roundRect(-5, -3, 10, 8, 3);
  ctx.fill(); ctx.stroke();

  // 紅領巾
  ctx.fillStyle = '#E56343';
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.lineTo(0, 3);
  ctx.lineTo(8, -3);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // 臉部與微笑
  ctx.fillStyle = '#FFE2CA';
  ctx.beginPath();
  ctx.arc(0, -13, 11.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#6D4C3D';
  ctx.beginPath();
  ctx.arc(0, -16, 11.2, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 120, 120, 0.4)';
  ctx.beginPath();
  ctx.ellipse(-6, -10.5, 2.6, 1.7, 0, 0, Math.PI * 2);
  ctx.ellipse(6, -10.5, 2.6, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-3.8, -12.8, 1.7, 0, Math.PI * 2);
  ctx.arc(3.8, -12.8, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // 巡林員寬邊帽與橡果徽章
  ctx.fillStyle = '#538D5B';
  ctx.beginPath();
  ctx.ellipse(0, -21, 17, 5.2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -21.5, 9.5, Math.PI, 0);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(0, -24, 3, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.restore();
}

// 第四徽章 NPC「道場館主・阿拳」
function drawDojoMaster(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 3) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(59, 46, 42, 0.2)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#3F2D27'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2B2D42'; ctx.fillRect(-11, 4, 22, 4.5);
  ctx.fillStyle = '#FFE0C4';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E56343'; ctx.fillRect(-11, -19, 22, 4.5);
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-4, -12, 1.8, 0, Math.PI * 2); ctx.arc(4, -12, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 第五章 NPC「湖畔尋寶客・阿海」
function drawFisherAhai(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.4 + 0.5) * 1.4;
  ctx.save(); ctx.translate(cx, cy - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(20, 35, 65, 0.24)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#2A334B'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#3B7EA1';
  ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166'; ctx.fillRect(-10, 2, 20, 4);
  ctx.fillStyle = '#FFE2CA';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#48CAE4';
  ctx.beginPath(); ctx.ellipse(0, -21, 15, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -21.5, 9, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-3.8, -12.5, 1.7, 0, Math.PI * 2); ctx.arc(3.8, -12.5, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 第六章 NPC「地底考古學家・博士」
function drawProfStone(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.5 + 0.2) * 1.3;
  ctx.save(); ctx.translate(cx, cy - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(30, 18, 48, 0.25)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#3D2C4D'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#F7F4FB';
  ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8E5CC9'; ctx.fillRect(-5, -3, 10, 10);
  ctx.fillStyle = '#FFE3CE';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.arc(0, -17, 12, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFDF0';
  ctx.beginPath(); ctx.arc(0, -23, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-3.8, -12, 1.8, 0, Math.PI * 2); ctx.arc(3.8, -12, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 第七章 NPC「極光守護者・雪莉」
function drawSnowSherry(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.7 + 0.6) * 1.4;
  ctx.save(); ctx.translate(cx, cy - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(20, 45, 70, 0.22)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#2B4059'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#7EC8E3';
  ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.roundRect(-13, -4, 26, 6, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE6DC';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#56CFE1';
  ctx.beginPath(); ctx.arc(0, -16, 11.5, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(0, -27, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-3.8, -12, 1.7, 0, Math.PI * 2); ctx.arc(3.8, -12, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 冠軍聯盟總冠軍「阿爾法大師」
function drawChampionMaster(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.8) * 1.5;
  ctx.save(); ctx.translate(cx, cy - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(90, 60, 15, 0.24)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#4A352F'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#8E5CC9';
  ctx.beginPath(); ctx.moveTo(-15, -2); ctx.lineTo(-19, 17); ctx.lineTo(19, 17); ctx.lineTo(15, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.roundRect(-11, -4, 22, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE2CA';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(-11, -30); ctx.lineTo(-4, -24); ctx.lineTo(0, -33); ctx.lineTo(4, -24); ctx.lineTo(11, -30); ctx.lineTo(9, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-3.8, -12, 1.8, 0, Math.PI * 2); ctx.arc(3.8, -12, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRaccoonMerchant(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 3.2) * 1.5;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();

  const outline = '#4A352F';
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = outline;

  // 條紋大尾巴
  ctx.save();
  ctx.rotate(Math.sin(time * 4) * 0.12);
  ctx.fillStyle = '#9C7A5B';
  ctx.beginPath();
  ctx.ellipse(-15, 7, 10, 5.5, -0.45, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4A352F';
  ctx.beginPath(); ctx.ellipse(-18, 5, 3, 4.5, -0.45, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 身後的奇幻大包裹
  ctx.fillStyle = '#E09F5A';
  ctx.beginPath();
  ctx.arc(-11, -2, 10, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFF3D6';
  ctx.beginPath(); ctx.arc(-11, -3, 3.5, 0, Math.PI * 2); ctx.fill();

  // 圓滾滾身體與圍巾
  ctx.fillStyle = '#9C7A5B';
  ctx.beginPath(); ctx.roundRect(-10, -4, 21, 18, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#D9534F';
  ctx.beginPath(); ctx.roundRect(-9, -4, 19, 5, 2.5); ctx.fill(); ctx.stroke();

  // 浣熊耳朵與頭部
  ctx.fillStyle = '#8C6B4D';
  ctx.beginPath();
  ctx.arc(-8, -21, 4.5, 0, Math.PI * 2);
  ctx.arc(8, -21, 4.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#B89574';
  ctx.beginPath(); ctx.ellipse(0, -13, 12.5, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 經典黑眼罩＋亮眼
  ctx.fillStyle = '#3F2D27';
  ctx.beginPath();
  ctx.ellipse(-4.5, -13, 4.2, 3.1, -0.15, 0, Math.PI * 2);
  ctx.ellipse(4.5, -13, 4.2, 3.1, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.arc(-4.2, -13.2, 1.5, 0, Math.PI * 2);
  ctx.arc(4.2, -13.2, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 淺色鼻嘴
  ctx.fillStyle = '#F7EBD9';
  ctx.beginPath(); ctx.ellipse(0, -9, 5.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3F2D27';
  ctx.beginPath(); ctx.arc(0, -10.2, 1.7, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

function drawArenaNpc(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 3.6) * 1.6;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 15, 5.2, 0, 0, Math.PI * 2); ctx.fill();

  const outline = '#4A352F';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  // 競技場戰袍
  ctx.fillStyle = '#E56343';
  ctx.beginPath(); ctx.roundRect(-11, -4, 22, 18, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.roundRect(-9, -4, 18, 5, 2.5); ctx.fill(); ctx.stroke();

  // 頭部＋金紅戰鬥頭帶
  ctx.fillStyle = '#FFE2CA';
  ctx.beginPath(); ctx.arc(0, -13, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#C93B2B';
  ctx.beginPath(); ctx.roundRect(-11.5, -21, 23, 5.5, 2.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.arc(0, -18.2, 2.6, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-3.6, -12, 1.8, 0, Math.PI * 2);
  ctx.arc(3.6, -12, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// v5.0 村民支線 NPC 繪製：梅婆、畫家少女小彩、極光旅人蒼風
function drawQuestVillagerNpc(ctx, questId, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.6 + (questId === 'painter' ? 1 : questId === 'traveler' ? 2 : 0)) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.20)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 14, 4.8, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#4A352F';
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = outline;

  if (questId === 'grandma') {
    // 暖橘針織開襟衫與白色圍裙
    ctx.fillStyle = '#E8926B';
    ctx.beginPath(); ctx.roundRect(-11, -3, 22, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.roundRect(-7, 2, 14, 13, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE4CE';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 銀白髮髻
    ctx.fillStyle = '#EFECE8';
    ctx.beginPath(); ctx.arc(0, -24, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -17, 10.8, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-3.6, -11.5, 1.6, 0, Math.PI * 2); ctx.arc(3.6, -11.5, 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (questId === 'painter') {
    // 畫家背帶裙與貝雷帽＋手中調色盤
    ctx.fillStyle = '#7AA8E8';
    ctx.beginPath(); ctx.roundRect(-10, -3, 20, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE6D4';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E0648B';
    ctx.beginPath(); ctx.ellipse(-1, -21, 12.5, 5.5, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 手上小調色盤
    ctx.fillStyle = '#FFF2D6';
    ctx.beginPath(); ctx.ellipse(12, 4, 6.5, 4.5, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF5D8F'; ctx.beginPath(); ctx.arc(10, 3, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38B6FF'; ctx.beginPath(); ctx.arc(14, 4, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-3.5, -12, 1.7, 0, Math.PI * 2); ctx.arc(3.5, -12, 1.7, 0, Math.PI * 2); ctx.fill();
  } else if (questId === 'xiaoyou') {
    // 星願少女・小悠：櫻花裙裝與頭頂大蝴蝶結
    ctx.fillStyle = '#FF94BD';
    ctx.beginPath(); ctx.roundRect(-11, -3, 22, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.roundRect(-6, -1, 12, 7, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE7D8';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5B3942';
    ctx.beginPath(); ctx.arc(0, -17, 11, Math.PI, 0); ctx.fill(); ctx.stroke();
    // 頭頂閃亮粉金蝴蝶結
    ctx.fillStyle = '#FF5D9E';
    ctx.beginPath(); ctx.ellipse(-7, -25, 6.2, 3.8, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(7, -25, 6.2, 3.8, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(0, -25, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-3.6, -12, 1.7, 0, Math.PI * 2); ctx.arc(3.6, -12, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 110, 150, 0.5)';
    ctx.beginPath(); ctx.arc(-5.6, -9.5, 2.1, 0, Math.PI * 2); ctx.arc(5.6, -9.5, 2.1, 0, Math.PI * 2); ctx.fill();
  } else {
    // 旅人長風衣與毛茸圍巾
    ctx.fillStyle = '#3A748F';
    ctx.beginPath(); ctx.roundRect(-11, -3, 22, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF9F68';
    ctx.beginPath(); ctx.roundRect(-10, -5, 20, 6, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE5D2';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2B4C5E';
    ctx.beginPath(); ctx.arc(0, -17, 11, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.arc(0, -27, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-3.6, -12, 1.7, 0, Math.PI * 2); ctx.arc(3.6, -12, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawMasterBadge(canvas, variant = 'truffle') {
  if (!canvas) return;
  const size = 110;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  ctx.translate(size / 2, size / 2);
  const palettes = {
    truffle:  { ribbon: '#E56343', rim: '#FFD166', center: '#FFF6CF', icon: '🐽' },
    spa:      { ribbon: '#3B98C6', rim: '#FF9F68', center: '#E6F7FF', icon: '♨️' },
    acorn:    { ribbon: '#4CA66B', rim: '#A7E275', center: '#F3FCEB', icon: '🌰' },
    dojo:     { ribbon: '#4D82D6', rim: '#FFE066', center: '#EBF3FF', icon: '🥋' },
    lake:     { ribbon: '#2B59C3', rim: '#72EFDD', center: '#E8F7FF', icon: '🌙' },
    cavern:   { ribbon: '#8E5CC9', rim: '#E0AAFF', center: '#F7EBFF', icon: '💎' },
    aurora:   { ribbon: '#38B6FF', rim: '#A0F0ED', center: '#EFFFFF', icon: '❄️' },
    champion: { ribbon: '#C93B2B', rim: '#FFE066', center: '#FFF9D6', icon: '👑' }
  };
  const pal = palettes[variant] || palettes.truffle;

  ctx.fillStyle = pal.ribbon;
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, 18); ctx.lineTo(-26, 46); ctx.lineTo(-10, 38); ctx.lineTo(-4, 46); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, 18); ctx.lineTo(26, 46); ctx.lineTo(10, 38); ctx.lineTo(4, 46); ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = pal.rim;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    const r = i % 2 === 0 ? 38 : 32;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = pal.center;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  if (variant === 'truffle') {
    ctx.fillStyle = '#FFB7C5';
    ctx.beginPath(); ctx.ellipse(0, 2, 13, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4A352F';
    ctx.beginPath(); ctx.ellipse(-4.5, 2, 2, 3, 0, 0, Math.PI * 2); ctx.ellipse(4.5, 2, 2, 3, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pal.icon, 0, 2);
  }
}

function drawTrainer(ctx, cx, cy, time, isMoving, facing, outfitId = state.selectedOutfit || 'default') {
  const stepBob = isMoving ? Math.abs(Math.sin(time * 12)) * 3.5 : Math.sin(time * 3) * 1.2;
  ctx.save();
  ctx.translate(cx, cy - stepBob);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 17 + stepBob, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#3F2D27';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  // 黃金冠軍披風（背後飄揚）
  if (outfitId === 'champion_cape') {
    const capeSway = Math.sin(time * 7) * 2.2;
    ctx.fillStyle = '#D94436';
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-15 - facing * 3 + capeSway, 15);
    ctx.lineTo(15 - facing * 3 + capeSway, 15);
    ctx.lineTo(10, -4);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13 - facing * 3 + capeSway, 13);
    ctx.lineTo(13 - facing * 3 + capeSway, 13);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
  }

  const legSwing = isMoving ? Math.sin(time * 12) * 3 : 0;
  ctx.fillStyle = '#5B463E';
  ctx.beginPath();
  ctx.roundRect(-7, 9 + legSwing, 6, 8, 3);
  ctx.roundRect(1, 9 - legSwing, 6, 8, 3);
  ctx.fill(); ctx.stroke();

  const bodyColors = {
    default: '#62B67B',
    hunter: '#9C6B3B',
    piggy_hood: '#FF92A8',
    champion_cape: '#354F8A'
  };
  const collarColors = {
    default: '#F78C6B',
    hunter: '#D49A42',
    piggy_hood: '#FFF5E1',
    champion_cape: '#FFD166'
  };

  ctx.fillStyle = bodyColors[outfitId] || bodyColors.default;
  ctx.beginPath();
  ctx.roundRect(-11, -4, 22, 16, 8);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = collarColors[outfitId] || collarColors.default;
  ctx.beginPath();
  ctx.roundRect(-9, -4, 18, 5, 3);
  ctx.fill(); ctx.stroke();

  if (outfitId === 'piggy_hood') {
    // 可愛小豬連帽兜＋粉紅豬耳
    ctx.fillStyle = '#FF92A8';
    ctx.beginPath();
    ctx.ellipse(-10, -23, 4.5, 6.5, -0.45, 0, Math.PI * 2);
    ctx.ellipse(10, -23, 4.5, 6.5, 0.45, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFB7C5';
    ctx.beginPath();
    ctx.arc(0, -14, 13.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = '#FFE3CE';
  ctx.beginPath();
  ctx.arc(0, -13, 11.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  if (outfitId === 'hunter') {
    // 松露獵人探險帽＋紅羽毛
    ctx.fillStyle = '#B57B4C';
    ctx.beginPath();
    ctx.ellipse(0, -20.5, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-8.5, -29, 17, 10, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E56343';
    ctx.beginPath();
    ctx.ellipse(9, -27, 5, 2.4, -0.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (outfitId === 'piggy_hood') {
    // 頭套前緣豬鼻子小徽章
    ctx.fillStyle = '#FF8EA6';
    ctx.beginPath();
    ctx.ellipse(0, -24.5, 5.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  } else if (outfitId === 'champion_cape') {
    // 冠軍黃金皇冠
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.moveTo(-9, -21);
    ctx.lineTo(-10, -31);
    ctx.lineTo(-4, -26);
    ctx.lineTo(0, -33);
    ctx.lineTo(4, -26);
    ctx.lineTo(10, -31);
    ctx.lineTo(9, -21);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E63946';
    ctx.beginPath(); ctx.arc(0, -24.5, 2.1, 0, Math.PI * 2); ctx.fill();
  } else {
    // 預設農夫草帽
    ctx.fillStyle = '#F7C97E';
    ctx.beginPath();
    ctx.ellipse(0, -21, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -22, 8.5, Math.PI, 0);
    ctx.fill(); ctx.stroke();
  }

  const eyeOffset = facing * 2.5;
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-3.5 + eyeOffset, -12, 1.8, 0, Math.PI * 2);
  ctx.arc(3.5 + eyeOffset, -12, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderPiggyPortrait(canvas, speciesId, size = 48, isShiny = false, accessory = null, extraOpts = {}) {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  drawPiggy(ctx, speciesId, size / 2, size * 0.65, size / 70, {
    time: 0.4, isShiny, accessory, ...extraOpts
  });
}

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

const mapCanvas = document.getElementById('map-canvas');
const mapCtx = mapCanvas.getContext('2d');
const camera = { x: 0, y: 0, width: 390, height: 800 };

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

const DOJO_BOSS_TEAM = [
  { speciesId: 'mushroom_king', level: 13 },
  { speciesId: 'wave_pig',      level: 13 },
  { speciesId: 'thunder_cloud', level: 13 }
];

let activeBossNpc = 'bobbi';
let activeAltarChallenge = null;

function openBossDialog(bossNpc = 'bobbi') {
  activeAltarChallenge = null;
  activeBossNpc = bossNpc;
  player.path = [];
  player.targetPin = null;
  SoundFX.oink();
  const modal = document.getElementById('boss-dialog-modal');
  const titleEl = document.getElementById('boss-dialog-title');
  const desc = document.getElementById('boss-dialog-text');
  const roster = document.getElementById('boss-dialog-roster');
  const acceptBtn = document.getElementById('btn-boss-accept');
  if (acceptBtn) acceptBtn.textContent = bossNpc === 'champion' ? '👑 開始聯盟挑戰' : '⚔️ 接受挑戰';

  const cvs = document.getElementById('boss-portrait-canvas');
  if (cvs) {
    const dpr = window.devicePixelRatio || 1;
    cvs.width = 96 * dpr;
    cvs.height = 96 * dpr;
    const c = cvs.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, 96, 96);
    if (bossNpc === 'champion') {
      drawChampionMaster(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'genepig', 68, 56, 0.78, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'sherry') {
      drawSnowSherry(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'aurofox', 68, 56, 0.78, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'prof') {
      drawProfStone(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'gemmole', 68, 56, 0.80, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'ahai') {
      drawFisherAhai(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'bladeotter', 68, 56, 0.80, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'dojo') {
      drawDojoMaster(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'thunder_cloud', 68, 56, 0.82, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'leo') {
      drawRangerLeo(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'flufflord', 68, 56, 0.78, { time: 0.4, facing: -1 });
    } else if (bossNpc === 'amei') {
      drawOnsenAmei(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'steamhog', 68, 56, 0.80, { time: 0.4, facing: -1 });
    } else {
      drawFarmerBobbi(c, 32, 58, 0.3, 1.45);
      drawPiggy(c, 'mushroom_king', 68, 56, 0.85, { time: 0.4, facing: -1 });
    }
  }

  const hardNote = isHardModeActive() ? ' 🔥[二週目Lv.22-25]' : '';
  if (bossNpc === 'champion') {
    titleEl.textContent = '👑 Oinklings 冠軍聯盟總決賽';
    desc.textContent = state.championTrophy
      ? '歡迎衛冕冠軍再次踏上冠軍神殿王座！要重新挑戰四大天王與阿爾法大師的 5 連戰嗎？'
      : '歡迎來到神聖的冠軍神殿！連續擊敗四大屬性天王與神秘總冠軍・阿爾法大師，即可登上 Oinklings 最高殿堂！';
    roster.innerHTML = `聯盟賽制：4 位屬性天王 ＋ 神秘總冠軍 (共 5 場連續 3v3)${hardNote}<br>※ 戰間不自動補血，可使用蜂蜜蘋果與切換隊友；不可逃跑`;
  } else if (bossNpc === 'sherry') {
    titleEl.textContent = '❄️ 極光守護者・雪莉';
    desc.textContent = state.chapter7Badge
      ? '能在冰天雪地中獲得【極光大師徽章】，你的夥伴真的好溫暖！想再切磋一次嗎？'
      : '歡迎來到極光冰晶雪原的暖呼呼圓頂冰屋！想拿下最後一枚【極光大師徽章】前往冠軍神殿，先接下我的極寒試煉吧！';
    roster.innerHTML = `頭目陣容：#038 九尾極光狐 → #040 冰川紳士企鵝 → #042 霜甲巨熊 (Lv.${applyHardModeLevel(18, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'prof') {
    titleEl.textContent = '⛏️ 地底考古學家・博士';
    desc.textContent = state.chapter6Badge
      ? '太精彩了，【晶洞大師徽章】的持有者！要再和我研究地底晶洞的對戰共鳴嗎？'
      : '喔！居然能穿越黑暗來到水晶地底洞窟最深處！讓我用發掘自晶脈的三隻夥伴測試你的實力吧！';
    roster.innerHTML = `頭目陣容：#028 紫晶翼蝠 → #030 寶石礦工鼴 → #032 熔岩晶螺 (Lv.${applyHardModeLevel(16, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'ahai') {
    titleEl.textContent = '💎 湖畔尋寶客・阿海';
    desc.textContent = state.chapter5Badge
      ? '哈哈，拿到【星湖大師徽章】的尋寶高手又來啦！想再跟我過幾招嗎？'
      : '噓……湖底的水結晶正閃閃發亮呢！不過既然能走到星光湖畔的棧橋盡頭，就來一場水波與星光的 3v3 對決吧！';
    roster.innerHTML = `頭目陣容：#022 浪花劍客獺 → #024 雷鳴大蟾蜍 → #026 占卜大貓頭鷹 (Lv.${applyHardModeLevel(15, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'dojo') {
    titleEl.textContent = '🥋 道場館主・阿拳';
    desc.textContent = state.chapter4Badge
      ? '喝哈！獲得【道場大師徽章】的武道家，想再次磨練你與夥伴的配招節奏嗎？'
      : '歡迎來到新手村技能道場！自由配招只是基本功，能擊敗我三隻 Lv.13 王牌進階豬豬，才有資格拿走【道場大師徽章】！';
    roster.innerHTML = `頭目陣容：#002 菇王豬 → #006 海浪豬 → #008 雷雲豬 (Lv.${applyHardModeLevel(13, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'leo') {
    titleEl.textContent = '🌲 森林管理員・里歐';
    desc.textContent = state.chapter3Badge
      ? '嗨，拿到【橡果大師徽章】的森林守護者！想再次挑戰我與森之王牌小動物的全力對戰嗎？'
      : '歡迎來到迷霧橡果森林的陽光空地！這裡住著敏銳又強大的森之小動物，先接下我三隻 Lv.14 王牌夥伴的試煉吧！';
    roster.innerHTML = `頭目陣容：#016 蓬尾大將軍 → #018 月光疾風兔 → #020 鋼針刺蝟王 (Lv.${applyHardModeLevel(14, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else if (bossNpc === 'amei') {
    titleEl.textContent = '♨️ 溫泉老闆娘・阿梅';
    desc.textContent = state.chapter2Badge
      ? '哎呀，拿到【溫泉大師徽章】的貴客又回來泡湯啦！想再和我的溫泉王牌豬豬熱情切磋嗎？'
      : '歡迎光臨熔岩溫泉鄉的奇蹟大湯屋！想贏得湯屋最高的榮譽徽章，先來接下我三隻 Lv.12 王牌豬豬的暖呼呼試煉吧！';
    roster.innerHTML = `頭目陣容：#004 熔岩野豬 → #012 硫磺野豬 → #014 蒸氣巨豬 (Lv.${applyHardModeLevel(12, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  } else {
    titleEl.textContent = '👒 果園守護者・老農波比';
    desc.textContent = state.chapter1Badge
      ? '哈哈，拿著【松露大師徽章】的訓練家！想再次與我三隻進化型王牌豬豬切磋嗎？'
      : '呵呵！能穿越奇異果樹來到秘密果園深處，很有兩下子嘛！準備好迎接「果園守護者」的三隻 Lv.10 進化型王牌豬豬試煉了嗎？';
    roster.innerHTML = `頭目陣容：#002 菇王豬 → #006 海浪豬 → #004 熔岩野豬 (Lv.${applyHardModeLevel(10, true)})${hardNote}<br>※ 頭目戰不可逃跑、不可使用香甜松露`;
  }
  modal.classList.remove('hidden');
}

function openAltarDialog(altar) {
  if (!altar) return;
  activeAltarChallenge = altar;
  player.path = [];
  player.targetPin = null;
  SoundFX.evolve();
  const sp = SPECIES_DB[altar.speciesId];
  const modal = document.getElementById('boss-dialog-modal');
  const titleEl = document.getElementById('boss-dialog-title');
  const desc = document.getElementById('boss-dialog-text');
  const roster = document.getElementById('boss-dialog-roster');
  const acceptBtn = document.getElementById('btn-boss-accept');
  if (acceptBtn) acceptBtn.textContent = '✨ 挑戰神獸';

  const cvs = document.getElementById('boss-portrait-canvas');
  if (cvs) {
    renderPiggyPortrait(cvs, altar.speciesId, 96, false, null);
  }
  const lv = applyHardModeLevel(altar.level, true);
  titleEl.textContent = `🌟 ${altar.altarName}`;
  desc.textContent = altar.desc;
  roster.innerHTML = `傳說神獸：${sp.dexNo} ${sp.name} (${formatElementLabels(sp)} · Lv.${lv})<br>※ 可在戰鬥中丟出【🍙 香甜松露】嘗試收服！`;
  modal.classList.remove('hidden');
}

function updateAndDrawOverworld(dt, time) {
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
    if (state.stats.steps % 20 === 0 && typeof checkAchievements === 'function') {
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
        return;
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
      return;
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
      return;
    }
  }

  if (state.currentMap === 'village') {
    if (state.mode === 'EXPLORE' && !dialogOpen && typeof ARENA_NPC_POS !== 'undefined' && player.arenaPromptCooldown <= 0) {
      if (Math.hypot(player.x - (ARENA_NPC_POS.tx + 0.5) * TILE_SIZE, player.y - (ARENA_NPC_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.45 && typeof openArenaModal === 'function') {
        openArenaModal();
        return;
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
          return;
        }
      } else if (isNightMode() && curTxNow < 14 && (curTile === 0 || curTile === 5) && player.orchardStepLock <= 0) {
        player.villageNightStepCount += 1;
        if (player.villageNightStepCount >= 12 && Math.random() < 0.25) {
          player.villageNightStepCount = 0;
          player.orchardStepLock = 5.0;
          const rolled = rollVillageNightEncounter();
          startBattle({ speciesId: rolled.speciesId, level: rolled.level, isShiny: rolled.isShiny, active: true });
          return;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.ranchPromptCooldown <= 0 && curTxNow === RANCH_GATE_POS.tx && curTyNow === RANCH_GATE_POS.ty) {
      openRanchModal();
      return;
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.dojoPromptCooldown <= 0 && curTxNow === DOJO_DOOR_POS.tx && curTyNow === DOJO_DOOR_POS.ty) {
      openDojoModal();
      return;
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && typeof CUSTOM_GYM_DOOR_POS !== 'undefined' && player.customGymPromptCooldown <= 0 && curTxNow === CUSTOM_GYM_DOOR_POS.tx && curTyNow === CUSTOM_GYM_DOOR_POS.ty) {
      if (typeof openCustomGymModal === 'function') openCustomGymModal();
      return;
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && state.secretOrchardUnlocked && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (BOBBI_POS.tx + 0.5) * TILE_SIZE, player.y - (BOBBI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('bobbi');
        return;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0) {
      if (curTxNow === VILLAGE_SPA_EXIT.tx && curTyNow === VILLAGE_SPA_EXIT.ty) { switchMap('lava_spa'); return; }
      if (curTxNow === VILLAGE_FOREST_EXIT.tx && curTyNow === VILLAGE_FOREST_EXIT.ty) { switchMap('acorn_woods'); return; }
      if (curTxNow === VILLAGE_LAKE_EXIT.tx && curTyNow === VILLAGE_LAKE_EXIT.ty) { switchMap('starlight_lake'); return; }
      if (curTxNow === VILLAGE_CHAMPION_EXIT.tx && curTyNow === VILLAGE_CHAMPION_EXIT.ty) { switchMap('champion_hall'); return; }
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
          return;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (AMEI_POS.tx + 0.5) * TILE_SIZE, player.y - (AMEI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('amei');
        return;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0) {
      if (curTxNow === SPA_VILLAGE_EXIT.tx && curTyNow === SPA_VILLAGE_EXIT.ty) { switchMap('village'); return; }
      if (curTxNow === SPA_CAVERN_EXIT.tx && curTyNow === SPA_CAVERN_EXIT.ty) { switchMap('crystal_cavern'); return; }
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
          return;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (LEO_POS.tx + 0.5) * TILE_SIZE, player.y - (LEO_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('leo');
        return;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0 && curTxNow === FOREST_VILLAGE_EXIT.tx && curTyNow === FOREST_VILLAGE_EXIT.ty) {
      switchMap('village');
      return;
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
          return;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (AHAI_POS.tx + 0.5) * TILE_SIZE, player.y - (AHAI_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('ahai');
        return;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0) {
      if (curTxNow === LAKE_VILLAGE_EXIT.tx && curTyNow === LAKE_VILLAGE_EXIT.ty) { switchMap('village'); return; }
      if (curTxNow === LAKE_SNOW_EXIT.tx && curTyNow === LAKE_SNOW_EXIT.ty) { switchMap('aurora_snowfield'); return; }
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
          return;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (PROF_POS.tx + 0.5) * TILE_SIZE, player.y - (PROF_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('prof');
        return;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0 && curTxNow === CAVERN_SPA_EXIT.tx && curTyNow === CAVERN_SPA_EXIT.ty) {
      switchMap('lava_spa');
      return;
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
          return;
        }
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (SHERRY_POS.tx + 0.5) * TILE_SIZE, player.y - (SHERRY_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.55) {
        openBossDialog('sherry');
        return;
      }
    }

    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0 && curTxNow === SNOW_LAKE_EXIT.tx && curTyNow === SNOW_LAKE_EXIT.ty) {
      switchMap('starlight_lake');
      return;
    }
  } else if (state.currentMap === 'champion_hall') {
    if (state.mode === 'EXPLORE' && !dialogOpen && player.bossPromptCooldown <= 0) {
      if (Math.hypot(player.x - (CHAMPION_THRONE_POS.tx + 0.5) * TILE_SIZE, player.y - (CHAMPION_THRONE_POS.ty + 0.5) * TILE_SIZE) < TILE_SIZE * 1.65) {
        openBossDialog('champion');
        return;
      }
    }
    if (state.mode === 'EXPLORE' && !dialogOpen && player.warpCooldown <= 0 && curTxNow === CHAMPION_VILLAGE_EXIT.tx && curTyNow === CHAMPION_VILLAGE_EXIT.ty) {
      switchMap('village');
      return;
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
      return;
    }
  }

  // 相機平滑跟隨
  const mapW = MAP_COLS * TILE_SIZE;
  const mapH = MAP_ROWS * TILE_SIZE;
  const targetCamX = Math.max(0, Math.min(mapW - camera.width, player.x - camera.width / 2));
  const targetCamY = Math.max(0, Math.min(mapH - camera.height, player.y - camera.height / 2));
  camera.x += (targetCamX - camera.x) * Math.min(1, dt * 8);
  camera.y += (targetCamY - camera.y) * Math.min(1, dt * 8);

  const ctx = mapCtx;
  const grid = getActiveMap();
  const nightNow = isNightMode();
  ctx.clearRect(0, 0, camera.width, camera.height);
  ctx.save();
  ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

  ctx.fillStyle = state.currentMap === 'lava_spa'
    ? '#F3B47C'
    : state.currentMap === 'acorn_woods'
    ? '#75AF64'
    : state.currentMap === 'starlight_lake'
    ? '#1D375E'
    : state.currentMap === 'crystal_cavern'
    ? '#281F3D'
    : state.currentMap === 'aurora_snowfield'
    ? '#E6F4FC'
    : state.currentMap === 'champion_hall'
    ? '#EDE2C8'
    : '#99CE89';
  ctx.fillRect(0, 0, mapW, mapH);

  // 繪製地圖瓦片
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = 0; tx < MAP_COLS; tx++) {
      const tile = grid[ty][tx];
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;

      if (tile === 0 || tile === 5) {
        if ((tx + ty) % 2 === 0) {
          ctx.fillStyle = '#92C981';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }
        if (tile === 5) {
          ctx.fillStyle = '#FFF5B8';
          ctx.beginPath();
          ctx.arc(px + 14, py + 15, 3.2, 0, Math.PI * 2);
          ctx.arc(px + 30, py + 28, 3.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FF9EBB';
          ctx.beginPath();
          ctx.arc(px + 28, py + 13, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 1) {
        if (state.currentMap === 'starlight_lake') {
          ctx.fillStyle = '#9C6D46';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#855834';
          ctx.fillRect(px + 2, py + 10, TILE_SIZE - 4, 3);
          ctx.fillRect(px + 2, py + 26, TILE_SIZE - 4, 3);
          ctx.fillStyle = '#B88459';
          ctx.fillRect(px + 4, py + 3, 6, 4);
          ctx.fillRect(px + 34, py + 3, 6, 4);
        } else if (state.currentMap === 'crystal_cavern') {
          ctx.fillStyle = '#52466B';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#423759';
          ctx.beginPath();
          ctx.roundRect(px + 4, py + 5, 16, 14, 5);
          ctx.roundRect(px + 23, py + 22, 16, 15, 5);
          ctx.fill();
        } else if (state.currentMap === 'aurora_snowfield') {
          ctx.fillStyle = '#DFEFF8';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#C5E0F0';
          ctx.beginPath();
          ctx.roundRect(px + 4, py + 5, 16, 14, 5);
          ctx.roundRect(px + 23, py + 22, 16, 15, 5);
          ctx.fill();
        } else if (state.currentMap === 'champion_hall') {
          ctx.fillStyle = '#D94436';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#FFD166';
          ctx.fillRect(px + 2, py, 3, TILE_SIZE);
          ctx.fillRect(px + TILE_SIZE - 5, py, 3, TILE_SIZE);
        } else {
          ctx.fillStyle = state.currentMap === 'lava_spa'
            ? '#EAD3B8'
            : state.currentMap === 'acorn_woods'
            ? '#DECAA8'
            : '#EFE4CF';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = state.currentMap === 'lava_spa'
            ? '#D6B899'
            : state.currentMap === 'acorn_woods'
            ? '#C8B08A'
            : '#E1D2B7';
          ctx.beginPath();
          ctx.roundRect(px + 4, py + 5, 16, 14, 5);
          ctx.roundRect(px + 23, py + 22, 16, 15, 5);
          ctx.fill();
        }
      } else if (tile === 2) {
        ctx.fillStyle = '#7ED0E6';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2;
        const waveX = Math.sin(time * 2 + ty) * 3;
        ctx.beginPath();
        ctx.moveTo(px + 8 + waveX, py + 16);
        ctx.quadraticCurveTo(px + 18 + waveX, py + 13, px + 26 + waveX, py + 16);
        ctx.stroke();
      } else if (tile === 3) {
        const isSakuraTree = state.currentMap === 'village' && typeof SAKURA_TREE_POS !== 'undefined' && tx === SAKURA_TREE_POS.tx && ty === SAKURA_TREE_POS.ty;
        ctx.fillStyle = '#89BF79';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(50, 75, 45, 0.18)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 37, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isSakuraTree ? '#7B4F3B' : '#8B624C';
        ctx.fillRect(px + 18, py + 24, 8, 12);
        if (isSakuraTree) {
          ctx.fillStyle = '#FF8BB5';
          ctx.beginPath();
          ctx.arc(px + 22, py + 17, 16.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFC2D9';
          ctx.beginPath();
          ctx.arc(px + 18, py + 13, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFE9F2';
          ctx.beginPath();
          ctx.arc(px + 26, py + 14, 6.5, 0, Math.PI * 2);
          ctx.fill();
          // 飄落花瓣點綴
          const pOff = (time * 18) % 24;
          ctx.fillStyle = 'rgba(255, 165, 200, 0.9)';
          ctx.beginPath();
          ctx.ellipse(px + 10 + Math.sin(time * 3) * 4, py + 20 + pOff * 0.7, 2.5, 1.5, time, 0, Math.PI * 2);
          ctx.ellipse(px + 33 + Math.cos(time * 2.5) * 4, py + 14 + ((pOff + 11) % 24) * 0.7, 2.5, 1.5, -time, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#4E945B';
          ctx.beginPath();
          ctx.arc(px + 22, py + 18, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#63AD6D';
          ctx.beginPath();
          ctx.arc(px + 19, py + 15, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 4) {
        ctx.fillStyle = '#EFE4CF';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#B8B0A4';
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7CE0F4';
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 14, 0, Math.PI * 2);
        ctx.fill();
        const pulse = 0.5 + 0.5 * Math.sin(time * 4);
        ctx.strokeStyle = `rgba(255,255,255,${0.4 + pulse * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 6 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tile === 6) {
        ctx.fillStyle = '#9ED682';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(50, 75, 45, 0.18)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 37, 14, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8B624C';
        ctx.fillRect(px + 18, py + 24, 8, 12);
        ctx.fillStyle = '#489957';
        ctx.beginPath();
        ctx.arc(px + 22, py + 18, 15.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#65B96F';
        ctx.beginPath();
        ctx.arc(px + 19, py + 15, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#FF6B6B' : '#FFD166';
        ctx.beginPath();
        ctx.arc(px + 15, py + 17, 3.2, 0, Math.PI * 2);
        ctx.arc(px + 28, py + 14, 3.0, 0, Math.PI * 2);
        ctx.arc(px + 23, py + 24, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 7) {
        ctx.fillStyle = '#89BF79';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(50, 75, 45, 0.2)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 37, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7E543E';
        ctx.fillRect(px + 17.5, py + 24, 9, 13);
        ctx.fillStyle = '#53A860';
        ctx.beginPath();
        ctx.arc(px + 22, py + 17.5, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#79CA72';
        ctx.beginPath();
        ctx.arc(px + 19, py + 14.5, 10.5, 0, Math.PI * 2);
        ctx.fill();
        const glowPulse = 0.65 + 0.35 * Math.sin(time * 4.5);
        ctx.fillStyle = '#FFD166';
        ctx.beginPath();
        ctx.arc(px + 14.5, py + 16, 3.4, 0, Math.PI * 2);
        ctx.arc(px + 28.5, py + 19, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF8FA3';
        ctx.beginPath();
        ctx.arc(px + 22, py + 10.5, 3.0, 0, Math.PI * 2);
        ctx.fill();
        if (!state.secretOrchardUnlocked) {
          ctx.strokeStyle = `rgba(255, 232, 128, ${glowPulse * 0.85})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(px + 22, py + 18, 17 + glowPulse * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (tile === 8) {
        ctx.fillStyle = '#A6DA89';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#FFF3E0';
        ctx.beginPath();
        ctx.roundRect(px + 7, py + 10, 30, 26, 6);
        ctx.fill();
        ctx.fillStyle = '#F7B299';
        ctx.fillRect(px + 11, py + 14, 22, 18);
        ctx.fillStyle = '#C68B59';
        ctx.strokeStyle = '#4A352F';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px + 12, py + 17, 20, 14, 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E55343';
        ctx.beginPath();
        ctx.arc(px + 18, py + 16, 4.2, 0, Math.PI * 2);
        ctx.arc(px + 25, py + 17, 3.8, 0, Math.PI * 2);
        ctx.fill();
        if (player.orchardCooldown <= 0) {
          const spk = 0.5 + 0.5 * Math.sin(time * 5);
          ctx.fillStyle = `rgba(255, 238, 130, ${0.5 + spk * 0.5})`;
          ctx.beginPath();
          ctx.arc(px + 11, py + 11, 2.6, 0, Math.PI * 2);
          ctx.arc(px + 33, py + 13, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 9) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#A6DA89' : '#9ED382';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 3 + ty) % 4 === 0) {
          ctx.fillStyle = 'rgba(255, 198, 214, 0.85)';
          ctx.beginPath();
          ctx.arc(px + 15, py + 18, 2.4, 0, Math.PI * 2);
          ctx.arc(px + 31, py + 29, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 10) {
        const treeKey = `${tx},${ty}`;
        const ready = (miracleTreeCooldowns[treeKey] || 0) <= 0;
        ctx.fillStyle = '#A6DA89';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (ready) {
          const aura = 0.35 + 0.25 * Math.sin(time * 4 + tx);
          ctx.fillStyle = `rgba(255, 224, 102, ${aura})`;
          ctx.beginPath();
          ctx.arc(px + 22, py + 19, 21, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(50, 75, 45, 0.2)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 37, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8B5A2B';
        ctx.fillRect(px + 17.5, py + 24, 9, 13);
        ctx.fillStyle = ready ? '#58B368' : '#4E945B';
        ctx.beginPath();
        ctx.arc(px + 22, py + 17.5, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ready ? '#84D975' : '#65B26E';
        ctx.beginPath();
        ctx.arc(px + 19, py + 14.5, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ready ? '#FFE066' : '#C9B37E';
        ctx.strokeStyle = '#6B4E1B';
        ctx.lineWidth = 1.4;
        [
          { fx: px + 14.5, fy: py + 16 },
          { fx: px + 28,   fy: py + 14.5 },
          { fx: px + 22,   fy: py + 23.5 }
        ].forEach(f => {
          ctx.beginPath();
          ctx.arc(f.fx, f.fy, 3.6, 0, Math.PI * 2);
          ctx.fill();
          if (ready) ctx.stroke();
        });
      } else if (tile === 11 || tile === 12) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#A4DB87' : '#9BD27F';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (tile === 12) {
          ctx.fillStyle = '#EFE4CF';
          ctx.beginPath();
          ctx.roundRect(px + 6, py + 8, TILE_SIZE - 8, TILE_SIZE - 14, 8);
          ctx.fill();
        }
      } else if (tile === 13 || tile === 14) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#92C981' : '#99CE89';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (tile === 14) {
          ctx.fillStyle = '#EFE4CF';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#D95F43';
          ctx.beginPath();
          ctx.roundRect(px + 6, py + 6, TILE_SIZE - 12, 18, 5);
          ctx.fill();
        }
      } else if (tile === 15 || tile === 19) {
        ctx.fillStyle = tile === 15 ? '#EFE4CF' : '#EAD3B8';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const pulse = 0.55 + 0.45 * Math.sin(time * 4.2);
        ctx.fillStyle = tile === 15 ? `rgba(255, 122, 69, ${0.28 + pulse * 0.2})` : `rgba(110, 210, 145, ${0.28 + pulse * 0.2})`;
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tile === 15 ? '♨️' : '🏡', px + 22, py + 28);
      } else if (tile === 16) {
        ctx.fillStyle = '#E89B63';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(74, 42, 28, 0.24)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 36, 17, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8C523E';
        ctx.strokeStyle = '#4A2C22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px + 5, py + 7, 34, 30, 11);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#A86750';
        ctx.beginPath();
        ctx.ellipse(px + 18, py + 16, 10, 6, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 17 || tile === 20) {
        ctx.fillStyle = '#B89B82';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = tile === 20 ? '#5BD4EB' : '#7CDCF2';
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        const st = (time * 0.7 + (tx + ty) * 0.25) % 1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.75 - st * 0.65})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 14, py + 26 - st * 14);
        ctx.quadraticCurveTo(px + 18, py + 20 - st * 14, px + 14, py + 15 - st * 14);
        ctx.moveTo(px + 28, py + 29 - st * 12);
        ctx.quadraticCurveTo(px + 32, py + 23 - st * 12, px + 28, py + 18 - st * 12);
        ctx.stroke();
        if (tile === 20) {
          const p = 0.5 + 0.5 * Math.sin(time * 4.5);
          ctx.strokeStyle = `rgba(255, 250, 210, ${0.5 + p * 0.45})`;
          ctx.beginPath();
          ctx.arc(px + 22, py + 22, 8 + p * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (tile === 18) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#F3B47C' : '#ECA86E';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 5 + ty * 3) % 4 === 0) {
          ctx.fillStyle = '#D9854C';
          ctx.beginPath();
          ctx.arc(px + 14, py + 16, 2.5, 0, Math.PI * 2);
          ctx.arc(px + 30, py + 29, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 21) {
        ctx.fillStyle = '#F3B47C';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else if (tile === 22 || tile === 28) {
        ctx.fillStyle = tile === 22 ? '#EFE4CF' : '#DECAA8';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const pulse = 0.55 + 0.45 * Math.sin(time * 4.2);
        ctx.fillStyle = tile === 22 ? `rgba(82, 175, 102, ${0.28 + pulse * 0.22})` : `rgba(110, 210, 145, ${0.28 + pulse * 0.2})`;
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tile === 22 ? '🌲' : '🏡', px + 22, py + 28);
      } else if (tile === 24) {
        ctx.fillStyle = '#609B54';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(35, 55, 32, 0.24)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 38, 16, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6F4933';
        ctx.fillRect(px + 16, py + 22, 12, 15);
        ctx.fillStyle = '#337544';
        ctx.beginPath();
        ctx.arc(px + 22, py + 17, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4A9356';
        ctx.beginPath();
        ctx.arc(px + 18, py + 14, 11.5, 0, Math.PI * 2);
        ctx.fill();
        if ((tx + ty) % 3 === 0) {
          ctx.fillStyle = '#E6A85C';
          ctx.beginPath();
          ctx.arc(px + 27, py + 19, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 25) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#7EB96B' : '#74B062';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 3 + ty) % 2 === 0) {
          ctx.fillStyle = '#DC954E';
          ctx.beginPath();
          ctx.ellipse(px + 14, py + 16, 4.2, 2.4, 0.4, 0, Math.PI * 2);
          ctx.ellipse(px + 30, py + 28, 3.8, 2.2, -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if ((tx + ty * 2) % 3 === 0) {
          ctx.fillStyle = '#C96D3B';
          ctx.beginPath();
          ctx.ellipse(px + 26, py + 13, 3.5, 2.0, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 26) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#98CE7E' : '#8FC575';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255, 245, 185, 0.32)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 22, 13, 9, -0.3, 0, Math.PI * 2);
        ctx.fill();
        if ((tx * 5 + ty) % 3 === 0) {
          ctx.fillStyle = '#FFF7C2';
          ctx.beginPath();
          ctx.arc(px + 13, py + 28, 2.3, 0, Math.PI * 2);
          ctx.arc(px + 31, py + 14, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 27) {
        ctx.fillStyle = '#DECAA8';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#999282';
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 19.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6CE2CE';
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 14.5, 0, Math.PI * 2);
        ctx.fill();
        const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 6 + pulse * 5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (tile === 29 || tile === 35 || tile === 30 || tile === 40 || tile === 41 || tile === 46 || tile === 48 || tile === 49) {
        // v2.2 - v2.9 新增跨區傳送門瓦片
        const bgMap = {
          29: '#EFE4CF', 35: '#9C6D46', 30: '#EAD3B8', 40: '#52466B',
          41: '#9C6D46', 46: '#DFEFF8', 48: '#EFE4CF', 49: '#D94436'
        };
        ctx.fillStyle = bgMap[tile] || '#EFE4CF';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const pulse = 0.55 + 0.45 * Math.sin(time * 4.2);
        const unlockedChamp = tile !== 48 || getEarnedBadgeCount() >= 7;
        const glowCol = tile === 29 || tile === 46 ? `rgba(114, 239, 221, ${0.30 + pulse * 0.22})`
          : tile === 30 ? `rgba(176, 120, 255, ${0.32 + pulse * 0.24})`
          : tile === 40 ? `rgba(255, 130, 80, ${0.30 + pulse * 0.22})`
          : tile === 41 ? `rgba(130, 230, 255, ${0.32 + pulse * 0.24})`
          : tile === 48 ? (unlockedChamp ? `rgba(255, 215, 90, ${0.42 + pulse * 0.30})` : 'rgba(140, 140, 150, 0.25)')
          : `rgba(110, 210, 145, ${0.28 + pulse * 0.2})`;
        ctx.fillStyle = glowCol;
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        const iconMap = {
          29: '🌙', 35: '🏡', 30: '💎', 40: '♨️',
          41: '❄️', 46: '🌙', 48: unlockedChamp ? '👑' : '🔒', 49: '🏡'
        };
        ctx.fillText(iconMap[tile] || '✨', px + 22, py + 28);
      } else if (tile === 31) {
        // 第五章「星光靜謐湖畔」深邃湖水
        ctx.fillStyle = '#1E3A6E';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const tw = 0.35 + 0.5 * Math.sin(time * 2.5 + tx * 1.7 + ty * 1.1);
        ctx.fillStyle = `rgba(255, 246, 175, ${Math.max(0.1, tw)})`;
        ctx.beginPath();
        ctx.arc(px + ((tx * 13) % 28) + 8, py + ((ty * 17) % 28) + 8, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(135, 210, 245, 0.28)';
        ctx.lineWidth = 1.6;
        const wOff = Math.sin(time * 2 + ty) * 2.5;
        ctx.beginPath();
        ctx.moveTo(px + 10 + wOff, py + 24);
        ctx.quadraticCurveTo(px + 22 + wOff, py + 21, px + 34 + wOff, py + 24);
        ctx.stroke();
      } else if (tile === 32) {
        // 湖畔蘆葦草叢（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2B616E' : '#265764';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = '#5BB5A2';
        ctx.lineWidth = 2;
        const sway = Math.sin(time * 2.8 + tx) * 2;
        ctx.beginPath();
        ctx.moveTo(px + 14, py + 34); ctx.lineTo(px + 14 + sway, py + 15);
        ctx.moveTo(px + 26, py + 36); ctx.lineTo(px + 26 + sway, py + 18);
        ctx.stroke();
        ctx.fillStyle = '#9CF6E6';
        ctx.beginPath();
        ctx.arc(px + 14 + sway, py + 14, 2.2, 0, Math.PI * 2);
        ctx.arc(px + 26 + sway, py + 17, 2.0, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 33) {
        // 月夜花草地（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2E5673' : '#284C66';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#72EFDD' : '#FFE066';
        ctx.beginPath();
        ctx.arc(px + 14, py + 16, 2.6, 0, Math.PI * 2);
        ctx.arc(px + 30, py + 28, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 34) {
        // 星光許願治癒泉
        ctx.fillStyle = '#9C6D46';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#6D8AA8';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 19.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#72EFDD';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 14.5, 0, Math.PI * 2); ctx.fill();
        const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.45 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 6 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
      } else if (tile === 36) {
        // 第六章「水晶地底洞窟」幽暗結晶岩壁
        ctx.fillStyle = '#281F3D';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#3B2D59';
        ctx.strokeStyle = '#1B132B';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(px + 4, py + 6, 36, 32, 9); ctx.fill(); ctx.stroke();
        if ((tx + ty) % 2 === 0) {
          ctx.fillStyle = '#C77DFF';
          ctx.beginPath();
          ctx.moveTo(px + 16, py + 24);
          ctx.lineTo(px + 22, py + 8);
          ctx.lineTo(px + 28, py + 24);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#E0AAFF';
          ctx.beginPath(); ctx.arc(px + 22, py + 15, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (tile === 37) {
        // 紫晶碎石地（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#3B2E58' : '#34284E';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 3 + ty) % 3 === 0) {
          ctx.fillStyle = '#6A529C';
          ctx.beginPath();
          ctx.arc(px + 14, py + 18, 2.4, 0, Math.PI * 2);
          ctx.arc(px + 30, py + 28, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 38) {
        // 地底螢光苔蘚區（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2E4D59' : '#284450';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const glow = 0.5 + 0.4 * Math.sin(time * 3 + tx + ty);
        ctx.fillStyle = `rgba(108, 242, 213, ${glow})`;
        ctx.beginPath();
        ctx.arc(px + 15, py + 15, 2.6, 0, Math.PI * 2);
        ctx.arc(px + 29, py + 28, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 39) {
        // 地底靈泉回復點
        ctx.fillStyle = '#52466B';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#7C65AD';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 19.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5CE1E6';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 14.5, 0, Math.PI * 2); ctx.fill();
        const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 6 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
      } else if (tile === 42) {
        // 第七章「極光冰晶雪原」冰晶樹／雪松壁
        ctx.fillStyle = '#CBE7F5';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(70, 115, 150, 0.18)';
        ctx.beginPath(); ctx.ellipse(px + 22, py + 38, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6D5244';
        ctx.fillRect(px + 19, py + 28, 6, 9);
        ctx.fillStyle = (tx + ty) % 3 === 0 ? '#6FD5ED' : '#4C8FA6';
        ctx.beginPath();
        ctx.moveTo(px + 22, py + 4); ctx.lineTo(px + 37, py + 29); ctx.lineTo(px + 7, py + 29);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(px + 22, py + 4); ctx.lineTo(px + 29, py + 15); ctx.lineTo(px + 15, py + 15);
        ctx.closePath(); ctx.fill();
      } else if (tile === 43) {
        // 純白深雪叢（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#EFF8FF' : '#E3F2FD';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 3 + ty) % 4 === 0) {
          ctx.fillStyle = '#B8DFF5';
          ctx.beginPath();
          ctx.ellipse(px + 16, py + 22, 5, 2.5, 0, 0, Math.PI * 2);
          ctx.ellipse(px + 28, py + 14, 4, 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 44) {
        // 極光晶雪地（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#DCEFFA' : '#D2E8F7';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx + ty * 2) % 3 === 0) {
          ctx.fillStyle = '#72EFDD';
          ctx.beginPath();
          ctx.arc(px + 14, py + 17, 2.3, 0, Math.PI * 2);
          ctx.arc(px + 30, py + 29, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 45) {
        // 極光冰晶治癒湧泉
        ctx.fillStyle = '#DFEFF8';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#89C8E0';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 19.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#72EFDD';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 14.5, 0, Math.PI * 2); ctx.fill();
        const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 + pulse * 0.45})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 6 + pulse * 5, 0, Math.PI * 2); ctx.stroke();
      } else if (tile === 47) {
        ctx.fillStyle = '#E6F4FC';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else if (tile === 50) {
        // 冠軍神殿大理石金磚地板
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#FAF3E3' : '#EFE2C6';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(218, 165, 32, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      } else if (tile === 51) {
        // 冠軍神殿黃金石柱
        ctx.fillStyle = '#EAE0CC';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(80, 55, 20, 0.2)';
        ctx.beginPath(); ctx.ellipse(px + 22, py + 38, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFF6DF';
        ctx.strokeStyle = '#9C7328';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(px + 10, py + 6, 24, 30, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFD166';
        ctx.fillRect(px + 8, py + 5, 28, 7);
        ctx.strokeRect(px + 8, py + 5, 28, 7);
        ctx.fillRect(px + 8, py + 30, 28, 7);
        ctx.strokeRect(px + 8, py + 30, 28, 7);
      } else if (tile === 52) {
        // v5.0.1 極光雪原「極光冰晶冰湖」(可湖畔尋寶)
        ctx.fillStyle = '#246696';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(205, 245, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        const wOff = Math.sin(time * 2.2 + tx + ty) * 2.4;
        ctx.strokeStyle = 'rgba(155, 240, 255, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px + 9 + wOff, py + 17);
        ctx.quadraticCurveTo(px + 22 + wOff, py + 14, px + 35 + wOff, py + 17);
        ctx.moveTo(px + 12 - wOff, py + 29);
        ctx.quadraticCurveTo(px + 22 - wOff, py + 26, px + 32 - wOff, py + 29);
        ctx.stroke();
        const tw = 0.4 + 0.5 * Math.sin(time * 3 + tx * 2 + ty);
        ctx.fillStyle = `rgba(220, 255, 255, ${tw})`;
        ctx.beginPath();
        ctx.arc(px + 15 + (tx % 2) * 14, py + 22, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const drawSignTag = (cx, cy, text, bg = 'rgba(255, 248, 232, 0.94)', stroke = '#6B4E3D', ink = '#4A352F') => {
    ctx.save();
    ctx.font = 'bold 11px "PingFang TC", sans-serif';
    const tw = ctx.measureText(text).width + 12;
    ctx.fillStyle = bg;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy, tw, 19, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, cy + 13);
    ctx.restore();
  };

  if (state.currentMap === 'village') {
    // 1. 繪製新手村「木柵欄豬豬牧場」
    {
      const rx = RANCH_BOUNDS.minTx * TILE_SIZE;
      const ry = RANCH_BOUNDS.minTy * TILE_SIZE;
      const rw = (RANCH_BOUNDS.maxTx - RANCH_BOUNDS.minTx + 1) * TILE_SIZE;
      const rh = (RANCH_BOUNDS.maxTy - RANCH_BOUNDS.minTy + 1) * TILE_SIZE;

      const previewRanch = state.ranchPigs.slice(0, 4);
      const ranchSpots = [
        { x: rx + 96,  y: ry + 48 },
        { x: rx + 138, y: ry + 78 },
        { x: rx + 58,  y: ry + 96 },
        { x: rx + 118, y: ry + 105 }
      ];
      previewRanch.forEach((rp, i) => {
        const sp = ranchSpots[i];
        const wanderX = sp.x + Math.sin(time * 0.9 + i * 2) * 8;
        drawPiggy(ctx, rp.speciesId, wanderX, sp.y, 0.44, getPigRenderOpts(rp, {
          time, facing: Math.cos(time * 0.9 + i * 2) >= 0 ? 1 : -1,
          phase: i * 1.3, nightMode: nightNow
        }));
      });

      ctx.save();
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#FFF3DF';
      ctx.beginPath(); ctx.roundRect(rx + 10, ry + 26, 46, 30, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E56343';
      ctx.beginPath(); ctx.moveTo(rx + 5, ry + 28); ctx.lineTo(rx + 33, ry + 8); ctx.lineTo(rx + 61, ry + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath(); ctx.roundRect(rx + 27, ry + 38, 12, 18, 4); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#5C3D28';
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#C68B59';
      ctx.fillRect(rx + 4, ry + 5, rw - 8, 5);
      ctx.strokeRect(rx + 4, ry + 5, rw - 8, 5);
      ctx.fillRect(rx + 4, ry + rh - 9, rw - TILE_SIZE - 4, 5);
      ctx.strokeRect(rx + 4, ry + rh - 9, rw - TILE_SIZE - 4, 5);
      ctx.fillRect(rx + 4, ry + 5, 5, rh - 10);
      ctx.strokeRect(rx + 4, ry + 5, 5, rh - 10);
      ctx.fillRect(rx + rw - 9, ry + 5, 5, rh - TILE_SIZE - 8);
      ctx.strokeRect(rx + rw - 9, ry + 5, 5, rh - TILE_SIZE - 8);

      for (let pxPost = rx + 4; pxPost <= rx + rw - 10; pxPost += 24) {
        ctx.fillStyle = '#A47148';
        ctx.fillRect(pxPost, ry + 1, 7, 13);
        ctx.strokeRect(pxPost, ry + 1, 7, 13);
        if (pxPost < rx + rw - TILE_SIZE) {
          ctx.fillRect(pxPost, ry + rh - 13, 7, 12);
          ctx.strokeRect(pxPost, ry + rh - 13, 7, 12);
        }
      }
      drawSignTag((RANCH_GATE_POS.tx + 0.5) * TILE_SIZE, RANCH_GATE_POS.ty * TILE_SIZE - 14, `🏡 牧場(${state.ranchPigs.length})`);
      ctx.restore();
    }

    // 2. 繪製新手村「技能道場小屋」(DOJO_BOUNDS)
    {
      const dx = DOJO_BOUNDS.minTx * TILE_SIZE;
      const dy = DOJO_BOUNDS.minTy * TILE_SIZE;
      const dw = (DOJO_BOUNDS.maxTx - DOJO_BOUNDS.minTx + 1) * TILE_SIZE;
      const dh = (DOJO_BOUNDS.maxTy - DOJO_BOUNDS.minTy + 1) * TILE_SIZE;

      ctx.save();
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#FFF6E5';
      ctx.beginPath(); ctx.roundRect(dx + 8, dy + 28, dw - 16, dh - 28, 8); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#4D82D6';
      ctx.beginPath();
      ctx.moveTo(dx, dy + 34);
      ctx.lineTo(dx + dw * 0.5, dy + 4);
      ctx.lineTo(dx + dw, dy + 34);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath(); ctx.roundRect(dx + dw * 0.5 - 12, dy + dh - 28, 24, 28, 4); ctx.fill(); ctx.stroke();
      drawSignTag(dx + dw * 0.5, dy + dh + 1, state.chapter4Badge ? '🥋 道場 (🏅)' : '🥋 技能道場', 'rgba(235, 243, 255, 0.96)', '#1F4788', '#1F4788');
      ctx.restore();
    }

    // 2.5 繪製玩家「自訂榮譽道館」(CUSTOM_GYM_BOUNDS，隨連勝數進化外觀)
    if (typeof CUSTOM_GYM_BOUNDS !== 'undefined') {
      const gx = CUSTOM_GYM_BOUNDS.minTx * TILE_SIZE;
      const gy = CUSTOM_GYM_BOUNDS.minTy * TILE_SIZE;
      const gw = (CUSTOM_GYM_BOUNDS.maxTx - CUSTOM_GYM_BOUNDS.minTx + 1) * TILE_SIZE;
      const gh = (CUSTOM_GYM_BOUNDS.maxTy - CUSTOM_GYM_BOUNDS.minTy + 1) * TILE_SIZE;
      const streak = state.customGym?.winStreak || 0;
      const tier = typeof getCustomGymTier === 'function'
        ? getCustomGymTier(streak)
        : { id: streak >= 5 ? 'crystal' : streak >= 2 ? 'painted' : 'cabin', icon: streak >= 5 ? '💎' : streak >= 2 ? '🌟' : '🪵', name: '榮譽道館' };

      ctx.save();
      if (tier.id === 'crystal') {
        // 💎 華麗水晶宮殿
        ctx.fillStyle = `rgba(140, 235, 255, ${0.22 + 0.1 * Math.sin(time * 4)})`;
        ctx.beginPath(); ctx.ellipse(gx + gw * 0.5, gy + gh * 0.56, gw * 0.58, gh * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3B6E9C';
        ctx.lineWidth = 2.4;
        ctx.fillStyle = '#E8FAFF';
        ctx.beginPath(); ctx.roundRect(gx + 8, gy + 26, gw - 16, gh - 26, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7CE0FF';
        ctx.beginPath();
        ctx.moveTo(gx + 4, gy + 30); ctx.lineTo(gx + gw * 0.5, gy + 2); ctx.lineTo(gx + gw - 4, gy + 30); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E3B8FF';
        ctx.beginPath();
        ctx.moveTo(gx + gw * 0.5, gy + 2); ctx.lineTo(gx + gw * 0.5 + 14, gy + 26); ctx.lineTo(gx + gw * 0.5 - 14, gy + 26); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6D4AFF';
        ctx.beginPath(); ctx.roundRect(gx + 10, gy + gh - 24, 22, 24, 4); ctx.fill(); ctx.stroke();
      } else if (tier.id === 'painted') {
        // 🌟 星光彩繪館
        ctx.strokeStyle = '#4A352F';
        ctx.lineWidth = 2.4;
        ctx.fillStyle = '#FFF5F8';
        ctx.beginPath(); ctx.roundRect(gx + 8, gy + 26, gw - 16, gh - 26, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FF7FA8';
        ctx.beginPath();
        ctx.moveTo(gx + 4, gy + 30); ctx.lineTo(gx + gw * 0.5, gy + 6); ctx.lineTo(gx + gw - 4, gy + 30); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFD166';
        ctx.beginPath(); ctx.arc(gx + gw * 0.5, gy + 19, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7E57C2';
        ctx.beginPath(); ctx.roundRect(gx + 10, gy + gh - 24, 22, 24, 4); ctx.fill(); ctx.stroke();
      } else {
        // 🪵 溫馨小木屋
        ctx.strokeStyle = '#4A352F';
        ctx.lineWidth = 2.4;
        ctx.fillStyle = '#F7DFC2';
        ctx.beginPath(); ctx.roundRect(gx + 8, gy + 28, gw - 16, gh - 28, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#B87246';
        ctx.beginPath();
        ctx.moveTo(gx + 4, gy + 32); ctx.lineTo(gx + gw * 0.5, gy + 8); ctx.lineTo(gx + gw - 4, gy + 32); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7F5539';
        ctx.beginPath(); ctx.roundRect(gx + 10, gy + gh - 24, 22, 24, 4); ctx.fill(); ctx.stroke();
      }
      // 門口腳踏墊
      const doorX = (CUSTOM_GYM_DOOR_POS.tx + 0.5) * TILE_SIZE;
      const doorY = (CUSTOM_GYM_DOOR_POS.ty + 0.5) * TILE_SIZE;
      ctx.fillStyle = tier.id === 'crystal' ? '#9BE8FF' : tier.id === 'painted' ? '#FFB5D0' : '#E8B87D';
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(doorX - 12, doorY - 12, 24, 12, 3); ctx.fill(); ctx.stroke();

      drawSignTag(
        gx + gw * 0.5,
        gy + gh + 3,
        `${tier.icon} 榮譽道館${streak > 0 ? ` (${streak}連勝)` : ''}`,
        tier.id === 'crystal' ? 'rgba(232, 250, 255, 0.96)' : 'rgba(255, 246, 224, 0.96)',
        tier.id === 'crystal' ? '#2A7DA8' : '#A66321',
        tier.id === 'crystal' ? '#144B6E' : '#613307'
      );
      ctx.restore();
    }

    // 3. 新手村路燈柱與村莊每日懸賞木製布告欄 (v3.0)
    VILLAGE_LAMPS.forEach(lamp => {
      ctx.save();
      ctx.fillStyle = '#4A352F';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = nightNow ? '#FFE47A' : '#FFF4C2';
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 19, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });

    if (typeof BOUNTY_BOARD_POS !== 'undefined') {
      const bx = (BOUNTY_BOARD_POS.tx + 0.5) * TILE_SIZE;
      const by = (BOUNTY_BOARD_POS.ty + 0.5) * TILE_SIZE;
      ctx.save();
      ctx.fillStyle = 'rgba(59, 46, 42, 0.18)';
      ctx.beginPath(); ctx.ellipse(bx, by + 16, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#8B5A2B';
      ctx.fillRect(bx - 12, by + 2, 5, 14);
      ctx.fillRect(bx + 7, by + 2, 5, 14);
      ctx.fillStyle = '#D99E64';
      ctx.beginPath(); ctx.roundRect(bx - 17, by - 19, 34, 24, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF7DF';
      ctx.fillRect(bx - 13, by - 14, 10, 12);
      ctx.fillStyle = '#FFE4D6';
      ctx.fillRect(bx + 2, by - 13, 11, 10);
      if (typeof hasClaimableBounty === 'function' && hasClaimableBounty()) {
        const bounce = Math.abs(Math.sin(time * 5.5)) * 3.5;
        ctx.fillStyle = '#E5484D';
        ctx.beginPath(); ctx.arc(bx + 15, by - 22 - bounce, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFDF8';
        ctx.font = '900 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', bx + 15, by - 18.5 - bounce);
      }
      drawSignTag(bx, by - 38, '📋 每日懸賞', 'rgba(255, 244, 218, 0.96)', '#9C6B3B', '#5C3812');
      ctx.restore();
    }

    // 4. 新手村四方出口指示牌
    drawSignTag(VILLAGE_SPA_EXIT.tx * TILE_SIZE - 40, VILLAGE_SPA_EXIT.ty * TILE_SIZE - 16, '♨️ 熔岩溫泉鄉 →', 'rgba(255, 240, 224, 0.94)', '#B83D18', '#8C2F18');
    drawSignTag((VILLAGE_FOREST_EXIT.tx + 1.55) * TILE_SIZE, VILLAGE_FOREST_EXIT.ty * TILE_SIZE - 16, '← 🌲 橡果森林', 'rgba(236, 250, 232, 0.94)', '#3C854F', '#235933');
    drawSignTag((VILLAGE_LAKE_EXIT.tx + 0.5) * TILE_SIZE, VILLAGE_LAKE_EXIT.ty * TILE_SIZE - 22, '🌙 星光湖畔 ↓', 'rgba(225, 242, 255, 0.94)', '#2B59C3', '#193575');
    drawSignTag(
      (VILLAGE_CHAMPION_EXIT.tx + 0.5) * TILE_SIZE,
      (VILLAGE_CHAMPION_EXIT.ty + 0.9) * TILE_SIZE,
      getEarnedBadgeCount() >= 7 ? '👑 冠軍神殿 ↑' : '🔒 冠軍神殿(需7徽章)',
      getEarnedBadgeCount() >= 7 ? 'rgba(255, 248, 210, 0.96)' : 'rgba(240, 235, 230, 0.92)',
      getEarnedBadgeCount() >= 7 ? '#C98A16' : '#7D716C',
      getEarnedBadgeCount() >= 7 ? '#7A4C00' : '#524743'
    );

    if (state.secretOrchardUnlocked) {
      drawSignTag(16.5 * TILE_SIZE, 3.0 * TILE_SIZE, '🍎 秘密果園');
    }

    if (secretPassageFx) {
      secretPassageFx.timer -= dt;
      if (secretPassageFx.timer <= 0) {
        secretPassageFx = null;
      } else {
        const p = 1 - secretPassageFx.timer / secretPassageFx.maxTimer;
        const alpha = 1 - p;
        [8, 9].forEach(rowIdx => {
          const gx = 14.5 * TILE_SIZE;
          const gy = (rowIdx + 0.5) * TILE_SIZE;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#FFE27A';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(gx, gy, 10 + p * 26, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 5; k++) {
            const a = p * 4 + (k * Math.PI * 2) / 5;
            ctx.fillStyle = k % 2 === 0 ? '#79CA72' : '#FFE27A';
            ctx.beginPath(); ctx.arc(gx + Math.cos(a) * (10 + p * 22), gy + Math.sin(a) * (10 + p * 22), 3.5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        });
      }
    }
  } else if (state.currentMap === 'lava_spa') {
    const bx = BATHHOUSE_BOUNDS.minTx * TILE_SIZE;
    const by = BATHHOUSE_BOUNDS.minTy * TILE_SIZE;
    const bw = (BATHHOUSE_BOUNDS.maxTx - BATHHOUSE_BOUNDS.minTx + 1) * TILE_SIZE;
    const bh = (BATHHOUSE_BOUNDS.maxTy - BATHHOUSE_BOUNDS.minTy + 1) * TILE_SIZE;
    ctx.save();
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#FFF3DF';
    ctx.beginPath(); ctx.roundRect(bx + 10, by + 38, bw - 20, bh - 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C9422D';
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 44);
    ctx.lineTo(bx + bw * 0.5, by + 6);
    ctx.lineTo(bx + bw + 4, by + 44);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3B98C6';
    ctx.beginPath(); ctx.roundRect(bx + bw * 0.5 - 24, by + bh - 32, 48, 32, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.font = 'bold 14px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♨️ 奇蹟大湯屋', bx + bw * 0.5, by + 32);
    ctx.restore();

    SPA_LAMPS.forEach(lamp => {
      ctx.save();
      ctx.fillStyle = '#4A352F';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = '#FFB570';
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 19, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });

    drawSignTag((SPA_VILLAGE_EXIT.tx + 1.4) * TILE_SIZE, SPA_VILLAGE_EXIT.ty * TILE_SIZE - 16, '← 🏡 回新手村', 'rgba(255, 248, 232, 0.94)', '#4CA66B', '#215E36');
    drawSignTag((SPA_CAVERN_EXIT.tx + 0.5) * TILE_SIZE, SPA_CAVERN_EXIT.ty * TILE_SIZE - 22, '💎 水晶洞窟 ↓', 'rgba(243, 232, 255, 0.94)', '#8E5CC9', '#54288F');
  } else if (state.currentMap === 'acorn_woods') {
    if (!nightNow) {
      ctx.save();
      FOREST_SUNBEAMS.forEach((sb, idx) => {
        const pulse = 0.85 + 0.15 * Math.sin(time * 1.4 + idx);
        const grad = ctx.createRadialGradient(sb.x, sb.y, 4, sb.x, sb.y, sb.r * pulse);
        grad.addColorStop(0, 'rgba(255, 250, 200, 0.34)');
        grad.addColorStop(0.6, 'rgba(255, 245, 185, 0.14)');
        grad.addColorStop(1, 'rgba(255, 245, 185, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sb.x, sb.y, sb.r * pulse, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    drawSignTag((FOREST_HEAL_POS.tx + 0.5) * TILE_SIZE, FOREST_HEAL_POS.ty * TILE_SIZE - 18, '🌿 林間治癒湧泉', 'rgba(235, 255, 246, 0.92)', '#3B9884', '#1E5F51');
    drawSignTag((FOREST_VILLAGE_EXIT.tx - 0.85) * TILE_SIZE, FOREST_VILLAGE_EXIT.ty * TILE_SIZE - 16, '🏡 回新手村 →', 'rgba(255, 248, 232, 0.94)', '#4CA66B', '#215E36');
  } else if (state.currentMap === 'starlight_lake') {
    LAKE_LANTERNS.forEach(lamp => {
      ctx.save();
      ctx.fillStyle = '#5C3D28';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = '#72EFDD';
      ctx.strokeStyle = '#2A334B';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 19, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    drawSignTag((LAKE_HEAL_POS.tx + 0.5) * TILE_SIZE, LAKE_HEAL_POS.ty * TILE_SIZE - 20, '🌙 星光許願泉', 'rgba(225, 252, 248, 0.94)', '#3B98C6', '#194A6B');
    drawSignTag((LAKE_VILLAGE_EXIT.tx + 0.5) * TILE_SIZE, (LAKE_VILLAGE_EXIT.ty + 0.95) * TILE_SIZE, '🏡 回新手村 ↑', 'rgba(255, 248, 232, 0.94)', '#4CA66B', '#215E36');
    drawSignTag((LAKE_SNOW_EXIT.tx + 0.5) * TILE_SIZE, (LAKE_SNOW_EXIT.ty + 0.95) * TILE_SIZE, '❄️ 極光雪原 ↑', 'rgba(225, 248, 255, 0.94)', '#45B8D9', '#195470');
  } else if (state.currentMap === 'crystal_cavern') {
    CAVERN_CRYSTAL_NODES.forEach((node, idx) => {
      const pulse = 0.75 + 0.25 * Math.sin(time * 2.5 + idx);
      ctx.save();
      ctx.fillStyle = node.color;
      ctx.strokeStyle = '#1C122E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(node.x - 8, node.y + 6);
      ctx.lineTo(node.x, node.y - 12 * pulse);
      ctx.lineTo(node.x + 8, node.y + 6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    drawSignTag((CAVERN_HEAL_POS.tx + 0.5) * TILE_SIZE, CAVERN_HEAL_POS.ty * TILE_SIZE - 20, '💎 地底靈泉', 'rgba(232, 250, 255, 0.94)', '#5CE1E6', '#165363');
    drawSignTag((CAVERN_SPA_EXIT.tx + 0.5) * TILE_SIZE, (CAVERN_SPA_EXIT.ty + 0.95) * TILE_SIZE, '♨️ 回溫泉鄉 ↑', 'rgba(255, 240, 224, 0.94)', '#B83D18', '#8C2F18');
  } else if (state.currentMap === 'aurora_snowfield') {
    // 圓頂暖呼呼冰屋 (IGLOO_BOUNDS)
    {
      const ix = IGLOO_BOUNDS.minTx * TILE_SIZE;
      const iy = IGLOO_BOUNDS.minTy * TILE_SIZE;
      const iw = (IGLOO_BOUNDS.maxTx - IGLOO_BOUNDS.minTx + 1) * TILE_SIZE;
      const ih = (IGLOO_BOUNDS.maxTy - IGLOO_BOUNDS.minTy + 1) * TILE_SIZE;
      ctx.save();
      ctx.fillStyle = 'rgba(40, 80, 120, 0.16)';
      ctx.beginPath(); ctx.ellipse(ix + iw * 0.5, iy + ih - 6, iw * 0.44, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F0FAFF';
      ctx.strokeStyle = '#4B7899';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ix + iw * 0.5, iy + ih - 12, iw * 0.34, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // 冰屋磚線與暖黃小門
      ctx.strokeStyle = 'rgba(130, 190, 225, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ix + iw * 0.5, iy + ih - 12, iw * 0.25, Math.PI * 1.1, -Math.PI * 0.1);
      ctx.stroke();
      ctx.fillStyle = '#FFD08A';
      ctx.strokeStyle = '#4B7899';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(ix + iw * 0.5 - 18, iy + ih - 40, 36, 30, [18, 18, 4, 4]);
      ctx.fill(); ctx.stroke();
      drawSignTag(ix + iw * 0.5, iy + 12, '❄️ 暖呼呼冰屋', 'rgba(235, 250, 255, 0.94)', '#45B8D9', '#195470');
      ctx.restore();
    }

    SNOW_LANTERNS.forEach(lamp => {
      ctx.save();
      ctx.fillStyle = '#4B7899';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = '#FFE48A';
      ctx.strokeStyle = '#2B4059';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 19, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });

    drawSignTag((SNOW_HEAL_POS.tx + 0.5) * TILE_SIZE, SNOW_HEAL_POS.ty * TILE_SIZE - 20, '❄️ 極光治癒泉', 'rgba(232, 255, 252, 0.94)', '#45B8D9', '#165363');
    drawSignTag((SNOW_LAKE_EXIT.tx + 0.5) * TILE_SIZE, SNOW_LAKE_EXIT.ty * TILE_SIZE - 22, '🌙 回星光湖畔 ↓', 'rgba(225, 242, 255, 0.94)', '#2B59C3', '#193575');
  } else if (state.currentMap === 'champion_hall') {
    const cx = (CHAMPION_THRONE_POS.tx + 0.5) * TILE_SIZE;
    const cy = (CHAMPION_THRONE_POS.ty + 0.5) * TILE_SIZE;
    ctx.save();
    ctx.fillStyle = '#FFE082';
    ctx.strokeStyle = '#9C7328';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(cx - 48, cy - 58, 96, 44, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D94436';
    ctx.beginPath(); ctx.roundRect(cx - 24, cy - 52, 48, 32, 6); ctx.fill(); ctx.stroke();
    drawSignTag(cx, cy - 72, '👑 Oinklings 冠軍神殿', 'rgba(255, 248, 212, 0.96)', '#B87A14', '#6E4400');
    ctx.restore();
    drawSignTag((CHAMPION_VILLAGE_EXIT.tx + 0.5) * TILE_SIZE, CHAMPION_VILLAGE_EXIT.ty * TILE_SIZE - 22, '🏡 回新手村 ↓', 'rgba(255, 248, 232, 0.94)', '#4CA66B', '#215E36');
  }

  // 四大季節傳說神獸祭壇光環（集齊 7 枚徽章且尚未收服時顯示）
  const activeAltars = getEarnedBadgeCount() >= 7
    ? LEGENDARY_ALTARS.filter(a => a.map === state.currentMap && !state.caughtAltars.includes(a.key))
    : [];
  activeAltars.forEach(altar => {
    const ax = (altar.tx + 0.5) * TILE_SIZE;
    const ay = (altar.ty + 0.5) * TILE_SIZE;
    const pulse = 0.75 + 0.25 * Math.sin(time * 3.8);
    ctx.save();
    ctx.fillStyle = altar.color;
    ctx.globalAlpha = 0.26 * pulse;
    ctx.beginPath(); ctx.arc(ax, ay, 28 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = altar.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(ax, ay + 10, 18, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  });

  if (player.targetPin && player.path.length > 0) {
    const pulse = 8 + Math.sin(time * 8) * 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.targetPin.x, player.targetPin.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  const drawables = [];

  if (state.currentMap === 'village') {
    const bobbiX = (BOBBI_POS.tx + 0.5) * TILE_SIZE;
    const bobbiY = (BOBBI_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: bobbiY,
      draw: () => {
        drawFarmerBobbi(ctx, bobbiX, bobbiY, time, 1.05);
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const tag = state.chapter1Badge ? '🏅 老農波比' : '⚔️ 老農波比';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = state.chapter1Badge ? 'rgba(255, 245, 200, 0.95)' : 'rgba(255, 232, 224, 0.95)';
        ctx.beginPath(); ctx.roundRect(bobbiX - tw / 2, bobbiY - 42, tw, 18, 6); ctx.fill();
        ctx.fillStyle = '#4A352F';
        ctx.textAlign = 'center';
        ctx.fillText(tag, bobbiX, bobbiY - 29);
      }
    });
    drawables.push({
      y: bobbiY + 2,
      draw: () => drawPiggy(ctx, 'mushroom_king', bobbiX + 36, bobbiY - 2, 0.86, { time, facing: -1, phase: 2.1, nightMode: nightNow })
    });
    if (typeof ARENA_NPC_POS !== 'undefined') {
      const arX = (ARENA_NPC_POS.tx + 0.5) * TILE_SIZE;
      const arY = (ARENA_NPC_POS.ty + 0.5) * TILE_SIZE;
      drawables.push({
        y: arY,
        draw: () => {
          drawArenaNpc(ctx, arX, arY, time, 1.02);
          ctx.font = 'bold 11px "PingFang TC", sans-serif';
          const tag = '⚔️ 雙打競技場';
          const tw = ctx.measureText(tag).width + 12;
          ctx.fillStyle = 'rgba(255, 240, 204, 0.95)';
          ctx.beginPath(); ctx.roundRect(arX - tw / 2, arY - 42, tw, 18, 6); ctx.fill();
          ctx.fillStyle = '#7A3000';
          ctx.textAlign = 'center';
          ctx.fillText(tag, arX, arY - 29);
        }
      });
    }
  } else if (state.currentMap === 'lava_spa') {
    const ameiX = (AMEI_POS.tx + 0.5) * TILE_SIZE;
    const ameiY = (AMEI_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: ameiY,
      draw: () => {
        drawOnsenAmei(ctx, ameiX, ameiY, time, 1.05);
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const tag = state.chapter2Badge ? '♨️ 老闆娘阿梅' : '⚔️ 老闆娘阿梅';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = state.chapter2Badge ? 'rgba(229, 244, 251, 0.95)' : 'rgba(255, 232, 224, 0.95)';
        ctx.beginPath(); ctx.roundRect(ameiX - tw / 2, ameiY - 42, tw, 18, 6); ctx.fill();
        ctx.fillStyle = '#4A352F';
        ctx.textAlign = 'center';
        ctx.fillText(tag, ameiX, ameiY - 29);
      }
    });
    drawables.push({
      y: ameiY + 2,
      draw: () => drawPiggy(ctx, 'steamhog', ameiX + 38, ameiY - 2, 0.86, { time, facing: -1, phase: 1.4, nightMode: nightNow })
    });
  } else if (state.currentMap === 'acorn_woods') {
    const leoX = (LEO_POS.tx + 0.5) * TILE_SIZE;
    const leoY = (LEO_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: leoY,
      draw: () => {
        drawRangerLeo(ctx, leoX, leoY, time, 1.05);
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const tag = state.chapter3Badge ? '🌰 管理員里歐' : '⚔️ 管理員里歐';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = state.chapter3Badge ? 'rgba(232, 249, 226, 0.96)' : 'rgba(255, 232, 224, 0.95)';
        ctx.beginPath(); ctx.roundRect(leoX - tw / 2, leoY - 42, tw, 18, 6); ctx.fill();
        ctx.fillStyle = '#2F4A33';
        ctx.textAlign = 'center';
        ctx.fillText(tag, leoX, leoY - 29);
      }
    });
    drawables.push({
      y: leoY + 2,
      draw: () => drawPiggy(ctx, 'flufflord', leoX + 38, leoY - 2, 0.82, { time, facing: -1, phase: 1.7, nightMode: nightNow })
    });
  } else if (state.currentMap === 'starlight_lake') {
    const ahaiX = (AHAI_POS.tx + 0.5) * TILE_SIZE;
    const ahaiY = (AHAI_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: ahaiY,
      draw: () => {
        drawFisherAhai(ctx, ahaiX, ahaiY, time, 1.05);
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const tag = state.chapter5Badge ? '🌙 尋寶阿海' : '⚔️ 尋寶阿海';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = state.chapter5Badge ? 'rgba(220, 245, 255, 0.96)' : 'rgba(255, 232, 224, 0.95)';
        ctx.beginPath(); ctx.roundRect(ahaiX - tw / 2, ahaiY - 42, tw, 18, 6); ctx.fill();
        ctx.fillStyle = '#1E3A6E';
        ctx.textAlign = 'center';
        ctx.fillText(tag, ahaiX, ahaiY - 29);
      }
    });
    drawables.push({
      y: ahaiY + 2,
      draw: () => drawPiggy(ctx, 'bladeotter', ahaiX + 38, ahaiY - 2, 0.82, { time, facing: -1, phase: 1.2, nightMode: nightNow })
    });
  } else if (state.currentMap === 'crystal_cavern') {
    const profX = (PROF_POS.tx + 0.5) * TILE_SIZE;
    const profY = (PROF_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: profY,
      draw: () => {
        drawProfStone(ctx, profX, profY, time, 1.05);
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const tag = state.chapter6Badge ? '💎 考古博士' : '⚔️ 考古博士';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = state.chapter6Badge ? 'rgba(242, 226, 255, 0.96)' : 'rgba(255, 232, 224, 0.95)';
        ctx.beginPath(); ctx.roundRect(profX - tw / 2, profY - 42, tw, 18, 6); ctx.fill();
        ctx.fillStyle = '#3D2C4D';
        ctx.textAlign = 'center';
        ctx.fillText(tag, profX, profY - 29);
      }
    });
    drawables.push({
      y: profY + 2,
      draw: () => drawPiggy(ctx, 'gemmole', profX + 38, profY - 2, 0.82, { time, facing: -1, phase: 1.5, nightMode: nightNow })
    });
  } else if (state.currentMap === 'aurora_snowfield') {
    const sherryX = (SHERRY_POS.tx + 0.5) * TILE_SIZE;
    const sherryY = (SHERRY_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: sherryY,
      draw: () => {
        drawSnowSherry(ctx, sherryX, sherryY, time, 1.05);
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const tag = state.chapter7Badge ? '❄️ 守護者雪莉' : '⚔️ 守護者雪莉';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = state.chapter7Badge ? 'rgba(224, 252, 255, 0.96)' : 'rgba(255, 232, 224, 0.95)';
        ctx.beginPath(); ctx.roundRect(sherryX - tw / 2, sherryY - 42, tw, 18, 6); ctx.fill();
        ctx.fillStyle = '#1E4668';
        ctx.textAlign = 'center';
        ctx.fillText(tag, sherryX, sherryY - 29);
      }
    });
    drawables.push({
      y: sherryY + 2,
      draw: () => drawPiggy(ctx, 'aurofox', sherryX + 38, sherryY - 2, 0.82, { time, facing: -1, phase: 1.8, nightMode: nightNow })
    });
  } else if (state.currentMap === 'champion_hall') {
    const chX = (CHAMPION_THRONE_POS.tx + 0.5) * TILE_SIZE;
    const chY = (CHAMPION_THRONE_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: chY,
      draw: () => {
        drawChampionMaster(ctx, chX, chY, time, 1.12);
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const tag = state.championTrophy ? '👑 總冠軍・阿爾法' : '⚔️ 冠軍聯盟挑戰';
        const tw = ctx.measureText(tag).width + 14;
        ctx.fillStyle = 'rgba(255, 245, 198, 0.96)';
        ctx.beginPath(); ctx.roundRect(chX - tw / 2, chY - 46, tw, 19, 6); ctx.fill();
        ctx.fillStyle = '#6E4400';
        ctx.textAlign = 'center';
        ctx.fillText(tag, chX, chY - 33);
      }
    });
    drawables.push({
      y: chY + 2,
      draw: () => drawPiggy(ctx, 'genepig', chX + 42, chY - 2, 0.86, { time, facing: -1, phase: 0.9, nightMode: nightNow })
    });
  }

  // v5.0 繪製當前地圖的「村民溫馨支線」NPC
  if (typeof VILLAGER_QUESTS_DB !== 'undefined') {
    VILLAGER_QUESTS_ORDER.forEach(qId => {
      const q = VILLAGER_QUESTS_DB[qId];
      if (!q || q.mapId !== state.currentMap) return;
      const qx = (q.tx + 0.5) * TILE_SIZE;
      const qy = (q.ty + 0.5) * TILE_SIZE;
      const stageDone = state.quests?.[q.id] || 0;
      const readyNow = stageDone < 3 && typeof isQuestStageReady === 'function' && isQuestStageReady(q.id, stageDone);
      drawables.push({
        y: qy,
        draw: () => {
          drawQuestVillagerNpc(ctx, q.id, qx, qy, time, 1.03);
          ctx.font = 'bold 11px "PingFang TC", sans-serif';
          const badgePrefix = stageDone >= 3 ? '💝 ' : readyNow ? '❗ ' : '💬 ';
          const tag = `${badgePrefix}${q.icon} ${q.name}`;
          const tw = ctx.measureText(tag).width + 12;
          ctx.fillStyle = readyNow ? 'rgba(255, 240, 180, 0.98)' : q.tagColor;
          ctx.beginPath(); ctx.roundRect(qx - tw / 2, qy - 42, tw, 18, 6); ctx.fill();
          ctx.fillStyle = q.accentColor;
          ctx.textAlign = 'center';
          ctx.fillText(tag, qx, qy - 29);
        }
      });
    });
  }

  // 繪製地圖上的季節神獸
  activeAltars.forEach((altar, idx) => {
    const ax = (altar.tx + 0.5) * TILE_SIZE;
    const ay = (altar.ty + 0.5) * TILE_SIZE;
    const sp = SPECIES_DB[altar.speciesId];
    drawables.push({
      y: ay,
      draw: () => {
        drawPiggy(ctx, altar.speciesId, ax, ay - 4, 0.86, { time, facing: 1, phase: idx * 1.1, nightMode: nightNow });
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const label = `🌟 ${sp.name} Lv.${applyHardModeLevel(altar.level, true)}`;
        const w = ctx.measureText(label).width + 12;
        ctx.fillStyle = 'rgba(255, 248, 214, 0.95)';
        ctx.beginPath(); ctx.roundRect(ax - w / 2, ay - 44, w, 18, 6); ctx.fill();
        ctx.fillStyle = '#784800';
        ctx.textAlign = 'center';
        ctx.fillText(label, ax, ay - 31);
      }
    });
  });

  // v1.6 跟隨夥伴繪製（含跳躍、愛心粒子與 40 步驚喜「！」氣泡）
  const lead = getLeadPiggy();
  if (lead) {
    const followPt = getBuddyRenderPos();
    const jumpY = player.buddyJumpTimer > 0 ? Math.sin((player.buddyJumpTimer / 0.55) * Math.PI) * 16 : 0;
    drawables.push({
      y: followPt.y,
      draw: () => {
        drawPiggy(ctx, lead.speciesId, followPt.x, followPt.y - jumpY, 0.56, getPigRenderOpts(lead, {
          time, facing: followPt.facing, phase: 1.5, nightMode: nightNow
        }));

        player.buddyHearts.forEach(h => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, h.life));
          ctx.font = '13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🩷', followPt.x + h.xOff, followPt.y + h.yOff);
          ctx.restore();
        });

        if (player.buddyGiftReady) {
          const bBounce = Math.abs(Math.sin(time * 6)) * 4;
          const bx = followPt.x;
          const by = followPt.y - 34 - bBounce;
          ctx.save();
          ctx.fillStyle = '#FFD166';
          ctx.strokeStyle = '#3B2E2A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx, by, 10.5, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#B82D18';
          ctx.font = '900 13px "PingFang TC", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('！', bx, by + 4.5);
          ctx.restore();
        }
      }
    });
  }

  drawables.push({
    y: player.y,
    draw: () => drawTrainer(ctx, player.x, player.y, time, player.isMoving, player.facing, state.selectedOutfit)
  });

  if (state.raccoonMerchant && state.raccoonMerchant.mapId === state.currentMap) {
    const rmX = (state.raccoonMerchant.tx + 0.5) * TILE_SIZE;
    const rmY = (state.raccoonMerchant.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: rmY,
      draw: () => {
        drawRaccoonMerchant(ctx, rmX, rmY, time, 1.02);
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const tag = '🦝 旅行商人';
        const tw = ctx.measureText(tag).width + 12;
        ctx.fillStyle = 'rgba(255, 245, 224, 0.96)';
        ctx.beginPath(); ctx.roundRect(rmX - tw / 2, rmY - 42, tw, 18, 6); ctx.fill();
        ctx.fillStyle = '#5E3B18';
        ctx.textAlign = 'center';
        ctx.fillText(tag, rmX, rmY - 29);
      }
    });
  }

  for (const wp of activeWilds) {
    if (!wp.active) continue;
    drawables.push({
      y: wp.y,
      draw: () => {
        drawPiggy(ctx, wp.speciesId, wp.x, wp.y, 0.64, {
          time, facing: wp.facing, phase: wp.homeTx, isShiny: wp.isShiny,
          nightMode: nightNow, specialAction: wp.specialAction || null
        });
        const sp = SPECIES_DB[wp.speciesId];
        ctx.font = 'bold 11px "PingFang TC", sans-serif';
        const actIcon = wp.specialAction && WILD_SPECIAL_ACTIONS[wp.specialAction]
          ? `${WILD_SPECIAL_ACTIONS[wp.specialAction].icon} `
          : '';
        const label = `${actIcon}${wp.isShiny ? '✨' : ''}${sp.name} Lv.${wp.level}`;
        const w = ctx.measureText(label).width + 12;
        ctx.fillStyle = wp.specialAction
          ? 'rgba(255, 244, 214, 0.96)'
          : wp.isShiny ? 'rgba(255, 245, 200, 0.94)' : 'rgba(255, 253, 248, 0.9)';
        ctx.beginPath(); ctx.roundRect(wp.x - w / 2, wp.y - 38, w, 17, 6); ctx.fill();
        ctx.fillStyle = '#3B2E2A';
        ctx.textAlign = 'center';
        ctx.fillText(label, wp.x, wp.y - 26);
      }
    });
  }

  drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());

  // 橡果森林日間漂浮日光粒子
  if (state.currentMap === 'acorn_woods' && !nightNow) {
    ctx.save();
    FOREST_MOTES.forEach(fm => {
      const fx = fm.baseX + Math.sin(time * fm.speed + fm.phase) * fm.ampX;
      const fy = fm.baseY + Math.cos(time * fm.speed * 1.15 + fm.phase) * fm.ampY;
      const alpha = 0.25 + 0.45 * Math.abs(Math.sin(time * 2.2 + fm.phase));
      ctx.fillStyle = `rgba(255, 248, 175, ${alpha})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // 星光湖畔湖面微光粒子
  if (state.currentMap === 'starlight_lake') {
    ctx.save();
    LAKE_STARLIGHTS.forEach(sl => {
      const fx = sl.baseX + Math.sin(time * sl.speed + sl.phase) * sl.ampX;
      const fy = sl.baseY + Math.cos(time * sl.speed * 1.1 + sl.phase) * sl.ampY;
      const pulse = 0.35 + 0.55 * Math.abs(Math.sin(time * 2.6 + sl.phase));
      ctx.fillStyle = `rgba(180, 250, 245, ${pulse})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // 極光雪原極光光帶與飄雪
  if (state.currentMap === 'aurora_snowfield') {
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = 90 + band * 120;
      const grad = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 60);
      grad.addColorStop(0, band === 0 ? 'rgba(90, 255, 195, 0)' : 'rgba(130, 195, 255, 0)');
      grad.addColorStop(0.5, band === 0 ? 'rgba(95, 255, 195, 0.16)' : 'rgba(155, 165, 255, 0.14)');
      grad.addColorStop(1, 'rgba(90, 255, 195, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= mapW; x += 48) {
        ctx.lineTo(x, baseY + Math.sin(time * 0.9 + x * 0.008 + band * 1.5) * 28);
      }
      ctx.lineTo(mapW, baseY + 80);
      ctx.lineTo(0, baseY + 80);
      ctx.closePath();
      ctx.fill();
    }
    SNOW_FLAKES.forEach(sf => {
      const fx = sf.baseX + Math.sin(time * sf.speed + sf.phase) * sf.ampX;
      const fy = (sf.baseY + time * 18 * sf.speed) % mapH;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath(); ctx.arc(fx, fy, sf.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // 夜晚模式全域光影（洞窟與冠軍神殿除外）
  if (nightNow && state.currentMap !== 'crystal_cavern' && state.currentMap !== 'champion_hall') {
    ctx.fillStyle = state.currentMap === 'lava_spa'
      ? 'rgba(32, 18, 52, 0.44)'
      : state.currentMap === 'acorn_woods'
      ? 'rgba(16, 26, 46, 0.48)'
      : state.currentMap === 'starlight_lake'
      ? 'rgba(10, 18, 44, 0.46)'
      : state.currentMap === 'aurora_snowfield'
      ? 'rgba(14, 28, 54, 0.40)'
      : 'rgba(20, 22, 62, 0.46)';
    ctx.fillRect(0, 0, mapW, mapH);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const drawWarmGlow = (gx, gy, radius, rgb, alpha) => {
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, radius);
      g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
      g.addColorStop(0.55, `rgba(${rgb}, ${alpha * 0.42})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(gx, gy, radius, 0, Math.PI * 2); ctx.fill();
    };

    if (state.currentMap === 'village') {
      VILLAGE_LAMPS.forEach(lamp => drawWarmGlow(lamp.x, lamp.y - 18, 56, '255, 218, 115', 0.42));
      drawWarmGlow((RANCH_GATE_POS.tx + 0.5) * TILE_SIZE, RANCH_GATE_POS.ty * TILE_SIZE + 8, 48, '255, 212, 110', 0.34);
      drawWarmGlow(7.5 * TILE_SIZE, 2.5 * TILE_SIZE, 54, '125, 235, 255', 0.32);
      MIRACLE_TREES.forEach(mt => {
        if ((miracleTreeCooldowns[mt.key] || 0) <= 0) {
          drawWarmGlow((mt.tx + 0.5) * TILE_SIZE, (mt.ty + 0.5) * TILE_SIZE, 62, '255, 224, 102', 0.45);
        }
      });
      FIREFLIES.forEach(ff => {
        const fx = ff.baseX + Math.sin(time * ff.speed + ff.phase) * ff.ampX;
        const fy = ff.baseY + Math.cos(time * ff.speed * 1.2 + ff.phase) * ff.ampY;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.8 + ff.phase));
        drawWarmGlow(fx, fy, 11, '232, 255, 130', pulse * 0.65);
        ctx.fillStyle = `rgba(255, 255, 195, ${0.45 + pulse * 0.55})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.0, 0, Math.PI * 2); ctx.fill();
      });
    } else if (state.currentMap === 'lava_spa') {
      SPA_LAMPS.forEach(lamp => drawWarmGlow(lamp.x, lamp.y - 18, 60, '255, 175, 95', 0.46));
      drawWarmGlow((SPA_HEAL_POS.tx + 0.5) * TILE_SIZE, (SPA_HEAL_POS.ty + 0.5) * TILE_SIZE, 64, '120, 235, 255', 0.38);
      SPA_EMBERS.forEach(em => {
        const fx = em.baseX + Math.sin(time * em.speed + em.phase) * em.ampX;
        const fy = em.baseY + Math.cos(time * em.speed * 1.1 + em.phase) * em.ampY;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.6 + em.phase));
        drawWarmGlow(fx, fy, 12, '255, 155, 85', pulse * 0.6);
        ctx.fillStyle = `rgba(255, 220, 145, ${0.45 + pulse * 0.55})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
      });
    } else if (state.currentMap === 'acorn_woods') {
      drawWarmGlow((FOREST_HEAL_POS.tx + 0.5) * TILE_SIZE, (FOREST_HEAL_POS.ty + 0.5) * TILE_SIZE, 64, '125, 245, 215', 0.42);
      drawWarmGlow((LEO_POS.tx + 0.5) * TILE_SIZE, (LEO_POS.ty + 0.5) * TILE_SIZE, 58, '255, 230, 150', 0.36);
      FOREST_MOTES.forEach(fm => {
        const fx = fm.baseX + Math.sin(time * fm.speed + fm.phase) * fm.ampX;
        const fy = fm.baseY + Math.cos(time * fm.speed * 1.15 + fm.phase) * fm.ampY;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.5 + fm.phase));
        drawWarmGlow(fx, fy, 12, '185, 255, 165', pulse * 0.65);
        ctx.fillStyle = `rgba(225, 255, 200, ${0.45 + pulse * 0.55})`;
        ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
      });
    } else if (state.currentMap === 'starlight_lake') {
      LAKE_LANTERNS.forEach(lamp => drawWarmGlow(lamp.x, lamp.y - 18, 62, '135, 245, 235', 0.44));
      drawWarmGlow((LAKE_HEAL_POS.tx + 0.5) * TILE_SIZE, (LAKE_HEAL_POS.ty + 0.5) * TILE_SIZE, 66, '114, 239, 221', 0.42);
    } else if (state.currentMap === 'aurora_snowfield') {
      SNOW_LANTERNS.forEach(lamp => drawWarmGlow(lamp.x, lamp.y - 18, 62, '255, 225, 145', 0.44));
      drawWarmGlow((SNOW_HEAL_POS.tx + 0.5) * TILE_SIZE, (SNOW_HEAL_POS.ty + 0.5) * TILE_SIZE, 66, '114, 239, 221', 0.40);
    }

    if (lead && (SPECIES_DB[lead.speciesId]?.glowing || getSpeciesTrait(lead)?.glowing || lead.speciesId === 'mushroom' || lead.speciesId === 'mushroom_king' || lead.speciesId === 'crystal' || lead.speciesId === 'magmapig' || lead.speciesId === 'lunabun' || lead.isShiny)) {
      const followPt = getBuddyRenderPos();
      const rgb = lead.speciesId === 'crystal' ? '255, 130, 200' : lead.speciesId === 'magmapig' ? '255, 145, 75' : lead.speciesId === 'lunabun' || lead.speciesId === 'aurofox' ? '185, 240, 255' : '255, 232, 145';
      drawWarmGlow(followPt.x, followPt.y, 48, rgb, 0.38);
    }
    activeWilds.forEach(wp => {
      if (!wp.active) return;
      if (wp.speciesId === 'crystal') drawWarmGlow(wp.x, wp.y - 6, 48, '255, 135, 205', 0.46);
      else if (wp.speciesId === 'magmapig') drawWarmGlow(wp.x, wp.y - 6, 46, '255, 135, 70', 0.42);
      else if (SPECIES_DB[wp.speciesId]?.glowing || getSpeciesTrait(wp.speciesId)?.glowing || wp.speciesId === 'mushroom' || wp.speciesId === 'lunabun' || wp.isShiny) {
        drawWarmGlow(wp.x, wp.y - 6, 42, '215, 240, 255', 0.36);
      }
    });
    ctx.restore();
  }

  ctx.restore();

  // 第六章「水晶地底洞窟」全天候幽暗視野照明遮罩（支援發光生物與發光礦石擴大視線）
  if (state.currentMap === 'crystal_cavern') {
    if (!window._cavernLightCanvas) {
      window._cavernLightCanvas = document.createElement('canvas');
    }
    const lc = window._cavernLightCanvas;
    const vw = Math.max(1, Math.round(camera.width));
    const vh = Math.max(1, Math.round(camera.height));
    if (lc.width !== vw || lc.height !== vh) {
      lc.width = vw;
      lc.height = vh;
    }
    const lctx = lc.getContext('2d');
    const camX = Math.round(camera.x);
    const camY = Math.round(camera.y);

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, vw, vh);
    lctx.fillStyle = 'rgba(10, 6, 24, 0.88)';
    lctx.fillRect(0, 0, vw, vh);

    lctx.globalCompositeOperation = 'destination-out';
    const punchLight = (wx, wy, rad) => {
      const sx = wx - camX;
      const sy = wy - camY;
      const g = lctx.createRadialGradient(sx, sy, Math.max(8, rad * 0.22), sx, sy, rad);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.68)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, rad, 0, Math.PI * 2);
      lctx.fill();
    };

    const playerRadius = 92 + (hasGlowingCreatureInParty() ? 65 : 0) + (hasGlowOreInParty() ? 95 : 0);
    punchLight(player.x, player.y, playerRadius);
    CAVERN_CRYSTAL_NODES.forEach(n => punchLight(n.x, n.y, n.r + 12));
    punchLight((CAVERN_HEAL_POS.tx + 0.5) * TILE_SIZE, (CAVERN_HEAL_POS.ty + 0.5) * TILE_SIZE, 86);
    punchLight((PROF_POS.tx + 0.5) * TILE_SIZE, (PROF_POS.ty + 0.5) * TILE_SIZE, 82);
    punchLight((CAVERN_SPA_EXIT.tx + 0.5) * TILE_SIZE, (CAVERN_SPA_EXIT.ty + 0.5) * TILE_SIZE, 64);

    activeWilds.forEach(wp => {
      if (!wp.active) return;
      if (SPECIES_DB[wp.speciesId]?.glowing || getSpeciesTrait(wp.speciesId)?.glowing || wp.isShiny) {
        punchLight(wp.x, wp.y, 68);
      }
    });

    ctx.drawImage(lc, 0, 0, vw, vh);

    // 在黑暗上方疊加微弱晶石星塵
    ctx.save();
    CAVERN_SPARKLES.forEach(cs => {
      const fx = cs.baseX - camX + Math.sin(time * cs.speed + cs.phase) * cs.ampX;
      const fy = cs.baseY - camY + Math.cos(time * cs.speed * 1.1 + cs.phase) * cs.ampY;
      if (fx < -10 || fx > vw + 10 || fy < -10 || fy > vh + 10) return;
      const alpha = 0.25 + 0.45 * Math.abs(Math.sin(time * 2.4 + cs.phase));
      ctx.fillStyle = `rgba(216, 168, 255, ${alpha})`;
      ctx.beginPath(); ctx.arc(fx, fy, 1.9, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // v5.0.1 湖畔尋寶浮動按鈕與桌面生態缸觀賞模式繪製
  if (typeof updateFishingButtonVisibility === 'function') {
    updateFishingButtonVisibility();
  }
  if (typeof deskMode !== 'undefined' && deskMode && typeof updateAndDrawDeskDiorama === 'function') {
    updateAndDrawDeskDiorama(ctx, dt, time, nightNow);
  }
}

/* =========================================================================
   8. 慢節奏回合制戰鬥與屬性連鎖引擎（含雙屬性、14大種族被動、8種攜帶道具、冰封/絕對零度、神獸祭壇與冠軍聯盟）
   ========================================================================= */
const battleCanvas = document.getElementById('battle-canvas');
const battleCtx = battleCanvas.getContext('2d');

const battle = {
  activeWildRef: null,
  isBoss: false,
  bossNpc: 'bobbi',
  altarKey: null,
  championStageIndex: 0,
  bossQueue: [],
  bossIndex: 0,
  enemy: null,
  turnNumber: 1,
  phase: 'PLAYER_INPUT',
  playerOffset: { x: 0, y: 0 },
  enemyOffset: { x: 0, y: 0 },
  playerFlash: 0,
  enemyFlash: 0,
  shakeTime: 0,
  shakeIntensity: 0,
  particles: [],
  fxQueue: [],
  truffleAnim: null,
  sentToRanchMsg: '',
  isDreamMaze: false,
  isDreamBoss: false,
  dreamBlessings: [],
  dreamCellIndex: -1,
  isCustomGym: false,
  customGymRule: null,
  customGymChallengerName: '',
  customGymBackup: null,
  fullscreenVfx: null
};

function isStatusImmune(creature) {
  return Boolean(creature && creature.speciesId === 'yuyubun');
}

function triggerBattleFullscreenVfx(kind) {
  if (!kind) return;
  const particles = [];
  if (kind === 'meteors') {
    for (let i = 0; i < 16; i++) {
      particles.push({
        x: Math.random() * 1.15,
        y: -0.1 - Math.random() * 0.4,
        vx: -0.55 - Math.random() * 0.35,
        vy: 0.85 + Math.random() * 0.45,
        len: 26 + Math.random() * 24,
        color: i % 2 === 0 ? '#FFE885' : '#FFB5EC'
      });
    }
  } else if (kind === 'rainbowHearts') {
    for (let i = 0; i < 18; i++) {
      particles.push({
        x: 0.1 + Math.random() * 0.8,
        y: 0.5 + Math.random() * 0.45,
        vy: -0.35 - Math.random() * 0.25,
        size: 7 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2
      });
    }
  } else if (kind === 'sakuraStorm') {
    for (let i = 0; i < 28; i++) {
      particles.push({
        x: Math.random() * 1.1,
        y: Math.random() * 1.0,
        vx: -0.38 - Math.random() * 0.32,
        vy: 0.28 + Math.random() * 0.28,
        rot: Math.random() * Math.PI * 2,
        size: 4 + Math.random() * 4
      });
    }
  }
  battle.fullscreenVfx = { kind, timer: 1.25, maxTimer: 1.25, particles };
}

function restoreCustomGymPartyIfNeeded() {
  if (!battle.customGymBackup) return;
  const backup = battle.customGymBackup;
  const tempAll = [...state.party];
  const syncPig = (orig) => {
    const t = tempAll.find(x => x.uid === orig.uid);
    if (!t) return;
    orig.speciesId = t.speciesId;
    orig.name = t.name;
    orig.level = t.level;
    orig.xp = t.xp;
    orig.xpNext = t.xpNext;
    orig.skills = [...t.skills];
    orig.learnedPool = [...(t.learnedPool || [])];
    recalcPiggyStats(orig, true);
    orig.hp = orig.maxHp;
    orig.status = null;
    orig.shieldTurns = 0;
    orig.statStage = 0;
  };
  backup.party.forEach(syncPig);
  backup.ranchPigs.forEach(syncPig);
  state.party = backup.party;
  state.ranchPigs = backup.ranchPigs;
  state.activeIndex = Math.min(backup.activeIndex || 0, Math.max(0, state.party.length - 1));
  battle.customGymBackup = null;
}

function getBossDisplayInfo(bossNpc, championStageIndex = 0) {
  if (bossNpc === 'champion') {
    const stage = CHAMPION_LEAGUE_STAGES[championStageIndex] || CHAMPION_LEAGUE_STAGES[0];
    const shortName = (stage.title.split('・')[1] || stage.title).replace(/^.*?\s/, '');
    return { owner: `${shortName}的`, title: stage.title };
  }
  const map = {
    bobbi:  { owner: '波比的', title: '老農波比' },
    amei:   { owner: '阿梅的', title: '溫泉老闆娘阿梅' },
    leo:    { owner: '里歐的', title: '森林管理員里歐' },
    dojo:   { owner: '阿拳的', title: '道場館主阿拳' },
    ahai:   { owner: '阿海的', title: '湖畔尋寶客阿海' },
    prof:   { owner: '博士的', title: '地底考古學家博士' },
    sherry: { owner: '雪莉的', title: '極光守護者雪莉' }
  };
  return map[bossNpc] || map.bobbi;
}

function triggerBattleShake(intensity = 7, duration = 0.28) {
  battle.shakeIntensity = Math.max(battle.shakeIntensity, intensity);
  battle.shakeTime = Math.max(battle.shakeTime, duration);
}

function spawnBattleParticles(kind, xRatio, yRatio, count = 8) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = 28 + Math.random() * 44;
    battle.particles.push({
      kind,
      xRatio: xRatio + (Math.random() - 0.5) * 0.14,
      yRatio: yRatio + (Math.random() - 0.5) * 0.08,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 18,
      size: kind === 'spark' ? 4 + Math.random() * 4 : 7 + Math.random() * 5,
      life: 0.85 + Math.random() * 0.45,
      maxLife: 1.25
    });
  }
}

function spawnBattleFx(text, xRatio, yRatio, color = '#3B2E2A', kind = 'normal') {
  const life = kind === 'combo' ? 1.5 : 1.25;
  battle.fxQueue.push({
    text, xRatio, yRatio, color, kind,
    big: kind !== 'normal',
    life, maxLife: life
  });
}

let autoBattleTimer = null;
function battleDelay(ms) {
  return state.battleSpeed2x ? Math.max(70, Math.round(ms * 0.5)) : ms;
}

function updateBattleSpeedAutoUI() {
  const sBtn = document.getElementById('btn-battle-speed2x');
  const aBtn = document.getElementById('btn-battle-auto');
  if (sBtn) {
    sBtn.classList.toggle('active', Boolean(state.battleSpeed2x));
    sBtn.setAttribute('aria-pressed', state.battleSpeed2x ? 'true' : 'false');
    sBtn.textContent = state.battleSpeed2x ? '⏩ 2x 開' : '⏩ 2x';
  }
  if (aBtn) {
    aBtn.classList.toggle('active', Boolean(state.battleAuto));
    aBtn.setAttribute('aria-pressed', state.battleAuto ? 'true' : 'false');
    aBtn.textContent = state.battleAuto ? '🤖 自動中' : '🤖 自動';
  }
}

function resetBattleRuntime() {
  clearTimeout(autoBattleTimer);
  autoBattleTimer = null;
  battle.turnNumber = 1;
  battle.phase = 'PLAYER_INPUT';
  battle.playerOffset = { x: 0, y: 0 };
  battle.enemyOffset = { x: 0, y: 0 };
  battle.playerFlash = 0;
  battle.enemyFlash = 0;
  battle.shakeTime = 0;
  battle.shakeIntensity = 0;
  battle.particles = [];
  battle.fxQueue = [];
  battle.truffleAnim = null;
  battle.fullscreenVfx = null;
  state.party.forEach(p => { p.status = null; p.shieldTurns = 0; p.statStage = 0; });
  if (battle.enemy) battle.enemy.statStage = 0;
}

function startBattle(wildObj) {
  state.mode = 'BATTLE';
  battle.isBoss = false;
  battle.altarKey = null;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.dreamBlessings = [];
  battle.dreamCellIndex = -1;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.customGymBackup = null;
  battle.championStageIndex = 0;
  battle.bossNpc = 'bobbi';
  battle.bossQueue = [];
  battle.bossIndex = 0;
  battle.sentToRanchMsg = '';
  battle.activeWildRef = wildObj;
  battle.enemy = createPiggyInstance(wildObj.speciesId, wildObj.level, Boolean(wildObj.isShiny));
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();

  state.dexSeen.add(wildObj.speciesId);
  saveGameState(false);

  if (getLeadPiggy().hp <= 0) {
    const aliveIdx = state.party.findIndex(p => p.hp > 0);
    if (aliveIdx >= 0) state.activeIndex = aliveIdx;
  }

  SoundFX.oink();
  if (battle.enemy.isShiny) setTimeout(() => SoundFX.evolve(), battleDelay(160));
  else setTimeout(() => SoundFX.encounter(), battleDelay(160));

  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    setBattleLog(
      battle.enemy.isShiny
        ? `✨ 好幸運！野生的【閃光${battle.enemy.name}】閃耀登場了！`
        : `野生的【${battle.enemy.name}】跳出來了！請選擇行動！`
    );
    flash.classList.remove('active');
  }, battleDelay(220));
}

function startBossBattle(bossNpc = activeBossNpc) {
  state.mode = 'BATTLE';
  battle.isBoss = true;
  battle.altarKey = null;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.dreamBlessings = [];
  battle.dreamCellIndex = -1;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.customGymBackup = null;
  battle.bossNpc = bossNpc;
  battle.championStageIndex = 0;
  battle.activeWildRef = null;
  battle.sentToRanchMsg = '';

  let rawTeam;
  if (bossNpc === 'champion') {
    rawTeam = CHAMPION_LEAGUE_STAGES[0].team;
  } else if (bossNpc === 'sherry') {
    rawTeam = SHERRY_BOSS_TEAM;
  } else if (bossNpc === 'prof') {
    rawTeam = PROF_BOSS_TEAM;
  } else if (bossNpc === 'ahai') {
    rawTeam = AHAI_BOSS_TEAM;
  } else if (bossNpc === 'dojo') {
    rawTeam = DOJO_BOSS_TEAM;
  } else if (bossNpc === 'leo') {
    rawTeam = LEO_BOSS_TEAM;
  } else if (bossNpc === 'amei') {
    rawTeam = [
      { speciesId: 'lava_boar', level: 12 },
      { speciesId: 'sulfboar',  level: 12 },
      { speciesId: 'steamhog',  level: 12 }
    ];
  } else {
    rawTeam = [
      { speciesId: 'mushroom_king', level: 10 },
      { speciesId: 'wave_pig',      level: 10 },
      { speciesId: 'lava_boar',     level: 10 }
    ];
  }

  battle.bossQueue = rawTeam.map(t => createPiggyInstance(t.speciesId, applyHardModeLevel(t.level, true)));
  battle.bossIndex = 0;
  battle.enemy = battle.bossQueue[0];
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();

  state.dexSeen.add(battle.enemy.speciesId);
  saveGameState(false);

  if (getLeadPiggy().hp <= 0) {
    const aliveIdx = state.party.findIndex(p => p.hp > 0);
    if (aliveIdx >= 0) state.activeIndex = aliveIdx;
  }

  SoundFX.oink();
  setTimeout(() => SoundFX.encounter(), battleDelay(160));

  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('boss-dialog-modal').classList.add('hidden');
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    const { title } = getBossDisplayInfo(bossNpc, 0);
    setBattleLog(
      bossNpc === 'champion'
        ? `👑 ${title} 登場！派出了第 1 隻王牌【${battle.enemy.name}】！`
        : `⚔️ ${title}派出了第 1 隻王牌【${battle.enemy.name}】！`
    );
    flash.classList.remove('active');
  }, battleDelay(220));
}

function startAltarBattle(altar) {
  if (!altar) return;
  state.mode = 'BATTLE';
  battle.isBoss = false;
  battle.altarKey = altar.key;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.dreamBlessings = [];
  battle.dreamCellIndex = -1;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.customGymBackup = null;
  battle.championStageIndex = 0;
  battle.bossNpc = 'bobbi';
  battle.bossQueue = [];
  battle.bossIndex = 0;
  battle.activeWildRef = null;
  battle.sentToRanchMsg = '';
  const lv = applyHardModeLevel(altar.level, true);
  battle.enemy = createPiggyInstance(altar.speciesId, lv, false);
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();

  state.dexSeen.add(altar.speciesId);
  saveGameState(false);

  if (getLeadPiggy().hp <= 0) {
    const aliveIdx = state.party.findIndex(p => p.hp > 0);
    if (aliveIdx >= 0) state.activeIndex = aliveIdx;
  }

  SoundFX.evolve();
  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('boss-dialog-modal').classList.add('hidden');
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    setBattleLog(`🌟 【${altar.altarName}】的傳說神獸【${battle.enemy.name}】降臨了！可用香甜松露嘗試收服！`);
    flash.classList.remove('active');
  }, battleDelay(220));
}

function setBattleLog(msg) {
  document.getElementById('battle-log').textContent = msg;
}

function getEstimatedCatchRate() {
  if (!battle.enemy) return 0.4;
  const missingRatio = 1 - (battle.enemy.hp / battle.enemy.maxHp);
  const statusBonus = battle.enemy.status ? 0.16 : 0;
  const base = battle.altarKey ? 0.24 : 0.35;
  const rate = base + missingRatio * 0.48 + statusBonus;
  return Math.min(0.95, Math.max(0.18, rate));
}

function formatFighterStatusHtml(pig) {
  const tags = [];
  if (pig.heldItem && HELD_ITEMS_DB[pig.heldItem]) {
    const it = HELD_ITEMS_DB[pig.heldItem];
    tags.push(`<span class="held-item-pill">${it.icon} ${it.name}</span>`);
  }
  if (pig.status && STATUS_INFO[pig.status.type]) {
    tags.push(`<span class="status-tag ${STATUS_INFO[pig.status.type].className}">${STATUS_INFO[pig.status.type].label}</span>`);
  }
  if ((pig.shieldTurns || 0) > 0) {
    tags.push(`<span class="status-tag status-shield">🛡️ 護盾(${pig.shieldTurns})</span>`);
  }
  if ((pig.statStage || 0) > 0) {
    tags.push(`<span class="status-tag status-shield">⬆️ +${pig.statStage * 15}%</span>`);
  }
  return tags.join(' ');
}

function renderBattleUI() {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  if (!playerPig || !enemyPig) return;

  const { owner: bossOwner, title: bossTitle } = getBossDisplayInfo(battle.bossNpc, battle.championStageIndex);
  document.getElementById('enemy-name').textContent = battle.isCustomGym
    ? `${battle.customGymChallengerName || '踢館者'} · ${enemyPig.name} (${battle.bossIndex + 1}/${battle.bossQueue.length})`
    : battle.isDreamMaze
    ? (battle.isDreamBoss ? `🌀 ${NIGHTMARE_GUARDIAN_CONFIG.title}` : `💤 夢境幻獸 ${enemyPig.name}`)
    : battle.isBoss
    ? (battle.bossNpc === 'champion'
        ? `${bossTitle} · ${enemyPig.name} (${battle.bossIndex + 1}/3)`
        : `${bossOwner} ${enemyPig.name} (${battle.bossIndex + 1}/3)`)
    : battle.altarKey
    ? `🌟 神獸 ${enemyPig.name}`
    : `${enemyPig.isShiny ? '✨ 閃光' : '野生'}${enemyPig.name}`;
  document.getElementById('enemy-meta').textContent = `${formatElementLabels(enemyPig)} · Lv.${enemyPig.level}`;
  const ePct = Math.max(0, Math.round((enemyPig.hp / enemyPig.maxHp) * 100));
  const eBar = document.getElementById('enemy-hp-bar');
  eBar.style.width = ePct + '%';
  eBar.style.background = ePct > 50 ? '#55B874' : ePct > 25 ? '#F2B84B' : '#E56343';
  document.getElementById('enemy-hp-text').textContent = `HP ${enemyPig.hp}/${enemyPig.maxHp}`;
  document.getElementById('enemy-status-slot').innerHTML = formatFighterStatusHtml(enemyPig);

  document.getElementById('player-name').textContent = (playerPig.isShiny ? '✨ ' : '') + playerPig.name;
  document.getElementById('player-meta').textContent = `${formatElementLabels(playerPig)} · Lv.${playerPig.level}`;
  const pPct = Math.max(0, Math.round((playerPig.hp / playerPig.maxHp) * 100));
  const pBar = document.getElementById('player-hp-bar');
  pBar.style.width = pPct + '%';
  pBar.style.background = pPct > 50 ? '#55B874' : pPct > 25 ? '#F2B84B' : '#E56343';
  document.getElementById('player-hp-text').textContent = `HP ${playerPig.hp}/${playerPig.maxHp}`;
  document.getElementById('player-status-slot').innerHTML = formatFighterStatusHtml(playerPig);

  const grid = document.getElementById('skill-grid');
  grid.innerHTML = '';
  const locked = battle.phase !== 'PLAYER_INPUT';

  playerPig.skills.forEach(skillId => {
    const sk = SKILLS_DB[skillId];
    if (!sk) return;
    const el = ELEMENT_INFO[sk.element];
    const effMult = sk.power > 0 ? getTypeEffectiveness(sk.element, enemyPig) : 1.0;

    let comboText = '';
    if (sk.power === 0) {
      comboText = sk.shieldTurns ? '🛡️ 減傷護盾＆回血' : '💚 回復體力＆狀態';
    } else if (enemyPig.status?.type === 'wet' && sk.element === 'ice') {
      comboText = '🧊 連鎖：絕對零度！';
    } else if (enemyPig.status?.type === 'wet' && (sk.element === 'electric' || sk.paralyzeIfWet)) {
      comboText = '⚡ 連鎖：感電麻痺！';
    } else if (enemyPig.status?.type === 'flammable' && sk.element === 'fire') {
      comboText = '🔥 連鎖：爆燃引爆！';
    } else if (effMult >= 2.0) {
      comboText = '✨ 雙倍克制！';
    } else if (effMult > 1.05) {
      comboText = '✨ 效果絕佳！';
    } else if (sk.priority) {
      comboText = '💨 先制出招！';
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skill-btn' + (comboText.includes('連鎖') ? ' combo-ready' : '');
    btn.disabled = locked;
    btn.innerHTML = `
      <div class="skill-top">
        <span class="skill-name">${sk.name}</span>
        <span class="skill-type-label ${el.badgeClass}">${el.label}</span>
      </div>
      <div class="skill-desc">${sk.desc}</div>
      ${comboText ? `<div class="skill-combo-hint">${comboText}</div>` : ''}
    `;
    btn.addEventListener('click', () => executePlayerSkill(sk));
    grid.appendChild(btn);
  });

  const noCatchOrFlee = battle.isBoss || battle.isDreamMaze || battle.isCustomGym;
  const catchBtn = document.getElementById('btn-catch');
  catchBtn.disabled = locked || noCatchOrFlee || state.bag.truffles <= 0;
  document.getElementById('catch-rate-hint').textContent = battle.isCustomGym
    ? '守館戰不可捕捉'
    : battle.isDreamMaze
    ? '夢境內不可捕捉'
    : battle.isBoss
    ? '頭目戰不可捕捉'
    : `剩餘 ${state.bag.truffles} · 成功率 ${Math.round(getEstimatedCatchRate() * 100)}%`;

  document.getElementById('btn-battle-team').disabled = locked;
  document.getElementById('battle-apple-hint').textContent = battle.isDreamMaze ? `單人領隊 · 蘋果 ×${state.bag.apples}` : `蘋果 ×${state.bag.apples}`;
  document.getElementById('btn-flee').disabled = locked || noCatchOrFlee;
  const mapReturnHint = {
    starlight_lake: '返回星光湖畔',
    crystal_cavern: '返回水晶洞窟',
    aurora_snowfield: '返回極光雪原',
    champion_hall: '返回冠軍神殿',
    acorn_woods: '返回橡果森林',
    lava_spa: '返回溫泉鄉',
    village: '返回村莊'
  }[state.currentMap] || '返回地圖';
  document.getElementById('flee-sub-hint').textContent = battle.isCustomGym
    ? '守館戰不可逃跑'
    : battle.isDreamMaze
    ? '夢境試煉不可逃跑'
    : battle.isBoss
    ? '頭目戰不可逃跑'
    : mapReturnHint;
  if (state.mode === 'BATTLE' && battle.phase === 'PLAYER_INPUT' && state.battleAuto) {
    scheduleAutoBattleTurn();
  }
}

function getEffectiveSpeed(creature, skill = null, turnNumber = battle.turnNumber) {
  let spd = (creature.spd || 11) * (1 + 0.15 * (creature.statStage || 0));
  const spTrait = getSpeciesTrait(creature);
  if (turnNumber === 1 && spTrait.firstTurnSpdMult) {
    spd *= spTrait.firstTurnSpdMult;
  }
  if (creature.status?.type === 'slowed') {
    spd *= 0.6;
  }
  if (creature.status?.type === 'frost' && !spTrait.immuneFrost) {
    spd *= 0.70;
  }
  if (battle.isCustomGym && battle.customGymRule === 'turbo') {
    spd *= 1.5;
  }
  return spd + (skill?.priority || 0) * 1000;
}

function computeAttack(attacker, defender, skill) {
  if (!skill.power || skill.power <= 0) {
    let healAmount = 0;
    let healBoosted = false;
    let teamHealedCount = 0;
    if (skill.teamHealPct) {
      if (attacker !== battle.enemy) {
        state.party.forEach(ally => {
          if (ally.hp > 0) {
            const rawH = Math.max(6, Math.round(ally.maxHp * skill.teamHealPct));
            const hRes = applyHealingWithTrait(ally, rawH);
            ally.status = null;
            if (ally === attacker) {
              healAmount = hRes.healAmount;
              healBoosted = hRes.boosted;
            }
            teamHealedCount += 1;
          }
        });
      } else {
        const rawH = Math.max(6, Math.round(attacker.maxHp * skill.teamHealPct));
        const hRes = applyHealingWithTrait(attacker, rawH);
        healAmount = hRes.healAmount;
        healBoosted = hRes.boosted;
        attacker.status = null;
        teamHealedCount = 1;
      }
    } else if (skill.healPct) {
      const rawHeal = Math.max(5, Math.round(attacker.maxHp * skill.healPct));
      const hRes = applyHealingWithTrait(attacker, rawHeal);
      healAmount = hRes.healAmount;
      healBoosted = hRes.boosted;
    }
    if (skill.clearStatus) {
      attacker.status = null;
    }
    if (skill.shieldTurns) {
      attacker.shieldTurns = Math.max(attacker.shieldTurns || 0, skill.shieldTurns + 1);
    }
    let statBoosted = 0;
    if (skill.statBoostStage) {
      attacker.statStage = Math.min(4, (attacker.statStage || 0) + skill.statBoostStage);
      statBoosted = skill.statBoostStage;
    }
    return {
      isSupport: true,
      healAmount,
      healBoosted,
      teamHealedCount,
      statBoosted,
      cleared: Boolean(skill.clearStatus || skill.teamHealPct),
      shieldAdded: Boolean(skill.shieldTurns)
    };
  }

  // 攜帶道具：避雷針徽章完全免疫電系傷害
  if (defender.heldItem === 'lightning_rod' && skill.element === 'electric') {
    return {
      isSupport: false,
      damage: 0,
      immuneMsg: '⚡ 避雷針徽章吸收了電擊，完全沒有受到傷害！'
    };
  }

  const atkTrait = getSpeciesTrait(attacker);
  const defTrait = getSpeciesTrait(defender);
  const mult = getTypeEffectiveness(skill.element, defender);
  let effectivenessMsg = '';
  if (mult >= 2.0) {
    effectivenessMsg = '效果超級絕佳！！';
  } else if (mult > 1.05) {
    effectivenessMsg = '效果絕佳！';
  } else if (mult < 0.95) {
    effectivenessMsg = '效果不太理想…';
  }

  let critChance = 0.10 + ((attacker.spd || 11) - (defender.spd || 11)) * 0.008;
  if (atkTrait.auroraCritBonus && (isNightMode() || state.currentMap === 'aurora_snowfield')) {
    critChance += atkTrait.auroraCritBonus;
  }
  if (atkTrait.id === 'bat') critChance += 0.08;
  if (attacker.heldItem === 'lucky_carrot') {
    critChance += atkTrait.id === 'rabbit' ? 0.38 : 0.28;
  }
  if (battle.isDreamMaze && attacker !== battle.enemy && battle.dreamBlessings.includes('crit_25')) {
    critChance += 0.25;
  }
  critChance = Math.min(0.75, Math.max(0.06, critChance));
  const isCrit = Math.random() < critChance;
  const critMult = isCrit ? 1.35 : 1.0;

  let effAtk = attacker.atk * (1 + 0.15 * (attacker.statStage || 0));
  let effDef = defender.def;
  let ignoredDefBuffs = false;
  if (!skill.ignoreDefBuffs) {
    if ((defender.statStage || 0) > 0) effDef *= (1 + 0.15 * defender.statStage);
    if (defender.heldItem === 'heavy_rock') effDef *= 1.20;
  } else {
    if ((defender.statStage || 0) > 0 || (defender.shieldTurns || 0) > 0 || defender.heldItem === 'heavy_rock' || defTrait.allDamageMult) {
      ignoredDefBuffs = true;
    }
  }
  if (skill.contact && atkTrait.armorPierceRatio) {
    effDef *= (1 - atkTrait.armorPierceRatio);
  }

  const rawBase = skill.power * (effAtk / Math.max(6, effDef));
  let damage = Math.max(4, Math.round(rawBase * mult * critMult * (0.94 + Math.random() * 0.12)));

  // 進攻端種族被動特性
  if (atkTrait.waterContactMult && (skill.element === 'water' || skill.element === 'ice' || skill.contact)) {
    damage = Math.round(damage * atkTrait.waterContactMult);
  }
  if (atkTrait.statusSkillMult && (skill.inflictStatus || skill.paralyzeIfWet)) {
    damage = Math.round(damage * atkTrait.statusSkillMult);
  }
  if (atkTrait.nightPowerMult && (isNightMode() || state.currentMap === 'crystal_cavern')) {
    damage = Math.round(damage * atkTrait.nightPowerMult);
  }
  if (atkTrait.electricRangedMult && (skill.element === 'electric' || !skill.contact)) {
    damage = Math.round(damage * atkTrait.electricRangedMult);
  }
  if (atkTrait.auroraPowerMult && (isNightMode() || state.currentMap === 'aurora_snowfield')) {
    damage = Math.round(damage * atkTrait.auroraPowerMult);
  }
  if (atkTrait.iceWaterMult && (skill.element === 'ice' || skill.element === 'water')) {
    damage = Math.round(damage * atkTrait.iceWaterMult);
  }
  if (atkTrait.mythicAtkMult) {
    damage = Math.round(damage * atkTrait.mythicAtkMult);
  }

  // 夢境迷宮祝福卡加成 & 自訂道館場地規則加成
  if (battle.isDreamMaze) {
    if (attacker !== battle.enemy && battle.dreamBlessings.includes('atk_up_30')) {
      damage = Math.round(damage * 1.30);
    }
    if (defender !== battle.enemy && battle.dreamBlessings.includes('shield_25')) {
      damage = Math.max(3, Math.round(damage * 0.75));
    }
  }
  if (battle.isCustomGym) {
    if (battle.customGymRule === 'storm' && (skill.element === 'water' || skill.element === 'electric')) {
      damage = Math.round(damage * 1.25);
    } else if (battle.customGymRule === 'turbo') {
      damage = Math.round(damage * 1.25);
    }
  }

  // 進攻端攜帶道具加成
  if (attacker.heldItem === 'ancient_acorn') {
    damage = Math.round(damage * (atkTrait.id === 'squirrel' ? 1.22 : 1.15));
  } else if (attacker.heldItem === 'glow_ore') {
    damage = Math.round(damage * 1.05);
  }

  // 防守端種族被動特性減傷
  let thickFatTriggered = false;
  if (!skill.ignoreDefBuffs && (skill.element === 'fire' || skill.element === 'water') && defTrait.fireWaterDamageMult) {
    damage = Math.max(3, Math.round(damage * defTrait.fireWaterDamageMult));
    thickFatTriggered = true;
  }
  if (!skill.ignoreDefBuffs && defTrait.allDamageMult) {
    damage = Math.max(3, Math.round(damage * defTrait.allDamageMult));
  }

  // 屬性連鎖反應：潮濕+電=感電麻痺 / 易燃+火=爆燃 / 潮濕+冰=絕對零度
  let comboTriggered = null;
  if (defender.status?.type === 'wet' && (skill.element === 'electric' || skill.paralyzeIfWet)) {
    damage = Math.round(damage * 1.5) + 6;
    if (!isStatusImmune(defender)) defender.status = { type: 'paralyzed', turns: 1 };
    comboTriggered = 'shock';
  } else if (defender.status?.type === 'flammable' && skill.element === 'fire') {
    damage = Math.round(damage * 1.8) + 8;
    defender.status = null;
    comboTriggered = 'blast';
  } else if (defender.status?.type === 'wet' && skill.element === 'ice') {
    damage = Math.round(damage * 1.65) + 8;
    if (!isStatusImmune(defender)) defender.status = { type: 'frozen', turns: 1 };
    comboTriggered = 'absolute_zero';
  }

  let shieldBlocked = false;
  if (!skill.ignoreDefBuffs && (defender.shieldTurns || 0) > 0) {
    damage = Math.max(3, Math.round(damage * 0.6));
    shieldBlocked = true;
  }

  const prevHp = defender.hp;
  let bondSurvived = false;
  if (defender !== battle.enemy && prevHp > 1 && prevHp - damage <= 0 && (defender.affection || 0) >= 3 && Math.random() < 0.25) {
    defender.hp = 1;
    bondSurvived = true;
  } else {
    defender.hp = Math.max(0, prevHp - damage);
  }

  // 貝殼鈴鐺吸血 + 夢境櫻花汲取祝福 + 攻擊附帶回血招式
  let lifestealHeal = 0;
  if (attacker.heldItem === 'shell_bell' && damage > 0 && attacker.hp > 0) {
    const h = Math.max(2, Math.round(damage * 0.10));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + h);
    lifestealHeal += h;
  }
  if (battle.isDreamMaze && attacker !== battle.enemy && battle.dreamBlessings.includes('vampire_15') && damage > 0 && attacker.hp > 0) {
    const h = Math.max(2, Math.round(damage * 0.15));
    attacker.hp = Math.min(attacker.maxHp, attacker.hp + h);
    lifestealHeal += h;
  }
  let skillHealAmount = 0;
  if (skill.healPct && attacker.hp > 0) {
    const hRes = applyHealingWithTrait(attacker, Math.max(3, Math.round(attacker.maxHp * skill.healPct)));
    skillHealAmount = hRes.healAmount;
  }

  // 刺蝟族被動特性【尖刺外皮】：受到近距離物理接觸攻擊時反彈 15% 傷害
  let reflectDamage = 0;
  if (skill.contact && defTrait.contactReflectRatio && damage > 0) {
    reflectDamage = Math.max(2, Math.round(damage * defTrait.contactReflectRatio));
    attacker.hp = Math.max(0, attacker.hp - reflectDamage);
  }

  // 附帶護盾的攻擊招式（如：鐵壁反擊）
  let shieldAdded = false;
  if (skill.shieldTurns && attacker.hp > 0) {
    attacker.shieldTurns = Math.max(attacker.shieldTurns || 0, skill.shieldTurns + 1);
    shieldAdded = true;
  }

  let statusApplied = null;
  let statusBlockedByWish = false;
  const candidateStatus = skill.dualStatusPool
    ? skill.dualStatusPool[Math.floor(Math.random() * skill.dualStatusPool.length)]
    : skill.inflictStatus;
  if (!comboTriggered && candidateStatus && defender.hp > 0) {
    if (isStatusImmune(defender)) {
      statusBlockedByWish = true;
    } else {
      const blockedFrost = candidateStatus === 'frost' && defTrait.immuneFrost;
      if (!blockedFrost && Math.random() <= (skill.statusChance || 1)) {
        defender.status = {
          type: candidateStatus,
          turns: STATUS_INFO[candidateStatus].turns
        };
        statusApplied = candidateStatus;
      }
    }
  }

  return {
    isSupport: false,
    damage,
    bondSurvived,
    isCrit,
    effectivenessMsg,
    comboTriggered,
    statusApplied,
    statusBlockedByWish,
    ignoredDefBuffs,
    shieldBlocked,
    shieldAdded,
    thickFatTriggered,
    reflectDamage,
    lifestealHeal,
    skillHealAmount
  };
}

function pickBossSkill(enemyPig, playerPig) {
  const candidates = enemyPig.skills.map(id => SKILLS_DB[id]).filter(Boolean);
  if (enemyPig.hp < enemyPig.maxHp * 0.42) {
    const healMove = candidates.find(s => s.power === 0 && s.healPct);
    if (healMove && Math.random() < 0.65) return healMove;
  }
  if (playerPig.status?.type === 'wet') {
    const comboMove = candidates.find(s => s.element === 'electric' || s.paralyzeIfWet || s.element === 'ice');
    if (comboMove) return comboMove;
  }
  if (playerPig.status?.type === 'flammable') {
    const fire = candidates.find(s => s.element === 'fire' && s.power > 0);
    if (fire) return fire;
  }
  if (!playerPig.status && Math.random() < 0.65) {
    const statusSkill = candidates.find(s => s.inflictStatus);
    if (statusSkill) return statusSkill;
  }
  const superMove = candidates.find(s => s.power > 0 && getTypeEffectiveness(s.element, playerPig) > 1.05);
  if (superMove && Math.random() < 0.75) return superMove;
  const dmgMoves = candidates.filter(s => s.power > 0);
  const pool = dmgMoves.length > 0 && Math.random() < 0.8 ? dmgMoves : candidates;
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickEnemySkill(enemyPig, playerPig) {
  if (battle.isBoss) return pickBossSkill(enemyPig, playerPig);
  const candidates = enemyPig.skills.map(id => SKILLS_DB[id]).filter(Boolean);
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function chooseBestAutoSkill(playerPig, enemyPig) {
  const candidates = (playerPig.skills || []).map(id => SKILLS_DB[id]).filter(Boolean);
  if (candidates.length === 0) return null;

  if (playerPig.hp < playerPig.maxHp * 0.30) {
    const pureHeal = candidates.find(s => s.power === 0 && (s.healPct || s.teamHealPct));
    if (pureHeal) return pureHeal;
    const drainHeal = candidates.find(s => (s.healPct || s.teamHealPct) && s.power > 0);
    if (drainHeal) return drainHeal;
  }

  if (enemyPig.status?.type === 'wet') {
    const comboMoves = candidates
      .filter(s => s.power > 0 && (s.element === 'electric' || s.paralyzeIfWet || s.element === 'ice'))
      .sort((a, b) => b.power - a.power);
    if (comboMoves.length > 0 && !(enemyPig.heldItem === 'lightning_rod' && comboMoves[0].element === 'electric')) {
      return comboMoves[0];
    }
  }

  if (enemyPig.status?.type === 'flammable') {
    const fireMoves = candidates
      .filter(s => s.power > 0 && s.element === 'fire')
      .sort((a, b) => b.power - a.power);
    if (fireMoves.length > 0) return fireMoves[0];
  }

  const offensive = candidates.filter(s => s.power > 0);
  if (offensive.length > 0) {
    let best = offensive[0];
    let bestScore = -1;
    offensive.forEach(s => {
      if (enemyPig.heldItem === 'lightning_rod' && s.element === 'electric') return;
      const mult = getTypeEffectiveness(s.element, enemyPig);
      let score = s.power * mult * (s.priority ? 1.12 : 1.0);
      if (!enemyPig.status && s.inflictStatus) score += 6;
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    });
    return best;
  }

  return candidates[0];
}

function scheduleAutoBattleTurn() {
  clearTimeout(autoBattleTimer);
  autoBattleTimer = null;
  if (!state.battleAuto || state.mode !== 'BATTLE' || battle.phase !== 'PLAYER_INPUT') return;
  const partyModal = document.getElementById('party-modal');
  if (partyModal && !partyModal.classList.contains('hidden')) return;

  autoBattleTimer = setTimeout(() => {
    autoBattleTimer = null;
    if (!state.battleAuto || state.mode !== 'BATTLE' || battle.phase !== 'PLAYER_INPUT') return;
    const pModal = document.getElementById('party-modal');
    if (pModal && !pModal.classList.contains('hidden')) return;
    const playerPig = getLeadPiggy();
    const enemyPig = battle.enemy;
    if (!playerPig || !enemyPig || playerPig.hp <= 0 || enemyPig.hp <= 0) return;
    const sk = chooseBestAutoSkill(playerPig, enemyPig);
    if (sk) executePlayerSkill(sk);
  }, battleDelay(420));
}

function performPlayerAction(skill, onDone) {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;

  if (playerPig.status?.type === 'paralyzed' || playerPig.status?.type === 'sleep' || playerPig.status?.type === 'frozen') {
    const reason = playerPig.status.type === 'frozen'
      ? `🧊 ${playerPig.name} 被絕對零度冰封，這回合無法行動！`
      : playerPig.status.type === 'sleep'
      ? `💤 ${playerPig.name} 睡得香甜，這回合跳過了行動！`
      : `⚡ ${playerPig.name} 因感電麻痺而動彈不得！`;
    setBattleLog(reason);
    playerPig.status = null;
    SoundFX.hit();
    renderBattleUI();
    setTimeout(onDone, battleDelay(900));
    return;
  }

  setBattleLog(`${playerPig.name} 使出了「${skill.name}」！`);
  if (skill.power > 0) battle.playerOffset = { x: 26, y: -12 };

  setTimeout(() => {
    battle.playerOffset = { x: 0, y: 0 };
    if (skill.fullscreenVfx) {
      triggerBattleFullscreenVfx(skill.fullscreenVfx);
      triggerBattleShake(8, 0.45);
      SoundFX.evolve();
    }
    const res = computeAttack(playerPig, enemyPig, skill);

    if (res.immuneMsg) {
      SoundFX.tap();
      spawnBattleFx('⚡ 吸收免疫！', 0.72, 0.24, '#E0A81E', 'crit');
      setBattleLog(res.immuneMsg);
      renderBattleUI();
      setTimeout(onDone, battleDelay(900));
      return;
    }

    if (res.isSupport) {
      SoundFX.heal();
      if (res.healAmount > 0) {
        spawnBattleParticles('heart', 0.28, 0.72, 10);
        spawnBattleFx(`+${res.healAmount}${res.healBoosted ? ' 💚' : ''}`, 0.28, 0.60, '#55B874', 'crit');
      }
      if (res.shieldAdded) {
        spawnBattleParticles('star', 0.28, 0.72, 6);
        spawnBattleFx('🛡️ 護盾展開！', 0.28, 0.50, '#FF9F68', 'combo');
      }
      if (res.statBoosted) {
        spawnBattleParticles('star', 0.28, 0.72, 8);
        spawnBattleFx('✨ 全能力提升！', 0.28, 0.44, '#FF75A0', 'combo');
      }
      const parts = [];
      if (res.teamHealedCount > 1) parts.push(`全隊回復 50% 體力`);
      else if (res.healAmount > 0) parts.push(`回復了 ${res.healAmount} 點體力`);
      if (res.cleared) parts.push('淨化異常狀態');
      if (res.shieldAdded) parts.push('展開減傷護盾');
      if (res.statBoosted) parts.push('全能力大幅提升');
      setBattleLog(`${playerPig.name} 的「${skill.name}」${parts.join('並')}！`);
      renderBattleUI();
      setTimeout(onDone, battleDelay(950));
      return;
    }

    battle.enemyFlash = 1.0;
    const isSuperOrCrit = res.isCrit || res.effectivenessMsg.includes('絕佳');

    if (res.comboTriggered) {
      state.stats.combos = (state.stats.combos || 0) + 1;
      if (typeof trackBountyProgress === 'function') trackBountyProgress('trigger_combo', 1);
      if (typeof checkAchievements === 'function') checkAchievements();
    }
    if (res.effectivenessMsg && res.effectivenessMsg.includes('絕佳')) {
      if (typeof trackBountyProgress === 'function') trackBountyProgress('super_hit', 1);
    }

    if (res.comboTriggered === 'shock') {
      SoundFX.combo();
      triggerHaptic([35, 25, 60]);
      triggerBattleShake(9, 0.36);
      spawnBattleParticles('spark', 0.72, 0.44, 10);
      spawnBattleFx('⚡ 感電麻痺！！', 0.72, 0.22, '#FFD166', 'combo');
      spawnBattleFx(`-${res.damage}`, 0.72, 0.36, '#FFD166', 'crit');
      setBattleLog(`⚡ 連鎖反應【感電麻痺】！對 ${enemyPig.name} 造成 ${res.damage} 傷害並使其麻痺！${res.reflectDamage ? `（🦔 尖刺反彈 ${res.reflectDamage}）` : ''}`);
    } else if (res.comboTriggered === 'blast') {
      SoundFX.combo();
      triggerHaptic([35, 25, 60]);
      triggerBattleShake(10, 0.38);
      spawnBattleParticles('spark', 0.72, 0.44, 12);
      spawnBattleFx('🔥 爆燃引爆！！', 0.72, 0.22, '#FF7B47', 'combo');
      spawnBattleFx(`-${res.damage}`, 0.72, 0.36, '#FFD166', 'crit');
      setBattleLog(`🔥 連鎖反應【爆燃】！引爆易燃狀態造成 ${res.damage} 巨額傷害！${res.reflectDamage ? `（🦔 尖刺反彈 ${res.reflectDamage}）` : ''}`);
    } else if (res.comboTriggered === 'absolute_zero') {
      SoundFX.combo();
      triggerHaptic([40, 25, 65]);
      triggerBattleShake(10, 0.38);
      spawnBattleParticles('star', 0.72, 0.44, 12);
      spawnBattleFx('🧊 絕對零度！！', 0.72, 0.22, '#7CE0F4', 'combo');
      spawnBattleFx(`-${res.damage}`, 0.72, 0.36, '#7CE0F4', 'crit');
      setBattleLog(`🧊 連鎖反應【絕對零度】！將 ${enemyPig.name} 瞬間冰封並造成 ${res.damage} 傷害！${res.reflectDamage ? `（🦔 尖刺反彈 ${res.reflectDamage}）` : ''}`);
    } else {
      if (isSuperOrCrit) {
        SoundFX.superHit();
        triggerHaptic(35);
        triggerBattleShake(6.5, 0.24);
        spawnBattleParticles('star', 0.72, 0.44, 6);
      } else {
        SoundFX.hit();
        spawnBattleParticles('spark', 0.72, 0.44, 4);
      }
      spawnBattleFx(
        `-${res.damage}${res.isCrit ? '!' : ''}`,
        0.72, 0.34,
        isSuperOrCrit ? '#FFD166' : '#E56343',
        isSuperOrCrit ? 'crit' : 'normal'
      );
      if (res.isCrit) {
        spawnBattleFx('💥 暴擊！', 0.72, 0.20, '#FFD166', 'crit');
      } else if (res.effectivenessMsg) {
        spawnBattleFx(res.effectivenessMsg, 0.72, 0.20, res.effectivenessMsg.includes('絕佳') ? '#FFD166' : '#B8A89E', res.effectivenessMsg.includes('絕佳') ? 'crit' : 'normal');
      }
      let msg = `${playerPig.name} 的「${skill.name}」造成 ${res.damage} 傷害！`;
      if (res.ignoredDefBuffs) msg += '（✨ 無視防禦加成！）';
      if (res.thickFatTriggered) msg += '（🐷 厚脂肪減傷）';
      if (res.shieldBlocked) msg += '（護盾減傷）';
      if (res.shieldAdded) {
        spawnBattleFx('🛡️ 鐵壁！', 0.28, 0.50, '#9C6B3B', 'crit');
        msg += ' 🛡️ 展開鐵壁！';
      }
      if (res.isCrit) msg += ' 💥 暴擊命中！';
      if (res.effectivenessMsg) msg += ` ${res.effectivenessMsg}`;
      if (res.statusApplied) msg += ` 敵人陷入了【${STATUS_INFO[res.statusApplied].label}】！`;
      if (res.statusBlockedByWish) msg += ' 🌟 敵方【星願守護】免疫負面狀態！';
      if (res.reflectDamage > 0) msg += ` 🦔 敵方尖刺外皮反彈了 ${res.reflectDamage} 傷害！`;
      setBattleLog(msg);
    }

    const totalSelfHeal = (res.lifestealHeal || 0) + (res.skillHealAmount || 0);
    if (totalSelfHeal > 0 && playerPig.hp > 0) {
      spawnBattleFx(`+${totalSelfHeal}`, 0.28, 0.56, '#55B874', 'normal');
    }
    if (res.reflectDamage > 0) {
      battle.playerFlash = 0.85;
      spawnBattleFx(`🦔 -${res.reflectDamage}`, 0.28, 0.58, '#8D6E63', 'crit');
    }

    renderBattleUI();
    setTimeout(onDone, battleDelay(950));
  }, battleDelay(240));
}

function performEnemyAction(sk, onDone) {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  const { owner: bossOwner } = getBossDisplayInfo(battle.bossNpc, battle.championStageIndex);
  const enemyTitle = battle.isBoss ? `${bossOwner} ${enemyPig.name}` : battle.altarKey ? `神獸 ${enemyPig.name}` : `野生${enemyPig.name}`;

  if (enemyPig.status?.type === 'paralyzed' || enemyPig.status?.type === 'sleep' || enemyPig.status?.type === 'frozen') {
    const reason = enemyPig.status.type === 'frozen'
      ? `🧊 ${enemyTitle} 被絕對零度冰封，這回合無法行動！`
      : enemyPig.status.type === 'sleep'
      ? `💤 ${enemyTitle} 正在沉睡，這回合無法行動！`
      : `⚡ ${enemyTitle} 因感電麻痺，這回合無法行動！`;
    setBattleLog(reason);
    enemyPig.status = null;
    renderBattleUI();
    setTimeout(onDone, battleDelay(900));
    return;
  }

  setBattleLog(`${enemyTitle} 使出了「${sk.name}」！`);
  if (sk.power > 0) battle.enemyOffset = { x: -26, y: 12 };

  setTimeout(() => {
    battle.enemyOffset = { x: 0, y: 0 };
    if (sk.fullscreenVfx) {
      triggerBattleFullscreenVfx(sk.fullscreenVfx);
      triggerBattleShake(7, 0.42);
    }
    const res = computeAttack(enemyPig, playerPig, sk);

    if (res.immuneMsg) {
      SoundFX.tap();
      spawnBattleFx('⚡ 免疫！', 0.28, 0.54, '#E0A81E', 'crit');
      setBattleLog(`我方攜帶的【避雷針徽章】吸收了 ${enemyTitle} 的電擊！`);
      renderBattleUI();
      setTimeout(onDone, battleDelay(900));
      return;
    }

    if (res.isSupport) {
      SoundFX.heal();
      if (res.healAmount > 0) {
        spawnBattleParticles('heart', 0.72, 0.44, 7);
        spawnBattleFx(`+${res.healAmount}${res.healBoosted ? ' 💚' : ''}`, 0.72, 0.32, '#55B874', 'crit');
      }
      if (res.shieldAdded) {
        spawnBattleParticles('star', 0.72, 0.44, 6);
        spawnBattleFx('🛡️ 護盾展開！', 0.72, 0.22, '#FF9F68', 'combo');
      }
      if (res.statBoosted) {
        spawnBattleParticles('star', 0.72, 0.44, 7);
        spawnBattleFx('✨ 能力提升！', 0.72, 0.16, '#FF75A0', 'combo');
      }
      setBattleLog(`${enemyTitle} 使用「${sk.name}」強化了自身！`);
      renderBattleUI();
      setTimeout(onDone, battleDelay(900));
      return;
    }

    battle.playerFlash = 1.0;
    const isSuperOrCrit = res.isCrit || res.effectivenessMsg.includes('絕佳');

    if (res.comboTriggered) {
      SoundFX.combo();
      triggerHaptic([40, 25, 55]);
      triggerBattleShake(9, 0.35);
      spawnBattleParticles('spark', 0.28, 0.72, 10);
      const comboBanner = res.comboTriggered === 'shock'
        ? '⚡ 感電麻痺！！'
        : res.comboTriggered === 'absolute_zero'
        ? '🧊 絕對零度！！'
        : '🔥 爆燃引爆！！';
      spawnBattleFx(comboBanner, 0.28, 0.54, res.comboTriggered === 'absolute_zero' ? '#7CE0F4' : '#FF7B47', 'combo');
    } else if (isSuperOrCrit) {
      SoundFX.superHit();
      triggerHaptic(30);
      triggerBattleShake(6, 0.24);
      spawnBattleParticles('spark', 0.28, 0.72, 6);
    } else {
      SoundFX.hit();
    }
    spawnBattleFx(
      `-${res.damage}${res.isCrit ? '!' : ''}`,
      0.28, 0.66,
      isSuperOrCrit ? '#FFD166' : '#E56343',
      isSuperOrCrit ? 'crit' : 'normal'
    );

    let msg = `${enemyTitle} 的「${sk.name}」造成 ${res.damage} 傷害！`;
    if (res.ignoredDefBuffs) msg += '（✨ 無視防禦加成！）';
    if (res.thickFatTriggered) msg += '（🐷 厚脂肪減傷！）';
    if (res.shieldBlocked) msg += '（護盾減傷！）';
    if (res.shieldAdded) {
      spawnBattleFx('🛡️ 鐵壁！', 0.72, 0.22, '#9C6B3B', 'crit');
      msg += ' 🛡️ 張開鐵壁！';
    }
    if (res.isCrit) msg += ' 💥 暴擊！';
    if (res.effectivenessMsg) msg += ` ${res.effectivenessMsg}`;
    if (res.statusApplied) msg += ` 我方陷入了【${STATUS_INFO[res.statusApplied].label}】！`;
    if (res.statusBlockedByWish) msg += ' 🌟 我方【星願守護】免疫負面狀態！';
    const totalEnemyHeal = (res.lifestealHeal || 0) + (res.skillHealAmount || 0);
    if (totalEnemyHeal > 0 && enemyPig.hp > 0) {
      spawnBattleFx(`+${totalEnemyHeal}`, 0.72, 0.28, '#55B874', 'normal');
    }
    if (res.reflectDamage > 0) {
      battle.enemyFlash = 0.85;
      spawnBattleFx(`🦔 -${res.reflectDamage}`, 0.72, 0.26, '#8D6E63', 'crit');
      msg += ` 🦔 尖刺外皮反彈 ${res.reflectDamage} 傷害！`;
    }
    if (res.bondSurvived) {
      SoundFX.evolve();
      triggerHaptic([25, 25, 45]);
      spawnBattleParticles('heart', 0.28, 0.72, 10);
      spawnBattleFx('💖 羈絆毅力！', 0.28, 0.48, '#FF5D8F', 'combo');
      msg = `💖 ${playerPig.name} 為了回應你的愛意，硬是撐住了攻擊！`;
    }
    setBattleLog(msg);
    renderBattleUI();
    setTimeout(onDone, battleDelay(900));
  }, battleDelay(240));
}

function executePlayerSkill(skill) {
  if (battle.phase !== 'PLAYER_INPUT') return;
  battle.phase = 'ANIMATING';
  renderBattleUI();

  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  const enemySk = pickEnemySkill(enemyPig, playerPig);

  const playerSpd = getEffectiveSpeed(playerPig, skill, battle.turnNumber);
  const enemySpd = getEffectiveSpeed(enemyPig, enemySk, battle.turnNumber);
  let enemyFirst = enemySpd > playerSpd;

  const pQuick = playerPig.heldItem === 'quick_claw' && Math.random() < 0.35;
  const eQuick = enemyPig.heldItem === 'quick_claw' && Math.random() < 0.35;
  if (pQuick && !eQuick) {
    enemyFirst = false;
    spawnBattleFx('🐾 先制之爪！', 0.28, 0.44, '#D65A68', 'crit');
  } else if (eQuick && !pQuick) {
    enemyFirst = true;
    spawnBattleFx('🐾 先制之爪！', 0.72, 0.14, '#D65A68', 'crit');
  } else if (battle.turnNumber === 1) {
    if (!enemyFirst && getSpeciesTrait(playerPig).firstTurnSpdMult) {
      spawnBattleFx('🐰 飛毛腿先制！', 0.28, 0.48, '#73BA65', 'crit');
    } else if (enemyFirst && getSpeciesTrait(enemyPig).firstTurnSpdMult) {
      spawnBattleFx('🐰 飛毛腿搶攻！', 0.72, 0.18, '#73BA65', 'crit');
    }
  }

  if (enemyFirst) {
    performEnemyAction(enemySk, () => {
      if (playerPig.hp <= 0) handlePlayerFainted();
      else if (enemyPig.hp <= 0) handleBattleVictory();
      else {
        performPlayerAction(skill, () => {
          if (enemyPig.hp <= 0) handleBattleVictory();
          else if (playerPig.hp <= 0) handlePlayerFainted();
          else finishTurnCycle();
        });
      }
    });
  } else {
    performPlayerAction(skill, () => {
      if (enemyPig.hp <= 0) handleBattleVictory();
      else if (playerPig.hp <= 0) handlePlayerFainted();
      else {
        performEnemyAction(enemySk, () => {
          if (playerPig.hp <= 0) handlePlayerFainted();
          else if (enemyPig.hp <= 0) handleBattleVictory();
          else finishTurnCycle();
        });
      }
    });
  }
}

function runEnemyTurn() {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  const sk = pickEnemySkill(enemyPig, playerPig);
  performEnemyAction(sk, () => {
    if (playerPig.hp <= 0) handlePlayerFainted();
    else if (enemyPig.hp <= 0) handleBattleVictory();
    else finishTurnCycle();
  });
}

function finishTurnCycle() {
  const playerPig = getLeadPiggy();
  const enemyPig = battle.enemy;
  const poisonEvents = [];

  // 攜帶道具：黃金松露 + 鈺鈺兔【星願守護】 + 夢境安眠暖流 + 自訂道館場地規則
  [
    { pig: playerPig, xRatio: 0.28, yRatio: 0.60, isPlayer: true },
    { pig: enemyPig, xRatio: 0.72, yRatio: 0.30, isPlayer: false }
  ].forEach(({ pig, xRatio, yRatio, isPlayer }) => {
    if (!pig || pig.hp <= 0) return;
    if (pig.hp < pig.maxHp && pig.heldItem === 'gold_truffle') {
      const pct = getSpeciesGroup(pig) === 'pig' ? 0.15 : 0.10;
      const heal = Math.max(2, Math.round(pig.maxHp * pct));
      pig.hp = Math.min(pig.maxHp, pig.hp + heal);
      spawnBattleFx(`🍄 +${heal}`, xRatio, yRatio, '#E5A93B', 'normal');
    }
    if (pig.speciesId === 'yuyubun' && pig.hp < pig.maxHp) {
      const heal = Math.max(3, Math.round(pig.maxHp * 0.10));
      pig.hp = Math.min(pig.maxHp, pig.hp + heal);
      spawnBattleFx(`🌟 星願 +${heal}`, xRatio, yRatio - 0.06, '#FF75A0', 'normal');
    }
    if (isPlayer && battle.isDreamMaze && battle.dreamBlessings.includes('regen_10') && pig.hp < pig.maxHp) {
      const heal = Math.max(3, Math.round(pig.maxHp * 0.10));
      pig.hp = Math.min(pig.maxHp, pig.hp + heal);
      spawnBattleFx(`✨ 暖流 +${heal}`, xRatio, yRatio - 0.11, '#8CE99A', 'normal');
    }
    if (battle.isCustomGym && battle.customGymRule === 'regen' && pig.hp < pig.maxHp) {
      const heal = Math.max(3, Math.round(pig.maxHp * 0.12));
      pig.hp = Math.min(pig.maxHp, pig.hp + heal);
      spawnBattleFx(`🌿 +${heal}`, xRatio, yRatio - 0.11, '#55B874', 'normal');
    }
    if (battle.isCustomGym && battle.customGymRule === 'storm' && !pig.status && !isStatusImmune(pig) && Math.random() < 0.50) {
      pig.status = { type: 'wet', turns: STATUS_INFO.wet.turns };
      spawnBattleFx('⛈️ 潮濕！', xRatio, yRatio - 0.08, '#48B9F0', 'normal');
    }
  });

  if (enemyPig && enemyPig.hp > 0 && enemyPig.status?.type === 'poison') {
    const dmg = Math.max(4, Math.round(enemyPig.maxHp / 8));
    enemyPig.hp = Math.max(0, enemyPig.hp - dmg);
    spawnBattleFx(`☠️ -${dmg}`, 0.72, 0.34, '#9B51E0', 'crit');
    poisonEvents.push(`${enemyPig.name} 因硫磺中毒失去 ${dmg} HP`);
  }
  if (playerPig && playerPig.hp > 0 && playerPig.status?.type === 'poison') {
    const dmg = Math.max(4, Math.round(playerPig.maxHp / 8));
    playerPig.hp = Math.max(0, playerPig.hp - dmg);
    spawnBattleFx(`☠️ -${dmg}`, 0.28, 0.66, '#9B51E0', 'crit');
    poisonEvents.push(`${playerPig.name} 因硫磺中毒失去 ${dmg} HP`);
  }

  [playerPig, enemyPig].forEach(p => {
    if (!p) return;
    if (p.status && p.status.type !== 'paralyzed' && p.status.type !== 'sleep' && p.status.type !== 'frozen') {
      p.status.turns -= 1;
      if (p.status.turns <= 0) p.status = null;
    }
    if ((p.shieldTurns || 0) > 0) p.shieldTurns -= 1;
  });

  battle.turnNumber += 1;
  renderBattleUI();

  if (poisonEvents.length > 0) {
    SoundFX.hit();
    setBattleLog(`☠️ ${poisonEvents.join(' · ')}！`);
    setTimeout(() => {
      if (enemyPig && enemyPig.hp <= 0) handleBattleVictory();
      else if (playerPig && playerPig.hp <= 0) handlePlayerFainted();
      else {
        battle.phase = 'PLAYER_INPUT';
        renderBattleUI();
      }
    }, battleDelay(850));
    return;
  }

  battle.phase = 'PLAYER_INPUT';
  renderBattleUI();
}

function rollBattleLootDrops() {
  const dropTruffles = Math.random() < 0.75 ? (Math.random() < 0.3 ? 2 : 1) : 0;
  const dropBerries = Math.random() < 0.75 ? (Math.random() < 0.3 ? 2 : 1) : 0;
  const finalTruffles = dropTruffles === 0 && dropBerries === 0 ? 1 : dropTruffles;
  state.bag.wildTruffles += finalTruffles;
  state.bag.sweetBerries += dropBerries;

  const dropTags = [];
  if (finalTruffles > 0) dropTags.push(`🌰×${finalTruffles}`);
  if (dropBerries > 0) dropTags.push(`🫐×${dropBerries}`);

  // 中後期地圖與頭目戰有機會掉落元素進化石與攜帶道具
  const stonePoolMaps = ['acorn_woods', 'starlight_lake', 'crystal_cavern', 'aurora_snowfield', 'champion_hall'];
  const stoneChance = battle.isBoss ? 0.35 : stonePoolMaps.includes(state.currentMap) ? (isHardModeActive() ? 0.25 : 0.16) : 0;
  if (stoneChance > 0 && Math.random() < stoneChance) {
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    const st = EVO_STONES_DB[stId];
    if (st) {
      state.bag.evoStones[stId] = (state.bag.evoStones[stId] || 0) + 1;
      dropTags.push(`${st.icon}${st.name}`);
    }
  }

  const itemChance = battle.isBoss ? 0.25 : (state.currentMap === 'crystal_cavern' || state.currentMap === 'aurora_snowfield') ? 0.12 : 0;
  if (itemChance > 0 && Math.random() < itemChance) {
    const itemId = HELD_ITEM_ORDER[Math.floor(Math.random() * HELD_ITEM_ORDER.length)];
    const it = HELD_ITEMS_DB[itemId];
    if (it) {
      state.bag.heldItems[itemId] = (state.bag.heldItems[itemId] || 0) + 1;
      dropTags.push(`${it.icon}${it.name}`);
    }
  }

  return dropTags.length > 0 ? ` 獲得戰利品 ${dropTags.join(' ')}！` : '';
}

function handleBattleVictory() {
  battle.phase = 'END';
  const lead = getLeadPiggy();
  const gainedXp = (battle.isBoss ? 24 : 12) + battle.enemy.level * 5;
  const { leveledUp, evolvedToName } = awardPiggyXp(lead, gainedXp, true);
  const dropStr = rollBattleLootDrops();

  let lvMsg = '';
  if (evolvedToName) {
    SoundFX.evolve();
    triggerHaptic([40, 30, 40, 30, 80]);
    spawnBattleParticles('star', 0.28, 0.72, 14);
    spawnBattleParticles('heart', 0.28, 0.72, 8);
    spawnBattleFx(`✨ 進化：${evolvedToName}！`, 0.32, 0.56, '#FFD166', 'combo');
    lvMsg = ` ✨ 進化成了【${evolvedToName}】！`;
  } else if (leveledUp) {
    SoundFX.evolve();
    spawnBattleParticles('star', 0.28, 0.72, 10);
    spawnBattleFx(`🎉 Lv.${lead.level}！`, 0.30, 0.58, '#FFD166', 'crit');
    lvMsg = ` 🎉 ${lead.name} 升到 Lv.${lead.level} 了！`;
  } else {
    SoundFX.catchWin();
  }

  if (battle.isDreamMaze) {
    if (typeof dreamMazeState !== 'undefined' && dreamMazeState.cells[battle.dreamCellIndex]) {
      dreamMazeState.cells[battle.dreamCellIndex].cleared = true;
    }
    if (battle.isDreamBoss) {
      state.dreamMazeCleared = (state.dreamMazeCleared || 0) + 1;
      const stoneId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
      const stoneObj = EVO_STONES_DB[stoneId];
      state.bag.evoStones[stoneId] = (state.bag.evoStones[stoneId] || 0) + 1;
      state.bag.miracleFruits += 1;
      state.bag.wildTruffles += 2;
      state.stats.wins = (state.stats.wins || 0) + 1;
      if (typeof checkAchievements === 'function') checkAchievements();
      setBattleLog(`🏆 擊敗夢魘守衛！獲得 ${stoneObj.icon}${stoneObj.name}、🌟奇蹟果實×1、🌰野生松露×2！${lvMsg}`);
      setTimeout(() => endBattleToMap(true, false), battleDelay(1450));
    } else {
      state.stats.wins = (state.stats.wins || 0) + 1;
      if (typeof checkAchievements === 'function') checkAchievements();
      setBattleLog(`💤 擊退了夢境幻獸【${battle.enemy.name}】！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
      setTimeout(() => endBattleToMap(true, false), battleDelay(1200));
    }
    return;
  }

  if (battle.isCustomGym) {
    if (battle.bossIndex < battle.bossQueue.length - 1) {
      setBattleLog(`守衛成功擊敗踢館者的【${battle.enemy.name}】！獲得 ${gainedXp} 經驗值！${lvMsg}`);
      setTimeout(() => {
        battle.bossIndex += 1;
        battle.enemy = battle.bossQueue[battle.bossIndex];
        battle.turnNumber = 1;
        battle.enemy.statStage = 0;
        state.dexSeen.add(battle.enemy.speciesId);
        battle.phase = 'PLAYER_INPUT';
        SoundFX.oink();
        setTimeout(() => SoundFX.encounter(), battleDelay(150));
        renderBattleUI();
        setBattleLog(`⚔️ ${battle.customGymChallengerName} 派出了第 ${battle.bossIndex + 1} 隻【${battle.enemy.name}】！`);
      }, battleDelay(1300));
      return;
    }

    state.customGym.winStreak = (state.customGym.winStreak || 0) + 1;
    state.customGym.totalWins = (state.customGym.totalWins || 0) + 1;
    const stoneId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    const stoneObj = EVO_STONES_DB[stoneId];
    state.bag.evoStones[stoneId] = (state.bag.evoStones[stoneId] || 0) + 1;
    state.bag.wildTruffles += 2;
    if (state.customGym.winStreak % 3 === 0) state.bag.miracleFruits += 1;
    if (state.customGym.winStreak === 5) state.bag.shinyIncense = (state.bag.shinyIncense || 0) + 1;
    state.stats.wins = (state.stats.wins || 0) + 1;
    if (typeof trackBountyProgress === 'function') trackBountyProgress('win_any', 1);
    if (typeof checkAchievements === 'function') checkAchievements();
    setBattleLog(`🏛️ 榮譽道館守衛大獲全勝（連勝 ${state.customGym.winStreak} 場）！獲得 ${stoneObj.icon}${stoneObj.name} 與 🌰×2！${lvMsg}`);
    setTimeout(() => endBattleToMap(true, false), battleDelay(1450));
    return;
  }

  if (battle.isBoss) {
    const { owner: bossOwner, title: bossTitle } = getBossDisplayInfo(battle.bossNpc, battle.championStageIndex);
    if (battle.bossIndex < battle.bossQueue.length - 1) {
      setBattleLog(`打敗了${bossOwner}【${battle.enemy.name}】！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
      setTimeout(() => {
        battle.bossIndex += 1;
        battle.enemy = battle.bossQueue[battle.bossIndex];
        battle.turnNumber = 1;
        state.dexSeen.add(battle.enemy.speciesId);
        battle.phase = 'PLAYER_INPUT';
        SoundFX.oink();
        setTimeout(() => SoundFX.encounter(), battleDelay(150));
        renderBattleUI();
        setBattleLog(`⚔️ ${bossTitle}派出了第 ${battle.bossIndex + 1} 隻王牌【${battle.enemy.name}】！`);
      }, battleDelay(1350));
      return;
    }

    if (battle.bossNpc === 'champion' && battle.championStageIndex < CHAMPION_LEAGUE_STAGES.length - 1) {
      setBattleLog(`🎉 擊敗了【${bossTitle}】！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
      setTimeout(() => {
        battle.championStageIndex += 1;
        const nextStage = CHAMPION_LEAGUE_STAGES[battle.championStageIndex];
        battle.bossQueue = nextStage.team.map(t => createPiggyInstance(t.speciesId, applyHardModeLevel(t.level, true)));
        battle.bossIndex = 0;
        battle.enemy = battle.bossQueue[0];
        battle.turnNumber = 1;
        state.dexSeen.add(battle.enemy.speciesId);
        battle.phase = 'PLAYER_INPUT';
        SoundFX.evolve();
        renderBattleUI();
        setBattleLog(`👑 緊接著【${nextStage.title}】登場，派出第 1 隻王牌【${battle.enemy.name}】！`);
      }, battleDelay(1500));
      return;
    }

    if (battle.bossNpc === 'champion') state.championTrophy = true;
    else if (battle.bossNpc === 'sherry') state.chapter7Badge = true;
    else if (battle.bossNpc === 'prof') state.chapter6Badge = true;
    else if (battle.bossNpc === 'ahai') state.chapter5Badge = true;
    else if (battle.bossNpc === 'dojo') state.chapter4Badge = true;
    else if (battle.bossNpc === 'leo') state.chapter3Badge = true;
    else if (battle.bossNpc === 'amei') state.chapter2Badge = true;
    else state.chapter1Badge = true;

    state.stats.wins = (state.stats.wins || 0) + 1;
    if (typeof trackBountyProgress === 'function') trackBountyProgress('win_any', 1);
    if (typeof checkAchievements === 'function') checkAchievements();

    setBattleLog(`🏆 擊敗了${bossTitle}最後的王牌【${battle.enemy.name}】！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
    setTimeout(() => endBattleToMap(true, battle.bossNpc), battleDelay(1450));
    return;
  }

  state.stats.wins = (state.stats.wins || 0) + 1;
  if (typeof trackBountyProgress === 'function') {
    if (!battle.altarKey) trackBountyProgress('win_wild', 1);
    trackBountyProgress('win_any', 1);
  }
  if (typeof checkAchievements === 'function') checkAchievements();

  setBattleLog(`${battle.altarKey ? '傳說神獸 ' : '野生'}${battle.enemy.name} 退去或倒下了！獲得 ${gainedXp} 經驗值！${lvMsg}${dropStr}`);
  setTimeout(() => endBattleToMap(true, false), battleDelay(1350));
}

function handlePlayerFainted() {
  if (battle.isDreamMaze) {
    setBattleLog(`💤 ${getLeadPiggy().name} 在夢境迷宮力竭醒來了！先回到村莊治癒泉水休息吧～`);
    setTimeout(() => {
      state.currentMap = 'village';
      player.x = 7 * TILE_SIZE + TILE_SIZE / 2;
      player.y = 3 * TILE_SIZE + TILE_SIZE / 2;
      triggerHealingFountain();
      player.path = [];
      player.trail = [];
      endBattleToMap(false, false);
    }, battleDelay(1200));
    return;
  }
  const aliveIdx = state.party.findIndex(p => p.hp > 0);
  if (aliveIdx >= 0) {
    if (state.battleAuto) {
      let bestIdx = aliveIdx;
      let bestRatio = -1;
      state.party.forEach((p, idx) => {
        if (p.hp > 0) {
          const ratio = p.hp / Math.max(1, p.maxHp);
          if (ratio > bestRatio) { bestRatio = ratio; bestIdx = idx; }
        }
      });
      state.activeIndex = bestIdx;
      SoundFX.oink();
      setBattleLog(`🤖 自動換手：派出【${state.party[bestIdx].name}】上場接戰！`);
      battle.phase = 'PLAYER_INPUT';
      renderBattleUI();
      return;
    }
    setBattleLog(`${getLeadPiggy().name} 累倒了！請從「切換 / 回復」派出下一隻夥伴！`);
    battle.phase = 'PLAYER_INPUT';
    renderBattleUI();
    openPartyModal(true);
  } else {
    if (battle.isCustomGym) {
      state.customGym.winStreak = 0;
      setBattleLog(`🏛️ 道館守衛隊全員力盡…連勝紀錄歸零，回到榮譽道館重新整裝吧！`);
      setTimeout(() => endBattleToMap(false, false), battleDelay(1200));
      return;
    }
    setBattleLog(
      state.currentMap === 'acorn_woods'
        ? '所有夥伴都累倒了，趕快回到林間治癒湧泉休息！'
        : state.currentMap === 'lava_spa'
        ? '所有夥伴都累倒了，趕快回到奇蹟溫泉湯池休息！'
        : state.currentMap === 'starlight_lake'
        ? '所有夥伴都累倒了，趕快回到湖畔淨水泉休息！'
        : state.currentMap === 'crystal_cavern'
        ? '所有夥伴都累倒了，趕快回到地底晶泉休息！'
        : state.currentMap === 'aurora_snowfield'
        ? '所有夥伴都累倒了，趕快回到極光治癒湧泉休息！'
        : '所有夥伴都沒體力了，趕快回到新手村治癒泉水休息！'
    );
    setTimeout(() => {
      if (state.currentMap === 'acorn_woods') {
        player.x = FOREST_HEAL_POS.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (FOREST_HEAL_POS.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
        triggerForestHealingSpring();
      } else if (state.currentMap === 'lava_spa') {
        player.x = 10 * TILE_SIZE + TILE_SIZE / 2;
        player.y = 10 * TILE_SIZE + TILE_SIZE / 2;
        triggerSpaHealingPool();
      } else if (state.currentMap === 'starlight_lake') {
        player.x = LAKE_HEAL_POS.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (LAKE_HEAL_POS.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
        triggerLakeHealingSpring();
      } else if (state.currentMap === 'crystal_cavern') {
        player.x = CAVERN_HEAL_POS.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (CAVERN_HEAL_POS.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
        triggerCavernHealingSpring();
      } else if (state.currentMap === 'aurora_snowfield') {
        player.x = SNOW_HEAL_POS.tx * TILE_SIZE + TILE_SIZE / 2;
        player.y = (SNOW_HEAL_POS.ty + 1) * TILE_SIZE + TILE_SIZE / 2;
        triggerSnowHealingSpring();
      } else {
        if (state.currentMap === 'champion_hall') state.currentMap = 'village';
        player.x = 7 * TILE_SIZE + TILE_SIZE / 2;
        player.y = 3 * TILE_SIZE + TILE_SIZE / 2;
        triggerHealingFountain();
      }
      player.path = [];
      player.trail = [];
      endBattleToMap(false, false);
    }, battleDelay(1200));
  }
}

document.getElementById('btn-catch').addEventListener('click', () => {
  if (battle.phase !== 'PLAYER_INPUT' || battle.isBoss || state.bag.truffles <= 0) return;
  battle.phase = 'ANIMATING';
  state.bag.truffles -= 1;
  SoundFX.catchTry();
  renderBattleUI();
  setBattleLog('你丟出了香甜松露！對方正在好奇地嗅嗅看…');

  const rate = getEstimatedCatchRate();
  const caught = Math.random() <= rate;
  battle.truffleAnim = { t: 0, caught };

  setTimeout(() => {
    battle.truffleAnim = null;
    if (caught) {
      SoundFX.catchWin();
      triggerHaptic([30, 40, 60]);
      const newPig = battle.enemy;
      newPig.status = null;
      newPig.shieldTurns = 0;
      newPig.hp = Math.max(Math.round(newPig.maxHp * 0.6), newPig.hp);
      state.dexCaught.add(newPig.speciesId);
      if (newPig.isShiny) state.dexShiny.add(newPig.speciesId);
      if (battle.altarKey && !state.caughtAltars.includes(battle.altarKey)) {
        state.caughtAltars.push(battle.altarKey);
      }
      const shinyPrefix = newPig.isShiny ? '✨閃光' : '';

      if (state.party.length < MAX_PARTY_SIZE) {
        state.party.push(newPig);
        setBattleLog(`🎉 太棒了！成功收服了【${shinyPrefix}${newPig.name}】並加入隨行隊伍！`);
      } else {
        state.ranchPigs.push(newPig);
        battle.sentToRanchMsg = `🏡 已將新夥伴【${shinyPrefix}${newPig.name}】傳送回新手村的豬豬牧場！`;
        setBattleLog(`🏡 成功收服了【${shinyPrefix}${newPig.name}】！已將新夥伴傳送回新手村的豬豬牧場！`);
      }
      state.stats.catches = (state.stats.catches || 0) + 1;
      state.stats.wins = (state.stats.wins || 0) + 1;
      if (typeof trackBountyProgress === 'function') {
        if (!battle.altarKey) trackBountyProgress('catch_wild', 1);
        trackBountyProgress('win_any', 1);
      }
      if (typeof checkAchievements === 'function') checkAchievements();

      battle.phase = 'END';
      setTimeout(() => endBattleToMap(true, false), battleDelay(1450));
    } else {
      setBattleLog(`💨 啊！${battle.enemy.name} 吃完松露後又精神抖擻地跳出來了！`);
      setTimeout(() => runEnemyTurn(), battleDelay(850));
    }
  }, battleDelay(1150));
});

document.getElementById('btn-flee').addEventListener('click', () => {
  if (battle.phase !== 'PLAYER_INPUT' || battle.isBoss) return;
  SoundFX.tap();
  setBattleLog('順利溜走了！');
  battle.phase = 'END';
  setTimeout(() => endBattleToMap(false, false), battleDelay(380));
});

function showChapterClearModal(bossNpc) {
  const modal = document.getElementById('chapter-clear-modal');
  const titleEl = document.getElementById('chapter-clear-title');
  const badgeTitleEl = document.getElementById('chapter-clear-badge-title');
  const descEl = document.getElementById('chapter-clear-desc');
  const badgeCvs = document.getElementById('master-badge-canvas');
  const hardBtn = document.getElementById('btn-champion-hardmode-toggle');

  if (bossNpc === 'champion') {
    titleEl.textContent = '👑 Oinklings 總冠軍誕生！！';
    badgeTitleEl.textContent = '獲得最高榮譽【👑 冠軍獎盃】';
    descEl.textContent = '你連續突破四大天王並戰勝了神秘總冠軍・阿爾法大師！已解鎖「二週目困難模式 (Lv.18-25)」與更多高難度挑戰，也能去世界各地收服全部 52 隻完整圖鑑！';
    drawMasterBadge(badgeCvs, 'champion');
  } else if (bossNpc === 'sherry') {
    titleEl.textContent = '❄️ 第七章通關！極光大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【極光大師徽章】';
    descEl.textContent = '你擊敗了極光守護者・雪莉！若集齊全 7 枚徽章，世界各地的四季神獸祭壇與新手村北側【冠軍神殿】將正式為你敞開大門！';
    drawMasterBadge(badgeCvs, 'aurora');
  } else if (bossNpc === 'prof') {
    titleEl.textContent = '💎 第六章通關！晶洞大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【晶洞大師徽章】';
    descEl.textContent = '你擊敗了地底考古學家・博士與他的礦脈王牌！接著可前往星光湖畔北側探索第七章【極光冰晶雪原】！';
    drawMasterBadge(badgeCvs, 'cavern');
  } else if (bossNpc === 'ahai') {
    titleEl.textContent = '🌊 第五章通關！星湖大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【星湖大師徽章】';
    descEl.textContent = '你成功擊敗了湖畔尋寶客・阿海！接著可往湖畔北側通往【極光雪原】，或由熔岩溫泉南側潛入【水晶地底洞窟】！';
    drawMasterBadge(badgeCvs, 'lake');
  } else if (bossNpc === 'dojo') {
    titleEl.textContent = '🥋 道場試煉通關！武道大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【道場大師徽章】';
    descEl.textContent = '你擊敗了道場館主・阿拳與他的三隻王牌進化豬豬！繼續帶著你的夥伴前往世界各處挑戰剩下的道館徽章吧！';
    drawMasterBadge(badgeCvs, 'dojo');
  } else if (bossNpc === 'leo') {
    titleEl.textContent = '🌲 第三章通關！橡果大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【橡果大師徽章】';
    descEl.textContent = '你成功擊敗了森林管理員・里歐與他的森之王牌小動物！繼續挑戰新手村道場館主、星光湖畔、水晶洞窟與極光雪原吧！';
    drawMasterBadge(badgeCvs, 'acorn');
  } else if (bossNpc === 'amei') {
    titleEl.textContent = '♨️ 第二章通關！溫泉大師！';
    badgeTitleEl.textContent = '獲得榮譽徽章【溫泉大師徽章】';
    descEl.textContent = '你成功擊敗了熔岩溫泉鄉的老闆娘阿梅！除了新手村西側的【迷霧橡果森林】，溫泉鄉南側還有通往【水晶地底洞窟】的入口喔！';
    drawMasterBadge(badgeCvs, 'spa');
  } else {
    titleEl.textContent = '🎉 第一章通關！恭喜！';
    badgeTitleEl.textContent = '獲得榮譽徽章【松露大師徽章】';
    descEl.textContent = '你成功擊敗了果園守護者・老農波比的三隻王牌進化豬豬！接下來還可以前往【熔岩溫泉鄉】、【迷霧橡果森林】與【星光靜謐湖畔】繼續冒險！';
    drawMasterBadge(badgeCvs, 'truffle');
  }

  if (hardBtn) {
    hardBtn.classList.toggle('hidden', bossNpc !== 'champion');
    hardBtn.classList.toggle('active', Boolean(state.hardMode));
    hardBtn.textContent = state.hardMode
      ? '🔥 二週目困難模式：已開啟 (Lv.18-25)'
      : '🔥 開啟二週目困難模式 (Lv.18-25)';
  }

  modal.classList.remove('hidden');
  SoundFX.evolve();
  triggerHaptic([45, 30, 50, 30, 90]);
}

function endBattleToMap(defeatedOrCaught, clearedBossNpc = false) {
  clearTimeout(autoBattleTimer);
  autoBattleTimer = null;

  const wasDreamMaze = battle.isDreamMaze;
  const wasDreamBoss = battle.isDreamBoss;
  const wasCustomGym = battle.isCustomGym;

  if (defeatedOrCaught && battle.activeWildRef) {
    battle.activeWildRef.active = false;
    battle.activeWildRef.respawnTimer = 6.5;
  } else if (battle.activeWildRef) {
    player.y = Math.min((MAP_ROWS - 2) * TILE_SIZE, player.y + 34);
    player.path = [];
  }

  if ((battle.isBoss || battle.altarKey) && !defeatedOrCaught) {
    player.bossPromptCooldown = 3.0;
  }

  if (battle.customGymBackup) {
    restoreCustomGymPartyIfNeeded();
  }

  state.party.forEach(p => { p.status = null; p.shieldTurns = 0; p.statStage = 0; });
  battle.isBoss = false;
  battle.altarKey = null;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.fullscreenVfx = null;

  state.mode = 'EXPLORE';
  ChiptuneBGM.syncTrack();
  document.getElementById('battle-screen').classList.add('hidden');
  document.getElementById('explore-screen').classList.remove('hidden');
  updateExploreHud();
  refreshTitleScreen();
  saveGameState(true);
  if (typeof checkAchievements === 'function') checkAchievements();

  if (battle.sentToRanchMsg) {
    const msg = battle.sentToRanchMsg;
    battle.sentToRanchMsg = '';
    showToast(msg);
  }

  if (wasDreamMaze) {
    if (defeatedOrCaught) {
      if (wasDreamBoss && typeof dreamMazeState !== 'undefined') {
        dreamMazeState.victory = true;
      }
      document.getElementById('dream-maze-modal').classList.remove('hidden');
      if (typeof renderDreamMazeModal === 'function') renderDreamMazeModal();
      if (wasDreamBoss && state.quests?.xiaoyou === 2) {
        showToast('🎀 已通過「夢境迷宮」考驗！回櫻花樹下找小悠領取【#053 鈺鈺兔】吧！');
      }
    } else {
      document.getElementById('dream-maze-modal').classList.add('hidden');
      showToast('💤 領隊在夢境中力竭醒來了，已回到村莊泉水旁休息！');
    }
  } else if (wasCustomGym) {
    if (typeof openCustomGymModal === 'function') openCustomGymModal();
    showToast(
      defeatedOrCaught
        ? `🏛️ 守館成功！目前連勝 ${state.customGym.winStreak} 場！`
        : '🏛️ 守館惜敗，連勝紀錄歸零，換個陣容再來挑戰！'
    );
  }

  if (clearedBossNpc) {
    showChapterClearModal(clearedBossNpc === true ? 'bobbi' : clearedBossNpc);
  }
  processPendingSkillLearns();
}

function updateAndDrawBattle(dt, time) {
  const ctx = battleCtx;
  const rect = battleCanvas.getBoundingClientRect();
  const w = rect.width || 390;
  const h = rect.height || 360;
  const nightNow = isNightMode();
  const curMap = state.currentMap;
  const isSpaBattle = curMap === 'lava_spa';
  const isForestBattle = curMap === 'acorn_woods';
  const isLakeBattle = curMap === 'starlight_lake';
  const isCavernBattle = curMap === 'crystal_cavern';
  const isSnowBattle = curMap === 'aurora_snowfield';
  const isChampionBattle = curMap === 'champion_hall';

  ctx.clearRect(0, 0, w, h);

  const animDt = state.battleSpeed2x ? dt * 2 : dt;
  let shakeX = 0, shakeY = 0;
  if (battle.shakeTime > 0) {
    battle.shakeTime = Math.max(0, battle.shakeTime - animDt);
    const mag = battle.shakeIntensity * (battle.shakeTime / 0.35);
    shakeX = (Math.random() - 0.5) * 2 * Math.min(battle.shakeIntensity, mag);
    shakeY = (Math.random() - 0.5) * 2 * Math.min(battle.shakeIntensity, mag);
    if (battle.shakeTime <= 0) battle.shakeIntensity = 0;
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (isChampionBattle) {
    sky.addColorStop(0, '#3D1E2E');
    sky.addColorStop(0.55, '#6B3448');
    sky.addColorStop(0.56, '#EDE4D3');
    sky.addColorStop(1, '#D1C0A5');
  } else if (isCavernBattle) {
    sky.addColorStop(0, '#16102A');
    sky.addColorStop(0.55, '#2E2052');
    sky.addColorStop(0.56, '#483D6B');
    sky.addColorStop(1, '#31284B');
  } else if (isSnowBattle) {
    if (nightNow) {
      sky.addColorStop(0, '#0E1C36');
      sky.addColorStop(0.55, '#1D4456');
      sky.addColorStop(0.56, '#BCE4F2');
      sky.addColorStop(1, '#97CADE');
    } else {
      sky.addColorStop(0, '#B9E3F5');
      sky.addColorStop(0.55, '#EBF9FF');
      sky.addColorStop(0.56, '#F4FCFF');
      sky.addColorStop(1, '#D3EEF7');
    }
  } else if (isLakeBattle) {
    if (nightNow) {
      sky.addColorStop(0, '#101B44');
      sky.addColorStop(0.55, '#233B70');
      sky.addColorStop(0.56, '#3B708A');
      sky.addColorStop(1, '#2B5369');
    } else {
      sky.addColorStop(0, '#BBE8F7');
      sky.addColorStop(0.55, '#EBF8FD');
      sky.addColorStop(0.56, '#84C6DC');
      sky.addColorStop(1, '#68AFC8');
    }
  } else if (isSpaBattle) {
    if (nightNow) {
      sky.addColorStop(0, '#2B1B42');
      sky.addColorStop(0.55, '#663448');
      sky.addColorStop(0.56, '#C8784B');
      sky.addColorStop(1, '#8C4E32');
    } else {
      sky.addColorStop(0, '#FFD8B8');
      sky.addColorStop(0.55, '#FFF0DD');
      sky.addColorStop(0.56, '#F2AE78');
      sky.addColorStop(1, '#D8864D');
    }
  } else if (isForestBattle) {
    if (nightNow) {
      sky.addColorStop(0, '#16243D');
      sky.addColorStop(0.55, '#2E4C4A');
      sky.addColorStop(0.56, '#48764E');
      sky.addColorStop(1, '#33593B');
    } else {
      sky.addColorStop(0, '#C4EBC9');
      sky.addColorStop(0.55, '#EEF8DB');
      sky.addColorStop(0.56, '#8AC576');
      sky.addColorStop(1, '#68A458');
    }
  } else if (nightNow) {
    sky.addColorStop(0, '#1B204A');
    sky.addColorStop(0.55, '#373B74');
    sky.addColorStop(0.56, '#5D8E62');
    sky.addColorStop(1, '#44704D');
  } else {
    sky.addColorStop(0, '#DFF3F8');
    sky.addColorStop(0.55, '#F5F7EA');
    sky.addColorStop(0.56, '#A8DA95');
    sky.addColorStop(1, '#85BE75');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(-16, -16, w + 32, h + 32);

  if (isChampionBattle) {
    // 冠軍神殿金色立柱與紅毯舞台
    ctx.fillStyle = '#C93B3B';
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.56); ctx.lineTo(w * 0.66, h * 0.56);
    ctx.lineTo(w * 0.84, h); ctx.lineTo(w * 0.16, h);
    ctx.closePath();
    ctx.fill();
    [w * 0.14, w * 0.86].forEach(px => {
      ctx.fillStyle = '#E8C472';
      ctx.fillRect(px - 14, 16, 28, h * 0.48);
      ctx.fillStyle = '#FFF5DC';
      ctx.fillRect(px - 9, 16, 18, h * 0.48);
    });
  } else if (isCavernBattle) {
    // 水晶地底洞窟發光晶簇
    [
      { x: w * 0.16, y: h * 0.54, s: 1.0, c: '#C67BFF' },
      { x: w * 0.84, y: h * 0.55, s: 1.15, c: '#5CE1E6' },
      { x: w * 0.48, y: h * 0.55, s: 0.75, c: '#7CFFCB' }
    ].forEach(cr => {
      ctx.fillStyle = cr.c;
      ctx.beginPath();
      ctx.moveTo(cr.x, cr.y - 36 * cr.s);
      ctx.lineTo(cr.x + 14 * cr.s, cr.y);
      ctx.lineTo(cr.x - 14 * cr.s, cr.y);
      ctx.closePath();
      ctx.fill();
    });
  } else if (isSnowBattle) {
    // 極光冰晶雪原：極光絲帶與雪峰
    const aur = ctx.createLinearGradient(0, h * 0.08, w, h * 0.36);
    aur.addColorStop(0, 'rgba(84, 240, 178, 0.28)');
    aur.addColorStop(0.5, 'rgba(92, 225, 230, 0.34)');
    aur.addColorStop(1, 'rgba(182, 128, 255, 0.26)');
    ctx.fillStyle = aur;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.20 + Math.sin(time) * 8);
    ctx.quadraticCurveTo(w * 0.5, h * 0.06, w, h * 0.22 + Math.cos(time) * 8);
    ctx.lineTo(w, h * 0.36);
    ctx.quadraticCurveTo(w * 0.5, h * 0.20, 0, h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = nightNow ? '#7EAFC7' : '#DDF3FA';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.56); ctx.lineTo(w * 0.25, h * 0.38); ctx.lineTo(w * 0.52, h * 0.56);
    ctx.lineTo(w * 0.78, h * 0.40); ctx.lineTo(w, h * 0.56);
    ctx.fill();
  } else if (isLakeBattle) {
    // 星光湖畔漣漪與木棧橋剪影
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(w * (0.2 + i * 0.2), h * (0.64 + (i % 2) * 0.1), 28, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isSpaBattle) {
    // 溫泉鄉火山丘與冒熱氣泉池背景
    ctx.fillStyle = nightNow ? '#753E2A' : '#B86E43';
    ctx.beginPath();
    ctx.ellipse(w * 0.25, h * 0.56, w * 0.45, 36, 0, Math.PI, 0);
    ctx.ellipse(w * 0.78, h * 0.56, w * 0.4, 28, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(110, 220, 245, 0.48)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.62, w * 0.36, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isForestBattle) {
    // 迷霧橡果森林樹冠山丘與柔和光束
    ctx.fillStyle = nightNow ? '#365C41' : '#589650';
    ctx.beginPath();
    ctx.ellipse(w * 0.22, h * 0.56, w * 0.44, 42, 0, Math.PI, 0);
    ctx.ellipse(w * 0.80, h * 0.56, w * 0.42, 36, 0, Math.PI, 0);
    ctx.fill();
    if (!nightNow) {
      ctx.fillStyle = 'rgba(255, 249, 196, 0.28)';
      ctx.beginPath();
      ctx.moveTo(w * 0.18, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(w * 0.54, h * 0.65); ctx.lineTo(w * 0.30, h * 0.65);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = nightNow ? '#507D58' : '#99CE89';
    ctx.beginPath();
    ctx.ellipse(w * 0.25, h * 0.56, w * 0.45, 36, 0, Math.PI, 0);
    ctx.ellipse(w * 0.78, h * 0.56, w * 0.4, 28, 0, Math.PI, 0);
    ctx.fill();
  }

  if (nightNow && !isCavernBattle && !isChampionBattle) {
    ctx.fillStyle = '#FFF6C9';
    ctx.beginPath(); ctx.arc(w * 0.82, h * 0.16, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isSpaBattle ? '#3B2245' : isSnowBattle ? '#11223F' : '#24295A';
    ctx.beginPath(); ctx.arc(w * 0.84, h * 0.145, 11, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 10; i++) {
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.5 + i));
      ctx.fillStyle = `rgba(255, 250, 205, ${tw})`;
      ctx.beginPath();
      ctx.arc(w * (0.12 + (i * 0.08) % 0.62), h * (0.08 + ((i * 7) % 19) * 0.018), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (!nightNow && !isCavernBattle && !isChampionBattle) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(w * 0.22, h * 0.16, 18, 0, Math.PI * 2);
    ctx.arc(w * 0.27, h * 0.14, 22, 0, Math.PI * 2);
    ctx.arc(w * 0.33, h * 0.16, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  const enemyX = w * 0.72;
  const enemyY = h * 0.47;
  const playerX = w * 0.28;
  const playerY = h * 0.78;

  ctx.fillStyle = (nightNow || isCavernBattle || isChampionBattle) ? 'rgba(18, 25, 45, 0.34)' : 'rgba(65, 110, 58, 0.24)';
  ctx.beginPath();
  ctx.ellipse(enemyX, enemyY + 28, 56, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(playerX, playerY + 32, 66, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  if (battle.enemyFlash > 0) battle.enemyFlash = Math.max(0, battle.enemyFlash - animDt * 4);
  if (battle.playerFlash > 0) battle.playerFlash = Math.max(0, battle.playerFlash - animDt * 4);

  if (battle.enemy && battle.enemy.hp > 0) {
    if (battle.enemyFlash === 0 || Math.floor(battle.enemyFlash * 16) % 2 === 0) {
      drawPiggy(
        ctx, battle.enemy.speciesId,
        enemyX + battle.enemyOffset.x, enemyY + battle.enemyOffset.y, 1.32,
        getPigRenderOpts(battle.enemy, {
          time, facing: -1, status: battle.enemy.status, shieldTurns: battle.enemy.shieldTurns, phase: 0.3, nightMode: nightNow
        })
      );
    }
  }

  const lead = getLeadPiggy();
  if (lead && lead.hp > 0) {
    if (battle.playerFlash === 0 || Math.floor(battle.playerFlash * 16) % 2 === 0) {
      drawPiggy(
        ctx, lead.speciesId,
        playerX + battle.playerOffset.x, playerY + battle.playerOffset.y, 1.48,
        getPigRenderOpts(lead, {
          time, facing: 1, status: lead.status, shieldTurns: lead.shieldTurns, phase: 1.8, nightMode: nightNow
        })
      );
    }
  }

  if (battle.truffleAnim) {
    battle.truffleAnim.t += animDt;
    const t = battle.truffleAnim.t;
    let tx = enemyX, ty = enemyY, rot = 0;
    if (t < 0.45) {
      const p = t / 0.45;
      tx = playerX + (enemyX - playerX) * p;
      ty = playerY + (enemyY - playerY) * p - Math.sin(p * Math.PI) * 90;
      rot = p * 8;
    } else {
      rot = Math.sin((t - 0.45) * 18) * 0.35;
    }
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.fillStyle = '#7F5539';
    ctx.strokeStyle = '#3B2E2A';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE5B4';
    ctx.beginPath(); ctx.arc(-3, -3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  for (let i = battle.particles.length - 1; i >= 0; i--) {
    const pt = battle.particles[i];
    pt.life -= animDt;
    if (pt.life <= 0) { battle.particles.splice(i, 1); continue; }
    pt.xRatio += (pt.vx * animDt) / w;
    pt.yRatio += (pt.vy * animDt) / h;
    const alpha = pt.life < 0.3 ? pt.life / 0.3 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(w * pt.xRatio, h * pt.yRatio);
    if (pt.kind === 'heart') {
      const s = pt.size * 0.08;
      ctx.scale(s, s);
      ctx.fillStyle = '#FF75A0';
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-10, -4, -12, -14, -4, -14);
      ctx.bezierCurveTo(-1, -14, 0, -10, 0, -8);
      ctx.bezierCurveTo(0, -10, 1, -14, 4, -14);
      ctx.bezierCurveTo(12, -14, 10, -4, 0, 4);
      ctx.fill(); ctx.stroke();
    } else if (pt.kind === 'star') {
      const r = pt.size * 0.7;
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.4); ctx.lineTo(r * 0.45, -r * 0.45);
      ctx.lineTo(r * 1.4, 0); ctx.lineTo(r * 0.45, r * 0.45);
      ctx.lineTo(0, r * 1.4); ctx.lineTo(-r * 0.45, r * 0.45);
      ctx.lineTo(-r * 1.4, 0); ctx.lineTo(-r * 0.45, -r * 0.45);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#FFD166';
      ctx.beginPath(); ctx.arc(0, 0, pt.size * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  for (let i = battle.fxQueue.length - 1; i >= 0; i--) {
    const fx = battle.fxQueue[i];
    fx.life -= animDt;
    if (fx.life <= 0) { battle.fxQueue.splice(i, 1); continue; }
    const progress = 1 - fx.life / fx.maxLife;
    const alpha = fx.life < 0.28 ? fx.life / 0.28 : 1;
    let popScale = 1;
    if (progress < 0.14) popScale = 0.4 + (progress / 0.14) * 1.05;
    else if (progress < 0.28) popScale = 1.45 - ((progress - 0.14) / 0.14) * 0.45;
    const fontSize = fx.kind === 'combo' ? 25 : fx.kind === 'crit' ? 23 : 16;
    const px = w * fx.xRatio;
    const py = h * fx.yRatio - Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.5) * 30;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.scale(popScale, popScale);
    ctx.font = `900 ${fontSize}px "PingFang TC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = fx.kind === 'combo' || fx.kind === 'crit' ? '#3B2E2A' : '#FFFDF8';
    ctx.lineWidth = fx.kind === 'combo' ? 6 : 5;
    ctx.strokeText(fx.text, 0, 0);
    ctx.fillStyle = fx.color;
    ctx.fillText(fx.text, 0, 0);
    ctx.restore();
  }

  if (battle.fullscreenVfx) {
    const vfx = battle.fullscreenVfx;
    vfx.timer -= animDt;
    if (vfx.timer <= 0) {
      battle.fullscreenVfx = null;
    } else {
      const pRatio = 1 - vfx.timer / vfx.maxTimer;
      const fade = vfx.timer < 0.35 ? vfx.timer / 0.35 : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      if (vfx.kind === 'meteors') {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, 'rgba(32, 16, 68, 0.42)');
        bgGrad.addColorStop(1, 'rgba(255, 180, 225, 0.14)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);
        vfx.particles.forEach(m => {
          m.x += m.vx * animDt;
          m.y += m.vy * animDt;
          const mx = m.x * w;
          const my = m.y * h;
          ctx.strokeStyle = m.color;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx - m.vx * m.len, my - m.vy * m.len);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (vfx.kind === 'rainbowHearts') {
        const ringCols = ['rgba(255,140,180,0.65)', 'rgba(255,215,110,0.65)', 'rgba(130,235,215,0.65)', 'rgba(180,150,255,0.65)'];
        ringCols.forEach((c, idx) => {
          ctx.strokeStyle = c;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.52, (pRatio * 220) + idx * 18, 0, Math.PI * 2);
          ctx.stroke();
        });
        vfx.particles.forEach(pt => {
          pt.y += pt.vy * animDt;
          const px = pt.x * w + Math.sin(time * 4 + pt.phase) * 8;
          const py = pt.y * h;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(pt.size * 0.08, pt.size * 0.08);
          ctx.fillStyle = '#FF75A0';
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.bezierCurveTo(-10, -4, -12, -14, -4, -14);
          ctx.bezierCurveTo(-1, -14, 0, -10, 0, -8);
          ctx.bezierCurveTo(0, -10, 1, -14, 4, -14);
          ctx.bezierCurveTo(12, -14, 10, -4, 0, 4);
          ctx.fill();
          ctx.restore();
        });
      } else if (vfx.kind === 'sakuraStorm') {
        ctx.fillStyle = 'rgba(255, 190, 220, 0.25)';
        ctx.fillRect(0, 0, w, h);
        vfx.particles.forEach(s => {
          s.x += s.vx * animDt;
          s.y += s.vy * animDt;
          s.rot += animDt * 4;
          if (s.x < -0.05) s.x = 1.05;
          if (s.y > 1.05) s.y = -0.05;
          ctx.save();
          ctx.translate(s.x * w, s.y * h);
          ctx.rotate(s.rot);
          ctx.fillStyle = '#FF9ECA';
          ctx.beginPath();
          ctx.ellipse(0, 0, s.size * 1.4, s.size * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
      ctx.restore();
    }
  }

  ctx.restore();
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
  const extra = [];
  if (state.bag.wildTruffles > 0) extra.push(`🌰×${state.bag.wildTruffles}`);
  if (state.bag.sweetBerries > 0) extra.push(`🫐×${state.bag.sweetBerries}`);
  if (state.bag.miracleFruits > 0) extra.push(`🌟×${state.bag.miracleFruits}`);
  if (totalStones > 0) extra.push(`💎×${totalStones}`);
  if (state.digAttempts > 0) extra.push(`⛏️×${state.digAttempts}`);
  document.getElementById('explore-bag-summary').textContent =
    `🍙×${state.bag.truffles} 🍯×${state.bag.apples}` + (extra.length ? ' ' + extra.join(' ') : '');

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
   9.1 全螢幕「豬豬牧場（編成 ＋ 5×5 挖寶探險）」介面
   ------------------------------------------------------------------------- */
const ranchCanvas = document.getElementById('ranch-canvas');
const ranchCtx = ranchCanvas.getContext('2d');
let ranchActors = [];
let ranchHearts = [];
const ranchExpandedUids = new Set();
let activeRanchTab = 'team';

function syncRanchActors() {
  const prevMap = new Map(ranchActors.map(a => [a.uid, a]));
  const displayPigs = state.ranchPigs.length > 0 ? state.ranchPigs : state.party;
  ranchActors = displayPigs.map((pig, i) => {
    const old = prevMap.get(pig.uid);
    if (old) {
      old.pig = pig;
      return old;
    }
    const rx = 0.16 + ((i * 0.23) % 0.68);
    const ry = 0.56 + ((i * 0.17) % 0.28);
    return {
      uid: pig.uid,
      pig,
      xRatio: rx,
      yRatio: ry,
      targetXRatio: rx,
      targetYRatio: ry,
      targetFurnId: null,
      activeFurnId: null,
      furnHeartTimer: 0,
      facing: i % 2 === 0 ? 1 : -1,
      waitTimer: 0.8 + i * 0.6,
      jumpTimer: 0
    };
  });
}

function updateRanchDigBadge() {
  const badge = document.getElementById('ranch-dig-badge');
  if (badge) {
    badge.textContent = state.digAttempts > 0 ? `(${state.digAttempts}次)` : '';
  }
}

function switchRanchTab(tabName) {
  const validTabs = ['team', 'decor', 'expedition', 'salon', 'dig'];
  activeRanchTab = validTabs.includes(tabName) ? tabName : 'team';

  const tabMap = {
    team:       { btn: document.getElementById('ranch-tab-btn-team'),       pane: document.getElementById('ranch-tab-team') },
    decor:      { btn: document.getElementById('ranch-tab-btn-decor'),      pane: document.getElementById('ranch-tab-decor') },
    expedition: { btn: document.getElementById('ranch-tab-btn-expedition'), pane: document.getElementById('ranch-tab-expedition') },
    salon:      { btn: document.getElementById('ranch-tab-btn-salon'),      pane: document.getElementById('ranch-tab-salon') },
    dig:        { btn: document.getElementById('ranch-tab-btn-dig'),        pane: document.getElementById('ranch-tab-dig') }
  };

  Object.entries(tabMap).forEach(([k, obj]) => {
    const active = activeRanchTab === k;
    if (obj.btn) {
      obj.btn.classList.toggle('active', active);
      obj.btn.setAttribute('aria-selected', active ? 'true' : 'false');
    }
    if (obj.pane) {
      obj.pane.classList.toggle('hidden', !active);
    }
  });

  const stageWrap = document.getElementById('ranch-stage-wrap');
  const hideStage = activeRanchTab === 'dig' || activeRanchTab === 'salon';
  if (stageWrap) stageWrap.classList.toggle('hidden', hideStage);

  if (activeRanchTab === 'dig') {
    if (!state.digBoard && state.digAttempts > 0) {
      startNewDigBoard(true);
    } else {
      renderRanchDigTab();
    }
  } else if (activeRanchTab === 'decor') {
    renderRanchDecorTab();
    resizeCanvases();
  } else if (activeRanchTab === 'expedition') {
    if (typeof renderRanchExpeditionTab === 'function') renderRanchExpeditionTab();
    resizeCanvases();
  } else if (activeRanchTab === 'salon') {
    if (typeof renderDiySalonTab === 'function') renderDiySalonTab();
  } else {
    renderRanchLists();
    resizeCanvases();
  }
}

document.getElementById('ranch-tab-btn-team').addEventListener('click', () => {
  SoundFX.tap();
  switchRanchTab('team');
});
const ranchDecorTabBtn = document.getElementById('ranch-tab-btn-decor');
if (ranchDecorTabBtn) {
  ranchDecorTabBtn.addEventListener('click', () => {
    SoundFX.tap();
    switchRanchTab('decor');
  });
}
const ranchExpTabBtn = document.getElementById('ranch-tab-btn-expedition');
if (ranchExpTabBtn) {
  ranchExpTabBtn.addEventListener('click', () => {
    SoundFX.tap();
    switchRanchTab('expedition');
  });
}
const ranchSalonTabBtn = document.getElementById('ranch-tab-btn-salon');
if (ranchSalonTabBtn) {
  ranchSalonTabBtn.addEventListener('click', () => {
    SoundFX.tap();
    switchRanchTab('salon');
  });
}
document.getElementById('ranch-tab-btn-dig').addEventListener('click', () => {
  SoundFX.tap();
  switchRanchTab('dig');
});

function renderRanchDecorTab() {
  const walletEl = document.getElementById('ranch-decor-wallet');
  const listEl = document.getElementById('ranch-decor-list');
  if (!walletEl || !listEl) return;

  const goldCount = state.bag.heldItems?.gold_truffle || 0;
  walletEl.innerHTML = `
    <span>🌰 野生松露 ×${state.bag.wildTruffles}</span>
    <span>🍄 黃金松露 ×${goldCount}</span>
    <span>🛋️ 已擺放 ${(state.ranchFurniturePlaced || []).length}/${RANCH_FURNITURE_ORDER.length}</span>
  `;

  listEl.innerHTML = '';
  RANCH_FURNITURE_ORDER.forEach(fid => {
    const f = RANCH_FURNITURE_DB[fid];
    if (!f) return;
    const owned = (state.ranchFurnitureOwned || []).includes(fid);
    const placed = (state.ranchFurniturePlaced || []).includes(fid);
    const needWild = f.cost.wildTruffles || 0;
    const needGold = f.cost.goldTruffle || 0;
    const specialOnly = Boolean(f.trophyOnly || f.questOnly);
    const canAfford = !specialOnly && state.bag.wildTruffles >= needWild && goldCount >= needGold;

    const costTags = [];
    if (needWild > 0) costTags.push(`🌰×${needWild}`);
    if (needGold > 0) costTags.push(`🍄黃金松露×${needGold}`);

    const card = document.createElement('div');
    card.className = 'ranch-furniture-card' + (placed ? ' placed' : '');
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <div style="font-size:14.5px;font-weight:900;">${f.icon} ${f.name}</div>
        <span style="font-size:11.5px;font-weight:800;color:${owned ? '#2D7A47' : 'var(--ink-muted)'};">
          ${placed ? '✨ 牧場擺放中' : owned ? '📦 已解鎖收起' : f.trophyOnly ? '🏆 森林賽跑第 1 名獲得' : f.questOnly ? `📖 ${f.questHint}` : `售價：${costTags.join(' ＋ ')}`}
        </span>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--ink-muted);line-height:1.45;">${f.desc}</div>
      <div style="display:flex;justify-content:flex-end;">
        <button type="button" class="mini-action-btn ${placed ? '' : owned ? 'lead' : 'heal'}" ${!owned && !canAfford ? 'disabled' : ''}>
          ${placed ? '收起家具' : owned ? '✨ 擺放到草地' : f.trophyOnly ? '🏁 森林賽跑第1名解鎖' : f.questOnly ? `💬 ${f.questHint}` : canAfford ? `購買並擺放 (${costTags.join(' ')})` : '松露材料不足'}
        </button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (!owned) {
        if (!canAfford || specialOnly) return;
        state.bag.wildTruffles -= needWild;
        if (needGold > 0) state.bag.heldItems.gold_truffle -= needGold;
        state.ranchFurnitureOwned.push(fid);
        state.ranchFurniturePlaced.push(fid);
        SoundFX.catchWin();
        triggerHaptic([25, 30, 45]);
        if (typeof checkAchievements === 'function') checkAchievements();
        showToast(`🛋️ 購買並擺放了【${f.icon} ${f.name}】！快看上面的牧場夥伴們！`);
      } else if (placed) {
        state.ranchFurniturePlaced = state.ranchFurniturePlaced.filter(id => id !== fid);
        ranchActors.forEach(a => {
          if (a.activeFurnId === fid) a.activeFurnId = null;
          if (a.targetFurnId === fid) a.targetFurnId = null;
        });
        SoundFX.tap();
        showToast(`📦 已將【${f.name}】暫時收起。`);
      } else {
        state.ranchFurniturePlaced.push(fid);
        SoundFX.heal();
        showToast(`✨ 已在牧場草地擺上【${f.icon} ${f.name}】！`);
      }
      updateExploreHud();
      saveGameState(true);
      renderRanchDecorTab();
    });
    listEl.appendChild(card);
  });
}

function drawRanchFurniture(ctx, w, h, time, nightNow) {
  const placed = state.ranchFurniturePlaced || [];
  placed.forEach(fid => {
    const f = RANCH_FURNITURE_DB[fid];
    if (!f) return;
    const fx = f.xRatio * w;
    const fy = f.yRatio * h;

    ctx.save();
    if (fid === 'pond') {
      ctx.fillStyle = '#8B897E';
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 4, 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const waterGrad = ctx.createRadialGradient(fx - 6, fy, 4, fx, fy + 3, 30);
      waterGrad.addColorStop(0, nightNow ? '#5BC0E8' : '#96E8FF');
      waterGrad.addColorStop(1, nightNow ? '#2B6E90' : '#4BA8D4');
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 3, 28, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.4;
      const rPulse = 10 + ((time * 12) % 14);
      ctx.beginPath();
      ctx.ellipse(fx, fy + 3, rPulse, rPulse * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fid === 'trampoline') {
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      [-20, 0, 20].forEach(lx => {
        ctx.beginPath();
        ctx.moveTo(fx + lx, fy + 4);
        ctx.lineTo(fx + lx, fy + 14);
        ctx.stroke();
      });
      ctx.fillStyle = '#FF7B54';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 2, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFE484';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 1, 21, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (fid === 'campfire') {
      const glow = ctx.createRadialGradient(fx, fy - 4, 4, fx, fy - 4, 38);
      glow.addColorStop(0, 'rgba(255, 180, 75, 0.45)');
      glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy - 4, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#8C5E3C';
      ctx.beginPath(); ctx.roundRect(fx - 14, fy + 1, 28, 6, 3); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ctx.fillStyle = '#9A948A';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(ang) * 15, fy + 4 + Math.sin(ang) * 5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const flicker = Math.sin(time * 12) * 2.5;
      ctx.fillStyle = '#FF6F3C';
      ctx.beginPath();
      ctx.moveTo(fx - 9, fy + 2);
      ctx.quadraticCurveTo(fx - 10, fy - 14, fx + flicker * 0.4, fy - 20 - flicker * 0.5);
      ctx.quadraticCurveTo(fx + 10, fy - 14, fx + 9, fy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFD95A';
      ctx.beginPath();
      ctx.moveTo(fx - 5, fy + 2);
      ctx.quadraticCurveTo(fx - 4, fy - 9, fx + flicker * 0.25, fy - 13);
      ctx.quadraticCurveTo(fx + 4, fy - 9, fx + 5, fy + 2);
      ctx.closePath();
      ctx.fill();
    } else if (fid === 'truffle_pillow') {
      ctx.fillStyle = 'rgba(59, 46, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 11, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#B87A4E';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 2, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF3DF';
      ctx.beginPath();
      ctx.ellipse(fx - 5, fy - 1, 7, 4, -0.2, 0, Math.PI * 2);
      ctx.ellipse(fx + 8, fy + 3, 5, 3, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (fid === 'golden_trophy') {
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#8C5E3C';
      ctx.beginPath(); ctx.roundRect(fx - 13, fy + 2, 26, 10, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy - 16);
      ctx.lineTo(fx + 10, fy - 16);
      ctx.quadraticCurveTo(fx + 9, fy - 3, fx + 3, fy - 1);
      ctx.lineTo(fx + 4, fy + 2);
      ctx.lineTo(fx - 4, fy + 2);
      ctx.lineTo(fx - 3, fy - 1);
      ctx.quadraticCurveTo(fx - 9, fy - 3, fx - 10, fy - 16);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      const spk = 0.4 + 0.6 * Math.abs(Math.sin(time * 5));
      ctx.fillStyle = `rgba(255, 250, 190, ${spk})`;
      ctx.beginPath(); ctx.arc(fx + 5, fy - 12, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (fid === 'grandma_teapot') {
      // 梅婆贈送：暖心花茶木桌＋冒熱氣紅茶壺
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.9;
      ctx.fillStyle = '#9C6B3B';
      ctx.fillRect(fx - 3, fy + 2, 6, 12);
      ctx.fillStyle = '#E8C59B';
      ctx.beginPath(); ctx.ellipse(fx, fy + 1, 20, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF7EB';
      ctx.beginPath(); ctx.ellipse(fx, fy, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E57A6B';
      ctx.beginPath(); ctx.arc(fx - 2, fy - 5, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const steam = (time * 0.8) % 1;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 - steam * 0.7})`;
      ctx.beginPath(); ctx.moveTo(fx - 2, fy - 12 - steam * 8); ctx.lineTo(fx, fy - 18 - steam * 8); ctx.stroke();
    } else if (fid === 'painter_easel') {
      // 小彩贈送：木頭畫架與極光溫泉寫生畫布
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx - 12, fy + 14); ctx.lineTo(fx, fy - 18); ctx.lineTo(fx + 12, fy + 14);
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath(); ctx.roundRect(fx - 11, fy - 14, 22, 18, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#72EFDD';
      ctx.fillRect(fx - 8, fy - 11, 16, 6);
      ctx.fillStyle = '#FF9EBB';
      ctx.beginPath(); ctx.arc(fx - 2, fy - 2, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (fid === 'aurora_lantern') {
      // 蒼風贈送：極光許願提燈
      const glow = ctx.createRadialGradient(fx, fy - 6, 2, fx, fy - 6, 30);
      glow.addColorStop(0, 'rgba(114, 239, 221, 0.55)');
      glow.addColorStop(0.6, 'rgba(140, 175, 255, 0.25)');
      glow.addColorStop(1, 'rgba(114, 239, 221, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(fx, fy - 6, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2B4C5E';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#80FFDB';
      ctx.beginPath(); ctx.roundRect(fx - 7, fy - 14, 14, 18, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3A748F';
      ctx.beginPath(); ctx.moveTo(fx - 10, fy - 14); ctx.lineTo(fx, fy - 21); ctx.lineTo(fx + 10, fy - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  });
}

function openRanchModal() {
  player.path = [];
  player.targetPin = null;
  document.getElementById('party-modal').classList.add('hidden');
  SoundFX.oink();
  syncRanchActors();
  updateRanchDigBadge();
  if (typeof updateRanchExpBadge === 'function') updateRanchExpBadge();
  switchRanchTab('team');
  document.getElementById('ranch-modal').classList.remove('hidden');
  resizeCanvases();
}

function closeRanchModal() {
  SoundFX.tap();
  player.ranchPromptCooldown = 3.2;
  document.getElementById('ranch-modal').classList.add('hidden');
  updateExploreHud();
  saveGameState(true);
}

ranchCanvas.addEventListener('pointerdown', (e) => {
  const rect = ranchCanvas.getBoundingClientRect();
  const lx = e.clientX - rect.left;
  const ly = e.clientY - rect.top;
  const w = rect.width || 360;
  const h = rect.height || 220;

  let hitActor = null;
  let bestDist = 36;
  ranchActors.forEach(a => {
    const d = Math.hypot(lx - a.xRatio * w, ly - a.yRatio * h);
    if (d < bestDist) {
      bestDist = d;
      hitActor = a;
    }
  });

  if (hitActor) {
    hitActor.jumpTimer = 0.52;
    SoundFX.oink();
    triggerHaptic(20);
    for (let i = 0; i < 3; i++) {
      ranchHearts.push({
        x: hitActor.xRatio * w + (Math.random() - 0.5) * 22,
        y: hitActor.yRatio * h - 18,
        vy: -24 - Math.random() * 14,
        life: 0.9
      });
    }
    document.getElementById('ranch-stage-badge').textContent =
      `🩷 ${hitActor.pig.isShiny ? '✨' : ''}${hitActor.pig.name} 開心地哼哼叫！`;
    return;
  }

  if ((state.ranchFurniturePlaced || []).includes('truffle_pillow') && RANCH_FURNITURE_DB?.truffle_pillow) {
    const pillow = RANCH_FURNITURE_DB.truffle_pillow;
    if (Math.hypot(lx - pillow.xRatio * w, ly - pillow.yRatio * h) < 34 && typeof openDreamMazeModal === 'function') {
      SoundFX.tap();
      openDreamMazeModal();
    }
  }
});

function updateAndDrawRanch(dt, time) {
  const rect = ranchCanvas.getBoundingClientRect();
  const w = rect.width || 360;
  const h = rect.height || 220;
  const nightNow = isNightMode();
  const ctx = ranchCtx;

  ctx.clearRect(0, 0, w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.42);
  if (nightNow) {
    sky.addColorStop(0, '#1D224E');
    sky.addColorStop(1, '#3B4278');
  } else {
    sky.addColorStop(0, '#CBEBF7');
    sky.addColorStop(1, '#EFF8E5');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.44);

  ctx.fillStyle = nightNow ? '#4F7A54' : '#9ED682';
  ctx.fillRect(0, h * 0.40, w, h * 0.60);

  if (nightNow) {
    ctx.fillStyle = '#FFF5C4';
    ctx.beginPath(); ctx.arc(w * 0.85, h * 0.16, 11, 0, Math.PI * 2); ctx.fill();
  }

  ctx.save();
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#FFF3DF';
  ctx.beginPath(); ctx.roundRect(w * 0.12, h * 0.22, 62, 42, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E56343';
  ctx.beginPath(); ctx.moveTo(w * 0.10, h * 0.24); ctx.lineTo(w * 0.12 + 31, h * 0.06); ctx.lineTo(w * 0.14 + 62, h * 0.24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8B5A2B';
  ctx.beginPath(); ctx.roundRect(w * 0.12 + 22, h * 0.22 + 18, 18, 24, 4); ctx.fill(); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#5C3D28';
  ctx.lineWidth = 1.8;
  ctx.fillStyle = '#C68B59';
  ctx.fillRect(10, h * 0.42, w - 20, 6);
  ctx.strokeRect(10, h * 0.42, w - 20, 6);
  for (let px = 16; px < w - 16; px += 34) {
    ctx.fillStyle = '#A47148';
    ctx.fillRect(px, h * 0.38, 8, 18);
    ctx.strokeRect(px, h * 0.38, 8, 18);
  }
  ctx.restore();

  drawRanchFurniture(ctx, w, h, time, nightNow);

  // v4.0 遠征中於牧場天空繪製漂浮熱氣球
  if (state.expedition) {
    const expDone = Date.now() >= state.expedition.endTime;
    const bx = w * 0.72 + Math.sin(time * 0.9) * 16;
    const by = h * 0.19 + Math.cos(time * 1.4) * 5;
    ctx.save();
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx - 7, by + 11); ctx.lineTo(bx - 4, by + 20);
    ctx.moveTo(bx + 7, by + 11); ctx.lineTo(bx + 4, by + 20);
    ctx.stroke();
    ctx.fillStyle = '#A47148';
    ctx.beginPath(); ctx.roundRect(bx - 6, by + 19, 12, 8, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = expDone ? '#FFD166' : '#FF7B54';
    ctx.beginPath(); ctx.ellipse(bx, by, 14, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath(); ctx.ellipse(bx, by, 5.5, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 10.5px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    const bTag = expDone ? '🎁 可領取！' : '🎈 遠征中';
    const btw = ctx.measureText(bTag).width + 10;
    ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
    ctx.beginPath(); ctx.roundRect(bx - btw / 2, by - 31, btw, 15, 5); ctx.fill();
    ctx.fillStyle = expDone ? '#B85000' : '#2C5E8A';
    ctx.fillText(bTag, bx, by - 20);
    ctx.restore();
  }

  if (ranchActors.length === 0) {
    ctx.fillStyle = nightNow ? 'rgba(255,253,248,0.85)' : 'rgba(59,46,42,0.58)';
    ctx.font = '700 13px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('牧場裡目前空空的，去野外收服更多夥伴吧！', w * 0.5, h * 0.72);
  }

  const placedFurn = state.ranchFurniturePlaced || [];
  ranchActors.forEach((a, idx) => {
    if (a.jumpTimer > 0) a.jumpTimer = Math.max(0, a.jumpTimer - dt);
    const dx = a.targetXRatio - a.xRatio;
    const dy = a.targetYRatio - a.yRatio;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01) {
      a.activeFurnId = null;
      const spd = 0.09;
      a.xRatio += (dx / dist) * spd * dt;
      a.yRatio += (dy / dist) * spd * dt;
      if (Math.abs(dx) > 0.002) a.facing = dx > 0 ? 1 : -1;
    } else {
      a.activeFurnId = a.targetFurnId || null;
      a.waitTimer -= dt;
      if (a.activeFurnId === 'truffle_pillow') {
        a.furnHeartTimer = (a.furnHeartTimer || 0) - dt;
        if (a.furnHeartTimer <= 0) {
          a.furnHeartTimer = 1.25;
          ranchHearts.push({
            x: a.xRatio * w + (Math.random() - 0.5) * 18,
            y: a.yRatio * h - 18,
            vy: -20,
            life: 0.95
          });
        }
      }
      if (a.waitTimer <= 0) {
        a.activeFurnId = null;
        if (placedFurn.length > 0 && Math.random() < 0.65) {
          const pickId = placedFurn[Math.floor(Math.random() * placedFurn.length)];
          const f = RANCH_FURNITURE_DB[pickId];
          if (f) {
            a.targetFurnId = pickId;
            a.targetXRatio = pickId === 'campfire' ? f.xRatio + (idx % 2 === 0 ? -0.07 : 0.07) : f.xRatio;
            a.targetYRatio = pickId === 'campfire' ? f.yRatio + 0.06 : f.yRatio - 0.01;
            a.waitTimer = 2.8 + Math.random() * 2.2;
          }
        } else {
          a.targetFurnId = null;
          a.targetXRatio = 0.14 + Math.random() * 0.72;
          a.targetYRatio = 0.55 + Math.random() * 0.32;
          a.waitTimer = 1.6 + Math.random() * 2.2;
        }
      }
    }

    let extraY = a.jumpTimer > 0 ? Math.sin((a.jumpTimer / 0.52) * Math.PI) * 18 : 0;
    let happyPet = false;
    if (a.activeFurnId === 'trampoline') {
      extraY += Math.abs(Math.sin(time * 5.2 + idx * 0.9)) * 26;
      happyPet = true;
    } else if (a.activeFurnId === 'pond') {
      extraY += Math.sin(time * 4.5 + idx) * 2.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      const spl = 14 + ((time * 18 + idx * 5) % 10);
      ctx.beginPath();
      ctx.ellipse(a.xRatio * w, a.yRatio * h + 10, spl, spl * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (a.activeFurnId === 'truffle_pillow') {
      happyPet = true;
    }

    drawPiggy(ctx, a.pig.speciesId, a.xRatio * w, a.yRatio * h - extraY, 0.76, getPigRenderOpts(a.pig, {
      time, facing: a.facing, phase: idx * 1.1, nightMode: nightNow, happyPet
    }));
  });

  for (let i = ranchHearts.length - 1; i >= 0; i--) {
    const ht = ranchHearts[i];
    ht.life -= dt;
    ht.y += ht.vy * dt;
    if (ht.life <= 0) { ranchHearts.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ht.life));
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🩷', ht.x, ht.y);
    ctx.restore();
  }
}

function buildRanchPigCard(pig, inParty, idx) {
  const isLead = inParty && idx === state.activeIndex;
  const trait = TRAITS_DB[pig.trait] || TRAITS_DB.jolly;
  const spTrait = getSpeciesTrait(pig);
  const acc = pig.accessory ? ACCESSORIES_DB[pig.accessory] : null;
  const held = pig.heldItem ? HELD_ITEMS_DB[pig.heldItem] : null;
  const sp = SPECIES_DB[pig.speciesId];
  const totalStones = EVO_STONE_ORDER.reduce((s, k) => s + (state.bag.evoStones?.[k] || 0), 0);

  const card = document.createElement('div');
  card.className = 'ranch-card' + (isLead ? ' active' : '');

  const skillChips = (pig.skills || []).map(sid => {
    const sk = SKILLS_DB[sid];
    if (!sk) return '';
    return `<div class="ranch-skill-chip"><strong>${sk.name}</strong><br><span style="color:var(--ink-muted);">${sk.desc}</span></div>`;
  }).join('');

  const expanded = ranchExpandedUids.has(pig.uid);
  const onExp = !inParty && typeof isPigOnExpedition === 'function' && isPigOnExpedition(pig.uid);
  card.innerHTML = `
    <div class="ranch-card-top">
      <canvas width="48" height="48" style="width:48px;height:48px;flex-shrink:0;"></canvas>
      <div class="party-info">
        <div class="party-name-line" style="flex-wrap:wrap;">
          <span>${pig.name}</span>
          ${pig.isShiny ? '<span class="shiny-pill">✨ 閃光</span>' : ''}
          ${onExp ? '<span class="accessory-pill" style="background:#E6F4FF;color:#14568A;border-color:#74B6E8;">🎈 遠征中</span>' : ''}
          ${pig.isGiant ? '<span class="trait-pill">🧪 巨大化</span>' : ''}
          ${pig.diyAccessoryDataUrl ? '<span class="accessory-pill">🎨 手繪飾品</span>' : ''}
          ${formatElementBadgesHtml(pig)}
          <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
          <span class="trait-pill">${trait.icon} ${trait.name}</span>
          ${acc ? `<span class="accessory-pill">${acc.icon} ${acc.name}</span>` : ''}
          ${held ? `<span class="held-item-pill">${held.icon} ${held.name}</span>` : ''}
          <span class="tabular-nums" style="font-size:12px;color:var(--ink-muted);">Lv.${pig.level}</span>
          <span class="affection-hearts-inline" title="親密度 ${pig.affection || 0}/5">${renderAffectionHearts(pig.affection || 0)}</span>
        </div>
        <div class="tabular-nums" style="font-size:11px;color:var(--ink-muted);font-weight:700;">
          HP ${pig.hp}/${pig.maxHp} · 攻${pig.atk} 防${pig.def} 速${pig.spd} · EXP ${pig.xp}/${pig.xpNext}${isLead ? ' · 領隊' : ''}
        </div>
      </div>
    </div>
    <div class="ranch-card-actions"></div>
    <div class="ranch-detail-panel ${expanded ? '' : 'hidden'}">
      <div style="font-weight:800;color:var(--ink-main);">種族特性：${spTrait.icon} ${spTrait.raceName}【${spTrait.traitName}】（${spTrait.desc}）</div>
      <div style="font-weight:800;color:var(--ink-main);margin-top:2px;">性格加成：${trait.icon} ${trait.name}（${trait.desc}）</div>
      <div style="font-weight:800;color:var(--ink-main);margin-top:2px;">攜帶道具：${held ? `${held.icon} ${held.name}（${held.desc}）` : '尚未裝備'}</div>
      <div class="ranch-skills-grid">${skillChips}</div>
    </div>
  `;

  renderPiggyPortrait(card.querySelector('canvas'), pig.speciesId, 48, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
  const actions = card.querySelector('.ranch-card-actions');

  if (inParty) {
    if (!isLead && pig.hp > 0) {
      const leadBtn = document.createElement('button');
      leadBtn.type = 'button';
      leadBtn.className = 'mini-action-btn lead';
      leadBtn.textContent = '設為領隊';
      leadBtn.addEventListener('click', () => {
        state.activeIndex = idx;
        SoundFX.oink();
        renderRanchLists();
        updateExploreHud();
        saveGameState(true);
      });
      actions.appendChild(leadBtn);
    }
    const depositBtn = document.createElement('button');
    depositBtn.type = 'button';
    depositBtn.className = 'mini-action-btn';
    depositBtn.textContent = '放入牧場';
    depositBtn.disabled = state.party.length <= 1;
    depositBtn.addEventListener('click', () => {
      if (state.party.length <= 1) return;
      const [removed] = state.party.splice(idx, 1);
      if (state.activeIndex >= state.party.length) state.activeIndex = 0;
      else if (idx < state.activeIndex) state.activeIndex -= 1;
      state.ranchPigs.push(removed);
      SoundFX.tap();
      syncRanchActors();
      renderRanchLists();
      updateExploreHud();
      saveGameState(true);
      showToast(`🏡 已將【${removed.name}】放入牧場草地休息！`);
    });
    actions.appendChild(depositBtn);
  } else {
    const joinBtn = document.createElement('button');
    joinBtn.type = 'button';
    joinBtn.className = 'mini-action-btn lead';
    joinBtn.textContent = onExp ? '🎈 遠征中' : '加入隊伍';
    joinBtn.disabled = onExp || state.party.length >= MAX_PARTY_SIZE;
    joinBtn.addEventListener('click', () => {
      if (onExp) return;
      if (state.party.length >= MAX_PARTY_SIZE) {
        showToast('隨行隊伍最多 3 隻！請先將一隻夥伴放入牧場。');
        return;
      }
      const [joined] = state.ranchPigs.splice(idx, 1);
      state.party.push(joined);
      SoundFX.oink();
      syncRanchActors();
      renderRanchLists();
      updateExploreHud();
      saveGameState(true);
      showToast(`⚔️ 【${joined.name}】已加入隨行出戰隊伍！`);
    });
    actions.appendChild(joinBtn);
  }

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

  if (state.bag.miracleFruits > 0) {
    const feedBtn = document.createElement('button');
    feedBtn.type = 'button';
    feedBtn.className = 'mini-action-btn miracle';
    feedBtn.textContent = '🌟 餵果實';
    feedBtn.addEventListener('click', () => {
      state.bag.miracleFruits -= 1;
      pig.hp = pig.maxHp;
      pig.status = null;
      const res = awardPiggyXp(pig, 65, true);
      SoundFX.evolve();
      triggerHaptic([25, 30, 45]);
      syncRanchActors();
      renderRanchLists();
      updateExploreHud();
      saveGameState(true);
      showToast(res.evolvedToName
        ? `✨ 餵食奇蹟果實！進化成了【${res.evolvedToName}】！`
        : `🌟 ${pig.name} 升至 Lv.${pig.level}，體力全滿！`);
      processPendingSkillLearns();
    });
    actions.appendChild(feedBtn);
  }

  const detailBtn = document.createElement('button');
  detailBtn.type = 'button';
  detailBtn.className = 'mini-action-btn';
  detailBtn.textContent = expanded ? '收起詳情' : '詳情';
  detailBtn.addEventListener('click', () => {
    SoundFX.tap();
    if (ranchExpandedUids.has(pig.uid)) ranchExpandedUids.delete(pig.uid);
    else ranchExpandedUids.add(pig.uid);
    renderRanchLists();
  });
  actions.appendChild(detailBtn);

  return card;
}

function renderRanchLists() {
  updateRanchDigBadge();
  document.getElementById('ranch-miracle-hint').textContent = `隨行上限 3 隻 · 🌟 奇蹟果實 ×${state.bag.miracleFruits}`;
  document.getElementById('ranch-party-count').textContent = `${state.party.length}/${MAX_PARTY_SIZE}`;
  document.getElementById('ranch-box-count').textContent = `${state.ranchPigs.length} 隻`;

  const partyList = document.getElementById('ranch-party-list');
  partyList.innerHTML = '';
  state.party.forEach((pig, idx) => partyList.appendChild(buildRanchPigCard(pig, true, idx)));

  const boxList = document.getElementById('ranch-box-list');
  boxList.innerHTML = '';
  if (state.ranchPigs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'ranch-empty-box';
    empty.textContent = '牧場寄放箱目前沒有其他夥伴。當收服第 4 隻以上的新夥伴時，會自動傳送到這裡散步喔！';
    boxList.appendChild(empty);
  } else {
    state.ranchPigs.forEach((pig, idx) => boxList.appendChild(buildRanchPigCard(pig, false, idx)));
  }
}

/* -------------------------------------------------------------------------
   9.1B 牧場 5×5 挖寶探險小遊戲 (v2.3 ~ v2.6)
   ------------------------------------------------------------------------- */
function rollDigReward(forceRare = false) {
  const r = Math.random();
  if (forceRare || r < 0.34) {
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    const st = EVO_STONES_DB[stId];
    return { kind: 'evoStone', id: stId, icon: st.icon, label: st.name };
  }
  if (r < 0.62) {
    const itemId = HELD_ITEM_ORDER[Math.floor(Math.random() * HELD_ITEM_ORDER.length)];
    const it = HELD_ITEMS_DB[itemId];
    return { kind: 'heldItem', id: itemId, icon: it.icon, label: it.name };
  }
  if (r < 0.78) return { kind: 'miracleFruits', icon: '🌟', label: '奇蹟果實' };
  if (r < 0.90) return { kind: 'wildTruffles', icon: '🌰', label: '野生松露 ×2', qty: 2 };
  return { kind: 'sweetBerries', icon: '🫐', label: '香甜漿果 ×2', qty: 2 };
}

function createNewDigBoard() {
  const indices = Array.from({ length: DIG_GRID_SIZE }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const rockSet = new Set(indices.slice(0, DIG_ROCK_COUNT));
  const treasureIndices = indices.slice(DIG_ROCK_COUNT, DIG_ROCK_COUNT + 5);
  const treasureSet = new Set(treasureIndices);

  const cells = Array.from({ length: DIG_GRID_SIZE }, (_, idx) => {
    const r = Math.floor(idx / 5);
    const c = idx % 5;
    let adjRocks = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5 && rockSet.has(nr * 5 + nc)) {
          adjRocks += 1;
        }
      }
    }
    if (rockSet.has(idx)) {
      return { type: 'rock', revealed: false, adjRocks };
    }
    if (treasureSet.has(idx)) {
      const isGuaranteedRare = idx === treasureIndices[0];
      return { type: 'treasure', revealed: false, adjRocks, reward: rollDigReward(isGuaranteedRare) };
    }
    return { type: 'empty', revealed: false, adjRocks };
  });

  return {
    stamina: DIG_MAX_STAMINA,
    rockHits: 0,
    finished: false,
    lootFound: [],
    cells
  };
}

function startNewDigBoard(silent = false) {
  if (state.digAttempts <= 0) {
    showToast('挖寶次數不足！在野外或村莊多走 25 步就能補充 1 次機會喔！');
    return;
  }
  state.digAttempts -= 1;
  state.digBoard = createNewDigBoard();
  state.stats.digs = (state.stats.digs || 0) + 1;
  if (typeof trackBountyProgress === 'function') trackBountyProgress('ranch_dig', 1);
  if (typeof checkAchievements === 'function') checkAchievements();
  updateRanchDigBadge();
  updateExploreHud();
  saveGameState(true);
  renderRanchDigTab();
  if (!silent) {
    SoundFX.tap();
    showToast('⛏️ 開啟了全新 5×5 寶藏土堆！依數字線索避開岩石吧！');
  }
}

function handleDigCellClick(idx) {
  const board = state.digBoard;
  if (!board || board.finished || board.stamina <= 0) return;
  const cell = board.cells[idx];
  if (!cell || cell.revealed) return;

  cell.revealed = true;
  board.stamina = Math.max(0, board.stamina - 1);

  if (cell.type === 'rock') {
    board.rockHits += 1;
    SoundFX.hit();
    triggerHaptic([35, 25, 45]);
    if (board.rockHits >= DIG_MAX_ROCK_HITS) {
      board.finished = true;
      showToast('💥 挖到第 2 顆堅硬岩石，小鏟子震壞啦！本輪挖寶結束！');
    } else {
      showToast('🪨 哎呀！挖到岩石了（再中 1 顆岩石本輪就會結束）！');
    }
  } else if (cell.type === 'treasure' && cell.reward) {
    const rw = cell.reward;
    if (rw.kind === 'evoStone') {
      state.bag.evoStones[rw.id] = (state.bag.evoStones[rw.id] || 0) + 1;
    } else if (rw.kind === 'heldItem') {
      state.bag.heldItems[rw.id] = (state.bag.heldItems[rw.id] || 0) + 1;
    } else {
      state.bag[rw.kind] = (state.bag[rw.kind] || 0) + (rw.qty || 1);
    }
    board.lootFound.push({ icon: rw.icon, label: rw.label });
    SoundFX.catchWin();
    triggerHaptic([25, 30, 50]);
    showToast(`💎 挖到寶藏！【${rw.icon} ${rw.label}】已放入背包！`);
  } else {
    SoundFX.tap();
  }

  const allTreasuresFound = board.cells.filter(c => c.type === 'treasure').every(c => c.revealed);
  if (board.stamina <= 0 || allTreasuresFound) {
    board.finished = true;
    if (allTreasuresFound) {
      showToast('🎉 太神啦！你把這片土堆的 5 個寶藏全部挖光了！');
    }
  }

  updateRanchDigBadge();
  updateExploreHud();
  saveGameState(true);
  renderRanchDigTab();
}

function renderRanchDigTab() {
  updateRanchDigBadge();
  const board = state.digBoard;
  const statusEl = document.getElementById('dig-status-bar');
  const lootEl = document.getElementById('dig-loot-summary');
  const gridEl = document.getElementById('dig-grid');
  const newBtn = document.getElementById('btn-dig-new-board');

  const stepsLeft = Math.max(1, 25 - (state.digStepsProgress || 0));

  if (!board) {
    statusEl.innerHTML = `
      <div>⛏️ 可用挖寶次數：<strong style="color:#B86300;">${state.digAttempts} 次</strong>（每走 25 步補充 1 次，還差 ${stepsLeft} 步）</div>
      <div style="color:var(--ink-muted);font-weight:700;">5×5 土堆中藏有 5 個寶藏（進化石/攜帶道具）與 5 顆堅硬岩石。挖開空地會顯示周圍 8 格岩石數！</div>
    `;
    lootEl.innerHTML = '<span>💎 準備好就點擊下方按鈕開挖！</span>';
    gridEl.innerHTML = '';
    newBtn.disabled = state.digAttempts <= 0;
    newBtn.textContent = state.digAttempts > 0
      ? `⛏️ 開啟全新挖寶區域（剩餘 ${state.digAttempts} 次）`
      : `👣 探索步數不足（還差 ${stepsLeft} 步獲得新機會）`;
    return;
  }

  const remainingTreasures = board.cells.filter(c => c.type === 'treasure' && !c.revealed).length;
  statusEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <span>⚡ 剩餘體力：<strong>${board.stamina}/${DIG_MAX_STAMINA}</strong></span>
      <span>🪨 岩石失誤：<strong>${board.rockHits}/${DIG_MAX_ROCK_HITS}</strong></span>
      <span>💎 剩餘寶藏：<strong>${remainingTreasures}/5</strong></span>
    </div>
    <div style="color:var(--ink-muted);font-weight:700;">
      ${board.finished
        ? '🏁 本輪挖寶已結束！可消耗 1 次機會開啟新區域（每走 25 步＋1 次）'
        : `點擊土塊挖掘！空地數字代表周圍 8 格岩石數 · 還差 ${stepsLeft} 步＋1 次`}
    </div>
  `;

  lootEl.innerHTML = board.lootFound.length > 0
    ? '<span>🎁 本輪收穫：</span>' + board.lootFound.map(l => `<span>${l.icon} ${l.label}</span>`).join('')
    : '<span>🌿 本輪尚未挖到寶藏，試著從低岩石數的格子附近開挖！</span>';

  gridEl.innerHTML = '';
  board.cells.forEach((cell, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dig-cell';
    const revealAll = board.finished;

    if (cell.revealed) {
      btn.disabled = true;
      if (cell.type === 'rock') {
        btn.classList.add('dug-rock');
        btn.textContent = '🪨';
      } else if (cell.type === 'treasure') {
        btn.classList.add('dug-treasure');
        btn.textContent = cell.reward?.icon || '💎';
      } else {
        btn.classList.add('dug-empty');
        btn.textContent = cell.adjRocks > 0 ? String(cell.adjRocks) : '·';
      }
    } else if (revealAll) {
      btn.disabled = true;
      btn.style.opacity = '0.55';
      if (cell.type === 'rock') {
        btn.classList.add('dug-rock');
        btn.textContent = '🪨';
      } else if (cell.type === 'treasure') {
        btn.classList.add('dug-treasure');
        btn.textContent = cell.reward?.icon || '💎';
      } else {
        btn.classList.add('dug-empty');
        btn.textContent = cell.adjRocks > 0 ? String(cell.adjRocks) : '·';
      }
    } else {
      btn.textContent = '';
      btn.addEventListener('click', () => handleDigCellClick(idx));
    }
    gridEl.appendChild(btn);
  });

  newBtn.disabled = state.digAttempts <= 0 || (!board.finished && board.stamina === DIG_MAX_STAMINA);
  newBtn.textContent = state.digAttempts > 0
    ? `⛏️ 開啟全新挖寶區域（剩餘 ${state.digAttempts} 次）`
    : `👣 冒險步數累積中（還差 ${stepsLeft} 步＋1 次）`;
}

document.getElementById('btn-dig-new-board').addEventListener('click', () => startNewDigBoard(false));

/* -------------------------------------------------------------------------
   9.1C 戰鬥攜帶道具視窗 & 元素進化石分支進化視窗 (v2.3 & v2.6)
   ------------------------------------------------------------------------- */
let selectedHeldItemPigUid = null;
function openHeldItemModal(pigUid) {
  const pig = findPiggyByUid(pigUid);
  if (!pig) return;
  selectedHeldItemPigUid = pig.uid;
  renderHeldItemModal();
  document.getElementById('held-item-modal').classList.remove('hidden');
}

function renderHeldItemModal() {
  const pig = findPiggyByUid(selectedHeldItemPigUid);
  if (!pig) return;
  renderPiggyPortrait(
    document.getElementById('held-item-preview-canvas'),
    pig.speciesId, 64, pig.isShiny, pig.accessory, getPigRenderOpts(pig)
  );
  const curItem = pig.heldItem ? HELD_ITEMS_DB[pig.heldItem] : null;
  const spTrait = getSpeciesTrait(pig);
  document.getElementById('held-item-preview-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <strong style="font-size:15px;">${pig.isShiny ? '✨' : ''}${pig.name}</strong>
      <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
      ${curItem ? `<span class="held-item-pill">${curItem.icon} ${curItem.name}</span>` : ''}
    </div>
    <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">
      ${curItem ? `目前攜帶：${curItem.name}（${curItem.desc}）` : '尚未裝備攜帶道具（可透過牧場挖寶或對戰獲得）'}
    </div>
  `;

  const list = document.getElementById('held-item-list');
  list.innerHTML = '';

  if (curItem) {
    const unequipCard = document.createElement('div');
    unequipCard.className = 'item-select-card equipped';
    unequipCard.innerHTML = `
      <div style="min-width:0;flex:1;">
        <div style="font-size:13.5px;font-weight:900;">${curItem.icon} 目前裝備中：${curItem.name}</div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${curItem.desc}</div>
      </div>
      <button type="button" class="mini-action-btn danger">卸下放回背包</button>
    `;
    unequipCard.querySelector('button').addEventListener('click', () => {
      state.bag.heldItems[pig.heldItem] = (state.bag.heldItems[pig.heldItem] || 0) + 1;
      pig.heldItem = null;
      SoundFX.tap();
      saveGameState(true);
      updateExploreHud();
      renderHeldItemModal();
      if (!document.getElementById('party-modal').classList.contains('hidden')) openPartyModal(false);
      if (!document.getElementById('ranch-modal').classList.contains('hidden')) renderRanchLists();
    });
    list.appendChild(unequipCard);
  }

  HELD_ITEM_ORDER.forEach(itemId => {
    const it = HELD_ITEMS_DB[itemId];
    const count = state.bag.heldItems?.[itemId] || 0;
    const isEquippedHere = pig.heldItem === itemId;
    const card = document.createElement('div');
    card.className = 'item-select-card' + (isEquippedHere ? ' equipped' : '');
    card.innerHTML = `
      <div style="min-width:0;flex:1;">
        <div style="font-size:13.5px;font-weight:900;">${it.icon} ${it.name} <span class="tabular-nums" style="color:var(--ink-muted);font-size:12px;">×${count}</span></div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${it.desc}</div>
      </div>
      <button type="button" class="mini-action-btn item" ${count <= 0 || isEquippedHere ? 'disabled' : ''}>
        ${isEquippedHere ? '已裝備' : count > 0 ? '裝備' : '無庫存'}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (count <= 0 || isEquippedHere) return;
      if (pig.heldItem && HELD_ITEMS_DB[pig.heldItem]) {
        state.bag.heldItems[pig.heldItem] = (state.bag.heldItems[pig.heldItem] || 0) + 1;
      }
      state.bag.heldItems[itemId] -= 1;
      pig.heldItem = itemId;
      SoundFX.catchWin();
      saveGameState(true);
      updateExploreHud();
      renderHeldItemModal();
      if (!document.getElementById('party-modal').classList.contains('hidden')) openPartyModal(false);
      if (!document.getElementById('ranch-modal').classList.contains('hidden')) renderRanchLists();
      showToast(`🎒 ${pig.name} 裝備了【${it.icon} ${it.name}】！`);
    });
    list.appendChild(card);
  });
}

document.getElementById('btn-close-held-item').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('held-item-modal').classList.add('hidden');
});

let selectedEvoStonePigUid = null;
function openEvoStoneModal(pigUid) {
  const pig = findPiggyByUid(pigUid);
  if (!pig) return;
  selectedEvoStonePigUid = pig.uid;
  renderEvoStoneModal();
  document.getElementById('evo-stone-modal').classList.remove('hidden');
}

function renderEvoStoneModal() {
  const pig = findPiggyByUid(selectedEvoStonePigUid);
  if (!pig) return;
  const sp = SPECIES_DB[pig.speciesId];
  renderPiggyPortrait(
    document.getElementById('evo-stone-preview-canvas'),
    pig.speciesId, 64, pig.isShiny, pig.accessory, getPigRenderOpts(pig)
  );
  document.getElementById('evo-stone-preview-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <strong style="font-size:15px;">${pig.isShiny ? '✨' : ''}${pig.name}</strong>
      ${formatElementBadgesHtml(pig)}
      <span style="font-size:12px;font-weight:800;color:var(--ink-muted);">Lv.${pig.level}</span>
    </div>
    <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">
      ${sp?.stoneEvolutions
        ? '✨ 此夥伴具有元素進化石特殊分支進化潛力！'
        : '只有蘑菇豬、橡果松鼠、貝殼小獺、月光疾風兔可觸發分支進化喔！'}
    </div>
  `;

  const list = document.getElementById('evo-stone-list');
  list.innerHTML = '';
  EVO_STONE_ORDER.forEach(stoneId => {
    const st = EVO_STONES_DB[stoneId];
    const count = state.bag.evoStones?.[stoneId] || 0;
    const targetId = sp?.stoneEvolutions?.[stoneId];
    const targetSp = targetId ? SPECIES_DB[targetId] : null;
    const canEvolve = Boolean(targetSp && count > 0);

    const card = document.createElement('div');
    card.className = 'item-select-card' + (targetSp ? ' equipped' : '');
    card.innerHTML = `
      <div style="min-width:0;flex:1;">
        <div style="font-size:13.5px;font-weight:900;">${st.icon} ${st.name} <span class="tabular-nums" style="color:var(--ink-muted);font-size:12px;">×${count}</span></div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${st.desc}</div>
      </div>
      <button type="button" class="mini-action-btn stone" ${canEvolve ? '' : 'disabled'}>
        ${targetSp ? (count > 0 ? `進化成 ${targetSp.name}` : '數量不足') : '不適用'}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (!canEvolve) return;
      const res = evolvePiggyByStone(pig, stoneId);
      if (!res) return;
      SoundFX.evolve();
      triggerHaptic([45, 30, 50, 30, 90]);
      document.getElementById('evo-stone-modal').classList.add('hidden');
      updateExploreHud();
      refreshTitleScreen();
      saveGameState(true);
      if (!document.getElementById('party-modal').classList.contains('hidden')) openPartyModal(false);
      if (!document.getElementById('ranch-modal').classList.contains('hidden')) {
        syncRanchActors();
        renderRanchLists();
      }
      showToast(`💎 奇蹟光芒！【${res.prevName}】進化成了【${res.nextSp.name}】！`);
      processPendingSkillLearns();
    });
    list.appendChild(card);
  });
}

document.getElementById('btn-close-evo-stone').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('evo-stone-modal').classList.add('hidden');
});

/* -------------------------------------------------------------------------
   9.2 隨身料理鍋與可愛飾品系統 (v1.3)
   ------------------------------------------------------------------------- */
let selectedKitchenPigUid = null;

function openKitchenModal() {
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length === 0) return;
  if (!allPigs.some(p => p.uid === selectedKitchenPigUid)) {
    selectedKitchenPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  renderKitchenModal();
  document.getElementById('kitchen-modal').classList.remove('hidden');
}

function renderKitchenModal() {
  const allPigs = [...state.party, ...state.ranchPigs];
  const targetPig = findPiggyByUid(selectedKitchenPigUid) || allPigs[0];
  if (!targetPig) return;
  selectedKitchenPigUid = targetPig.uid;

  document.getElementById('kitchen-pantry-bar').innerHTML = `
    <span>🌰 野生松露 ×${state.bag.wildTruffles}</span>
    <span>🫐 香甜漿果 ×${state.bag.sweetBerries}</span>
    <span>🌟 奇蹟果實 ×${state.bag.miracleFruits}</span>
    <span>🍙 香甜松露 ×${state.bag.truffles}</span>
  `;

  const mileBar = document.getElementById('kitchen-milestone-bar');
  if (mileBar) {
    const cook3Count = state.threeStarCookCount || 0;
    mileBar.innerHTML = state.souffleBearUnlocked
      ? `<div>🍰 甜點傳說達成！<strong>#052 蓬蓬舒芙蕾熊</strong> 已被香氣吸引加入冒險！</div><div style="font-size:11px;opacity:0.85;">累積三星米其林料理：${cook3Count} 道（三星烹飪效果全部翻倍！）</div>`
      : `<div>🍰 三星米其林甜點進度：<strong>${Math.min(10, cook3Count)}/10 道</strong></div><div style="font-size:11px;opacity:0.9;">在 15 秒節奏料理衝出高連擊做出三星級美味，集滿 10 道將引來隱藏美食神獸 <strong>#052【蓬蓬舒芙蕾熊】</strong>！</div>`;
  }

  renderPiggyPortrait(
    document.getElementById('kitchen-preview-canvas'),
    targetPig.speciesId, 76, targetPig.isShiny, targetPig.accessory, getPigRenderOpts(targetPig)
  );

  const trait = TRAITS_DB[targetPig.trait] || TRAITS_DB.jolly;
  const spTrait = getSpeciesTrait(targetPig);
  const acc = targetPig.accessory ? ACCESSORIES_DB[targetPig.accessory] : null;
  document.getElementById('kitchen-preview-info').innerHTML = `
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
      <strong style="font-size:15px;">${targetPig.isShiny ? '✨' : ''}${targetPig.name}</strong>
      <span style="font-size:12px;font-weight:800;color:var(--ink-muted);">Lv.${targetPig.level}</span>
      ${formatElementBadgesHtml(targetPig)}
      <span class="species-trait-pill">${spTrait.icon} ${spTrait.traitName}</span>
      <span class="trait-pill">${trait.icon} ${trait.name}</span>
      ${acc ? `<span class="accessory-pill">${acc.icon} ${acc.name}</span>` : ''}
    </div>
    <div class="stat-chips tabular-nums">
      <span class="stat-chip">HP ${targetPig.hp}/${targetPig.maxHp}</span>
      <span class="stat-chip">攻 ${targetPig.atk}${targetPig.bonusAtk ? `(+${targetPig.bonusAtk})` : ''}</span>
      <span class="stat-chip">防 ${targetPig.def}</span>
      <span class="stat-chip">速 ${targetPig.spd}${targetPig.bonusSpd ? `(+${targetPig.bonusSpd})` : ''}</span>
    </div>
  `;

  const strip = document.getElementById('kitchen-pig-strip');
  strip.innerHTML = '';
  allPigs.forEach(pig => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (pig.uid === targetPig.uid ? ' selected' : '');
    chip.innerHTML = `
      <canvas width="40" height="40" style="width:40px;height:40px;"></canvas>
      <span>${pig.isShiny ? '✨' : ''}${pig.name}</span>
    `;
    renderPiggyPortrait(chip.querySelector('canvas'), pig.speciesId, 40, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      selectedKitchenPigUid = pig.uid;
      renderKitchenModal();
    });
    strip.appendChild(chip);
  });

  const recipeList = document.getElementById('kitchen-recipe-list');
  recipeList.innerHTML = '';
  const costLabels = { wildTruffles: '🌰 野生松露', sweetBerries: '🫐 香甜漿果', miracleFruits: '🌟 奇蹟果實' };

  RECIPES_DB.forEach(rec => {
    let canCook = true;
    const costPills = Object.entries(rec.cost).map(([k, req]) => {
      const have = state.bag[k] || 0;
      if (have < req) canCook = false;
      return `<span class="recipe-cost-pill ${have < req ? 'missing' : ''}">${costLabels[k]} ${have}/${req}</span>`;
    }).join('');

    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.innerHTML = `
      <div class="recipe-head">
        <div style="font-size:15px;font-weight:900;">${rec.icon} ${rec.name}</div>
        <div class="recipe-cost-row">${costPills}</div>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--ink-muted);">${rec.effectDesc}</div>
      <button class="cook-btn" type="button" ${canCook ? '' : 'disabled'}>
        ${canCook ? `🎵 開始 15秒節奏烘焙！` : '食材不足（打怪/採果/挖寶可得）'}
      </button>
    `;
    card.querySelector('.cook-btn').addEventListener('click', () => {
      if (typeof startCookingRhythm === 'function') startCookingRhythm(rec.id);
      else cookRecipe(rec.id, 1);
    });
    recipeList.appendChild(card);
  });
}

function cookRecipe(recipeId, starRating = 1) {
  const rec = RECIPES_DB.find(r => r.id === recipeId);
  const pig = findPiggyByUid(selectedKitchenPigUid);
  if (!rec || !pig) return;

  for (const [k, req] of Object.entries(rec.cost)) {
    const have = state.bag[k] || 0;
    if (have < req) {
      showToast('食材數量不足喔！');
      return;
    }
  }
  for (const [k, req] of Object.entries(rec.cost)) {
    state.bag[k] -= req;
  }

  const mult = starRating >= 3 ? 2 : 1;
  let extraMsg = '';
  if (rec.id === 'truffle_steak') {
    const addAtk = 2 * mult;
    pig.bonusAtk = (pig.bonusAtk || 0) + addAtk;
    recalcPiggyStats(pig, false);
    extraMsg = `基礎攻擊 +${addAtk}`;
  } else if (rec.id === 'berry_soda') {
    const addSpd = 2 * mult;
    pig.bonusSpd = (pig.bonusSpd || 0) + addSpd;
    recalcPiggyStats(pig, false);
    extraMsg = `基礎速度 +${addSpd}`;
  } else if (rec.id === 'miracle_stew') {
    let evolvedName = null;
    for (let lvStep = 0; lvStep < mult; lvStep++) {
      const needed = Math.max(20, pig.xpNext - pig.xp);
      const res = awardPiggyXp(pig, needed, true);
      if (res.evolvedToName) evolvedName = res.evolvedToName;
    }
    pig.hp = pig.maxHp;
    pig.status = null;
    extraMsg = evolvedName ? `連升並進化成【${evolvedName}】` : `升到 Lv.${pig.level} 並回滿血`;
  } else if (rec.id === 'golden_truffle_souffle') {
    const addAtk = 2 * mult;
    const addSpd = 1 * mult;
    pig.bonusAtk = (pig.bonusAtk || 0) + addAtk;
    pig.bonusSpd = (pig.bonusSpd || 0) + addSpd;
    recalcPiggyStats(pig, false);
    pig.hp = pig.maxHp;
    pig.status = null;
    extraMsg = `攻 +${addAtk} · 速 +${addSpd} 並回滿體力`;
  } else if (rec.id === 'berry_honey_pancake') {
    const addSpd = 2 * mult;
    pig.bonusSpd = (pig.bonusSpd || 0) + addSpd;
    const res = awardPiggyXp(pig, 45 * mult, true);
    recalcPiggyStats(pig, false);
    pig.hp = pig.maxHp;
    pig.status = null;
    extraMsg = res.evolvedToName
      ? `速 +${addSpd} · 進化成【${res.evolvedToName}】並回滿血`
      : `速 +${addSpd} · 經驗 +${45 * mult} 並回滿體力`;
  } else if (rec.id === 'rainbow_jelly_pudding') {
    const addAtk = 1 * mult;
    const addSpd = 1 * mult;
    pig.bonusAtk = (pig.bonusAtk || 0) + addAtk;
    pig.bonusSpd = (pig.bonusSpd || 0) + addSpd;
    let evolvedName = null;
    for (let lvStep = 0; lvStep < mult; lvStep++) {
      const needed = Math.max(20, pig.xpNext - pig.xp);
      const res = awardPiggyXp(pig, needed, true);
      if (res.evolvedToName) evolvedName = res.evolvedToName;
    }
    recalcPiggyStats(pig, false);
    pig.hp = pig.maxHp;
    pig.status = null;
    extraMsg = evolvedName
      ? `攻/速 +${mult} · 進化成【${evolvedName}】並淨化回滿`
      : `攻/速 +${mult} · 升到 Lv.${pig.level} 並淨化回滿`;
  }

  if (rec.accessory && ACCESSORIES_DB[rec.accessory]) {
    pig.accessory = rec.accessory;
  }

  state.stats.cooks = (state.stats.cooks || 0) + 1;
  if (starRating >= 3) {
    state.threeStarCookCount = (state.threeStarCookCount || 0) + 1;
  }
  if (typeof trackBountyProgress === 'function') trackBountyProgress('cook_recipe', 1);
  if (typeof checkAchievements === 'function') checkAchievements();

  SoundFX.evolve();
  triggerHaptic([30, 25, 50]);
  updateExploreHud();
  saveGameState(true);
  renderKitchenModal();

  const starLabel = starRating >= 3 ? '★★★ 三星米其林級（效果翻倍！）' : starRating === 2 ? '★★☆ 二星主廚級' : '★☆☆ 一星家常級';
  const accInfo = rec.accessory ? `並戴上【${ACCESSORIES_DB[rec.accessory].name}】` : '';
  showToast(`${rec.icon} ${starLabel}！${pig.name} 享用${rec.name}，${extraMsg}${accInfo}！`);

  if (starRating >= 3 && state.quests?.xiaoyou === 0) {
    showToast('🎀 已完成【三星米其林夢幻甜點】！快去新手村櫻花樹下找小悠吧！');
  }

  if (starRating >= 3 && (state.threeStarCookCount || 0) >= 10 && !state.souffleBearUnlocked) {
    state.souffleBearUnlocked = true;
    grantSpecialCreature('soufflebear', 15, '🍰 料理香氣飄徹雲霄！隱藏美食神獸【#052 蓬蓬舒芙蕾熊】被吸引加入了！');
  }
  processPendingSkillLearns();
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
    card.className = 'dex-card' + (!caught && !seen ? ' locked' : '');
    card.innerHTML = `
      <canvas width="56" height="56" style="width:56px;height:56px;flex-shrink:0;"></canvas>
      <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
          <span style="font-size:12px;font-weight:800;color:var(--ink-muted);" class="tabular-nums">${sp.dexNo}</span>
          <span style="font-size:15px;font-weight:800;">${caught || seen ? sp.name : '？？？'}</span>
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
      </div>
    `;
    renderPiggyPortrait(card.querySelector('canvas'), spId, 56, hasShiny);
    list.appendChild(card);
  });

  modal.classList.remove('hidden');
}

function updateDayNightUI() {
  const night = isNightMode();
  document.getElementById('title-screen').classList.toggle('night-mode', night);
  document.querySelectorAll('.daynight-toggle-btn').forEach(btn => {
    btn.classList.toggle('night-active', night);
    if (btn.id === 'btn-toggle-daynight') {
      btn.textContent = night ? '🌙 夜晚' : '☀️ 白天';
    } else {
      btn.textContent = night ? '🌙' : '☀️';
    }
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
   9.6 iPhone 專屬「特寫撫摸與親密度系統」(v3.0)
   ------------------------------------------------------------------------- */
const pettingCanvas = document.getElementById('petting-canvas');
const pettingCtx = pettingCanvas ? pettingCanvas.getContext('2d') : null;
let activePettingUid = null;
let petProgress = 0;
let petHappyTimer = 0;
let petPointerActive = false;
let petLastPos = null;
let petLastHapticAt = 0;
const petHearts = [];

function updatePettingUI() {
  const pig = findPiggyByUid(activePettingUid);
  if (!pig) return;
  const aff = pig.affection || 0;
  const todayKey = getTodayDateKey();
  const maxed = aff >= 5;
  const pettedToday = pig.lastPetDate === todayKey;

  document.getElementById('petting-title').textContent = `💕 互動撫摸 · ${pig.isShiny ? '✨' : ''}${pig.name}`;
  document.getElementById('petting-hearts-display').textContent = `${renderAffectionHearts(aff)} ${aff}/5`;
  document.getElementById('petting-daily-status').textContent = maxed
    ? '💖 已達滿級親密度'
    : pettedToday
    ? '✅ 今日親密度已提升 (+1/日)'
    : '✨ 今日可提升 +1 顆心';
  document.getElementById('petting-progress-fill').style.width = `${Math.min(100, Math.round(petProgress))}%`;

  const msgEl = document.getElementById('petting-status-msg');
  if (maxed) {
    msgEl.textContent = `💖 ${pig.name} 對你的信賴已達最高點！戰鬥時瀕死有 25% 機率發動【羈絆毅力】！`;
  } else if (pettedToday) {
    msgEl.textContent = `🩷 ${pig.name} 開心地哼哼撒嬌中！（明天再來撫摸可以繼續增加愛心喔）`;
  } else if (aff >= 3) {
    msgEl.textContent = `💕 羈絆毅力已啟用！繼續撫摸累積滿條吧（進度 ${Math.round(petProgress)}%）`;
  } else {
    msgEl.textContent = `👆 來回輕輕撫摸牠的頭與臉頰，集滿即可提升親密度！（${Math.round(petProgress)}%）`;
  }
}

function openPettingModal(pigUid) {
  const pig = findPiggyByUid(pigUid);
  if (!pig) return;
  activePettingUid = pig.uid;
  petProgress = 0;
  petHappyTimer = 0;
  petPointerActive = false;
  petLastPos = null;
  petHearts.length = 0;
  updatePettingUI();
  document.getElementById('petting-modal').classList.remove('hidden');
  resizeCanvases();
}

function spawnPetHeartAt(lx, ly) {
  petHearts.push({
    x: lx + (Math.random() - 0.5) * 28,
    y: ly - 10 + (Math.random() - 0.5) * 16,
    vy: -36 - Math.random() * 20,
    vx: (Math.random() - 0.5) * 22,
    size: 16 + Math.random() * 8,
    life: 0.95
  });
}

function handlePetStroke(lx, ly, dist) {
  const pig = findPiggyByUid(activePettingUid);
  if (!pig) return;
  petHappyTimer = 0.45;
  SoundFX.purr();
  const nowMs = Date.now();
  if (nowMs - petLastHapticAt >= 180) {
    petLastHapticAt = nowMs;
    triggerHaptic(20);
  }
  if (Math.random() < 0.55) spawnPetHeartAt(lx, ly);

  const todayKey = getTodayDateKey();
  const canGain = (pig.affection || 0) < 5 && pig.lastPetDate !== todayKey;
  if (canGain) {
    petProgress = Math.min(100, petProgress + Math.min(9, dist * 0.16));
    if (petProgress >= 100) {
      petProgress = 0;
      pig.affection = Math.min(5, (pig.affection || 0) + 1);
      pig.lastPetDate = todayKey;
      state.stats.pets = (state.stats.pets || 0) + 1;
      SoundFX.catchWin();
      triggerHaptic([25, 30, 50]);
      for (let i = 0; i < 12; i++) spawnPetHeartAt(lx, ly);
      trackBountyProgress('pet_partner', 1);
      checkAchievements();
      saveGameState(true);
      showToast(`💖 【${pig.name}】好開心！親密度提升至 ${pig.affection}/5 顆心！`);
    }
  } else {
    petProgress = (petProgress + Math.min(8, dist * 0.14)) % 100;
  }
  updatePettingUI();
}

if (pettingCanvas) {
  pettingCanvas.addEventListener('pointerdown', (e) => {
    const rect = pettingCanvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    petPointerActive = true;
    petLastPos = { x: lx, y: ly };
    petHappyTimer = 0.35;
    SoundFX.purr();
    triggerHaptic(20);
    spawnPetHeartAt(lx, ly);
  });
  pettingCanvas.addEventListener('pointermove', (e) => {
    if (!petPointerActive || !petLastPos) return;
    const rect = pettingCanvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const dist = Math.hypot(lx - petLastPos.x, ly - petLastPos.y);
    if (dist >= 4) {
      petLastPos = { x: lx, y: ly };
      handlePetStroke(lx, ly, dist);
    }
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(evt => {
    pettingCanvas.addEventListener(evt, () => {
      petPointerActive = false;
      petLastPos = null;
    });
  });
}

function updateAndDrawPetting(dt, time) {
  if (!pettingCanvas || !pettingCtx) return;
  const pig = findPiggyByUid(activePettingUid);
  if (!pig) return;

  const rect = pettingCanvas.getBoundingClientRect();
  const w = rect.width || 360;
  const h = rect.height || 400;
  const ctx = pettingCtx;
  const nightNow = isNightMode();

  if (petHappyTimer > 0) petHappyTimer = Math.max(0, petHappyTimer - dt);

  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.56;
  const glow = ctx.createRadialGradient(cx, cy - 10, 24, cx, cy - 10, Math.min(w, h) * 0.45);
  glow.addColorStop(0, petHappyTimer > 0 ? 'rgba(255, 192, 218, 0.72)' : 'rgba(255, 244, 214, 0.78)');
  glow.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy - 10, Math.min(w, h) * 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.fillStyle = '#B7E29B';
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 72, Math.min(130, w * 0.34), 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const scale = Math.max(2.3, Math.min(3.1, Math.min(w, h) / 135));
  drawPiggy(ctx, pig.speciesId, cx, cy, scale, getPigRenderOpts(pig, {
    time,
    facing: 1,
    phase: 0.2,
    nightMode: nightNow,
    happyPet: petHappyTimer > 0
  }));

  for (let i = petHearts.length - 1; i >= 0; i--) {
    const ht = petHearts[i];
    ht.life -= dt;
    if (ht.life <= 0) { petHearts.splice(i, 1); continue; }
    ht.x += ht.vx * dt;
    ht.y += ht.vy * dt;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ht.life * 1.2));
    ctx.font = `${Math.round(ht.size)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🩷', ht.x, ht.y);
    ctx.restore();
  }
}

/* -------------------------------------------------------------------------
   9.7 成就勳章牆（20 個里程碑）與主角換裝系統 (v3.5)
   ------------------------------------------------------------------------- */
function getAchievementMetric(metric) {
  switch (metric) {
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

function checkAchievements(silent = false) {
  if (typeof ACHIEVEMENTS_DB === 'undefined') return;
  let unlockedAny = false;
  ACHIEVEMENTS_DB.forEach(ach => {
    if (state.unlockedAchievements.includes(ach.id)) return;
    if (getAchievementMetric(ach.metric) >= ach.target) {
      state.unlockedAchievements.push(ach.id);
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
  const countEl = document.getElementById('achieve-count');
  if (countEl) countEl.textContent = state.unlockedAchievements.length;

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

  const listEl = document.getElementById('achievements-list');
  if (listEl) {
    listEl.innerHTML = '';
    ACHIEVEMENTS_DB.forEach(ach => {
      const unlocked = state.unlockedAchievements.includes(ach.id);
      const curVal = Math.min(ach.target, getAchievementMetric(ach.metric));
      const outfitReward = ach.rewardOutfit ? OUTFITS_DB[ach.rewardOutfit] : null;
      const card = document.createElement('div');
      card.className = 'achieve-card ' + (unlocked ? 'unlocked' : 'locked');
      card.innerHTML = `
        <div class="achieve-icon-box">${unlocked ? ach.icon : '🔒'}</div>
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <strong style="font-size:13.5px;">${ach.title}</strong>
            <span class="tabular-nums" style="font-size:11px;font-weight:800;color:${unlocked ? '#8F5B00' : 'var(--ink-muted)'};">
              ${unlocked ? '✅ 已達成' : `${curVal}/${ach.target}`}
            </span>
          </div>
          <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${ach.desc}</div>
          ${outfitReward ? `<div style="font-size:11px;font-weight:800;color:#2D7A47;margin-top:3px;">🎁 解鎖外觀：${outfitReward.icon} ${outfitReward.name}</div>` : ''}
        </div>
      `;
      listEl.appendChild(card);
    });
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
document.getElementById('btn-battle-team').addEventListener('click', () => {
  if (battle.phase !== 'PLAYER_INPUT') return;
  SoundFX.tap();
  openPartyModal(false);
});
document.getElementById('btn-close-party').addEventListener('click', () => {
  if (!forcedSwitchMode) {
    document.getElementById('party-modal').classList.add('hidden');
    if (state.mode === 'BATTLE' && battle.phase === 'PLAYER_INPUT' && state.battleAuto) {
      scheduleAutoBattleTurn();
    }
  }
});
document.getElementById('btn-party-open-ranch').addEventListener('click', openRanchModal);
document.getElementById('btn-close-ranch').addEventListener('click', closeRanchModal);

document.getElementById('btn-open-dex').addEventListener('click', () => { SoundFX.tap(); openDexModal(); });
document.getElementById('btn-close-dex').addEventListener('click', () => {
  document.getElementById('dex-modal').classList.add('hidden');
});

document.getElementById('btn-open-kitchen').addEventListener('click', () => { SoundFX.tap(); openKitchenModal(); });
document.getElementById('btn-close-kitchen').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('kitchen-modal').classList.add('hidden');
});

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

const closePettingBtn = document.getElementById('btn-close-petting');
if (closePettingBtn) {
  closePettingBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('petting-modal').classList.add('hidden');
    activePettingUid = null;
    if (!document.getElementById('party-modal').classList.contains('hidden')) openPartyModal(false);
    if (!document.getElementById('ranch-modal').classList.contains('hidden')) renderRanchLists();
  });
}

const openAchieveBtn = document.getElementById('btn-open-achievements');
if (openAchieveBtn) openAchieveBtn.addEventListener('click', openAchievementsModal);
const closeAchieveBtn = document.getElementById('btn-close-achievements');
if (closeAchieveBtn) {
  closeAchieveBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('achievements-modal').classList.add('hidden');
  });
}

const speed2xBtn = document.getElementById('btn-battle-speed2x');
if (speed2xBtn) {
  speed2xBtn.addEventListener('click', () => {
    SoundFX.tap();
    state.battleSpeed2x = !state.battleSpeed2x;
    updateBattleSpeedAutoUI();
    saveGameState(true);
    showToast(state.battleSpeed2x ? '⏩ 已開啟 2 倍速戰鬥！' : '⏩ 已恢復標準戰鬥速度');
  });
}

const battleAutoBtn = document.getElementById('btn-battle-auto');
if (battleAutoBtn) {
  battleAutoBtn.addEventListener('click', () => {
    SoundFX.tap();
    state.battleAuto = !state.battleAuto;
    updateBattleSpeedAutoUI();
    saveGameState(true);
    if (state.battleAuto) {
      showToast('🤖 已開啟智慧自動戰鬥！系統將自動選擇最佳技能');
      scheduleAutoBattleTurn();
    } else {
      clearTimeout(autoBattleTimer);
      autoBattleTimer = null;
      showToast('🤖 已關閉自動戰鬥，改回手動指令');
    }
  });
}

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

document.getElementById('btn-boss-decline').addEventListener('click', () => {
  SoundFX.tap();
  activeAltarChallenge = null;
  player.bossPromptCooldown = 4.0;
  document.getElementById('boss-dialog-modal').classList.add('hidden');
});
document.getElementById('btn-boss-accept').addEventListener('click', () => {
  if (activeAltarChallenge) {
    const altar = activeAltarChallenge;
    activeAltarChallenge = null;
    startAltarBattle(altar);
  } else {
    startBossBattle(activeBossNpc);
  }
});
document.getElementById('btn-chapter-clear-ok').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('chapter-clear-modal').classList.add('hidden');
});

battleCanvas.addEventListener('pointerdown', () => {
  if (state.mode === 'BATTLE') SoundFX.oink();
});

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

/* -------------------------------------------------------------------------
   9.8 牧場「熱氣球遠征小隊」（離線真實時間計算、冒險日記與獎勵領取）(v4.0)
   ------------------------------------------------------------------------- */
let selectedExpRouteId = EXPEDITION_ROUTES_ORDER[0] || 'sunlit_grove';
let selectedExpPigUids = [];

function isPigOnExpedition(uid) {
  return Boolean(state.expedition && Array.isArray(state.expedition.pigUids) && state.expedition.pigUids.includes(uid));
}

function formatExpRemaining(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateRanchExpBadge() {
  const badge = document.getElementById('ranch-exp-badge');
  if (!badge) return;
  if (!state.expedition) {
    badge.textContent = '';
    return;
  }
  const done = Date.now() >= state.expedition.endTime;
  badge.textContent = done ? '(🎁可領)' : '(🎈進行中)';
}

function updateExpeditionCountdownUI() {
  const timerEl = document.getElementById('exp-live-countdown');
  const fillEl = document.getElementById('exp-live-progress-fill');
  const claimBtn = document.getElementById('btn-claim-expedition');
  if (!state.expedition || !timerEl) return;

  const now = Date.now();
  const total = Math.max(1000, state.expedition.endTime - state.expedition.startTime);
  const remain = Math.max(0, state.expedition.endTime - now);
  const pct = Math.min(100, Math.max(0, ((now - state.expedition.startTime) / total) * 100));
  if (fillEl) fillEl.style.width = `${pct.toFixed(1)}%`;

  if (remain <= 0) {
    timerEl.textContent = '🎉 遠征完成！氣球已帶著寶藏返航！';
    if (claimBtn && claimBtn.disabled) {
      claimBtn.disabled = false;
      claimBtn.textContent = '🎁 領取遠征寶藏與冒險日記！';
    }
  } else {
    timerEl.textContent = `⏳ 距離返航還有 ${formatExpRemaining(remain)}`;
  }
}

function generateExpeditionDiary(route, pigs) {
  const lines = [];
  const poolRoute = EXPEDITION_DIARY_TEMPLATES[route.diaryTag] || [];
  const poolCommon = EXPEDITION_DIARY_TEMPLATES.common || [];
  const names = pigs.map(p => p.name);
  const pickName = (idx) => names[idx % names.length] || '小豬';

  if (poolRoute.length > 0) {
    const tpl1 = poolRoute[Math.floor(Math.random() * poolRoute.length)];
    lines.push(tpl1.replace(/\{name\}/g, pickName(0)));
  }
  if (poolCommon.length > 0) {
    const idxA = Math.floor(Math.random() * poolCommon.length);
    lines.push(poolCommon[idxA].replace(/\{name\}/g, pickName(1)));
    if (poolCommon.length > 1) {
      const idxB = (idxA + 1 + Math.floor(Math.random() * (poolCommon.length - 1))) % poolCommon.length;
      lines.push(poolCommon[idxB].replace(/\{name\}/g, pickName(2)));
    }
  }
  return lines.slice(0, 3);
}

function renderRanchExpeditionTab() {
  updateRanchExpBadge();
  const statusEl = document.getElementById('ranch-expedition-status');
  const diaryEl = document.getElementById('ranch-expedition-diary');
  const contentEl = document.getElementById('ranch-expedition-content');
  if (!statusEl || !diaryEl || !contentEl) return;

  statusEl.innerHTML = '';
  diaryEl.innerHTML = '';
  contentEl.innerHTML = '';

  // 顯示最新遠征冒險日記
  if (Array.isArray(state.expeditionDiary) && state.expeditionDiary.length > 0) {
    const dCard = document.createElement('div');
    dCard.className = 'exp-diary-box';
    const recent = state.expeditionDiary[0];
    dCard.innerHTML = `
      <div style="font-size:12.5px;font-weight:900;color:#7A4400;margin-bottom:4px;">📖 最新遠征冒險日記 · ${recent.routeIcon} ${recent.routeName}</div>
      ${(recent.lines || []).map(l => `<div style="margin-top:3px;">• ${l}</div>`).join('')}
      ${recent.lootText ? `<div style="margin-top:5px;font-size:11.5px;color:#2D7A47;font-weight:900;">🎁 收穫：${recent.lootText}</div>` : ''}
    `;
    diaryEl.appendChild(dCard);
  }

  if (state.expedition) {
    const route = EXPEDITION_ROUTES_DB[state.expedition.routeId] || EXPEDITION_ROUTES_DB.sunlit_grove;
    const expPigs = (state.expedition.pigUids || []).map(uid => findPiggyByUid(uid)).filter(Boolean);
    const done = Date.now() >= state.expedition.endTime;

    statusEl.innerHTML = `
      <div class="exp-route-card selected">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
          <div style="font-size:15px;font-weight:900;">${route.icon} ${route.name}</div>
          <span class="exp-badge">${done ? '🎉 已返航' : '🎈 飛行中'}</span>
        </div>
        <div id="exp-live-countdown" class="tabular-nums" style="font-size:13px;font-weight:900;color:#14568A;"></div>
        <div class="exp-progress-track"><div class="exp-progress-fill" id="exp-live-progress-fill"></div></div>
        <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">
          出發小隊：${expPigs.map(p => `${p.isShiny ? '✨' : ''}${p.name} Lv.${p.level}`).join('、') || '遠征夥伴'}
        </div>
        <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);">預計收穫：${route.rewardPreview}</div>
        <button type="button" class="cook-btn" id="btn-claim-expedition" ${done ? '' : 'disabled'}>
          ${done ? '🎁 領取遠征寶藏與冒險日記！' : '🎈 熱氣球遠征進行中（關閉遊戲也會計時）'}
        </button>
      </div>
    `;
    updateExpeditionCountdownUI();
    document.getElementById('btn-claim-expedition').addEventListener('click', claimExpeditionRewards);
    return;
  }

  // 尚未出發：選擇牧場夥伴（最多 3 隻）與遠征路線
  selectedExpPigUids = selectedExpPigUids.filter(uid => state.ranchPigs.some(p => p.uid === uid)).slice(0, 3);

  statusEl.innerHTML = `
    <div style="background:var(--bg-soft);border-radius:14px;padding:10px 12px;">
      <div style="font-size:12.5px;font-weight:900;margin-bottom:6px;">
        🎈 第一步：挑選留在牧場的夥伴出發（已選 <span class="tabular-nums">${selectedExpPigUids.length}</span>/3 隻）
      </div>
      <div class="kitchen-pig-strip" id="exp-pig-strip"></div>
      <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:5px;">
        ※ 只有寄放在牧場的夥伴能搭乘熱氣球出門遠征；離線關閉遊戲也會依據真實時間持續計時！
      </div>
    </div>
  `;

  const strip = document.getElementById('exp-pig-strip');
  if (state.ranchPigs.length === 0) {
    strip.innerHTML = '<div style="font-size:12px;font-weight:700;color:var(--ink-muted);padding:6px 2px;">牧場寄放箱目前沒有空閒夥伴，可先將隨行隊伍多餘夥伴放入牧場！</div>';
  } else {
    state.ranchPigs.forEach(pig => {
      const picked = selectedExpPigUids.includes(pig.uid);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'kitchen-pig-chip' + (picked ? ' selected' : '');
      chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${pig.isShiny ? '✨' : ''}${pig.name}</span>`;
      renderPiggyPortrait(chip.querySelector('canvas'), pig.speciesId, 40, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
      chip.addEventListener('click', () => {
        SoundFX.tap();
        if (picked) {
          selectedExpPigUids = selectedExpPigUids.filter(id => id !== pig.uid);
        } else {
          if (selectedExpPigUids.length >= 3) {
            showToast('熱氣球小隊最多只能搭載 3 隻夥伴喔！');
            return;
          }
          selectedExpPigUids.push(pig.uid);
        }
        renderRanchExpeditionTab();
      });
      strip.appendChild(chip);
    });
  }

  EXPEDITION_ROUTES_ORDER.forEach(rid => {
    const r = EXPEDITION_ROUTES_DB[rid];
    if (!r) return;
    const isSel = selectedExpRouteId === rid;
    const card = document.createElement('div');
    card.className = 'exp-route-card' + (isSel ? ' selected' : '');
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
        <div style="font-size:14.5px;font-weight:900;">${r.icon} ${r.name}</div>
        <span class="exp-badge">⏱ ${r.durationLabel}</span>
      </div>
      <div style="font-size:11.5px;font-weight:700;color:var(--ink-muted);line-height:1.45;">收穫：${r.rewardPreview}</div>
      <button type="button" class="cook-btn" ${selectedExpPigUids.length === 0 ? 'disabled' : ''}>
        ${selectedExpPigUids.length > 0 ? `🎈 派出 ${selectedExpPigUids.length} 隻夥伴搭乘熱氣球出發！` : '請先從上方挑選至少 1 隻牧場夥伴'}
      </button>
    `;
    card.addEventListener('click', (ev) => {
      if (ev.target.tagName === 'BUTTON') return;
      selectedExpRouteId = rid;
      renderRanchExpeditionTab();
    });
    card.querySelector('button').addEventListener('click', () => {
      if (selectedExpPigUids.length === 0) return;
      startExpedition(rid, [...selectedExpPigUids]);
    });
    contentEl.appendChild(card);
  });
}

function startExpedition(routeId, pigUids) {
  const route = EXPEDITION_ROUTES_DB[routeId];
  if (!route || !Array.isArray(pigUids) || pigUids.length === 0 || state.expedition) return;
  const now = Date.now();
  state.expedition = {
    routeId,
    pigUids: pigUids.slice(0, 3),
    startTime: now,
    endTime: now + route.durationSec * 1000
  };
  selectedExpPigUids = [];
  SoundFX.catchWin();
  triggerHaptic([25, 20, 40]);
  saveGameState(true);
  updateRanchExpBadge();
  renderRanchExpeditionTab();
  renderRanchLists();
  showToast(`🎈 熱氣球升空！小隊已出發前往【${route.name}】！`);
}

function claimExpeditionRewards() {
  if (!state.expedition) return;
  if (Date.now() < state.expedition.endTime) return;

  const route = EXPEDITION_ROUTES_DB[state.expedition.routeId] || EXPEDITION_ROUTES_DB.sunlit_grove;
  const pigs = (state.expedition.pigUids || []).map(uid => findPiggyByUid(uid)).filter(Boolean);
  const lootParts = [];

  if (route.rewards.sweetBerries) {
    state.bag.sweetBerries += route.rewards.sweetBerries;
    lootParts.push(`🫐 香甜漿果×${route.rewards.sweetBerries}`);
  }
  if (route.rewards.wildTruffles) {
    state.bag.wildTruffles += route.rewards.wildTruffles;
    lootParts.push(`🌰 野生松露×${route.rewards.wildTruffles}`);
  }
  if (route.rewards.truffles) {
    state.bag.truffles += route.rewards.truffles;
    lootParts.push(`🍙 香甜松露×${route.rewards.truffles}`);
  }
  if (route.rewards.miracleFruits) {
    state.bag.miracleFruits += route.rewards.miracleFruits;
    lootParts.push(`🌟 奇蹟果實×${route.rewards.miracleFruits}`);
  }
  if (route.rewards.shinyIncense) {
    state.bag.shinyIncense = (state.bag.shinyIncense || 0) + route.rewards.shinyIncense;
    lootParts.push(`🌸 閃光香薰×${route.rewards.shinyIncense}`);
  }
  if (route.rewards.goldTruffle) {
    state.bag.heldItems.gold_truffle = (state.bag.heldItems.gold_truffle || 0) + route.rewards.goldTruffle;
    lootParts.push(`🍄 黃金松露×${route.rewards.goldTruffle}`);
  }

  if (Math.random() < (route.stoneChance || 0)) {
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    state.bag.evoStones[stId] = (state.bag.evoStones[stId] || 0) + 1;
    const st = EVO_STONES_DB[stId];
    lootParts.push(`${st.icon} ${st.name}×1`);
  }

  const evoNames = [];
  pigs.forEach(p => {
    const res = awardPiggyXp(p, route.xp, true);
    if (res.evolvedToName) evoNames.push(res.evolvedToName);
  });
  if (evoNames.length > 0) lootParts.push(`✨ 進化成【${evoNames.join('、')}】`);
  lootParts.push(`EXP +${route.xp}`);

  const lines = generateExpeditionDiary(route, pigs);
  if (!Array.isArray(state.expeditionDiary)) state.expeditionDiary = [];
  state.expeditionDiary.unshift({
    routeIcon: route.icon,
    routeName: route.name,
    lines,
    lootText: lootParts.join(' · '),
    claimedAt: Date.now()
  });
  state.expeditionDiary = state.expeditionDiary.slice(0, 5);

  state.expedition = null;
  SoundFX.evolve();
  triggerHaptic([35, 30, 55]);
  updateRanchExpBadge();
  updateExploreHud();
  syncRanchActors();
  renderRanchLists();
  renderRanchExpeditionTab();
  saveGameState(true);
  if (typeof checkAchievements === 'function') checkAchievements();
  showToast(`🎈 遠征滿載而歸！獲得 ${lootParts.join('、')}！`);
  processPendingSkillLearns();
}

/* -------------------------------------------------------------------------
   9.9 地圖隨機事件：「神秘旅行浣熊商人」商店互動系統 (v4.0)
   ------------------------------------------------------------------------- */
let selectedRaccoonPigUid = null;

function openRaccoonModal() {
  if (!state.raccoonMerchant) return;
  player.path = [];
  player.targetPin = null;
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length > 0 && !allPigs.some(p => p.uid === selectedRaccoonPigUid)) {
    selectedRaccoonPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  SoundFX.tap();
  renderRaccoonModal();
  document.getElementById('raccoon-modal').classList.remove('hidden');
}

function renderRaccoonModal() {
  const walletEl = document.getElementById('raccoon-wallet-bar');
  const stripEl = document.getElementById('raccoon-pig-strip');
  const listEl = document.getElementById('raccoon-shop-list');
  if (!walletEl || !stripEl || !listEl) return;

  const goldCount = state.bag.heldItems?.gold_truffle || 0;
  walletEl.innerHTML = `
    <span>🌰 野生松露 ×${state.bag.wildTruffles}</span>
    <span>🍄 黃金松露 ×${goldCount}</span>
    <span>📍 僅限本輪出現</span>
  `;

  const allPigs = [...state.party, ...state.ranchPigs];
  let targetPig = findPiggyByUid(selectedRaccoonPigUid) || allPigs[0];
  if (targetPig) selectedRaccoonPigUid = targetPig.uid;

  stripEl.innerHTML = '';
  allPigs.forEach(pig => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (pig.uid === targetPig?.uid ? ' selected' : '');
    chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${pig.isShiny ? '✨' : ''}${pig.name}${pig.isGiant ? '🧪' : ''}</span>`;
    renderPiggyPortrait(chip.querySelector('canvas'), pig.speciesId, 40, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      selectedRaccoonPigUid = pig.uid;
      renderRaccoonModal();
    });
    stripEl.appendChild(chip);
  });

  listEl.innerHTML = '';
  RACCOON_SHOP_ITEMS.forEach(item => {
    const reqWild = item.cost.wildTruffles || 0;
    const reqGold = item.cost.goldTruffle || 0;
    const affordable = state.bag.wildTruffles >= reqWild && goldCount >= reqGold;
    const alreadyGiant = item.id === 'giant_potion' && targetPig?.isGiant;

    const costBadges = [];
    if (reqWild > 0) costBadges.push(`<span class="recipe-cost-pill ${state.bag.wildTruffles < reqWild ? 'missing' : ''}">🌰 野生松露 ${state.bag.wildTruffles}/${reqWild}</span>`);
    if (reqGold > 0) costBadges.push(`<span class="recipe-cost-pill ${goldCount < reqGold ? 'missing' : ''}">🍄 黃金松露 ${goldCount}/${reqGold}</span>`);

    const card = document.createElement('div');
    card.className = 'recipe-card';
    card.innerHTML = `
      <div class="recipe-head">
        <div style="font-size:15px;font-weight:900;">${item.icon} ${item.name}</div>
        <div class="recipe-cost-row">${costBadges.join('')}</div>
      </div>
      <div style="font-size:12px;font-weight:700;color:var(--ink-muted);line-height:1.45;">${item.desc}</div>
      <button type="button" class="cook-btn" ${!affordable || alreadyGiant ? 'disabled' : ''}>
        ${alreadyGiant ? `${targetPig.name} 已經喝過巨大化藥水囉！`
          : !affordable ? '松露數量不足'
          : item.id === 'mystery_egg' ? '🥚 買下並立刻現場孵化！'
          : `${item.icon} 購買並對 ${targetPig ? targetPig.name : '夥伴'} 使用`}
      </button>
    `;
    card.querySelector('button').addEventListener('click', () => buyRaccoonItem(item.id));
    listEl.appendChild(card);
  });
}

function buyRaccoonItem(itemId) {
  const item = RACCOON_SHOP_ITEMS.find(i => i.id === itemId);
  if (!item) return;
  const reqWild = item.cost.wildTruffles || 0;
  const reqGold = item.cost.goldTruffle || 0;
  const goldCount = state.bag.heldItems?.gold_truffle || 0;
  if (state.bag.wildTruffles < reqWild || goldCount < reqGold) {
    showToast('🌰 松露數量不足喔！');
    return;
  }

  const targetPig = findPiggyByUid(selectedRaccoonPigUid) || getLeadPiggy();
  if (item.id === 'giant_potion') {
    if (!targetPig || targetPig.isGiant) return;
    state.bag.wildTruffles -= reqWild;
    if (reqGold > 0) state.bag.heldItems.gold_truffle -= reqGold;
    targetPig.isGiant = true;
    SoundFX.evolve();
    triggerHaptic([35, 25, 60]);
    showToast(`🧪 咕嚕咕嚕！${targetPig.name} 永久巨大化（1.3×體型）了！`);
  } else if (item.id === 'rainbow_dye') {
    if (!targetPig) return;
    state.bag.wildTruffles -= reqWild;
    if (reqGold > 0) state.bag.heldItems.gold_truffle -= reqGold;
    const oldHue = targetPig.rainbowHue || 0;
    let nextHue = 35 + Math.floor(Math.random() * 290);
    if (Math.abs(nextHue - oldHue) < 30) nextHue = ((oldHue + 120) % 320) + 20;
    targetPig.rainbowHue = nextHue;
    SoundFX.catchWin();
    triggerHaptic([25, 30, 45]);
    showToast(`🎨 彩虹染色完成！${targetPig.name} 換上了全新奇幻色調！`);
  } else if (item.id === 'mystery_egg') {
    state.bag.wildTruffles -= reqWild;
    if (reqGold > 0) state.bag.heldItems.gold_truffle -= reqGold;
    const spId = RACCOON_EGG_POOL[Math.floor(Math.random() * RACCOON_EGG_POOL.length)];
    const isShiny = Math.random() < 0.15;
    const lv = 6 + Math.floor(Math.random() * 5);
    const hatched = createPiggyInstance(spId, lv, isShiny);
    hatched.bonusAtk += 2;
    hatched.bonusSpd += 2;
    recalcPiggyStats(hatched, true);
    state.dexSeen.add(hatched.speciesId);
    state.dexCaught.add(hatched.speciesId);
    if (hatched.isShiny) state.dexShiny.add(hatched.speciesId);
    state.stats.catches = (state.stats.catches || 0) + 1;

    let destMsg = '';
    if (state.party.length < MAX_PARTY_SIZE) {
      state.party.push(hatched);
      destMsg = '已加入隨行隊伍';
    } else {
      state.ranchPigs.push(hatched);
      destMsg = '已送往牧場休息';
    }
    SoundFX.evolve();
    triggerHaptic([40, 30, 60]);
    showToast(`🥚 喀啦！孵化出【${hatched.isShiny ? '✨閃光 ' : ''}${hatched.name} Lv.${hatched.level}】（攻速+2）！${destMsg}！`);
  }

  updateExploreHud();
  refreshTitleScreen();
  saveGameState(true);
  if (typeof checkAchievements === 'function') checkAchievements();
  renderRaccoonModal();
}

document.getElementById('btn-close-raccoon').addEventListener('click', () => {
  SoundFX.tap();
  player.raccoonPromptCooldown = 3.5;
  document.getElementById('raccoon-modal').classList.add('hidden');
});

/* -------------------------------------------------------------------------
   9.10 「奇幻生態拍立得相機」與隱藏收集相簿系統 (v4.0)
   ------------------------------------------------------------------------- */
let cameraMode = false;

function updateCameraUI() {
  const btn = document.getElementById('btn-toggle-camera');
  const vf = document.getElementById('camera-viewfinder');
  const progEl = document.getElementById('camera-vf-progress');
  if (btn) {
    btn.classList.toggle('active', cameraMode);
    btn.setAttribute('aria-pressed', cameraMode ? 'true' : 'false');
    btn.textContent = cameraMode ? '📷 關閉' : '📷 拍照';
  }
  if (vf) {
    vf.classList.toggle('hidden', !cameraMode);
  }
  if (progEl) {
    const threeStars = (state.photoAlbum || []).filter(p => p.stars >= 3).length;
    progEl.textContent = `★3 相片 ${threeStars} 張`;
  }
}

function toggleCameraMode(forceState) {
  cameraMode = typeof forceState === 'boolean' ? forceState : !cameraMode;
  updateCameraUI();
  if (cameraMode && state.mode === 'EXPLORE') {
    showToast('📷 相機觀景窗開啟！點擊野生夥伴（做特別動作時拍可得 ★★★）！');
  }
}

function drawPolaroidFrame(canvas, photo) {
  if (!canvas || !photo) return;
  const size = 150;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const night = isNightMode();
  const sky = ctx.createLinearGradient(0, 0, 0, size * 0.58);
  sky.addColorStop(0, night ? '#272E62' : '#BFE6FA');
  sky.addColorStop(1, night ? '#48548C' : '#EEF8DF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size, size * 0.62);

  ctx.fillStyle = night ? '#4A7250' : '#96CE7B';
  ctx.fillRect(0, size * 0.58, size, size * 0.42);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath(); ctx.ellipse(34, 28, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(116, 22, 16, 7, 0, 0, Math.PI * 2); ctx.fill();

  drawPiggy(ctx, photo.speciesId, size * 0.5, size * 0.56, 1.48, {
    isShiny: Boolean(photo.isShiny),
    facing: 1,
    time: 1.2,
    nightMode: night,
    specialAction: photo.specialAction || null
  });
}

function snapWildPhoto(wp) {
  if (!wp || !wp.active) return;
  SoundFX.shutter();
  triggerHaptic([20, 30]);

  const flashEl = document.getElementById('camera-flash-overlay');
  if (flashEl) {
    flashEl.classList.add('active');
    setTimeout(() => flashEl.classList.remove('active'), 220);
  }

  const sp = SPECIES_DB[wp.speciesId] || SPECIES_DB.mushroom;
  state.dexSeen.add(sp.id);

  const act = wp.specialAction || null;
  let stars = 1;
  if (act) stars = 3;
  else if (wp.isShiny || Math.random() < 0.45) stars = 2;

  const actInfo = act ? WILD_SPECIAL_ACTIONS[act] : null;
  const caption = actInfo
    ? `${wp.isShiny ? '✨' : ''}${sp.name} · ${actInfo.icon} ${actInfo.label}`
    : `${wp.isShiny ? '✨' : ''}${sp.name} · 野生散步瞬間`;

  if (!Array.isArray(state.photoAlbum)) state.photoAlbum = [];
  const existing = state.photoAlbum.find(p => p.speciesId === sp.id);
  let rewardText = '';

  if (!existing) {
    state.photoAlbum.push({
      speciesId: sp.id,
      stars,
      isShiny: Boolean(wp.isShiny),
      specialAction: act,
      caption,
      caughtAt: Date.now()
    });
    rewardText = stars >= 3
      ? '✨ 首拍就抓到 ★★★ 珍稀特別動作寫真！已收錄生態相簿！'
      : '📸 首次拍到這個物種！下次等牠做特別動作再拍可升級 ★★★！';
  } else {
    if (stars > existing.stars || (stars === existing.stars && act && !existing.specialAction)) {
      existing.stars = stars;
      existing.specialAction = act || existing.specialAction;
      existing.isShiny = existing.isShiny || Boolean(wp.isShiny);
      existing.caption = caption;
      existing.caughtAt = Date.now();
      rewardText = '🌟 成功刷新了這隻夥伴的最佳拍立得星等紀錄！';
    } else {
      rewardText = '📷 已收錄至生態相簿（目前最高紀錄：' + '★'.repeat(existing.stars) + '）';
    }
  }

  const threeStarCount = state.photoAlbum.filter(p => p.stars >= 3).length;
  const milestoneTier = Math.floor(threeStarCount / 5);
  if (milestoneTier > (state.photoRewardsClaimed || 0)) {
    state.photoRewardsClaimed = milestoneTier;
    state.bag.miracleFruits += 1;
    state.bag.shinyIncense = (state.bag.shinyIncense || 0) + 1;
    const stId = EVO_STONE_ORDER[Math.floor(Math.random() * EVO_STONE_ORDER.length)];
    state.bag.evoStones[stId] = (state.bag.evoStones[stId] || 0) + 1;
    const st = EVO_STONES_DB[stId];
    rewardText += ` 🎁 達成 ${threeStarCount} 張 ★★★ 里程碑！獲得 🌟奇蹟果實×1、🌸閃光香薰×1、${st.icon}${st.name}×1！`;
  }

  updateCameraUI();
  updateExploreHud();
  saveGameState(true);

  const previewPhoto = {
    speciesId: sp.id,
    stars,
    isShiny: Boolean(wp.isShiny),
    specialAction: act,
    caption
  };
  openPhotoResultModal(previewPhoto, rewardText);
}

function openPhotoResultModal(photo, rewardText) {
  const modal = document.getElementById('photo-result-modal');
  if (!modal) return;
  drawPolaroidFrame(document.getElementById('photo-result-canvas'), photo);
  document.getElementById('photo-result-stars').textContent = '★'.repeat(photo.stars) + '☆'.repeat(3 - photo.stars);
  document.getElementById('photo-result-caption').textContent = photo.caption;
  document.getElementById('photo-result-reward').textContent = rewardText;
  modal.classList.remove('hidden');
}

document.getElementById('btn-toggle-camera').addEventListener('click', () => {
  SoundFX.tap();
  toggleCameraMode();
});

document.getElementById('btn-close-photo-result').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('photo-result-modal').classList.add('hidden');
});
document.getElementById('btn-photo-result-ok').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('photo-result-modal').classList.add('hidden');
});

function openAlbumModal() {
  renderAlbumModal();
  document.getElementById('album-modal').classList.remove('hidden');
}

function renderAlbumModal() {
  const list = state.photoAlbum || [];
  const threeStars = list.filter(p => p.stars >= 3).length;
  const nextGoal = ((state.photoRewardsClaimed || 0) + 1) * 5;
  const summaryEl = document.getElementById('album-summary-label');
  if (summaryEl) {
    summaryEl.textContent = `已收藏 ${list.length}/${TOTAL_SPECIES_COUNT} 種寫真 · ★★★ 共 ${threeStars} 張（下個獎勵目標：${nextGoal} 張）`;
  }

  const mileEl = document.getElementById('album-milestone-card');
  if (mileEl) {
    const pct = Math.min(100, Math.round(((threeStars % 5) / 5) * 100));
    mileEl.innerHTML = `
      <div class="exp-route-card" style="background:linear-gradient(135deg,#FFF9EB,#FFEFD1);">
        <div style="display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:900;">
          <span>📸 生態攝影師進度</span>
          <span class="tabular-nums">${threeStars} / ${nextGoal} 張 ★★★</span>
        </div>
        <div class="exp-progress-track"><div class="exp-progress-fill" style="width:${threeStars >= nextGoal ? 100 : pct}%;"></div></div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);">
          每拍滿 5 張 ★★★ 特別動作寫真，自動贈送【🌟 奇蹟果實 ＋ 🌸 閃光香薰 ＋ 💎 隨機進化石】！
        </div>
      </div>
    `;
  }

  const gridEl = document.getElementById('album-grid');
  if (!gridEl) return;
  gridEl.innerHTML = '';

  if (list.length === 0) {
    gridEl.innerHTML = '<div class="ranch-empty-box" style="grid-column:1/-1;">相簿還是空的！在地圖右側點擊【📷 拍照】，接著點擊野生夥伴即可拍立得喔！</div>';
    return;
  }

  const sorted = [...list].sort((a, b) => (b.stars - a.stars) || ((b.caughtAt || 0) - (a.caughtAt || 0)));
  sorted.forEach(photo => {
    const card = document.createElement('div');
    card.className = 'polaroid-card';
    card.innerHTML = `
      <div class="polaroid-frame">
        <canvas width="150" height="150" style="width:100%;height:100%;"></canvas>
      </div>
      <div style="font-size:13px;color:#E59B1B;letter-spacing:1px;">${'★'.repeat(photo.stars)}${'☆'.repeat(3 - photo.stars)}</div>
      <div style="font-size:11px;font-weight:900;color:var(--ink-main);line-height:1.25;">${photo.caption}</div>
    `;
    drawPolaroidFrame(card.querySelector('canvas'), photo);
    gridEl.appendChild(card);
  });
}

document.getElementById('btn-open-album').addEventListener('click', () => {
  SoundFX.tap();
  openAlbumModal();
});
document.getElementById('btn-close-album').addEventListener('click', () => {
  SoundFX.tap();
  document.getElementById('album-modal').classList.add('hidden');
});

/* -------------------------------------------------------------------------
   9.11 「DIY 奇幻美容院」（手繪 64×64 專屬裝飾）(v4.5)
   ------------------------------------------------------------------------- */
let selectedSalonPigUid = null;
let salonActiveColor = DIY_SALON_COLORS[0].hex;
let salonEraser = false;
let salonSlot = 'hat';
let salonDrawing = false;
let salonLastPos = null;

function updateSalonPreview() {
  const cvs = document.getElementById('salon-preview-canvas');
  const diyCanvas = document.getElementById('diy-salon-canvas');
  const pig = findPiggyByUid(selectedSalonPigUid);
  if (!cvs || !pig || !diyCanvas) return;
  let dataUrl = null;
  try {
    dataUrl = diyCanvas.toDataURL('image/png');
  } catch (_) {}
  renderPiggyPortrait(cvs, pig.speciesId, 52, pig.isShiny, pig.accessory, {
    ...getPigRenderOpts(pig),
    diyAccessoryDataUrl: dataUrl,
    diyAccessorySlot: salonSlot
  });
}

function loadPigDiyToCanvas(pig) {
  const diyCanvas = document.getElementById('diy-salon-canvas');
  if (!diyCanvas) return;
  const ctx = diyCanvas.getContext('2d');
  ctx.clearRect(0, 0, 64, 64);
  if (pig && pig.diyAccessoryDataUrl) {
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, 64, 64);
      ctx.drawImage(img, 0, 0, 64, 64);
      updateSalonPreview();
    };
    img.src = pig.diyAccessoryDataUrl;
  } else {
    updateSalonPreview();
  }
}

function renderDiySalonTab() {
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length === 0) return;
  if (!allPigs.some(p => p.uid === selectedSalonPigUid)) {
    selectedSalonPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  const pig = findPiggyByUid(selectedSalonPigUid) || allPigs[0];
  selectedSalonPigUid = pig.uid;
  salonSlot = pig.diyAccessorySlot === 'cheek' ? 'cheek' : 'hat';

  const strip = document.getElementById('salon-pig-strip');
  if (strip) {
    strip.innerHTML = '';
    allPigs.forEach(p => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'kitchen-pig-chip' + (p.uid === pig.uid ? ' selected' : '');
      chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${p.isShiny ? '✨' : ''}${p.name}</span>`;
      renderPiggyPortrait(chip.querySelector('canvas'), p.speciesId, 40, p.isShiny, p.accessory, getPigRenderOpts(p));
      chip.addEventListener('click', () => {
        SoundFX.tap();
        selectedSalonPigUid = p.uid;
        renderDiySalonTab();
      });
      strip.appendChild(chip);
    });
  }

  const label = document.getElementById('salon-target-label');
  if (label) label.textContent = `🎨 為【${pig.name}】手繪專屬裝飾`;

  const palRow = document.getElementById('salon-palette-row');
  if (palRow) {
    palRow.innerHTML = '';
    DIY_SALON_COLORS.forEach(c => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'salon-swatch' + (!salonEraser && salonActiveColor === c.hex ? ' active' : '');
      btn.style.background = c.hex;
      btn.setAttribute('aria-label', c.label);
      btn.addEventListener('click', () => {
        SoundFX.tap();
        salonEraser = false;
        salonActiveColor = c.hex;
        renderSalonPaletteState();
      });
      palRow.appendChild(btn);
    });
    const erBtn = document.createElement('button');
    erBtn.type = 'button';
    erBtn.className = 'salon-eraser-btn' + (salonEraser ? ' active' : '');
    erBtn.textContent = '🧽 橡皮擦';
    erBtn.addEventListener('click', () => {
      SoundFX.tap();
      salonEraser = true;
      renderSalonPaletteState();
    });
    palRow.appendChild(erBtn);
  }

  document.getElementById('btn-salon-slot-hat').classList.toggle('active', salonSlot === 'hat');
  document.getElementById('btn-salon-slot-cheek').classList.toggle('active', salonSlot === 'cheek');
  loadPigDiyToCanvas(pig);
}

function renderSalonPaletteState() {
  const palRow = document.getElementById('salon-palette-row');
  if (!palRow) return;
  const swatches = palRow.querySelectorAll('.salon-swatch');
  swatches.forEach((el, idx) => {
    const col = DIY_SALON_COLORS[idx]?.hex;
    el.classList.toggle('active', !salonEraser && salonActiveColor === col);
  });
  const er = palRow.querySelector('.salon-eraser-btn');
  if (er) er.classList.toggle('active', salonEraser);
}

(function bindDiySalonControls() {
  const diyCanvas = document.getElementById('diy-salon-canvas');
  if (!diyCanvas) return;
  const ctx = diyCanvas.getContext('2d');

  const getCanvasCoord = (e) => {
    const rect = diyCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(63, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 64));
    const y = Math.max(0, Math.min(63, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 64));
    return { x, y };
  };

  const paintStroke = (from, to) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = salonEraser ? 7 : 4.5;
    if (salonEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = salonActiveColor;
    }
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x + 0.01, to.y + 0.01);
    ctx.stroke();
    ctx.restore();
  };

  diyCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try { diyCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    salonDrawing = true;
    const pos = getCanvasCoord(e);
    salonLastPos = pos;
    paintStroke(pos, pos);
    updateSalonPreview();
  });

  diyCanvas.addEventListener('pointermove', (e) => {
    if (!salonDrawing) return;
    e.preventDefault();
    const pos = getCanvasCoord(e);
    paintStroke(salonLastPos || pos, pos);
    salonLastPos = pos;
    updateSalonPreview();
  });

  const endPaint = () => {
    salonDrawing = false;
    salonLastPos = null;
  };
  diyCanvas.addEventListener('pointerup', endPaint);
  diyCanvas.addEventListener('pointercancel', endPaint);

  document.getElementById('btn-salon-slot-hat').addEventListener('click', () => {
    SoundFX.tap();
    salonSlot = 'hat';
    document.getElementById('btn-salon-slot-hat').classList.add('active');
    document.getElementById('btn-salon-slot-cheek').classList.remove('active');
    updateSalonPreview();
  });

  document.getElementById('btn-salon-slot-cheek').addEventListener('click', () => {
    SoundFX.tap();
    salonSlot = 'cheek';
    document.getElementById('btn-salon-slot-hat').classList.remove('active');
    document.getElementById('btn-salon-slot-cheek').classList.add('active');
    updateSalonPreview();
  });

  document.getElementById('btn-salon-clear').addEventListener('click', () => {
    SoundFX.tap();
    ctx.clearRect(0, 0, 64, 64);
    updateSalonPreview();
  });

  document.getElementById('btn-salon-remove').addEventListener('click', () => {
    const pig = findPiggyByUid(selectedSalonPigUid);
    if (!pig) return;
    pig.diyAccessoryDataUrl = null;
    ctx.clearRect(0, 0, 64, 64);
    SoundFX.tap();
    updateSalonPreview();
    syncRanchActors();
    renderRanchLists();
    updateExploreHud();
    saveGameState(true);
    showToast(`🧽 已卸下 ${pig.name} 的手繪塗鴉裝飾！`);
  });

  document.getElementById('btn-salon-save').addEventListener('click', () => {
    const pig = findPiggyByUid(selectedSalonPigUid);
    if (!pig) return;
    const pixels = ctx.getImageData(0, 0, 64, 64).data;
    let hasInk = false;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 12) { hasInk = true; break; }
    }
    if (!hasInk) {
      showToast('畫布上還是空的喔！先用手指畫一頂頭飾或愛心圖騰吧！');
      return;
    }
    pig.diyAccessoryDataUrl = diyCanvas.toDataURL('image/png');
    pig.diyAccessorySlot = salonSlot;
    SoundFX.evolve();
    triggerHaptic([25, 25, 45]);
    syncRanchActors();
    renderRanchLists();
    updateExploreHud();
    refreshTitleScreen();
    saveGameState(true);
    showToast(`🎨 ${pig.name} 戴上了你親手畫的獨一無二【${salonSlot === 'hat' ? '頭頂裝飾' : '臉頰圖騰'}】！`);
  });
})();

/* -------------------------------------------------------------------------
   9.12A Oinklings 森林障礙大賽跑小遊戲 (v4.5)
   ------------------------------------------------------------------------- */
const raceState = {
  active: false,
  finished: false,
  selectedPigUid: null,
  trackLength: 1000,
  cheerCooldown: 0,
  cheerBoost: 0,
  racers: [],
  obstacles: []
};

const raceCanvas = document.getElementById('race-canvas');
const raceCtx = raceCanvas ? raceCanvas.getContext('2d') : null;

function openRaceModal() {
  const allPigs = [...state.party, ...state.ranchPigs];
  if (allPigs.length === 0) return;
  if (!allPigs.some(p => p.uid === raceState.selectedPigUid)) {
    raceState.selectedPigUid = getLeadPiggy()?.uid || allPigs[0].uid;
  }
  raceState.active = false;
  raceState.finished = false;
  renderRaceSetup();
  document.getElementById('race-modal').classList.remove('hidden');
  resizeCanvases();
}

function renderRaceSetup() {
  const allPigs = [...state.party, ...state.ranchPigs];
  const pig = findPiggyByUid(raceState.selectedPigUid) || allPigs[0];
  if (!pig) return;
  raceState.selectedPigUid = pig.uid;

  document.getElementById('race-select-section').classList.remove('hidden');
  document.getElementById('btn-race-start').classList.remove('hidden');
  document.getElementById('btn-race-cheer').classList.add('hidden');

  const strip = document.getElementById('race-pig-strip');
  strip.innerHTML = '';
  allPigs.forEach(p => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (p.uid === pig.uid ? ' selected' : '');
    chip.innerHTML = `<canvas width="40" height="40" style="width:40px;height:40px;"></canvas><span>${p.isShiny ? '✨' : ''}${p.name}</span>`;
    renderPiggyPortrait(chip.querySelector('canvas'), p.speciesId, 40, p.isShiny, p.accessory, getPigRenderOpts(p));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      raceState.selectedPigUid = p.uid;
      renderRaceSetup();
    });
    strip.appendChild(chip);
  });

  const trait = TRAITS_DB[pig.trait] || TRAITS_DB.jolly;
  const perks = [
    `速度值 ${pig.spd}`,
    `性格：${trait.icon}${trait.name}${pig.trait === 'timid' ? '(跑速微增)' : pig.trait === 'calm' ? '(穩跳木欄)' : pig.trait === 'glutton' ? '(偶爾偷吃)' : ''}`
  ];
  if (pig.isGiant) perks.push('🧪巨大化(踩扁木欄減速減半)');
  document.getElementById('race-racer-preview').textContent = `🏃 選手【${pig.name}】· ${perks.join(' · ')}`;
  document.getElementById('race-status-text').textContent = '賽道上有加速草地🌿、泥巴坑🟤與小木欄🪵！第一名獲得【🏆 賽跑黃金獎盃】！';

  // 預先準備待跑陣容以便預覽賽道
  initRaceRunners(pig);
}

function initRaceRunners(playerPig) {
  const npcPool = [...RACE_NPC_POOL];
  for (let i = npcPool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [npcPool[i], npcPool[j]] = [npcPool[j], npcPool[i]];
  }
  const chosenNpcs = npcPool.slice(0, 3);

  raceState.obstacles = [
    { type: 'boost', x: 165 },
    { type: 'hurdle', x: 290 },
    { type: 'mud', x: 420 },
    { type: 'boost', x: 540 },
    { type: 'hurdle', x: 675 },
    { type: 'mud', x: 795 },
    { type: 'boost', x: 900 }
  ];

  const makeRunner = (info, lane, isPlayer) => ({
    lane,
    isPlayer,
    speciesId: info.speciesId,
    name: info.name,
    spd: info.spd,
    trait: info.trait,
    isGiant: Boolean(info.isGiant),
    renderOpts: info.renderOpts || {},
    x: 24,
    jumpTimer: 0,
    mudTimer: 0,
    boostTimer: 0,
    finishedAt: null
  });

  raceState.racers = [
    makeRunner({
      speciesId: playerPig.speciesId,
      name: playerPig.name,
      spd: playerPig.spd,
      trait: playerPig.trait,
      isGiant: playerPig.isGiant,
      renderOpts: getPigRenderOpts(playerPig)
    }, 0, true),
    ...chosenNpcs.map((n, idx) => makeRunner({
      speciesId: n.speciesId,
      name: n.name,
      spd: Math.max(playerPig.spd - 2, n.baseSpd + Math.floor(playerPig.level * 0.45)),
      trait: n.trait,
      isGiant: false,
      renderOpts: {}
    }, idx + 1, false))
  ];
}

function startRaceGame() {
  const pig = findPiggyByUid(raceState.selectedPigUid) || getLeadPiggy();
  if (!pig) return;
  initRaceRunners(pig);
  raceState.active = true;
  raceState.finished = false;
  raceState.cheerCooldown = 0;
  raceState.cheerBoost = 0;
  raceState.startTime = performance.now();

  document.getElementById('race-select-section').classList.add('hidden');
  document.getElementById('btn-race-start').classList.add('hidden');
  document.getElementById('btn-race-cheer').classList.remove('hidden');
  document.getElementById('btn-race-cheer').disabled = false;
  document.getElementById('race-status-text').textContent = '🏁 預備——跑！快點下方【📣 加油打氣】幫愛寵衝刺！';
  SoundFX.catchWin();
}

function updateAndDrawRace(dt, time) {
  if (!raceCanvas || !raceCtx) return;
  const rect = raceCanvas.getBoundingClientRect();
  const w = rect.width || 340;
  const h = rect.height || 180;
  const ctx = raceCtx;

  if (raceState.active && !raceState.finished) {
    if (raceState.cheerCooldown > 0) raceState.cheerCooldown = Math.max(0, raceState.cheerCooldown - dt);
    if (raceState.cheerBoost > 0) raceState.cheerBoost = Math.max(0, raceState.cheerBoost - dt);

    const cheerBtn = document.getElementById('btn-race-cheer');
    const cheerFill = document.getElementById('race-cheer-fill');
    if (cheerFill) {
      const readyPct = raceState.cheerCooldown <= 0 ? 100 : Math.max(0, (1 - raceState.cheerCooldown / 3.8) * 100);
      cheerFill.style.width = `${readyPct.toFixed(0)}%`;
    }
    if (cheerBtn) cheerBtn.disabled = raceState.cheerCooldown > 0;

    let finishedCount = 0;
    raceState.racers.forEach(r => {
      if (r.finishedAt !== null) { finishedCount++; return; }
      const prevX = r.x;
      if (r.mudTimer > 0) r.mudTimer = Math.max(0, r.mudTimer - dt);
      if (r.boostTimer > 0) r.boostTimer = Math.max(0, r.boostTimer - dt);
      if (r.jumpTimer > 0) r.jumpTimer = Math.max(0, r.jumpTimer - dt);

      let speedPx = 68 + Math.min(48, r.spd * 2.1);
      if (r.trait === 'timid' || r.trait === 'jolly') speedPx *= 1.05;
      if (r.trait === 'glutton' && Math.sin(time * 2.3 + r.lane) > 0.94) speedPx *= 0.84;
      if (r.isPlayer && raceState.cheerBoost > 0) speedPx *= 1.52;
      if (r.boostTimer > 0) speedPx *= 1.42;
      if (r.mudTimer > 0) speedPx *= 0.56;

      r.x += speedPx * dt;

      raceState.obstacles.forEach(obs => {
        if (prevX < obs.x && r.x >= obs.x) {
          if (obs.type === 'boost') {
            r.boostTimer = 0.95;
          } else if (obs.type === 'mud') {
            r.mudTimer = 0.9;
          } else if (obs.type === 'hurdle') {
            const clearChance = r.trait === 'calm' ? 0.72 : 0.45;
            if (Math.random() < clearChance) {
              r.jumpTimer = 0.42;
            } else {
              r.mudTimer = r.isGiant ? 0.32 : 0.72;
              r.jumpTimer = 0.35;
            }
          }
        }
      });

      if (r.x >= raceState.trackLength) {
        r.x = raceState.trackLength;
        r.finishedAt = performance.now();
        finishedCount++;
      }
    });

    const sorted = [...raceState.racers].sort((a, b) => {
      if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt !== null) return -1;
      if (b.finishedAt !== null) return 1;
      return b.x - a.x;
    });
    const myRank = sorted.findIndex(r => r.isPlayer) + 1;
    const statusEl = document.getElementById('race-status-text');
    if (statusEl) {
      statusEl.textContent = `🏃 目前暫居第 ${myRank} 名 · 距離終點 ${Math.max(0, Math.round((raceState.trackLength - raceState.racers[0].x) / 10))}m`;
    }

    if (raceState.racers[0].finishedAt !== null || finishedCount === raceState.racers.length) {
      finishRace(sorted);
    }
  }

  // 繪製橫向捲軸賽道
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#D7F1FF';
  ctx.fillRect(0, 0, w, h * 0.25);
  ctx.fillStyle = '#97D27D';
  ctx.fillRect(0, h * 0.22, w, h * 0.78);

  const playerX = raceState.racers[0]?.x || 24;
  const camX = Math.max(0, Math.min(raceState.trackLength - w + 90, playerX - w * 0.28));

  const laneH = (h - h * 0.26) / 4;
  for (let i = 0; i < 4; i++) {
    const ly = h * 0.24 + i * laneH;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 244, 214, 0.45)' : 'rgba(255, 232, 186, 0.32)';
    ctx.fillRect(0, ly, w, laneH - 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ly + laneH - 1); ctx.lineTo(w, ly + laneH - 1); ctx.stroke();
  }

  // 終點線
  const finishScreenX = raceState.trackLength - camX;
  if (finishScreenX >= -20 && finishScreenX <= w + 20) {
    for (let ry = h * 0.24; ry < h; ry += 10) {
      ctx.fillStyle = Math.floor(ry / 10) % 2 === 0 ? '#2D2522' : '#FFFFFF';
      ctx.fillRect(finishScreenX, ry, 8, 10);
    }
  }

  // 賽道障礙與加速草地
  raceState.obstacles.forEach(obs => {
    const sx = obs.x - camX;
    if (sx < -40 || sx > w + 40) return;
    for (let i = 0; i < 4; i++) {
      const cy = h * 0.24 + i * laneH + laneH * 0.54;
      if (obs.type === 'boost') {
        ctx.fillStyle = 'rgba(72, 205, 112, 0.85)';
        ctx.beginPath(); ctx.ellipse(sx, cy + 5, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
      } else if (obs.type === 'mud') {
        ctx.fillStyle = 'rgba(130, 86, 52, 0.88)';
        ctx.beginPath(); ctx.ellipse(sx, cy + 5, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
      } else if (obs.type === 'hurdle') {
        ctx.fillStyle = '#B87B49';
        ctx.strokeStyle = '#4A352F';
        ctx.lineWidth = 1.5;
        ctx.fillRect(sx - 4, cy - 10, 8, 18);
        ctx.strokeRect(sx - 4, cy - 10, 8, 18);
      }
    }
  });

  // 繪製跑者
  raceState.racers.forEach(r => {
    const sx = r.x - camX;
    const sy = h * 0.24 + r.lane * laneH + laneH * 0.50;
    const hop = r.jumpTimer > 0 ? Math.sin((r.jumpTimer / 0.42) * Math.PI) * 16 : Math.abs(Math.sin(time * 12 + r.lane)) * 3;
    drawPiggy(ctx, r.speciesId, sx, sy - hop, r.isPlayer ? 0.60 : 0.56, {
      ...r.renderOpts,
      time,
      facing: 1,
      phase: r.lane * 0.9
    });
    if (r.isPlayer) {
      ctx.fillStyle = '#E56343';
      ctx.font = 'bold 10px "PingFang TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', sx, sy - 24 - hop);
    }
  });
}

function finishRace(sortedRanking) {
  raceState.active = false;
  raceState.finished = true;
  document.getElementById('btn-race-cheer').classList.add('hidden');
  document.getElementById('btn-race-start').classList.remove('hidden');
  document.getElementById('btn-race-start').textContent = '🏁 再跑一場！';
  document.getElementById('race-select-section').classList.remove('hidden');

  const rank = sortedRanking.findIndex(r => r.isPlayer) + 1;
  const pig = findPiggyByUid(raceState.selectedPigUid) || getLeadPiggy();
  if (rank === 1) {
    SoundFX.evolve();
    triggerHaptic([35, 25, 65]);
    state.stats.racesWon = (state.stats.racesWon || 0) + 1;
    let prizeMsg = '🏆 奪得森林障礙賽跑第 1 名！';
    if (pig) {
      const res = awardPiggyXp(pig, 80, true);
      prizeMsg += ` ${pig.name} 獲得 +80 EXP${res.evolvedToName ? ` 並進化成【${res.evolvedToName}】` : ''}！`;
    }
    if (!state.ranchFurnitureOwned.includes('golden_trophy')) {
      state.ranchFurnitureOwned.push('golden_trophy');
      if (!state.ranchFurniturePlaced.includes('golden_trophy')) {
        state.ranchFurniturePlaced.push('golden_trophy');
      }
      prizeMsg += ' 解鎖牧場專屬擺設【🏆 賽跑黃金獎盃】！';
    } else {
      state.bag.wildTruffles += 2;
      prizeMsg += ' 額外贏得 🌰 野生松露×2！';
    }
    document.getElementById('race-status-text').textContent = prizeMsg;
    showToast(prizeMsg);
  } else {
    SoundFX.tap();
    if (pig) awardPiggyXp(pig, 25, true);
    document.getElementById('race-status-text').textContent = `🏃 獲得第 ${rank} 名！（安慰獎 +25 EXP）調整夥伴再挑戰一次吧！`;
  }
  updateExploreHud();
  syncRanchActors();
  renderRanchLists();
  saveGameState(true);
  if (typeof checkAchievements === 'function') checkAchievements();
  processPendingSkillLearns();
}

document.getElementById('btn-open-race').addEventListener('click', () => {
  SoundFX.tap();
  openRaceModal();
});
document.getElementById('btn-close-race').addEventListener('click', () => {
  SoundFX.tap();
  raceState.active = false;
  document.getElementById('race-modal').classList.add('hidden');
});
document.getElementById('btn-race-start').addEventListener('click', startRaceGame);
document.getElementById('btn-race-cheer').addEventListener('click', () => {
  if (!raceState.active || raceState.finished || raceState.cheerCooldown > 0) return;
  raceState.cheerCooldown = 3.8;
  raceState.cheerBoost = 1.25;
  SoundFX.cheer();
  triggerHaptic(30);
});

/* -------------------------------------------------------------------------
   9.12B 「雙打 2v2 聯手合體技競技場」系統 (v4.5)
   ------------------------------------------------------------------------- */
const arenaCanvas = document.getElementById('arena-canvas');
const arenaCtx = arenaCanvas ? arenaCanvas.getContext('2d') : null;

const arenaState = {
  active: false,
  phase: 'IDLE', // 'ALLY_INPUT' | 'ANIMATING' | 'END'
  tierId: ARENA_TIERS_DB[0].id,
  allies: [],
  enemies: [],
  activeActorIdx: 0,
  unisonUsed: false,
  effects: []
};

function detectUnisonCombo(a1, a2) {
  if (!a1 || !a2 || a1.hp <= 0 || a2.hp <= 0) return null;
  const e1 = getCreatureElements(a1);
  const e2 = getCreatureElements(a2);
  const g1 = getSpeciesGroup(a1);
  const g2 = getSpeciesGroup(a2);

  for (const combo of UNISON_COMBOS_DB) {
    if (combo.condType === 'elements') {
      const [x, y] = combo.pair;
      if ((e1.includes(x) && e2.includes(y)) || (e1.includes(y) && e2.includes(x))) return combo;
    } else if (combo.condType === 'groups') {
      const [x, y] = combo.pair;
      if ((g1 === x && g2 === y) || (g1 === y && g2 === x)) return combo;
    }
  }
  return UNISON_COMBOS_DB.find(c => c.condType === 'any') || null;
}

function openArenaModal() {
  const alive = state.party.filter(p => p.hp > 0);
  if (alive.length < 2) {
    showToast('⚔️ 雙打 2v2 競技場至少需要隊伍中有 2 隻體力充沛的夥伴喔！');
    player.arenaPromptCooldown = 3.0;
    return;
  }
  player.path = [];
  player.targetPin = null;
  SoundFX.battleStart();
  startArenaTier(arenaState.tierId || ARENA_TIERS_DB[0].id);
  document.getElementById('arena-modal').classList.remove('hidden');
  resizeCanvases();
}

function startArenaTier(tierId) {
  const tier = ARENA_TIERS_DB.find(t => t.id === tierId) || ARENA_TIERS_DB[0];
  arenaState.tierId = tier.id;
  const aliveParty = state.party.filter(p => p.hp > 0).slice(0, 2);

  arenaState.allies = aliveParty.map(p => ({
    uid: p.uid,
    refPig: p,
    speciesId: p.speciesId,
    name: p.name,
    element: p.element,
    subElement: p.subElement || null,
    speciesGroup: p.speciesGroup || getSpeciesGroup(p),
    level: p.level,
    hp: p.hp,
    maxHp: p.maxHp,
    atk: p.atk,
    def: p.def,
    spd: p.spd,
    skills: [...p.skills],
    heldItem: p.heldItem,
    isShiny: p.isShiny,
    affection: p.affection || 0,
    renderOpts: getPigRenderOpts(p),
    status: null,
    shieldTurns: 0,
    lunge: 0
  }));

  const lv = applyHardModeLevel(tier.level, true);
  arenaState.enemies = tier.enemies.map(e => {
    const inst = createPiggyInstance(e.speciesId, lv, false);
    return {
      ...inst,
      renderOpts: getPigRenderOpts(inst),
      lunge: 0
    };
  });

  arenaState.active = true;
  arenaState.phase = 'ALLY_INPUT';
  arenaState.activeActorIdx = 0;
  arenaState.unisonUsed = false;
  arenaState.effects = [];

  document.getElementById('arena-log').textContent = `⚔️ 挑戰【${tier.name}】！先由 ${arenaState.allies[0].name} 行動，亦可直接發動【✨ 聯手合體技】！`;
  renderArenaUI();
}

function renderArenaUI() {
  const tierSel = document.getElementById('arena-tier-selector');
  if (tierSel) {
    tierSel.innerHTML = '';
    ARENA_TIERS_DB.forEach(t => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-action-btn' + (arenaState.tierId === t.id ? ' lead' : '');
      btn.style.fontSize = '10.5px';
      btn.style.minHeight = '28px';
      btn.textContent = t.name.slice(0, 4);
      btn.addEventListener('click', () => {
        if (arenaState.phase === 'ANIMATING') return;
        SoundFX.tap();
        startArenaTier(t.id);
      });
      tierSel.appendChild(btn);
    });
  }

  const tier = ARENA_TIERS_DB.find(t => t.id === arenaState.tierId) || ARENA_TIERS_DB[0];
  document.getElementById('arena-tier-label').textContent = `⚔️ ${tier.name}（${tier.subtitle}）`;

  const renderHudStrip = (el, units, isAlly) => {
    if (!el) return;
    el.innerHTML = units.map((u, idx) => {
      const pct = Math.max(0, Math.min(100, Math.round((u.hp / Math.max(1, u.maxHp)) * 100)));
      const activeTurn = isAlly && arenaState.phase === 'ALLY_INPUT' && idx === arenaState.activeActorIdx && u.hp > 0;
      const st = u.status ? (STATUS_INFO[u.status.type]?.label || '') : '';
      return `
        <div class="arena-mini-card ${activeTurn ? 'active-turn' : ''}">
          <div style="display:flex;justify-content:space-between;gap:4px;">
            <span>${u.name} Lv.${u.level}</span>
            <span class="tabular-nums">${u.hp}/${u.maxHp}</span>
          </div>
          <div class="battle-hp-track" style="height:6px;margin-top:3px;"><div class="battle-hp-fill ${pct <= 25 ? 'low' : pct <= 55 ? 'mid' : ''}" style="width:${pct}%;"></div></div>
          ${st ? `<div style="font-size:10px;color:#B85000;margin-top:2px;">${st}</div>` : ''}
        </div>
      `;
    }).join('');
  };

  renderHudStrip(document.getElementById('arena-enemy-hud'), arenaState.enemies, false);
  renderHudStrip(document.getElementById('arena-ally-hud'), arenaState.allies, true);

  const unisonBtn = document.getElementById('btn-arena-unison');
  const combo = detectUnisonCombo(arenaState.allies[0], arenaState.allies[1]);
  if (unisonBtn) {
    const canUnison = Boolean(combo && !arenaState.unisonUsed && arenaState.phase === 'ALLY_INPUT');
    unisonBtn.classList.toggle('hidden', !canUnison);
    if (canUnison) {
      unisonBtn.textContent = `${combo.icon} 聯手合體技【${combo.name}】！`;
    }
  }

  const grid = document.getElementById('arena-skill-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const actor = arenaState.allies[arenaState.activeActorIdx];
  if (!actor || actor.hp <= 0) return;

  (actor.skills || []).forEach(skId => {
    const sk = SKILLS_DB[skId];
    if (!sk) return;
    const elInfo = ELEMENT_INFO[sk.element];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'skill-btn';
    btn.disabled = arenaState.phase !== 'ALLY_INPUT';
    btn.innerHTML = `
      <div class="skill-top">
        <span class="skill-name">${sk.name}</span>
        <span class="skill-type-label ${elInfo.badgeClass}">${elInfo.label}</span>
      </div>
      <div class="skill-desc">${sk.desc}</div>
    `;
    btn.addEventListener('click', () => executeArenaAllySkill(skId));
    grid.appendChild(btn);
  });
}

function computeArenaAttack(attacker, defender, skill) {
  if (!skill.power || skill.power <= 0) {
    let healAmount = 0;
    if (skill.healPct) {
      const res = applyHealingWithTrait(attacker, Math.max(6, Math.round(attacker.maxHp * skill.healPct)));
      healAmount = res.healAmount;
    }
    if (skill.clearStatus) attacker.status = null;
    if (skill.shieldTurns) attacker.shieldTurns = Math.max(attacker.shieldTurns || 0, skill.shieldTurns + 1);
    return { isSupport: true, healAmount };
  }
  const mult = getTypeEffectiveness(skill.element, defender);
  const atkTrait = getSpeciesTrait(attacker);
  const defTrait = getSpeciesTrait(defender);
  let effDef = defender.def;
  if (skill.contact && atkTrait.armorPierceRatio) effDef *= (1 - atkTrait.armorPierceRatio);
  let damage = Math.max(5, Math.round(skill.power * (attacker.atk / Math.max(6, effDef)) * mult * (0.94 + Math.random() * 0.12)));
  if (defTrait.allDamageMult) damage = Math.max(3, Math.round(damage * defTrait.allDamageMult));

  let comboTriggered = null;
  if (defender.status?.type === 'wet' && (skill.element === 'electric' || skill.paralyzeIfWet)) {
    damage = Math.round(damage * 1.45) + 6;
    defender.status = { type: 'paralyzed', turns: 1 };
    comboTriggered = '感電麻痺';
  } else if (defender.status?.type === 'flammable' && skill.element === 'fire') {
    damage = Math.round(damage * 1.7) + 8;
    defender.status = null;
    comboTriggered = '爆燃';
  } else if (defender.status?.type === 'wet' && skill.element === 'ice') {
    damage = Math.round(damage * 1.55) + 7;
    defender.status = { type: 'frozen', turns: 1 };
    comboTriggered = '絕對零度';
  }

  if ((defender.shieldTurns || 0) > 0) damage = Math.max(3, Math.round(damage * 0.65));
  defender.hp = Math.max(0, defender.hp - damage);

  if (!comboTriggered && skill.inflictStatus && defender.hp > 0 && Math.random() <= (skill.statusChance || 1)) {
    defender.status = { type: skill.inflictStatus, turns: STATUS_INFO[skill.inflictStatus].turns };
  }
  return { isSupport: false, damage, mult, comboTriggered };
}

function checkArenaEndState() {
  const aliveEnemies = arenaState.enemies.filter(e => e.hp > 0);
  const aliveAllies = arenaState.allies.filter(a => a.hp > 0);

  if (aliveEnemies.length === 0) {
    arenaState.phase = 'END';
    const tier = ARENA_TIERS_DB.find(t => t.id === arenaState.tierId) || ARENA_TIERS_DB[0];
    state.stats.arenaWins = (state.stats.arenaWins || 0) + 1;
    let xpEach = 70;
    if (tier.id === 'rookie_duo') {
      state.bag.wildTruffles += 2;
      xpEach = 70;
    } else if (tier.id === 'storm_duo') {
      state.bag.wildTruffles += 3;
      state.bag.miracleFruits += 1;
      xpEach = 115;
    } else {
      state.bag.heldItems.gold_truffle = (state.bag.heldItems.gold_truffle || 0) + 1;
      state.bag.miracleFruits += 1;
      state.bag.shinyIncense = (state.bag.shinyIncense || 0) + 1;
      xpEach = 175;
    }
    arenaState.allies.forEach(a => {
      if (a.refPig) {
        a.refPig.hp = Math.max(1, a.hp);
        awardPiggyXp(a.refPig, xpEach, true);
      }
    });
    SoundFX.evolve();
    triggerHaptic([35, 25, 65]);
    updateExploreHud();
    saveGameState(true);
    if (typeof checkAchievements === 'function') checkAchievements();
    document.getElementById('arena-log').textContent = `🏆 雙打勝利！獲得 ${tier.rewardDesc}！（可點右上角挑戰更高組別或退出）`;
    renderArenaUI();
    return true;
  }

  if (aliveAllies.length === 0) {
    arenaState.phase = 'END';
    arenaState.allies.forEach(a => { if (a.refPig) a.refPig.hp = 1; });
    SoundFX.hit();
    updateExploreHud();
    saveGameState(true);
    document.getElementById('arena-log').textContent = '💫 我方雙打夥伴都力竭了（保留 1 HP）！先回治癒泉水休息再來挑戰！';
    renderArenaUI();
    return true;
  }
  return false;
}

function advanceArenaTurn() {
  if (checkArenaEndState()) return;
  const nextAliveIdx = arenaState.allies.findIndex((a, idx) => idx > arenaState.activeActorIdx && a.hp > 0);
  if (nextAliveIdx >= 0) {
    arenaState.activeActorIdx = nextAliveIdx;
    arenaState.phase = 'ALLY_INPUT';
    document.getElementById('arena-log').textContent += ` ｜ 輪到【${arenaState.allies[nextAliveIdx].name}】行動！`;
    renderArenaUI();
  } else {
    setTimeout(runArenaEnemyPhase, battleDelay(700));
  }
}

function executeArenaAllySkill(skillId) {
  if (arenaState.phase !== 'ALLY_INPUT') return;
  const actor = arenaState.allies[arenaState.activeActorIdx];
  const target = arenaState.enemies.find(e => e.hp > 0);
  const sk = SKILLS_DB[skillId];
  if (!actor || !target || !sk) return;

  arenaState.phase = 'ANIMATING';
  actor.lunge = 1;
  renderArenaUI();

  if (actor.status?.type === 'frozen' || actor.status?.type === 'paralyzed') {
    const stName = actor.status.type === 'frozen' ? '冰凍' : '麻痺';
    actor.status.turns -= 1;
    if (actor.status.turns <= 0) actor.status = null;
    SoundFX.tap();
    document.getElementById('arena-log').textContent = `❄️ ${actor.name} 因${stName}暫時無法行動！`;
    setTimeout(advanceArenaTurn, battleDelay(650));
    return;
  }

  const res = computeArenaAttack(actor, target, sk);
  if (res.isSupport) {
    SoundFX.heal();
    document.getElementById('arena-log').textContent = `✨ ${actor.name} 施展【${sk.name}】${res.healAmount ? `回復了 ${res.healAmount} HP` : '提升了守護狀態'}！`;
  } else {
    SoundFX.hit();
    arenaState.effects.push({ xRatio: 0.72, yRatio: 0.30, text: `-${res.damage}`, color: '#FF5B3B', life: 0.9 });
    document.getElementById('arena-log').textContent = `${actor.name} 的【${sk.name}】對 ${target.name} 造成 ${res.damage} 點傷害${res.comboTriggered ? `（🔥 ${res.comboTriggered}！）` : ''}！`;
  }
  renderArenaUI();
  setTimeout(advanceArenaTurn, battleDelay(700));
}

function executeArenaUnison() {
  if (arenaState.phase !== 'ALLY_INPUT' || arenaState.unisonUsed) return;
  const combo = detectUnisonCombo(arenaState.allies[0], arenaState.allies[1]);
  if (!combo) return;

  arenaState.phase = 'ANIMATING';
  arenaState.unisonUsed = true;
  arenaState.allies.forEach(a => { a.lunge = 1.4; });

  const flash = document.getElementById('arena-flash-overlay');
  if (flash) {
    flash.style.background = `radial-gradient(circle, rgba(255,252,220,0.95) 0%, ${combo.flashColor} 100%)`;
    flash.classList.add('active');
    setTimeout(() => flash.classList.remove('active'), 420);
  }
  SoundFX.unison();
  triggerHaptic([40, 25, 60, 25, 80]);

  const totalAtk = Math.round((arenaState.allies[0].atk + arenaState.allies[1].atk) * 0.65);
  const dmgList = [];
  arenaState.enemies.forEach((en, idx) => {
    if (en.hp <= 0) return;
    const mult = getTypeEffectiveness(combo.element, en);
    const dmg = Math.max(14, Math.round(combo.power * (totalAtk / Math.max(8, en.def)) * mult));
    en.hp = Math.max(0, en.hp - dmg);
    if (combo.inflictStatus && en.hp > 0) {
      en.status = { type: combo.inflictStatus, turns: STATUS_INFO[combo.inflictStatus].turns };
    }
    dmgList.push(`${en.name} -${dmg}`);
    arenaState.effects.push({ xRatio: 0.62 + idx * 0.16, yRatio: 0.28 + idx * 0.08, text: `💥-${dmg}`, color: '#D93B1F', life: 1.1 });
  });

  if (combo.healAllyPct) {
    arenaState.allies.forEach(al => {
      if (al.hp > 0) {
        const h = Math.max(6, Math.round(al.maxHp * combo.healAllyPct));
        al.hp = Math.min(al.maxHp, al.hp + h);
      }
    });
  }

  document.getElementById('arena-log').textContent = `${combo.icon} 發動超華麗合體技【${combo.name}】！${combo.desc}（${dmgList.join('、')}）`;
  renderArenaUI();
  setTimeout(() => {
    if (!checkArenaEndState()) setTimeout(runArenaEnemyPhase, battleDelay(550));
  }, battleDelay(950));
}

function runArenaEnemyPhase() {
  if (checkArenaEndState()) return;
  const activeEnemies = arenaState.enemies.filter(e => e.hp > 0);
  let idx = 0;

  const stepEnemy = () => {
    if (checkArenaEndState()) return;
    if (idx >= activeEnemies.length) {
      arenaState.allies.forEach(a => { if (a.shieldTurns > 0) a.shieldTurns -= 1; });
      const firstAlive = arenaState.allies.findIndex(a => a.hp > 0);
      arenaState.activeActorIdx = Math.max(0, firstAlive);
      arenaState.phase = 'ALLY_INPUT';
      document.getElementById('arena-log').textContent = `輪到我方【${arenaState.allies[arenaState.activeActorIdx].name}】行動！`;
      renderArenaUI();
      return;
    }

    const en = activeEnemies[idx++];
    if (en.status?.type === 'frozen' || en.status?.type === 'paralyzed') {
      en.status.turns -= 1;
      if (en.status.turns <= 0) en.status = null;
      document.getElementById('arena-log').textContent = `⚡ ${en.name} 因異常狀態無法動彈！`;
      setTimeout(stepEnemy, battleDelay(580));
      return;
    }

    const aliveAllies = arenaState.allies.filter(a => a.hp > 0);
    if (aliveAllies.length === 0) { checkArenaEndState(); return; }
    const target = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
    const skId = en.skills[Math.floor(Math.random() * en.skills.length)] || 'leaf_nudge';
    const sk = SKILLS_DB[skId] || SKILLS_DB.leaf_nudge;

    en.lunge = 1;
    const res = computeArenaAttack(en, target, sk);
    if (res.isSupport) {
      SoundFX.heal();
      document.getElementById('arena-log').textContent = `敵方 ${en.name} 使用【${sk.name}】！`;
    } else {
      SoundFX.hit();
      const tIdx = arenaState.allies.indexOf(target);
      arenaState.effects.push({ xRatio: 0.20 + tIdx * 0.16, yRatio: 0.62 + tIdx * 0.08, text: `-${res.damage}`, color: '#C93622', life: 0.9 });
      document.getElementById('arena-log').textContent = `敵方 ${en.name} 使出【${sk.name}】，對 ${target.name} 造成 ${res.damage} 點傷害！`;
    }
    renderArenaUI();
    setTimeout(stepEnemy, battleDelay(650));
  };

  stepEnemy();
}

function updateAndDrawArena(dt, time) {
  if (!arenaCanvas || !arenaCtx) return;
  const rect = arenaCanvas.getBoundingClientRect();
  const w = rect.width || 360;
  const h = rect.height || 300;
  const ctx = arenaCtx;
  ctx.clearRect(0, 0, w, h);

  const night = isNightMode();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, night ? '#1E244D' : '#D2EEFF');
  bg.addColorStop(0.55, night ? '#384276' : '#F4FAE8');
  bg.addColorStop(1, night ? '#486E4E' : '#96CD7E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 繪製競技場地板光圈
  const drawPad = (px, py, rw, rh, col) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(px, py, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
  };
  drawPad(w * 0.28, h * 0.72, 92, 28, 'rgba(255, 240, 195, 0.55)');
  drawPad(w * 0.72, h * 0.36, 92, 28, 'rgba(255, 224, 210, 0.55)');

  // 繪製兩位敵人（右上方）
  const enemySlots = [ { x: 0.62, y: 0.32 }, { x: 0.80, y: 0.40 } ];
  arenaState.enemies.forEach((en, idx) => {
    if (en.hp <= 0) return;
    if (en.lunge > 0) en.lunge = Math.max(0, en.lunge - dt * 3.5);
    const pos = enemySlots[idx] || enemySlots[0];
    const ex = pos.x * w - en.lunge * 18;
    const ey = pos.y * h + en.lunge * 10;
    drawPiggy(ctx, en.speciesId, ex, ey, 1.02, {
      ...en.renderOpts, time, facing: -1, phase: idx * 1.1
    });
  });

  // 繪製我方兩隻夥伴（左下方）
  const allySlots = [ { x: 0.20, y: 0.64 }, { x: 0.38, y: 0.72 } ];
  arenaState.allies.forEach((al, idx) => {
    if (al.hp <= 0) return;
    if (al.lunge > 0) al.lunge = Math.max(0, al.lunge - dt * 3.5);
    const pos = allySlots[idx] || allySlots[0];
    const ax = pos.x * w + al.lunge * 18;
    const ay = pos.y * h - al.lunge * 10;
    drawPiggy(ctx, al.speciesId, ax, ay, 1.12, {
      ...al.renderOpts, time, facing: 1, phase: idx * 1.3
    });
  });

  // 傷害飄字
  for (let i = arenaState.effects.length - 1; i >= 0; i--) {
    const ef = arenaState.effects[i];
    ef.life -= dt;
    if (ef.life <= 0) { arenaState.effects.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.min(1, ef.life * 1.4);
    ctx.font = '900 18px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    const tx = ef.xRatio * w;
    const ty = ef.yRatio * h - (1 - ef.life) * 26;
    ctx.strokeText(ef.text, tx, ty);
    ctx.fillStyle = ef.color;
    ctx.fillText(ef.text, tx, ty);
    ctx.restore();
  }
}

document.getElementById('btn-arena-unison').addEventListener('click', executeArenaUnison);
document.getElementById('btn-arena-exit').addEventListener('click', () => {
  SoundFX.tap();
  arenaState.active = false;
  player.arenaPromptCooldown = 3.2;
  arenaState.allies.forEach(a => {
    if (a.refPig) a.refPig.hp = Math.max(1, Math.min(a.refPig.maxHp, a.hp));
  });
  document.getElementById('arena-modal').classList.add('hidden');
  updateExploreHud();
  saveGameState(true);
  processPendingSkillLearns();
});

/* =========================================================================
   10. 標題開始畫面繪製、二週目困難模式切換、Retina Canvas 適配與遊戲主迴圈
   ========================================================================= */
const titleCanvas = document.getElementById('title-canvas');
const titleCtx = titleCanvas.getContext('2d');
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

function updateAndDrawTitle(time) {
  const rect = titleCanvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  if (w <= 0 || h <= 0) return;

  const night = isNightMode();
  const ctx = titleCtx;
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.54;

  const halo = ctx.createRadialGradient(cx, cy - 12, 16, cx, cy - 12, Math.min(w, h) * 0.46);
  if (night) {
    halo.addColorStop(0, 'rgba(180, 196, 255, 0.35)');
    halo.addColorStop(0.55, 'rgba(110, 130, 220, 0.16)');
    halo.addColorStop(1, 'rgba(110, 130, 220, 0)');
  } else {
    halo.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
    halo.addColorStop(0.55, 'rgba(255, 224, 194, 0.45)');
    halo.addColorStop(1, 'rgba(255, 224, 194, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy - 12, Math.min(w, h) * 0.46, 0, Math.PI * 2); ctx.fill();

  if (night) {
    ctx.fillStyle = '#FFF5C4';
    ctx.beginPath(); ctx.arc(w * 0.80, h * 0.18, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#24295A';
    ctx.beginPath(); ctx.arc(w * 0.83, h * 0.165, 12, 0, Math.PI * 2); ctx.fill();
  }

  ctx.save();
  ctx.fillStyle = night ? '#4F7A54' : '#9AD286';
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + 56, w * 0.36, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const flowers = [
    { x: cx - 72, y: cy + 52, c: '#FFF5B8' },
    { x: cx + 68, y: cy + 48, c: '#FF9EBB' },
    { x: cx - 44, y: cy + 68, c: '#FFFFFF' },
    { x: cx + 42, y: cy + 67, c: '#FFF5B8' }
  ];
  flowers.forEach(f => {
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(f.x, f.y, 4.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();

  const lead = getLeadPiggy();
  const mascotSpecies = lead ? lead.speciesId : 'mushroom';
  drawPiggy(ctx, mascotSpecies, cx, cy - 4, 2.05, getPigRenderOpts(lead, {
    time, facing: 1, phase: 0.4, nightMode: night
  }));

  for (let i = 0; i < 6; i++) {
    const angle = time * 0.7 + (i * Math.PI * 2) / 6;
    const sx = cx + Math.cos(angle) * (w * 0.34);
    const sy = cy - 16 + Math.sin(angle * 1.5) * 44;
    const twinkle = 0.45 + 0.55 * Math.sin(time * 3.5 + i);
    ctx.save();
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = i % 2 === 0 ? '#FFE27A' : '#FFB5C5';
    ctx.beginPath(); ctx.arc(sx, sy, 3.2 + twinkle * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function grantSpecialCreature(speciesId, level, toastText) {
  const sp = SPECIES_DB[speciesId];
  if (!sp) return null;
  const newPig = createPiggyInstance(speciesId, level, Math.random() < 0.08);
  state.dexSeen.add(speciesId);
  state.dexCaught.add(speciesId);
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
   9.12 v5.0.1「湖底奇幻寶物圖鑑」（純收藏＆飾品材料 ＋ #051 深海珍珠鯨豬）
   ------------------------------------------------------------------------- */
const fishingCanvas = document.getElementById('fishing-canvas');
const fishingCtx = fishingCanvas ? fishingCanvas.getContext('2d') : null;
const fishBtnEl = document.getElementById('btn-fish');

const fishingState = {
  waterType: 'lake', // 'lake' | 'snow'
  phase: 'idle',     // 'idle' | 'waiting' | 'bite' | 'result'
  timer: 0,
  bobberSink: 0,
  lastCatch: null,
  ripples: []
};

function isPlayerNearWater() {
  if (state.mode !== 'EXPLORE') return null;
  const tx = Math.floor(player.x / TILE_SIZE);
  const ty = Math.floor(player.y / TILE_SIZE);
  if (state.currentMap === 'starlight_lake') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (STARLIGHT_LAKE_MAP[ty + dy]?.[tx + dx] === 31) return 'lake';
      }
    }
  } else if (state.currentMap === 'aurora_snowfield') {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (AURORA_SNOWFIELD_MAP[ty + dy]?.[tx + dx] === 52) return 'snow';
      }
    }
  }
  return null;
}

function updateFishingButtonVisibility() {
  if (!fishBtnEl) return;
  const near = isPlayerNearWater();
  const hide = !near || deskMode || anyExploreModalOpen() || cameraMode;
  fishBtnEl.classList.toggle('hidden', hide);
}

function rollCaughtFish(waterType) {
  const pool = FISH_ORDER
    .map(id => FISH_DB[id])
    .filter(f => f && (f.water === 'both' || f.water === waterType));
  const totalW = pool.reduce((s, f) => s + f.weight, 0);
  let r = Math.random() * totalW;
  for (const f of pool) {
    r -= f.weight;
    if (r <= 0) return f;
  }
  return pool[0];
}

function openFishingModal() {
  const near = isPlayerNearWater();
  if (!near) return;
  player.path = [];
  player.targetPin = null;
  fishingState.waterType = near;
  fishingState.phase = 'idle';
  fishingState.timer = 0;
  fishingState.bobberSink = 0;
  fishingState.lastCatch = null;
  fishingState.ripples = [];

  document.getElementById('fishing-modal-title').textContent = near === 'snow' ? '💎 極光冰湖尋寶' : '💎 星光湖畔尋寶';
  document.getElementById('fishing-status-text').textContent = '點擊下方【拋線尋寶】或水波畫面尋找湖底奇幻寶物吧！';
  document.getElementById('btn-fishing-action').textContent = '💎 拋線尋寶！';
  document.getElementById('fish-dex-mini-count').textContent = state.fishDex.size;
  document.getElementById('fishing-modal').classList.remove('hidden');
  resizeCanvases();
}

function handleFishingAction() {
  if (fishingState.phase === 'idle' || fishingState.phase === 'result') {
    fishingState.phase = 'waiting';
    fishingState.timer = 1.5 + Math.random() * 2.0;
    fishingState.bobberSink = 0;
    fishingState.lastCatch = null;
    fishingState.ripples.push({ r: 6, alpha: 1 });
    SoundFX.splash();
    document.getElementById('fishing-status-text').textContent = '⏳ 浮標飄在水面上晃動……感應湖底寶物波動中！';
    document.getElementById('btn-fishing-action').textContent = '⏳ 感應水結晶波動中……';
  } else if (fishingState.phase === 'waiting') {
    // 太早拉起
    fishingState.phase = 'idle';
    SoundFX.tap();
    document.getElementById('fishing-status-text').textContent = '💨 太早拉起了！水底還沒傳來寶物感應，再試一次吧～';
    document.getElementById('btn-fishing-action').textContent = '💎 重新拋線尋寶！';
  } else if (fishingState.phase === 'bite') {
    // 成功撈起湖底寶物！
    const item = rollCaughtFish(fishingState.waterType);
    fishingState.phase = 'result';
    fishingState.lastCatch = item;
    fishingState.ripples.push({ r: 10, alpha: 1 });

    const isNew = !state.fishDex.has(item.id);
    state.fishDex.add(item.id);
    state.fishBag[item.id] = (state.fishBag[item.id] || 0) + 1;
    state.stats.fishCaught = (state.stats.fishCaught || 0) + 1;

    let extraBonus = '';
    if (item.id === 'ancient_chest') {
      state.bag.wildTruffles += 2;
      state.bag.truffles += 2;
      if (Math.random() < 0.45) {
        state.bag.miracleFruits += 1;
        extraBonus = '（打開寶箱獲得 🌰×2 🍙×2 🌟×1！）';
      } else {
        extraBonus = '（打開寶箱獲得 🌰×2 🍙×2！）';
      }
    }

    SoundFX.catchWin();
    triggerHaptic([35, 25, 55]);
    document.getElementById('fish-dex-mini-count').textContent = state.fishDex.size;
    document.getElementById('fishing-status-text').innerHTML =
      `🎉 撈起了 ${isNew ? '<span style="color:#E56343;">【新圖鑑！】</span>' : ''}<strong>${item.icon} ${item.name}</strong>（${item.rarity}）${extraBonus}`;
    document.getElementById('btn-fishing-action').textContent = '💎 再撈一次！';
    updateExploreHud();
    saveGameState(true);

    if (state.quests?.xiaoyou === 1 && (item.id === 'glow_pearl' || item.id === 'star_bottle')) {
      showToast(`🎀 撈起了小悠尋找的【${item.name}】！快回新手村櫻花樹下回報吧！`);
    }

    if (state.fishDex.size >= 10 && !state.whalePigUnlocked) {
      state.whalePigUnlocked = true;
      grantSpecialCreature('whalepig', 15, '🔮 湖底寶物圖鑑集滿 10 種！傳說【#051 深海珍珠鯨豬】被珍珠光輝吸引成為夥伴！');
    }
  }
}

function updateAndDrawFishing(dt, time) {
  if (!fishingCanvas || !fishingCtx) return;
  const rect = fishingCanvas.getBoundingClientRect();
  const w = rect.width || 340;
  const h = rect.height || 210;
  const ctx = fishingCtx;

  if (fishingState.phase === 'waiting') {
    fishingState.timer -= dt;
    if (fishingState.timer <= 0) {
      fishingState.phase = 'bite';
      fishingState.timer = 1.85; // 給手機玩家充足反應視窗
      fishingState.ripples.push({ r: 8, alpha: 1 });
      SoundFX.bite();
      triggerHaptic([45, 30, 65]);
      document.getElementById('fishing-status-text').innerHTML = '<span style="color:#D9381E;font-size:15px;">❗ 感應到閃亮寶物！快點擊拉起！！</span>';
      document.getElementById('btn-fishing-action').textContent = '❗ 立刻拉起！！';
    }
  } else if (fishingState.phase === 'bite') {
    fishingState.timer -= dt;
    if (fishingState.timer <= 0) {
      fishingState.phase = 'idle';
      SoundFX.rhythmMiss();
      document.getElementById('fishing-status-text').textContent = '💦 哎呀！水流把寶物沖滑走了……再拋一次線吧！';
      document.getElementById('btn-fishing-action').textContent = '💎 再試一次！';
    }
  }

  for (let i = fishingState.ripples.length - 1; i >= 0; i--) {
    const rp = fishingState.ripples[i];
    rp.r += 38 * dt;
    rp.alpha -= 0.75 * dt;
    if (rp.alpha <= 0) fishingState.ripples.splice(i, 1);
  }
  if (fishingState.phase === 'waiting' && Math.random() < dt * 1.8) {
    fishingState.ripples.push({ r: 5, alpha: 0.7 });
  }

  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (fishingState.waterType === 'snow') {
    grad.addColorStop(0, '#5FA8D3');
    grad.addColorStop(1, '#1B4965');
  } else {
    grad.addColorStop(0, '#2C538A');
    grad.addColorStop(1, '#14264C');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 水面微光與水底結晶倒影
  for (let i = 0; i < 4; i++) {
    const fx = ((time * (22 + i * 7) + i * 95) % (w + 60)) - 30;
    const fy = h * (0.45 + (i % 3) * 0.16) + Math.sin(time * 2 + i) * 5;
    ctx.fillStyle = 'rgba(130, 225, 255, 0.24)';
    ctx.beginPath(); ctx.ellipse(fx, fy, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
  }

  const bx = w * 0.5;
  const by = h * 0.58 + (fishingState.phase === 'bite' ? 11 + Math.sin(time * 26) * 4 : Math.sin(time * 3.5) * 3);

  // 尋寶線
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h * 0.08);
  ctx.quadraticCurveTo(w * 0.34, h * 0.26, bx, by - 8);
  ctx.stroke();

  // 水波紋
  fishingState.ripples.forEach(rp => {
    ctx.strokeStyle = `rgba(215, 250, 255, ${Math.max(0, rp.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(bx, h * 0.60, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  });

  // 可愛紅白浮標
  if (fishingState.phase !== 'idle') {
    ctx.save();
    ctx.strokeStyle = '#3B2E2A';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#E5484D';
    ctx.beginPath(); ctx.arc(bx, by - 4, 8, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.arc(bx, by - 4, 8, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 感應到大驚嘆號
  if (fishingState.phase === 'bite') {
    ctx.save();
    const pop = 1 + Math.sin(time * 22) * 0.1;
    ctx.translate(bx, by - 36);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C92A2A';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('！', 0, 1);
    ctx.restore();
  }

  // 若剛撈到寶物顯示大圖示
  if (fishingState.phase === 'result' && fishingState.lastCatch) {
    ctx.save();
    const bounce = Math.abs(Math.sin(time * 4)) * 6;
    ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.36 - bounce, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fishingState.lastCatch.icon, w * 0.5, h * 0.36 - bounce + 2);
    ctx.restore();
  }
}

function openFishDexModal() {
  document.getElementById('fish-dex-count').textContent = state.fishDex.size;
  const mEl = document.getElementById('fish-dex-milestone-text');
  if (mEl) {
    mEl.textContent = state.whalePigUnlocked
      ? '🎉 已集滿 10 種喚醒隱藏星海神獸 #051【深海珍珠鯨豬】！'
      : `純收藏與飾品材料（非食物）· 集滿 10 種將喚醒 #051【深海珍珠鯨豬】（目前 ${state.fishDex.size}/10）`;
  }
  const grid = document.getElementById('fish-dex-grid');
  grid.innerHTML = '';
  FISH_ORDER.forEach(fid => {
    const f = FISH_DB[fid];
    const caught = state.fishDex.has(fid);
    const bagCnt = state.fishBag?.[fid] || 0;
    const waterLabel = f.water === 'lake' ? '🌙 星光湖畔' : f.water === 'snow' ? '❄️ 雪原冰湖' : '💎 雙水域共通';
    const card = document.createElement('div');
    card.className = 'fish-dex-card' + (caught ? ' caught' : '');
    card.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;">
        <span style="font-size:22px;">${caught ? f.icon : '❓'}</span>
        <span style="font-size:10.5px;font-weight:800;padding:2px 6px;border-radius:99px;background:rgba(59,46,42,0.08);">${f.rarity}</span>
      </div>
      <div style="font-size:13.5px;font-weight:900;">${caught ? f.name : '未發現寶物'}</div>
      <div style="font-size:10.5px;font-weight:800;color:#236B8E;">${waterLabel}${bagCnt > 0 ? ` · 飾品收藏×${bagCnt}` : ''}</div>
      <div style="font-size:11px;font-weight:600;color:var(--ink-muted);line-height:1.38;">${caught ? f.lore : '前往對應水域尋寶即可收錄圖鑑！'}</div>
    `;
    grid.appendChild(card);
  });
  document.getElementById('fish-dex-modal').classList.remove('hidden');
}

/* -------------------------------------------------------------------------
   9.13 v5.0.1「奇幻節奏甜點音遊」（15秒節拍烘焙 ＋ #052 蓬蓬舒芙蕾熊）
   ------------------------------------------------------------------------- */
const rhythmCanvas = document.getElementById('rhythm-canvas');
const rhythmCtx = rhythmCanvas ? rhythmCanvas.getContext('2d') : null;

const rhythmGame = {
  active: false,
  recipeId: null,
  elapsed: 0,
  duration: 15.0,
  notes: [],
  nextBeatIdx: 0,
  beatInterval: 0.52, // 輕快 8-bit ~115 BPM
  combo: 0,
  maxCombo: 0,
  hits: 0,
  perfects: 0,
  totalNotes: 0,
  popTexts: [],
  lastBeatPlayed: -1
};

function startCookingRhythm(recipeId) {
  const rec = RECIPES_DB.find(r => r.id === recipeId);
  if (!rec) return;
  for (const [k, req] of Object.entries(rec.cost)) {
    const have = state.bag[k] || 0;
    if (have < req) {
      showToast('食材數量不足喔！');
      return;
    }
  }

  rhythmGame.active = true;
  rhythmGame.recipeId = recipeId;
  rhythmGame.elapsed = 0;
  rhythmGame.duration = 15.0;
  rhythmGame.notes = [];
  rhythmGame.nextBeatIdx = 0;
  rhythmGame.combo = 0;
  rhythmGame.maxCombo = 0;
  rhythmGame.hits = 0;
  rhythmGame.perfects = 0;
  rhythmGame.popTexts = [];
  rhythmGame.lastBeatPlayed = -1;

  // 預先生成 15 秒內節拍音符（1.2s 起每 0.52s 一拍，共約 25 拍）
  const leadIn = 1.15;
  let t = 1.25;
  while (t <= 14.35) {
    rhythmGame.notes.push({ hitTime: t, spawnTime: t - leadIn, judged: false });
    t += rhythmGame.beatInterval;
  }
  rhythmGame.totalNotes = rhythmGame.notes.length;

  document.getElementById('rhythm-recipe-title').textContent = `${rec.icon} ${rec.name} · 節奏烘焙`;
  document.getElementById('rhythm-feedback-text').textContent = '跟著 8-bit 音樂節拍，圈縮到鍋鏟中央時點擊！';
  document.getElementById('cooking-rhythm-modal').classList.remove('hidden');
  resizeCanvases();
}

function playRhythmMetronomeBeat(beatIdx) {
  if (SoundFX.isMuted()) return;
  const c = SoundFX.getContext();
  if (!c) return;
  const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];
  const freq = melody[beatIdx % melody.length];
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.05, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

function handleRhythmTap() {
  if (!rhythmGame.active) return;
  let best = null;
  let bestAbs = 999;
  for (const n of rhythmGame.notes) {
    if (n.judged) continue;
    const diff = Math.abs(rhythmGame.elapsed - n.hitTime);
    if (diff < bestAbs) {
      bestAbs = diff;
      best = n;
    }
  }

  if (best && bestAbs <= 0.27) {
    best.judged = true;
    const isPerfect = bestAbs <= 0.135;
    rhythmGame.hits += 1;
    if (isPerfect) rhythmGame.perfects += 1;
    rhythmGame.combo += 1;
    rhythmGame.maxCombo = Math.max(rhythmGame.maxCombo, rhythmGame.combo);
    SoundFX.rhythmHit(isPerfect);
    triggerHaptic(isPerfect ? 18 : 10);
    rhythmGame.popTexts.push({
      text: isPerfect ? 'PERFECT!! ✨' : 'GOOD! 🍰',
      color: isPerfect ? '#E56343' : '#2D7A47',
      life: 0.7
    });
    document.getElementById('rhythm-feedback-text').textContent =
      isPerfect ? `✨ 完美烘焙！連續 ${rhythmGame.combo} Combo！` : `👍 節奏不錯！繼續保持連擊！`;
  } else {
    rhythmGame.combo = 0;
    SoundFX.rhythmMiss();
    rhythmGame.popTexts.push({ text: '空拍💦', color: '#8C7A72', life: 0.55 });
  }
}

function finishCookingRhythm(cancelled = false) {
  const recId = rhythmGame.recipeId;
  rhythmGame.active = false;
  document.getElementById('cooking-rhythm-modal').classList.add('hidden');
  if (cancelled || !recId) return;

  const accuracy = rhythmGame.totalNotes > 0
    ? (rhythmGame.perfects * 1.0 + (rhythmGame.hits - rhythmGame.perfects) * 0.72) / rhythmGame.totalNotes
    : 0;
  const starRating = accuracy >= 0.70 || rhythmGame.maxCombo >= 15 ? 3 : accuracy >= 0.38 ? 2 : 1;
  cookRecipe(recId, starRating);
}

function updateAndDrawRhythm(dt, time) {
  if (!rhythmCanvas || !rhythmCtx || !rhythmGame.active) return;
  rhythmGame.elapsed += dt;
  const curBeat = Math.floor(rhythmGame.elapsed / rhythmGame.beatInterval);
  if (curBeat > rhythmGame.lastBeatPlayed && rhythmGame.elapsed < rhythmGame.duration) {
    rhythmGame.lastBeatPlayed = curBeat;
    playRhythmMetronomeBeat(curBeat);
  }

  for (const n of rhythmGame.notes) {
    if (!n.judged && rhythmGame.elapsed - n.hitTime > 0.27) {
      n.judged = true;
      rhythmGame.combo = 0;
    }
  }
  for (let i = rhythmGame.popTexts.length - 1; i >= 0; i--) {
    rhythmGame.popTexts[i].life -= dt;
    if (rhythmGame.popTexts[i].life <= 0) rhythmGame.popTexts.splice(i, 1);
  }

  const remain = Math.max(0, rhythmGame.duration - rhythmGame.elapsed);
  const accNow = rhythmGame.totalNotes > 0 ? (rhythmGame.hits / Math.max(1, rhythmGame.notes.filter(n => n.judged).length)) : 0;
  const curStars = rhythmGame.maxCombo >= 15 || (rhythmGame.hits >= 10 && accNow >= 0.70) ? '★★★' : rhythmGame.hits >= 5 ? '★★☆' : '★☆☆';
  document.getElementById('rhythm-timer-label').textContent = `⏳ ${remain.toFixed(1)}s`;
  document.getElementById('rhythm-combo-label').textContent = `🔥 ${rhythmGame.combo} Combo`;
  document.getElementById('rhythm-star-label').textContent = curStars;

  const rect = rhythmCanvas.getBoundingClientRect();
  const w = rect.width || 340;
  const h = rect.height || 230;
  const ctx = rhythmCtx;
  ctx.clearRect(0, 0, w, h);

  // 溫馨廚房背景＋中央料理大鍋
  const cx = w * 0.56;
  const cy = h * 0.56;
  const beatBounce = Math.abs(Math.sin((rhythmGame.elapsed / rhythmGame.beatInterval) * Math.PI)) * 6;

  // 可愛小豬跟著節拍在鍋旁搖擺
  const targetPig = findPiggyByUid(selectedKitchenPigUid) || getLeadPiggy();
  if (targetPig) {
    const swayAngle = Math.sin((rhythmGame.elapsed / rhythmGame.beatInterval) * Math.PI) * 0.14;
    ctx.save();
    ctx.translate(w * 0.22, h * 0.65 - beatBounce * 0.8);
    ctx.rotate(swayAngle);
    drawPiggy(ctx, targetPig.speciesId, 0, 0, 0.92, getPigRenderOpts(targetPig, { time, facing: 1 }));
    ctx.restore();
  }

  // 鍋子與灶火
  ctx.save();
  ctx.fillStyle = '#FF6F3C';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 44, 28 + beatBounce * 0.6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#52423C';
  ctx.strokeStyle = '#2B201C';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(cx - 42, cy - 2, 84, 42, [8, 8, 22, 22]); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE082';
  ctx.beginPath(); ctx.ellipse(cx, cy - 2, 38, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 中央鍋鏟判定圓圈
  ctx.strokeStyle = '#E56343';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy - 24, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.font = '24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🍳', cx, cy - 23);

  // 縮放節拍音符圓圈
  rhythmGame.notes.forEach(n => {
    if (n.judged) return;
    if (rhythmGame.elapsed < n.spawnTime) return;
    const progress = (rhythmGame.elapsed - n.spawnTime) / (n.hitTime - n.spawnTime);
    const radius = Math.max(12, 26 + (1 - progress) * 70);
    ctx.strokeStyle = progress > 0.82 ? '#FF4D6D' : '#FFB703';
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = Math.min(1, progress * 1.4);
    ctx.beginPath(); ctx.arc(cx, cy - 24, radius, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // 浮動判定字
  rhythmGame.popTexts.forEach(pt => {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.min(1, pt.life * 1.6);
    ctx.font = '900 18px "PingFang TC", sans-serif';
    ctx.fillText(pt.text, cx, cy - 66 - (0.7 - pt.life) * 28);
  });
  ctx.restore();

  if (rhythmGame.elapsed >= rhythmGame.duration) {
    finishCookingRhythm(false);
  }
}

/* -------------------------------------------------------------------------
   9.14 v5.0「全自動生態缸 / 桌面掛機模式」（Cozy Desk Companion Mode）
   ------------------------------------------------------------------------- */
let deskMode = false;
const deskDiorama = {
  giftTimer: 7.0,
  activeGift: null, // { id, icon, label, qty, bornAt }
  berryArcTimer: 2.5,
  berryToss: null,  // { t, duration }
  pigEatJump: 0
};

const DESK_GIFT_POOL = [
  { key: 'wildTruffles',  icon: '🌰', label: '野生松露', qty: 1 },
  { key: 'sweetBerries',  icon: '🫐', label: '香甜漿果', qty: 1 },
  { key: 'apples',        icon: '🍎', label: '紅蘋果',   qty: 1 },
  { key: 'truffles',      icon: '🍙', label: '香甜松露', qty: 1 },
  { key: 'gold_truffle',  icon: '🍄', label: '黃金松露', qty: 1, isHeld: true }
];

function toggleDeskMode(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !deskMode;
  deskMode = next;
  document.body.classList.toggle('desk-mode', deskMode);
  const exitBtn = document.getElementById('btn-exit-desk-mode');
  if (exitBtn) exitBtn.classList.toggle('hidden', !deskMode);
  if (deskMode) {
    if (cameraMode && typeof toggleCameraMode === 'function') toggleCameraMode(false);
    player.path = [];
    player.targetPin = null;
    deskDiorama.giftTimer = 5.5;
    showToast('🌿 已進入【桌面生態缸觀賞模式】！小動物們會自己生活並送出驚喜禮物喔～');
  }
  updateFishingButtonVisibility();
  resizeCanvases();
}

function handleDeskCanvasTap(lx, ly, w, h) {
  if (!deskDiorama.activeGift) return;
  const gx = w * 0.5;
  const gy = h * 0.54;
  if (Math.hypot(lx - gx, ly - gy) < 54) {
    const g = deskDiorama.activeGift;
    if (g.isHeld) {
      state.bag.heldItems[g.key] = (state.bag.heldItems[g.key] || 0) + g.qty;
    } else {
      state.bag[g.key] = (state.bag[g.key] || 0) + g.qty;
    }
    deskDiorama.activeGift = null;
    deskDiorama.giftTimer = 11.0;
    SoundFX.coinGift();
    triggerHaptic([20, 20, 40]);
    updateExploreHud();
    saveGameState(true);
    showToast(`🎁 收到小夥伴推來的禮物：【${g.icon} ${g.label} ×${g.qty}】！`);
  }
}

function updateAndDrawDeskDiorama(ctx, dt, time, nightNow) {
  const vw = camera.width || 380;
  const vh = camera.height || 640;

  // 1. 樹上松鼠丟果子給小豬吃
  deskDiorama.berryArcTimer -= dt;
  if (deskDiorama.berryArcTimer <= 0 && !deskDiorama.berryToss) {
    deskDiorama.berryToss = { t: 0, duration: 1.1 };
    deskDiorama.berryArcTimer = 4.2;
  }
  if (deskDiorama.berryToss) {
    deskDiorama.berryToss.t += dt;
    if (deskDiorama.berryToss.t >= deskDiorama.berryToss.duration) {
      deskDiorama.berryToss = null;
      deskDiorama.pigEatJump = 0.65;
    }
  }
  if (deskDiorama.pigEatJump > 0) deskDiorama.pigEatJump = Math.max(0, deskDiorama.pigEatJump - dt);

  ctx.save();
  // 左側樹冠與松鼠丟果子動畫
  const treeX = Math.max(54, vw * 0.14);
  const treeY = vh * 0.30;
  ctx.fillStyle = '#7A4F2B';
  ctx.fillRect(treeX - 6, treeY + 6, 12, 42);
  ctx.fillStyle = nightNow ? '#3B6E47' : '#58B368';
  ctx.beginPath(); ctx.arc(treeX, treeY, 26, 0, Math.PI * 2); ctx.fill();
  drawPiggy(ctx, 'acornrel', treeX + 4, treeY - 12, 0.44, { time, facing: 1, phase: 0.4, nightMode: nightNow });

  const eaterX = treeX + 48;
  const eaterY = treeY + 46 - (deskDiorama.pigEatJump > 0 ? Math.sin((deskDiorama.pigEatJump / 0.65) * Math.PI) * 10 : 0);
  drawPiggy(ctx, 'mushroom', eaterX, eaterY, 0.46, { time, facing: -1, phase: 1.2, nightMode: nightNow, specialAction: deskDiorama.pigEatJump > 0 ? 'eat_berry' : null });

  if (deskDiorama.berryToss) {
    const p = deskDiorama.berryToss.t / deskDiorama.berryToss.duration;
    const bx = (treeX + 8) + (eaterX - (treeX + 8)) * p;
    const by = (treeY - 8) + (eaterY - (treeY - 8)) * p - Math.sin(p * Math.PI) * 32;
    ctx.fillStyle = '#E63946';
    ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // 2. 水池旁仰泳發呆的水獺
  const otterX = vw * 0.80 + Math.sin(time * 0.8) * 18;
  const otterY = vh * 0.32 + Math.cos(time * 1.1) * 6;
  ctx.fillStyle = 'rgba(92, 200, 240, 0.48)';
  ctx.beginPath(); ctx.ellipse(vw * 0.80, vh * 0.34, 42, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(otterX, otterY + 5, 16 + Math.sin(time * 3) * 3, 6, 0, 0, Math.PI * 2); ctx.stroke();
  drawPiggy(ctx, 'shellotter', otterX, otterY, 0.44, { time, facing: Math.cos(time * 0.8) >= 0 ? 1 : -1, phase: 2.1, nightMode: nightNow });

  // 3. 屋頂眨眼睛打瞌睡的星夜貓頭鷹（夜晚發光）
  const owlX = vw * 0.50;
  const owlY = Math.max(58, vh * 0.16);
  ctx.fillStyle = '#B85A42';
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(owlX - 32, owlY + 14); ctx.lineTo(owlX, owlY - 4); ctx.lineTo(owlX + 32, owlY + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  drawPiggy(ctx, 'starowl', owlX, owlY - 8, 0.44, { time, facing: 1, phase: 0.7, nightMode: nightNow, specialAction: nightNow ? null : 'nap_sleep' });

  // 4. 定時把撿到的松露／果子／道具推到螢幕中央送給玩家
  if (!deskDiorama.activeGift) {
    deskDiorama.giftTimer -= dt;
    if (deskDiorama.giftTimer <= 0) {
      const picked = DESK_GIFT_POOL[Math.floor(Math.random() * DESK_GIFT_POOL.length)];
      deskDiorama.activeGift = { ...picked, bornAt: time };
    }
  } else {
    const gx = vw * 0.50;
    const gy = vh * 0.54;
    const pulse = 1 + Math.sin(time * 4.5) * 0.08;
    const g = deskDiorama.activeGift;
    drawPiggy(ctx, getLeadPiggy()?.speciesId || 'truffle', gx - 34, gy + 4, 0.52, { time, facing: 1, nightMode: nightNow });
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(255, 248, 205, 0.94)';
    ctx.strokeStyle = '#C98A16';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g.icon, 0, 1);
    ctx.restore();
    ctx.fillStyle = 'rgba(45, 34, 28, 0.80)';
    ctx.beginPath(); ctx.roundRect(gx - 68, gy + 28, 136, 22, 999); ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.font = 'bold 11px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`👆 點擊領取 ${g.label}`, gx, gy + 42.5);
  }
  ctx.restore();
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

/* -------------------------------------------------------------------------
   9.16 v5.5 / v5.5.1「奇幻夢境迷宮」(6×6 Roguelike 無限隨機探索)
   ------------------------------------------------------------------------- */
const DREAM_GRID_DIM = 6;
const dreamMazeState = {
  floor: 1,
  cells: [],
  playerIdx: 30,
  visited: new Set([30]),
  blessings: [],
  victory: false,
  log: '點擊發亮金框的相鄰格子探索夢境！第 3 層終點藏有夢魘守衛與珍稀進化石！'
};

function generateDreamFloor(floorNum) {
  const total = DREAM_GRID_DIM * DREAM_GRID_DIM;
  const startIdx = 5 * DREAM_GRID_DIM + 0;
  const exitIdx = 0 * DREAM_GRID_DIM + 5;

  // 保證至少有一條從 (5,0) 到 (0,5) 的可通行路徑，絕不卡關
  const steps = ['U','U','U','U','U','R','R','R','R','R'];
  for (let i = steps.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [steps[i], steps[j]] = [steps[j], steps[i]];
  }
  const safePath = new Set([startIdx]);
  let cr = 5, cc = 0;
  steps.forEach(dir => {
    if (dir === 'U') cr -= 1;
    else cc += 1;
    safePath.add(cr * DREAM_GRID_DIM + cc);
  });

  const cells = Array.from({ length: total }, (_, idx) => ({
    idx,
    type: 'floor',
    cleared: false
  }));
  cells[startIdx].type = 'start';
  cells[startIdx].cleared = true;
  cells[exitIdx].type = floorNum >= 3 ? 'boss' : 'portal';

  const offPath = [];
  const otherOpen = [];
  for (let i = 0; i < total; i++) {
    if (i === startIdx || i === exitIdx) continue;
    if (!safePath.has(i)) offPath.push(i);
    otherOpen.push(i);
  }
  for (let i = offPath.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [offPath[i], offPath[j]] = [offPath[j], offPath[i]];
  }
  const wallSet = new Set(offPath.slice(0, Math.min(5, offPath.length)));
  wallSet.forEach(wIdx => { cells[wIdx].type = 'wall'; });

  const candidates = otherOpen.filter(i => !wallSet.has(i));
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  let cursor = 0;
  for (let k = 0; k < 2 && cursor < candidates.length; k++, cursor++) {
    cells[candidates[cursor]].type = 'chest';
  }
  for (let k = 0; k < 3 && cursor < candidates.length; k++, cursor++) {
    cells[candidates[cursor]].type = 'monster';
  }
  if (cursor < candidates.length) {
    cells[candidates[cursor]].type = 'spring';
  }

  dreamMazeState.floor = floorNum;
  dreamMazeState.cells = cells;
  dreamMazeState.playerIdx = startIdx;
  dreamMazeState.visited = new Set([startIdx]);
}

function resetDreamMazeRun() {
  dreamMazeState.blessings = [];
  dreamMazeState.victory = false;
  dreamMazeState.log = '💤 帶著領隊進入第 1 層夢境！點擊金框相鄰格前進探索吧！';
  generateDreamFloor(1);
}

function openDreamMazeModal() {
  const lead = getLeadPiggy();
  if (!lead || lead.hp <= 0) {
    showToast('領隊體力不足！先回泉水或使用蜂蜜蘋果回復再進入夢境吧～');
    return;
  }
  if (!dreamMazeState.cells.length || dreamMazeState.victory) {
    resetDreamMazeRun();
  }
  document.getElementById('dream-maze-modal').classList.remove('hidden');
  renderDreamMazeModal();
}

function renderDreamMazeModal() {
  const lead = getLeadPiggy();
  document.getElementById('dream-maze-floor-label').textContent = dreamMazeState.victory
    ? '🏆 夢境第 3 / 3 層・全通關！'
    : `🌙 第 ${dreamMazeState.floor} / 3 層`;
  if (lead) {
    document.getElementById('dream-maze-lead-label').textContent = `${lead.name} HP ${lead.hp}/${lead.maxHp}`;
    const pct = Math.max(0, Math.round((lead.hp / Math.max(1, lead.maxHp)) * 100));
    const bar = document.getElementById('dream-maze-hp-bar');
    bar.style.width = pct + '%';
    bar.style.background = pct > 50 ? '#72EFDD' : pct > 25 ? '#FFD166' : '#FF758F';
  }

  const blessBar = document.getElementById('dream-blessing-bar');
  if (dreamMazeState.blessings.length === 0) {
    blessBar.innerHTML = '<span class="dream-blessing-pill">✨ 尚未獲得夢境祝福</span>';
  } else {
    blessBar.innerHTML = dreamMazeState.blessings.map(bid => {
      const b = DREAM_BLESSINGS_DB[bid];
      return b ? `<span class="dream-blessing-pill" title="${b.desc}">${b.icon} ${b.name}</span>` : '';
    }).join('');
  }

  const gridEl = document.getElementById('dream-maze-grid');
  gridEl.innerHTML = '';
  const pr = Math.floor(dreamMazeState.playerIdx / DREAM_GRID_DIM);
  const pc = dreamMazeState.playerIdx % DREAM_GRID_DIM;

  dreamMazeState.cells.forEach((cell, idx) => {
    const r = Math.floor(idx / DREAM_GRID_DIM);
    const c = idx % DREAM_GRID_DIM;
    const isCurrent = idx === dreamMazeState.playerIdx;
    const isAdj = !dreamMazeState.victory && (Math.abs(r - pr) + Math.abs(c - pc) === 1) && cell.type !== 'wall';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dream-cell' +
      (cell.type === 'wall' ? ' wall' : '') +
      (dreamMazeState.visited.has(idx) ? ' visited' : '') +
      (isAdj ? ' adjacent' : '') +
      (isCurrent ? ' current' : '');
    btn.disabled = !isAdj;

    let icon = '·';
    if (isCurrent) icon = '🐾';
    else if (cell.type === 'wall') icon = '☁️';
    else if (cell.type === 'chest') icon = cell.cleared ? '✓' : '🎁';
    else if (cell.type === 'monster') icon = cell.cleared ? '✓' : '👾';
    else if (cell.type === 'spring') icon = cell.cleared ? '✓' : '💧';
    else if (cell.type === 'portal') icon = '🌀';
    else if (cell.type === 'boss') icon = cell.cleared ? '🏆' : '👑';
    btn.textContent = icon;

    if (isAdj) {
      btn.addEventListener('click', () => handleDreamCellTap(idx));
    }
    gridEl.appendChild(btn);
  });

  document.getElementById('dream-maze-log').textContent = dreamMazeState.log;
}

function startDreamMazeBattle(cellIdx, isBoss) {
  const lead = getLeadPiggy();
  const baseLv = lead ? Math.max(8, lead.level + dreamMazeState.floor - 1) : 12;
  const spId = isBoss
    ? NIGHTMARE_GUARDIAN_CONFIG.speciesId
    : DREAM_MAZE_MONSTERS[Math.floor(Math.random() * DREAM_MAZE_MONSTERS.length)];
  const enemyLv = isBoss ? Math.max(NIGHTMARE_GUARDIAN_CONFIG.minLevel, baseLv + 2) : baseLv;

  document.getElementById('dream-maze-modal').classList.add('hidden');
  state.mode = 'BATTLE';
  battle.isBoss = false;
  battle.altarKey = null;
  battle.isDreamMaze = true;
  battle.isDreamBoss = Boolean(isBoss);
  battle.dreamBlessings = [...dreamMazeState.blessings];
  battle.dreamCellIndex = cellIdx;
  battle.isCustomGym = false;
  battle.customGymRule = null;
  battle.customGymBackup = null;
  battle.championStageIndex = 0;
  battle.bossNpc = 'bobbi';
  battle.bossQueue = [];
  battle.bossIndex = 0;
  battle.activeWildRef = null;
  battle.sentToRanchMsg = '';
  battle.enemy = createPiggyInstance(spId, applyHardModeLevel(enemyLv, isBoss), !isBoss && Math.random() < 0.12);
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();
  state.dexSeen.add(spId);

  SoundFX.oink();
  setTimeout(() => (isBoss ? SoundFX.evolve() : SoundFX.encounter()), battleDelay(150));

  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    setBattleLog(
      isBoss
        ? `👑 夢境深處的【${NIGHTMARE_GUARDIAN_CONFIG.title}】現身了！攜帶著夢境祝福迎戰吧！`
        : `💤 夢境第 ${dreamMazeState.floor} 層出現了夢境幻獸【${battle.enemy.name}】！單人領隊出戰！`
    );
    flash.classList.remove('active');
  }, battleDelay(200));
}

function handleDreamCellTap(idx) {
  const cell = dreamMazeState.cells[idx];
  if (!cell || cell.type === 'wall' || dreamMazeState.victory) return;
  dreamMazeState.playerIdx = idx;
  dreamMazeState.visited.add(idx);
  SoundFX.tap();

  if (cell.type === 'chest' && !cell.cleared) {
    cell.cleared = true;
    const unowned = DREAM_BLESSING_ORDER.filter(id => !dreamMazeState.blessings.includes(id));
    if (unowned.length > 0) {
      const pick = unowned[Math.floor(Math.random() * unowned.length)];
      dreamMazeState.blessings.push(pick);
      const b = DREAM_BLESSINGS_DB[pick];
      state.bag.truffles += 1;
      dreamMazeState.log = `🎁 打開夢境寶箱！獲得祝福【${b.icon} ${b.name}】（${b.desc}）與 🍙×1！`;
    } else {
      const lead = getLeadPiggy();
      if (lead) lead.hp = Math.min(lead.maxHp, lead.hp + Math.round(lead.maxHp * 0.25));
      state.bag.wildTruffles += 1;
      dreamMazeState.log = '🎁 打開夢境寶箱！回復 25% 體力並獲得 🌰 野生松露×1！';
    }
    SoundFX.catchWin();
    saveGameState(false);
    renderDreamMazeModal();
  } else if (cell.type === 'spring' && !cell.cleared) {
    cell.cleared = true;
    const lead = getLeadPiggy();
    if (lead) {
      const heal = Math.max(8, Math.round(lead.maxHp * 0.5));
      lead.hp = Math.min(lead.maxHp, lead.hp + heal);
      lead.status = null;
      dreamMazeState.log = `💧 在星光夢泉休息了一下！${lead.name} 回復了 ${heal} 點體力！`;
    }
    SoundFX.heal();
    renderDreamMazeModal();
  } else if (cell.type === 'monster' && !cell.cleared) {
    startDreamMazeBattle(idx, false);
  } else if (cell.type === 'portal') {
    const nextFloor = dreamMazeState.floor + 1;
    SoundFX.evolve();
    generateDreamFloor(nextFloor);
    dreamMazeState.log = `🌀 穿越傳送門來到第 ${nextFloor} / 3 層！${nextFloor === 3 ? '前方終點是夢魘守衛！' : '繼續收集夢境祝福吧！'}`;
    renderDreamMazeModal();
  } else if (cell.type === 'boss' && !cell.cleared) {
    startDreamMazeBattle(idx, true);
  } else {
    dreamMazeState.log = '☁️ 腳下是軟綿綿的夢境雲朵，繼續前進吧！';
    renderDreamMazeModal();
  }
}

/* -------------------------------------------------------------------------
   9.17 v5.5「玩家自訂榮譽道館」(Custom Gym Builder & 3v3 守館戰)
   ------------------------------------------------------------------------- */
function getCustomGymTier(streak = 0) {
  let picked = CUSTOM_GYM_TIERS[0];
  CUSTOM_GYM_TIERS.forEach(t => {
    if (streak >= t.minStreak) picked = t;
  });
  return picked;
}

function ensureCustomGymDefenders() {
  const allOwned = [...state.party, ...state.ranchPigs];
  const uidMap = new Map(allOwned.map(p => [p.uid, p]));
  state.customGym.defenders = (state.customGym.defenders || []).filter(uid => uidMap.has(uid)).slice(0, 3);
  if (state.customGym.defenders.length === 0) {
    allOwned.slice(0, 3).forEach(p => state.customGym.defenders.push(p.uid));
  }
}

function openCustomGymModal() {
  player.path = [];
  player.targetPin = null;
  ensureCustomGymDefenders();
  renderCustomGymModal();
  SoundFX.tap();
  document.getElementById('custom-gym-modal').classList.remove('hidden');
}

function renderCustomGymModal() {
  ensureCustomGymDefenders();
  const allOwned = [...state.party, ...state.ranchPigs];
  const uidMap = new Map(allOwned.map(p => [p.uid, p]));
  const streak = state.customGym.winStreak || 0;
  const tier = getCustomGymTier(streak);

  document.getElementById('custom-gym-tier-title').textContent = `${tier.icon} ${tier.name}`;
  document.getElementById('custom-gym-streak-text').textContent =
    `目前連勝 ${streak} 場 · 累計守館 ${state.customGym.totalWins || 0} 勝 · ${tier.desc}`;
  document.getElementById('custom-gym-tier-badge').textContent = tier.icon;

  const slotsEl = document.getElementById('custom-gym-slots');
  slotsEl.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const uid = state.customGym.defenders[i];
    const pig = uid ? uidMap.get(uid) : null;
    const slotBtn = document.createElement('button');
    slotBtn.type = 'button';
    slotBtn.className = 'custom-gym-slot' + (pig ? ' filled' : '');
    if (pig) {
      slotBtn.innerHTML = `
        <canvas width="44" height="44" style="width:44px;height:44px;"></canvas>
        <div style="font-size:11.5px;font-weight:900;color:var(--ink-main);">${pig.isShiny ? '✨' : ''}${pig.name}</div>
        <div class="tabular-nums" style="font-size:10.5px;color:var(--ink-muted);">Lv.${pig.level} · 點擊移除</div>
      `;
      renderPiggyPortrait(slotBtn.querySelector('canvas'), pig.speciesId, 44, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
      slotBtn.addEventListener('click', () => {
        SoundFX.tap();
        state.customGym.defenders.splice(i, 1);
        saveGameState(false);
        renderCustomGymModal();
      });
    } else {
      slotBtn.innerHTML = `<span style="font-size:20px;">➕</span><span>守衛位 ${i + 1}</span>`;
    }
    slotsEl.appendChild(slotBtn);
  }

  const rosterEl = document.getElementById('custom-gym-roster');
  rosterEl.innerHTML = '';
  allOwned.forEach(pig => {
    const assigned = state.customGym.defenders.includes(pig.uid);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'kitchen-pig-chip' + (assigned ? ' selected' : '');
    chip.innerHTML = `
      <canvas width="28" height="28" style="width:28px;height:28px;"></canvas>
      <span>${pig.isShiny ? '✨' : ''}${pig.name} Lv.${pig.level}</span>
    `;
    renderPiggyPortrait(chip.querySelector('canvas'), pig.speciesId, 28, pig.isShiny, pig.accessory, getPigRenderOpts(pig));
    chip.addEventListener('click', () => {
      SoundFX.tap();
      if (assigned) {
        state.customGym.defenders = state.customGym.defenders.filter(id => id !== pig.uid);
      } else {
        if (state.customGym.defenders.length >= 3) {
          state.customGym.defenders.shift();
        }
        state.customGym.defenders.push(pig.uid);
      }
      saveGameState(false);
      renderCustomGymModal();
    });
    rosterEl.appendChild(chip);
  });

  const rulesEl = document.getElementById('custom-gym-rules');
  rulesEl.innerHTML = '';
  CUSTOM_GYM_RULE_ORDER.forEach(ruleId => {
    const r = CUSTOM_GYM_RULES_DB[ruleId];
    const active = state.customGym.rule === ruleId;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'custom-gym-rule-btn' + (active ? ' active' : '');
    btn.innerHTML = `
      <div>
        <div style="font-size:12.5px;font-weight:900;">${r.icon} ${r.name}</div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-muted);margin-top:2px;">${r.desc}</div>
      </div>
      <span>${active ? '✅' : '○'}</span>
    `;
    btn.addEventListener('click', () => {
      SoundFX.tap();
      state.customGym.rule = ruleId;
      saveGameState(false);
      renderCustomGymModal();
    });
    rulesEl.appendChild(btn);
  });

  const startBtn = document.getElementById('btn-start-custom-gym');
  startBtn.disabled = state.customGym.defenders.length === 0;
}

function startCustomGymDefenseBattle() {
  ensureCustomGymDefenders();
  const allOwned = [...state.party, ...state.ranchPigs];
  const uidMap = new Map(allOwned.map(p => [p.uid, p]));
  const pickedOrig = state.customGym.defenders.map(uid => uidMap.get(uid)).filter(Boolean);
  if (pickedOrig.length === 0) {
    showToast('請先指派至少 1 位守衛夥伴再開放踢館！');
    return;
  }

  // 建立備份，並用健康狀態的守衛副本進入 3v3 守館戰
  battle.customGymBackup = {
    party: state.party,
    ranchPigs: state.ranchPigs,
    activeIndex: state.activeIndex
  };
  const defenderCopies = pickedOrig.map(orig => ({
    ...orig,
    skills: [...orig.skills],
    learnedPool: [...(orig.learnedPool || orig.skills)],
    hp: orig.maxHp,
    status: null,
    shieldTurns: 0,
    statStage: 0
  }));
  state.party = defenderCopies;
  state.activeIndex = 0;

  const avgLv = Math.round(defenderCopies.reduce((s, p) => s + p.level, 0) / defenderCopies.length);
  const challengerLv = Math.min(28, Math.max(8, avgLv + Math.min(5, Math.floor((state.customGym.winStreak || 0) / 2))));
  const pool = SPECIES_ORDER.filter(id => id !== 'yuyubun');
  const challengerTeam = [0, 1, 2].map(() => {
    const spId = pool[Math.floor(Math.random() * pool.length)];
    return createPiggyInstance(spId, applyHardModeLevel(challengerLv, true), Math.random() < 0.10);
  });

  state.mode = 'BATTLE';
  battle.isBoss = true;
  battle.altarKey = null;
  battle.isDreamMaze = false;
  battle.isDreamBoss = false;
  battle.dreamBlessings = [];
  battle.dreamCellIndex = -1;
  battle.isCustomGym = true;
  battle.customGymRule = state.customGym.rule || 'regen';
  battle.customGymChallengerName = CUSTOM_GYM_CHALLENGER_NAMES[Math.floor(Math.random() * CUSTOM_GYM_CHALLENGER_NAMES.length)];
  battle.championStageIndex = 0;
  battle.bossNpc = 'bobbi';
  battle.bossQueue = challengerTeam;
  battle.bossIndex = 0;
  battle.enemy = challengerTeam[0];
  battle.activeWildRef = null;
  battle.sentToRanchMsg = '';
  resetBattleRuntime();
  ChiptuneBGM.syncTrack();
  state.dexSeen.add(battle.enemy.speciesId);

  SoundFX.oink();
  setTimeout(() => SoundFX.encounter(), battleDelay(150));

  const ruleObj = CUSTOM_GYM_RULES_DB[battle.customGymRule] || CUSTOM_GYM_RULES_DB.regen;
  const flash = document.getElementById('flash-overlay');
  flash.classList.add('active');
  setTimeout(() => {
    document.getElementById('custom-gym-modal').classList.add('hidden');
    document.getElementById('explore-screen').classList.add('hidden');
    document.getElementById('battle-screen').classList.remove('hidden');
    updateBattleSpeedAutoUI();
    resizeCanvases();
    renderBattleUI();
    setBattleLog(`🏛️ ${battle.customGymChallengerName} 踢館來襲！道館規則【${ruleObj.icon} ${ruleObj.name}】啟動！`);
    flash.classList.remove('active');
  }, battleDelay(210));
}

/* -------------------------------------------------------------------------
   9.18 v5.5.1 專屬傳說神獸 #053「鈺鈺兔」浪漫加入動畫與事件綁定
   ------------------------------------------------------------------------- */
const yuyubunJoinCanvas = document.getElementById('yuyubun-join-canvas');
const yuyubunJoinCtx = yuyubunJoinCanvas ? yuyubunJoinCanvas.getContext('2d') : null;
const yuyubunJoinPetals = Array.from({ length: 18 }, (_, i) => ({
  x: Math.random(),
  y: Math.random(),
  vx: -0.08 - Math.random() * 0.08,
  vy: 0.14 + Math.random() * 0.14,
  rot: i * 0.7,
  size: 3.5 + (i % 3) * 1.4
}));

function openYuyubunJoinModal() {
  document.getElementById('yuyubun-join-modal').classList.remove('hidden');
  resizeCanvases();
  SoundFX.evolve();
}

function updateAndDrawYuyubunJoin(dt, time) {
  if (!yuyubunJoinCanvas || !yuyubunJoinCtx) return;
  const rect = yuyubunJoinCanvas.getBoundingClientRect();
  const w = rect.width || 330;
  const h = rect.height || 196;
  const ctx = yuyubunJoinCtx;

  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2B174D');
  bg.addColorStop(0.55, '#72316F');
  bg.addColorStop(1, '#FFD4E6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 流星雨背景
  for (let i = 0; i < 4; i++) {
    const progress = (time * 0.65 + i * 0.27) % 1;
    const mx = w * (0.95 - progress * 0.85) + i * 24;
    const my = h * (0.05 + progress * 0.55);
    ctx.strokeStyle = 'rgba(255, 240, 175, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + 22, my - 14);
    ctx.stroke();
  }

  // 櫻花花田地景
  ctx.fillStyle = '#FFA3C8';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.94, w * 0.55, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // 星光躍出光圈
  const haloR = 54 + Math.sin(time * 4) * 5;
  const halo = ctx.createRadialGradient(w * 0.5, h * 0.52, 8, w * 0.5, h * 0.52, haloR);
  halo.addColorStop(0, 'rgba(255, 250, 230, 0.92)');
  halo.addColorStop(0.6, 'rgba(255, 195, 225, 0.42)');
  halo.addColorStop(1, 'rgba(255, 195, 225, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.52, haloR, 0, Math.PI * 2);
  ctx.fill();

  // 鈺鈺兔開心瞇眼跳躍登場
  const hop = Math.abs(Math.sin(time * 3.4)) * 9;
  drawPiggy(ctx, 'yuyubun', w * 0.5, h * 0.56 - hop, 1.75, {
    time,
    facing: 1,
    joinSmile: true,
    accessory: 'crown',
    speciesId: 'yuyubun'
  });

  // 飄落粉色櫻花花瓣
  yuyubunJoinPetals.forEach(p => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += dt * 2.4;
    if (p.x < -0.05) p.x = 1.05;
    if (p.y > 1.05) p.y = -0.05;
    ctx.save();
    ctx.translate(p.x * w, p.y * h);
    ctx.rotate(p.rot);
    ctx.fillStyle = 'rgba(255, 185, 220, 0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.3, p.size * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

// v5.0 UI 事件綁定
if (fishBtnEl) {
  fishBtnEl.addEventListener('click', () => {
    SoundFX.tap();
    openFishingModal();
  });
}
const closeFishingBtn = document.getElementById('btn-close-fishing');
if (closeFishingBtn) {
  closeFishingBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('fishing-modal').classList.add('hidden');
  });
}
const fishingActionBtn = document.getElementById('btn-fishing-action');
if (fishingActionBtn) {
  fishingActionBtn.addEventListener('click', () => handleFishingAction());
}
if (fishingCanvas) {
  fishingCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleFishingAction();
  });
}
const openFishDexBtn = document.getElementById('btn-open-fish-dex');
if (openFishDexBtn) {
  openFishDexBtn.addEventListener('click', () => {
    SoundFX.tap();
    openFishDexModal();
  });
}
const closeFishDexBtn = document.getElementById('btn-close-fish-dex');
if (closeFishDexBtn) {
  closeFishDexBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('fish-dex-modal').classList.add('hidden');
  });
}
const rhythmTapBtn = document.getElementById('btn-rhythm-tap');
if (rhythmTapBtn) {
  rhythmTapBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleRhythmTap();
  });
}
if (rhythmCanvas) {
  rhythmCanvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    handleRhythmTap();
  });
}
const closeRhythmBtn = document.getElementById('btn-close-rhythm');
if (closeRhythmBtn) {
  closeRhythmBtn.addEventListener('click', () => {
    SoundFX.tap();
    finishCookingRhythm(true);
  });
}
const deskModeBtn = document.getElementById('btn-desk-mode');
if (deskModeBtn) {
  deskModeBtn.addEventListener('click', () => {
    SoundFX.tap();
    toggleDeskMode(true);
  });
}
const exitDeskModeBtn = document.getElementById('btn-exit-desk-mode');
if (exitDeskModeBtn) {
  exitDeskModeBtn.addEventListener('click', () => {
    SoundFX.tap();
    toggleDeskMode(false);
  });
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

const openDreamMazeBtn = document.getElementById('btn-open-dream-maze');
if (openDreamMazeBtn) {
  openDreamMazeBtn.addEventListener('click', () => {
    SoundFX.tap();
    openDreamMazeModal();
  });
}
const closeDreamMazeBtn = document.getElementById('btn-close-dream-maze');
if (closeDreamMazeBtn) {
  closeDreamMazeBtn.addEventListener('click', () => {
    SoundFX.tap();
    document.getElementById('dream-maze-modal').classList.add('hidden');
  });
}
const restartDreamMazeBtn = document.getElementById('btn-dream-restart');
if (restartDreamMazeBtn) {
  restartDreamMazeBtn.addEventListener('click', () => {
    SoundFX.tap();
    resetDreamMazeRun();
    renderDreamMazeModal();
  });
}
const closeCustomGymBtn = document.getElementById('btn-close-custom-gym');
if (closeCustomGymBtn) {
  closeCustomGymBtn.addEventListener('click', () => {
    SoundFX.tap();
    player.customGymPromptCooldown = 3.2;
    document.getElementById('custom-gym-modal').classList.add('hidden');
  });
}
const startCustomGymBtn = document.getElementById('btn-start-custom-gym');
if (startCustomGymBtn) {
  startCustomGymBtn.addEventListener('click', () => {
    SoundFX.tap();
    startCustomGymDefenseBattle();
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

function resizeCanvases() {
  const dpr = window.devicePixelRatio || 1;
  [titleCanvas, mapCanvas, battleCanvas, ranchCanvas, pettingCanvas, raceCanvas, arenaCanvas, fishingCanvas, rhythmCanvas, yuyubunJoinCanvas].forEach(cvs => {
    if (!cvs) return;
    const rect = cvs.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      cvs.width = Math.round(rect.width * dpr);
      cvs.height = Math.round(rect.height * dpr);
      const c = cvs.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (cvs === mapCanvas) {
        camera.width = rect.width;
        camera.height = rect.height;
      }
    }
  });
}

window.addEventListener('resize', resizeCanvases);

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

  if (yuyubunJoinModal && !yuyubunJoinModal.classList.contains('hidden')) {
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
