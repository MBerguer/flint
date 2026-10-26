import type { AudioSystem } from '../audio/audioSystem';

export interface OptionsHandle {
  toggle(): void;
  open(): void;
  close(): void;
  isOpen(): boolean;
  domElement: HTMLElement;
}

export function createOptionsOverlay(container: HTMLElement, audio: AudioSystem): OptionsHandle {
  let open = false;

  const overlay = document.createElement('div');
  overlay.id = 'options-overlay';
  overlay.style.cssText = `
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.7);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    font-family: monospace;
    user-select: none;
    pointer-events: auto;
  `;

  const box = document.createElement('div');
  box.style.cssText = `
    background: #111422;
    border: 4px solid #4a68aa;
    box-shadow: 0 0 20px rgba(0, 200, 255, 0.4);
    border-radius: 8px;
    padding: 24px 32px;
    width: 320px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    color: #fff;
    text-align: center;
  `;

  const title = document.createElement('div');
  title.innerText = 'AUDIO & F/X OPTIONS';
  title.style.cssText = 'font-size: 18px; font-weight: bold; color: #ffcc00; letter-spacing: 2px;';
  box.appendChild(title);

  function createToggleBtn(label: string, getVal: () => boolean, setVal: (v: boolean) => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.style.cssText = `
      background: #1c2640;
      border: 2px solid #5a7ab8;
      border-radius: 4px;
      color: #fff;
      font-family: inherit;
      font-size: 14px;
      font-weight: bold;
      padding: 10px 14px;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
      transition: background 0.15s;
    `;
    const updateLabel = () => {
      const state = getVal();
      btn.innerHTML = `<span>${label}</span><span style="color: ${state ? '#44ff44' : '#ff4444'}">${state ? 'ON' : 'OFF'}</span>`;
    };
    btn.onclick = () => {
      setVal(!getVal());
      updateLabel();
    };
    updateLabel();
    return btn;
  }

  const musicBtn = createToggleBtn('MUSIC', () => audio.options.music, (v) => audio.setMusic(v));
  const sfxBtn = createToggleBtn('SFX', () => audio.options.sfx, (v) => audio.setSfx(v));
  const larryBtn = createToggleBtn('LARRY HUFFMAN', () => audio.options.announcer, (v) => audio.setAnnouncer(v));

  box.appendChild(musicBtn);
  box.appendChild(sfxBtn);
  box.appendChild(larryBtn);

  const closeBtn = document.createElement('button');
  closeBtn.innerText = 'RESUME';
  closeBtn.style.cssText = `
    margin-top: 10px;
    background: #ffaa00;
    border: none;
    border-radius: 4px;
    color: #111;
    font-family: inherit;
    font-size: 15px;
    font-weight: bold;
    padding: 10px;
    cursor: pointer;
  `;
  closeBtn.onclick = () => handle.close();
  box.appendChild(closeBtn);

  overlay.appendChild(box);
  container.appendChild(overlay);

  // Small button in the corner of the screen to open options
  const openBtn = document.createElement('button');
  openBtn.id = 'options-toggle-btn';
  openBtn.innerText = '⚙ F/X';
  openBtn.style.cssText = `
    position: absolute;
    bottom: 12px;
    right: 12px;
    z-index: 50;
    background: rgba(20, 25, 40, 0.85);
    border: 2px solid #5a7ab8;
    border-radius: 4px;
    color: #ffd700;
    font-family: monospace;
    font-size: 13px;
    font-weight: bold;
    padding: 6px 12px;
    cursor: pointer;
    pointer-events: auto;
    box-shadow: 0 2px 6px rgba(0,0,0,0.4);
  `;
  openBtn.onclick = () => handle.toggle();
  container.appendChild(openBtn);

  // Toggle with key 'O'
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
    domElement: overlay,
  };

  return handle;
}
