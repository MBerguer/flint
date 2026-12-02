// src/ui/customMusicPicker.ts - In-game F/X button to load local MP3/OGG/WAV tracks interleaved with CC0 soundtrack

import { addRuntimeCustomTracks, clearRuntimeCustomTracks, getActivePlaylist, ORIGINAL_TRACK_COUNT } from '../audio/customPack';
import type { AudioSystem } from '../audio/audioSystem';

export function createCustomMusicRow(audio: AudioSystem): HTMLElement {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;gap:6px;width:100%;';

  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'audio/*';
  input.multiple = true;
  input.style.display = 'none';

  const loadBtn = document.createElement('div');
  loadBtn.setAttribute('role', 'button');
  loadBtn.tabIndex = 0;
  loadBtn.innerText = 'LOAD CUSTOM MUSIC (MP3)';
  loadBtn.style.cssText =
    'flex:1;padding:8px 10px;background:#1e3a8a;border:2px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:8px;cursor:pointer;text-align:center;';

  const clearBtn = document.createElement('div');
  clearBtn.setAttribute('role', 'button');
  clearBtn.tabIndex = 0;
  clearBtn.innerText = 'RESET';
  clearBtn.style.cssText =
    'padding:8px 10px;background:#334155;border:2px outset #64748b;border-radius:4px;color:#cbd5e1;font-family:inherit;font-size:8px;cursor:pointer;text-align:center;';

  const updateLabel = () => {
    const customCount = getActivePlaylist().filter((t) => t.source === 'custom').length;
    if (customCount >= ORIGINAL_TRACK_COUNT) {
      loadBtn.innerText = `CUSTOM MUSIC: ${customCount} (100% CUSTOM)`;
    } else if (customCount > 0) {
      loadBtn.innerText = `CUSTOM MUSIC: ${customCount}/${ORIGINAL_TRACK_COUNT} (+CC0)`;
    } else {
      loadBtn.innerText = 'LOAD CUSTOM MUSIC (MP3)';
    }
  };

  loadBtn.onclick = () => input.click();
  input.onchange = () => {
    if (input.files && input.files.length > 0) {
      addRuntimeCustomTracks(input.files);
      updateLabel();
      audio.music.setSongIndex(0);
    }
    input.value = '';
  };
  clearBtn.onclick = () => {
    clearRuntimeCustomTracks();
    updateLabel();
    audio.music.setSongIndex(0);
  };

  updateLabel();
  wrap.append(input, loadBtn, clearBtn);
  return wrap;
}
