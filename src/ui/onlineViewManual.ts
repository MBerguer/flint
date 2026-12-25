// src/ui/onlineViewManual.ts - Collapsed advanced manual WebRTC FR27 code drawer (for remote Internet play)

import { onlineArena } from '../net/arenaRuntime';

export function createManualSignalDrawer(onStatus: (msg: string) => void): HTMLElement {
  const details = document.createElement('details');
  details.style.cssText = 'background:#0b1326;border:1px solid #334155;border-radius:4px;padding:8px;text-align:left;';

  const summary = document.createElement('summary');
  summary.textContent = 'AVANZADO: CONEXIÓN MANUAL POR CÓDIGO (INTERNET / FR27)';
  summary.style.cssText = 'font-size:8px;color:#94a3b8;cursor:pointer;user-select:none;';

  const body = document.createElement('div');
  body.style.cssText = 'display:flex;flex-direction:column;gap:8px;margin-top:8px;';

  const codeBox = document.createElement('textarea');
  codeBox.placeholder = 'PEGÁ AQUÍ EL CÓDIGO OFFER O ANSWER (FR27-...)';
  codeBox.style.cssText = 'width:100%;height:58px;background:#020617;color:#38bdf8;border:1px solid #334155;border-radius:4px;padding:6px;font-family:monospace;font-size:10px;box-sizing:border-box;resize:none;';

  const mkBtn = (label: string, bg: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `background:${bg};border:2px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:7px;padding:7px 6px;cursor:pointer;`;
    b.onclick = onClick;
    return b;
  };

  const row = document.createElement('div');
  row.style.cssText = 'display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;';
  row.append(
    mkBtn('1. CREAR OFFER', '#2563eb', async () => {
      try {
        const code = await onlineArena.createHostOffer();
        codeBox.value = code;
        navigator.clipboard?.writeText(code).catch(() => {});
        onStatus('OFFER COPIADO — ENVIALO A TU AMIGO');
      } catch (err) {
        onStatus(`ERROR: ${String(err)}`);
      }
    }),
    mkBtn('2. UNIRSE (ANSWER)', '#0d9488', async () => {
      try {
        const code = await onlineArena.joinWithOffer(codeBox.value, false);
        codeBox.value = code;
        navigator.clipboard?.writeText(code).catch(() => {});
        onStatus('ANSWER COPIADO — DEVOLVELO AL HOST');
      } catch (err) {
        onStatus(`ERROR: ${String(err)}`);
      }
    }),
    mkBtn('3. ACEPTAR ANSWER', '#16a34a', async () => {
      try {
        await onlineArena.completeHostHandshake(codeBox.value);
        onStatus('CONECTANDO PEER...');
      } catch (err) {
        onStatus(`ERROR: ${String(err)}`);
      }
    }),
  );

  body.append(codeBox, row);
  details.append(summary, body);
  return details;
}
