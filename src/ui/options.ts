import type { AudioSystem } from '../audio/audioSystem';
import { loadSettings, saveSettings } from '../core/storage';

export interface OptionsHandle {
  toggle(): void;
  open(): void;
  close(): void;
  isOpen(): boolean;
  getQuality(): 'high' | 'low';
  setQuality(q: 'high' | 'low'): void;
  domElement: HTMLElement;
}

export function createOptionsOverlay(
  container: HTMLElement,
  audio: AudioSystem,
  onQualityChange?: (quality: 'high' | 'low') => void,
): OptionsHandle {
  let open = false;
  const initialSettings = loadSettings();
  let currentQuality: 'high' | 'low' = initialSettings.quality;

  // Apply loaded settings to audio
  audio.setMusic(initialSettings.music);
  audio.setSfx(initialSettings.sfx);
  audio.setAnnouncer(initialSettings.announcer);

  const persist = () => {
    saveSettings({
      music: audio.options.music,
      sfx: audio.options.sfx,
      announcer: audio.options.announcer,
      quality: currentQuality,
    });
  };

  const overlay = document.createElement('div');
  overlay.id = 'options-overlay';
  overlay.style.cssText = `
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.75);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    font-family: 'Press Start 2P', monospace;
    user-select: none;
    pointer-events: auto;
  `;

  const box = document.createElement('div');
  box.style.cssText = `
    background: #080e1c;
    border: 4px solid #3b5998;
    box-shadow: 0 0 25px rgba(0, 140, 255, 0.45);
    border-radius: 6px;
    padding: 24px;
    width: 360px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: #fff;
    text-align: center;
  `;

  const title = document.createElement('div');
  title.innerText = 'OPTIONS / F/X';
  title.style.cssText = 'font-size: 13px; font-weight: bold; color: #facc15; letter-spacing: 1px;';
  box.appendChild(title);

  function createToggleBtn(label: string, getVal: () => boolean, setVal: (v: boolean) => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.style.cssText = `
      background: #1e293b;
      border: 2px outset #60a5fa;
      border-radius: 4px;
      color: #fff;
      font-family: inherit;
      font-size: 9px;
      padding: 10px;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
    `;
    const updateLabel = () => {
      const state = getVal();
      btn.innerHTML = `<span>${label}</span><span style="color: ${state ? '#4ade80' : '#f87171'}">${state ? 'ON' : 'OFF'}</span>`;
    };
    btn.onclick = () => {
      setVal(!getVal());
      updateLabel();
      persist();
    };
    updateLabel();
    return btn;
  }

  const musicBtn = createToggleBtn('MUSIC', () => audio.options.music, (v) => audio.setMusic(v));
  const sfxBtn = createToggleBtn('SFX', () => audio.options.sfx, (v) => audio.setSfx(v));
  const larryBtn = createToggleBtn('LARRY HUFFMAN', () => audio.options.announcer, (v) => audio.setAnnouncer(v));

  // Quality toggle (High = full bloom + shadows, Low = streamlined for low-end machines)
  const qualityBtn = document.createElement('div');
  qualityBtn.id = 'quality-toggle-btn';
  qualityBtn.setAttribute('role', 'button');
  qualityBtn.tabIndex = 0;
  qualityBtn.style.cssText = `
    background: #1e293b;
    border: 2px outset #60a5fa;
    border-radius: 4px;
    color: #fff;
    font-family: inherit;
    font-size: 9px;
    padding: 10px;
    cursor: pointer;
    display: flex;
    justify-content: space-between;
    box-sizing: border-box;
  `;
  const updateQualityLabel = () => {
    qualityBtn.innerHTML = `<span>QUALITY</span><span style="color: ${currentQuality === 'high' ? '#38bdf8' : '#fb923c'}">${currentQuality.toUpperCase()}</span>`;
  };
  qualityBtn.onclick = () => {
    currentQuality = currentQuality === 'high' ? 'low' : 'high';
    updateQualityLabel();
    onQualityChange?.(currentQuality);
    persist();
  };
  updateQualityLabel();

  box.append(musicBtn, sfxBtn, larryBtn, qualityBtn);

  const closeBtn = document.createElement('button');
  closeBtn.innerText = 'RESUME';
  closeBtn.style.cssText = `
    margin-top: 8px;
    background: #f59e0b;
    border: 2px outset #fef08a;
    border-radius: 4px;
    color: #0f172a;
    font-family: inherit;
    font-size: 11px;
    padding: 10px;
    cursor: pointer;
    font-weight: bold;
  `;
  closeBtn.onclick = () => handle.close();
  box.appendChild(closeBtn);

  overlay.appendChild(box);
  container.appendChild(overlay);

  // Small corner button
  const openBtn = document.createElement('button');
  openBtn.id = 'options-toggle-btn';
  openBtn.innerText = '⚙ F/X';
  openBtn.style.cssText = `
    position: absolute;
    bottom: 12px;
    right: 12px;
    z-index: 50;
    background: rgba(15, 23, 42, 0.85);
    border: 2px solid #38bdf8;
    border-radius: 4px;
    color: #facc15;
    font-family: inherit;
    font-size: 8px;
    padding: 6px 10px;
    cursor: pointer;
    pointer-events: auto;
  `;
  openBtn.onclick = () => handle.toggle();
  container.appendChild(openBtn);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'o' || e.key === 'O' || (e.key === 'Escape' && open)) {
      handle.toggle();
    }
  });

  const handle: OptionsHandle = {
    toggle() {
      if (open) handle.close();
      else handle.open();
    },
    open() {
      open = true;
      overlay.style.display = 'flex';
    },
    close() {
      open = false;
      overlay.style.display = 'none';
    },
    isOpen() {
      return open;
    },
    getQuality() {
      return currentQuality;
    },
    setQuality(q: 'high' | 'low') {
      currentQuality = q;
      updateQualityLabel();
      onQualityChange?.(q);
      persist();
    },
    domElement: overlay,
  };

  return handle;
}
