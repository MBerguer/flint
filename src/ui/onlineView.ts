// src/ui/onlineView.ts - WebRTC P2P Online Arena Lobby UI (2-6P + Spectator mode, persistent session)

import { onlineArena } from '../net/arenaRuntime';
import type { ChampionshipState } from '../sim/championship';

export interface OnlineViewHandle {
  element: HTMLElement;
  dispose(): void;
}

export function renderOnlineView(
  champ: ChampionshipState,
  onLaunchRace: () => void,
  onBack: () => void,
): OnlineViewHandle {
  const root = document.createElement('div');
  root.id = 'online-arena-view';
  root.style.cssText = `
    background: rgba(8, 15, 30, 0.92); backdrop-filter: blur(6px);
    border: 4px outset #38bdf8; border-radius: 6px;
    box-shadow: 0 0 36px rgba(14, 165, 233, 0.45);
    padding: 16px; width: 580px; max-width: 95vw; max-height: 90dvh; overflow-y: auto;
    -webkit-overflow-scrolling: touch; touch-action: pan-y;
    color: #fff; font-family: 'Press Start 2P', monospace;
    display: flex; flex-direction: column; gap: 12px; text-align: center; box-sizing: border-box;
  `;

  const title = document.createElement('div');
  title.textContent = 'ONLINE ARENA • WEBRTC P2P (2–6P)';
  title.style.cssText = 'font-size:13px;color:#38bdf8;text-shadow:0 0 10px rgba(56,189,248,0.6);';

  const statusLine = document.createElement('div');
  statusLine.style.cssText = 'font-size:8px;color:#facc15;background:#0f172a;padding:8px;border:1px solid #334155;border-radius:4px;';
  statusLine.textContent = onlineArena.connected
    ? `CONNECTED — ${onlineArena.getConnectedPeerCount()} PEER(S) LIVE`
    : 'READY — HOST CAN ADD UP TO 5 PEERS (6P MAX)';

  const pingBadge = document.createElement('div');
  pingBadge.style.cssText = 'font-size:8px;color:#4ade80;min-height:12px;';
  pingBadge.textContent = `PING: ${onlineArena.pingMs || '--'} ms | PEERS: ${onlineArena.getConnectedPeerCount()}/5 | ROLE: ${onlineArena.role.toUpperCase()}`;

  let spectatorMode = onlineArena.isSpectator();
  onlineArena.setListeners({
    onStatus: (s) => { statusLine.textContent = s; },
    onPing: (ms, count) => { pingBadge.textContent = `PING: ${ms} ms | PEERS: ${count}/5 | ROLE: ${onlineArena.role.toUpperCase()}`; },
    onPacket: (pkt) => {
      if (pkt.type === 'start') onLaunchRace();
    },
  });

  const codeBox = document.createElement('textarea');
  codeBox.placeholder = 'PASTE ROOM OFFER OR ANSWER CODE (FR27-...)';
  codeBox.style.cssText = `
    width: 100%; height: 74px; background: #020617; color: #38bdf8;
    border: 2px solid #334155; border-radius: 4px; padding: 8px;
    font-family: monospace; font-size: 10px; box-sizing: border-box; resize: none;
  `;

  const mkBtn = (label: string, bg: string, onClick: () => void) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `background:${bg};border:3px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:9px;padding:9px 10px;cursor:pointer;`;
    b.onclick = onClick;
    return b;
  };

  const row1 = document.createElement('div');
  row1.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;';
  row1.append(
    mkBtn('1. HOST ADD PEER (OFFER)', '#2563eb', async () => {
      try {
        const code = await onlineArena.createHostOffer();
        codeBox.value = code;
        navigator.clipboard?.writeText(code).catch(() => {});
      } catch (err) {
        statusLine.textContent = `ERROR: ${String(err)}`;
      }
    }),
    mkBtn('2. JOIN ROOM (ANSWER)', '#0d9488', async () => {
      try {
        const code = await onlineArena.joinWithOffer(codeBox.value, spectatorMode);
        codeBox.value = code;
        navigator.clipboard?.writeText(code).catch(() => {});
      } catch (err) {
        statusLine.textContent = `ERROR: ${String(err)}`;
      }
    }),
  );

  const row2 = document.createElement('div');
  row2.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:8px;';
  const specBtn = mkBtn(`SPECTATOR: ${spectatorMode ? 'ON' : 'OFF'}`, spectatorMode ? '#7c3aed' : '#334155', () => {
    spectatorMode = !spectatorMode;
    specBtn.textContent = `SPECTATOR: ${spectatorMode ? 'ON' : 'OFF'}`;
    specBtn.style.background = spectatorMode ? '#7c3aed' : '#334155';
  });
  row2.append(
    mkBtn('3. HOST ACCEPT ANSWER', '#16a34a', async () => {
      try {
        await onlineArena.completeHostHandshake(codeBox.value);
      } catch (err) {
        statusLine.textContent = `ERROR: ${String(err)}`;
      }
    }),
    specBtn,
  );

  const launchBtn = mkBtn('LAUNCH ARENA RACE', '#dc2626', () => {
    onlineArena.send({ type: 'start', planet: champ.planet, carCount: 6 });
    onLaunchRace();
  });
  const backBtn = mkBtn('DISCONNECT & BACK', '#475569', () => {
    onlineArena.close();
    onBack();
  });

  root.append(title, statusLine, pingBadge, codeBox, row1, row2, launchBtn, backBtn);

  return {
    element: root,
    dispose() {
      // Detach UI listeners ONLY — keep live P2P WebRTC DataChannels open during the race!
      onlineArena.setListeners({});
    },
  };
}
