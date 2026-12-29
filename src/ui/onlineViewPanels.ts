// src/ui/onlineViewPanels.ts - Browse and Room UI panel renderers for Online / LAN Arena

import type { LobbyMember, OnlineCarMode } from '../net/onlineLobby';
import type { DiscoveredRoom } from '../net/roomDiscovery';
import { PLANET_RACES_COUNT, type ChampionshipState } from '../sim/championship';
import { createManualSignalDrawer } from './onlineViewManual';

export type PlanetId = ChampionshipState['planet'];

export const PLANET_LABELS: Record<PlanetId, string> = {
  chem6: 'CHEM VI',
  drakonis: 'DRAKONIS',
  bogmire: 'BOGMIRE',
  newMojave: 'NEW MOJAVE',
  nho: 'NHO',
  inferno: 'INFERNO',
};

export const PLANET_IDS: PlanetId[] = ['chem6', 'drakonis', 'bogmire', 'newMojave', 'nho', 'inferno'];

export function mkLobbyBtn(label: string, bg: string, onClick: () => void, fontSize = 9): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.style.cssText = `background:${bg};border:3px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:${fontSize}px;padding:9px 10px;cursor:pointer;line-height:1.3;`;
  b.onclick = onClick;
  return b;
}

export const CAR_MODE_LABELS: Record<OnlineCarMode, string> = {
  dirtDevil: 'IGUALADO: DIRT DEVIL (BASE)',
  marauder: 'IGUALADO: MARAUDER',
  battleTrak: 'IGUALADO: BATTLE TRAK',
  airBlade: 'IGUALADO: AIR BLADE',
  havac: 'IGUALADO: HAVAC',
  freeMax: 'MODO LIBRE: HAVAC FULL MAX',
};

export const CAR_MODES: OnlineCarMode[] = ['dirtDevil', 'marauder', 'battleTrak', 'airBlade', 'havac', 'freeMax'];

export interface BrowsePanelArgs {
  selectedPlanet: PlanetId;
  selectedTrackNum: number;
  selectedCarMode: OnlineCarMode;
  rooms: DiscoveredRoom[];
  onPlanetChange: (p: PlanetId) => void;
  onTrackNumChange: (n: number) => void;
  onCarModeChange: (m: OnlineCarMode) => void;
  onCreateRoom: () => void;
  onJoinRoom: (room: DiscoveredRoom, spectator: boolean) => void;
  onStatus: (msg: string) => void;
  onBack: () => void;
}

export const PLANET_SUBTITLES: Record<PlanetId, string> = {
  chem6: 'REFINERÍA TÓXICA',
  drakonis: 'PISTA ALIENÍGENA',
  bogmire: 'PANTANO DE BARRO',
  newMojave: 'DESIERTO Y CAÑONES',
  nho: 'HIELO GLACIAL',
  inferno: 'LAVA VOLCÁNICA',
};

export function renderRoomsInto(
  roomsContainer: HTMLElement,
  rooms: DiscoveredRoom[],
  onJoinRoom: (room: DiscoveredRoom, spectator: boolean) => void,
): void {
  roomsContainer.innerHTML = '';
  if (rooms.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'font-size:8px;color:#94a3b8;padding:14px 8px;background:#020617;border:1px dashed #334155;border-radius:4px;line-height:1.6;';
    empty.textContent = 'TODAVÍA NO HAY SALAS ACTIVAS. TOCÁ "CREAR SALA" O PEDILE A TU AMIGO QUE CREE UNA.';
    roomsContainer.appendChild(empty);
    return;
  }
  for (const room of rooms) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;background:#020617;border:1px solid #1e293b;border-radius:4px;padding:9px 10px;text-align:left;';
    const info = document.createElement('div');
    info.style.cssText = 'display:flex;flex-direction:column;gap:4px;';
    const rName = document.createElement('div');
    rName.textContent = `SALA DE ${room.hostName} (#${room.roomId})`;
    rName.style.cssText = 'font-size:9px;color:#f8fafc;';
    const rMeta = document.createElement('div');
    const pLabel = PLANET_LABELS[room.planet as PlanetId] || room.planet.toUpperCase();
    rMeta.textContent = `${pLabel} • ${room.playerCount}/${room.maxPlayers} JUG. • ${room.status === 'racing' ? 'EN CARRERA' : 'ESPERANDO'}`;
    rMeta.style.cssText = 'font-size:7px;color:#94a3b8;';
    info.append(rName, rMeta);

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:6px;';
    const joinBtn = mkLobbyBtn('UNIRSE', '#16a34a', () => onJoinRoom(room, false), 8);
    joinBtn.className = 'btn-join-room';
    if (room.status === 'racing' || room.playerCount >= room.maxPlayers) {
      joinBtn.disabled = true;
      joinBtn.style.opacity = '0.45';
    }
    const specBtn = mkLobbyBtn('VER', '#6d28d9', () => onJoinRoom(room, true), 8);
    actions.append(joinBtn, specBtn);
    row.append(info, actions);
    roomsContainer.appendChild(row);
  }
}

export function buildBrowsePanel(args: BrowsePanelArgs): HTMLElement[] {
  const hostCard = document.createElement('div');
  hostCard.style.cssText = 'background:#0b162d;border:2px solid #2563eb;border-radius:6px;padding:12px;display:flex;flex-direction:column;gap:10px;';
  const hostTitle = document.createElement('div');
  hostTitle.textContent = '1. SER HOST — ELEGÍ PLANETA Y CREÁ PARTIDA';
  hostTitle.style.cssText = 'font-size:9px;color:#60a5fa;text-align:left;';

  // Visual planet preview + selector grid (zero dropdown bugs!)
  const pickerWrap = document.createElement('div');
  pickerWrap.style.cssText = 'display:grid;grid-template-columns:190px 1fr;gap:10px;align-items:stretch;';

  const previewCard = document.createElement('div');
  previewCard.style.cssText = 'position:relative;border:2px solid #38bdf8;border-radius:5px;overflow:hidden;background:#020617;min-height:112px;display:flex;flex-direction:column;';
  const previewImg = document.createElement('img');
  previewImg.id = 'planet-preview-img';
  previewImg.src = `/assets/planets/${args.selectedPlanet}.jpg`;
  previewImg.alt = PLANET_LABELS[args.selectedPlanet];
  previewImg.style.cssText = 'width:100%;height:96px;object-fit:cover;display:block;';
  const previewCap = document.createElement('div');
  previewCap.id = 'planet-preview-caption';
  previewCap.style.cssText = 'font-size:7px;color:#facc15;background:#020617;padding:5px 6px;border-top:1px solid #1e293b;text-align:center;';
  previewCap.textContent = `${PLANET_LABELS[args.selectedPlanet]} • ${PLANET_SUBTITLES[args.selectedPlanet]}`;
  previewCard.append(previewImg, previewCap);

  const rightCol = document.createElement('div');
  rightCol.style.cssText = 'display:flex;flex-direction:column;justify-content:space-between;gap:8px;';
  const grid = document.createElement('div');
  grid.id = 'planet-picker-grid';
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:5px;';
  const pBtns = new Map<PlanetId, HTMLButtonElement>();
  const stylePlanetBtn = (btn: HTMLButtonElement, active: boolean) => {
    btn.style.cssText = `background:${active ? '#1d4ed8' : '#0f172a'};border:2px solid ${active ? '#facc15' : '#334155'};border-radius:4px;color:${active ? '#facc15' : '#cbd5e1'};font-family:inherit;font-size:7px;padding:7px 4px;cursor:pointer;`;
  };
  for (const pid of PLANET_IDS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.planet = pid;
    b.textContent = PLANET_LABELS[pid];
    stylePlanetBtn(b, pid === args.selectedPlanet);
    b.onclick = () => {
      args.onPlanetChange(pid);
      previewImg.src = `/assets/planets/${pid}.jpg`;
      previewImg.alt = PLANET_LABELS[pid];
      previewCap.textContent = `${PLANET_LABELS[pid]} • ${PLANET_SUBTITLES[pid]}`;
      for (const [k, el] of pBtns) stylePlanetBtn(el, k === pid);
      rebuildTrackOptions(pid, 1);
      args.onTrackNumChange(1);
    };
    pBtns.set(pid, b);
    grid.appendChild(b);
  }

  const optsRow = document.createElement('div');
  optsRow.style.cssText = 'display:grid;grid-template-columns:110px 1fr;gap:6px;';
  const trackSel = document.createElement('select');
  trackSel.id = 'online-track-select';
  trackSel.style.cssText = 'background:#020617;color:#facc15;border:1px solid #334155;border-radius:4px;padding:6px;font-family:inherit;font-size:7px;';
  const rebuildTrackOptions = (pid: PlanetId, activeNum: number) => {
    const count = PLANET_RACES_COUNT[pid] || 4;
    trackSel.innerHTML = '';
    for (let n = 1; n <= count; n++) {
      const opt = document.createElement('option');
      opt.value = String(n);
      opt.textContent = `PISTA ${n}/${count}`;
      if (n === activeNum) opt.selected = true;
      trackSel.appendChild(opt);
    }
  };
  rebuildTrackOptions(args.selectedPlanet, args.selectedTrackNum);
  trackSel.onchange = () => args.onTrackNumChange(Number(trackSel.value) || 1);

  const carSel = document.createElement('select');
  carSel.id = 'online-car-mode-select';
  carSel.style.cssText = 'background:#020617;color:#4ade80;border:1px solid #334155;border-radius:4px;padding:6px;font-family:inherit;font-size:7px;';
  for (const m of CAR_MODES) {
    const opt = document.createElement('option');
    opt.value = m;
    opt.textContent = CAR_MODE_LABELS[m];
    if (m === args.selectedCarMode) opt.selected = true;
    carSel.appendChild(opt);
  }
  carSel.onchange = () => args.onCarModeChange(carSel.value as OnlineCarMode);
  optsRow.append(trackSel, carSel);

  const hostBtn = mkLobbyBtn('🏠 CREAR SALA (HOST)', '#2563eb', args.onCreateRoom, 9);
  hostBtn.id = 'btn-create-room';
  rightCol.append(grid, optsRow, hostBtn);
  pickerWrap.append(previewCard, rightCol);
  hostCard.append(hostTitle, pickerWrap);

  const listCard = document.createElement('div');
  listCard.style.cssText = 'background:#0b162d;border:2px solid #0d9488;border-radius:6px;padding:12px;display:flex;flex-direction:column;gap:8px;';
  const listHead = document.createElement('div');
  listHead.style.cssText = 'display:flex;justify-content:space-between;align-items:center;';
  const listTitle = document.createElement('span');
  listTitle.id = 'available-rooms-title';
  listTitle.textContent = `2. SALAS DISPONIBLES (${args.rooms.length})`;
  listTitle.style.cssText = 'font-size:9px;color:#2dd4bf;';
  const listSub = document.createElement('span');
  listSub.textContent = 'ACTUALIZACIÓN AUTOMÁTICA';
  listSub.style.cssText = 'font-size:7px;color:#64748b;';
  listHead.append(listTitle, listSub);
  listCard.appendChild(listHead);

  const roomsContainer = document.createElement('div');
  roomsContainer.id = 'available-rooms-list';
  roomsContainer.style.cssText = 'display:flex;flex-direction:column;gap:7px;';
  renderRoomsInto(roomsContainer, args.rooms, args.onJoinRoom);
  listCard.appendChild(roomsContainer);

  const manualDrawer = createManualSignalDrawer(args.onStatus);
  const backBtn = mkLobbyBtn('← VOLVER AL MENÚ', '#475569', args.onBack);
  return [hostCard, listCard, manualDrawer, backBtn];
}

export interface RoomPanelArgs {
  roomId: string | null;
  isHost: boolean;
  isSpectator: boolean;
  connected: boolean;
  localPlayerIndex: number;
  localName: string;
  localReady: boolean;
  joinedHostName: string;
  selectedPlanet: PlanetId;
  selectedTrackNum: number;
  selectedCarMode: OnlineCarMode;
  pingMs: number;
  peerCount: number;
  members: LobbyMember[];
  onChangeTrack?: (planet: PlanetId, trackNum: number, carMode: OnlineCarMode) => void;
  onToggleReady: () => void;
  onLaunch: () => void;
  onLeave: () => void;
}

export function buildRoomPanel(args: RoomPanelArgs): HTMLElement[] {
  const out: HTMLElement[] = [];
  const racers = args.members.filter((m) => !m.spectator);
  const readyCount = racers.filter((m) => m.ready).length;
  const allReady = racers.length > 0 && readyCount === racers.length;

  const banner = document.createElement('div');
  banner.style.cssText = 'background:#0b162d;border:2px solid #38bdf8;border-radius:6px;padding:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;font-size:8px;';
  const leftInfo = document.createElement('div');
  leftInfo.style.cssText = 'color:#facc15;text-align:left;';
  leftInfo.textContent = `SALA #${args.roomId || '----'} • ${args.isHost ? 'SOS EL HOST' : args.isSpectator ? 'ESPECTADOR' : `JUGADOR P${args.localPlayerIndex + 1}`}`;
  const rightInfo = document.createElement('div');
  rightInfo.style.cssText = 'color:#4ade80;';
  rightInfo.textContent = `${PLANET_LABELS[args.selectedPlanet]} #${args.selectedTrackNum} • ${CAR_MODE_LABELS[args.selectedCarMode]} • ${args.pingMs || '--'} ms`;
  banner.append(leftInfo, rightInfo);
  out.push(banner);

  if (args.isHost && args.onChangeTrack) {
    const cfgRow = document.createElement('div');
    cfgRow.style.cssText = 'display:grid;grid-template-columns:1fr 105px 1fr;gap:6px;background:#0f172a;padding:7px;border:1px solid #1e293b;border-radius:4px;';
    const pSel = document.createElement('select');
    pSel.id = 'room-planet-select';
    pSel.style.cssText = 'background:#020617;color:#38bdf8;border:1px solid #334155;border-radius:4px;padding:5px;font-family:inherit;font-size:7px;';
    for (const pid of PLANET_IDS) {
      const o = document.createElement('option');
      o.value = pid;
      o.textContent = PLANET_LABELS[pid];
      if (pid === args.selectedPlanet) o.selected = true;
      pSel.appendChild(o);
    }
    const tSel = document.createElement('select');
    tSel.id = 'room-track-select';
    tSel.style.cssText = 'background:#020617;color:#facc15;border:1px solid #334155;border-radius:4px;padding:5px;font-family:inherit;font-size:7px;';
    const tCount = PLANET_RACES_COUNT[args.selectedPlanet] || 4;
    for (let n = 1; n <= tCount; n++) {
      const o = document.createElement('option');
      o.value = String(n);
      o.textContent = `PISTA ${n}/${tCount}`;
      if (n === args.selectedTrackNum) o.selected = true;
      tSel.appendChild(o);
    }
    const cSel = document.createElement('select');
    cSel.id = 'room-car-select';
    cSel.style.cssText = 'background:#020617;color:#4ade80;border:1px solid #334155;border-radius:4px;padding:5px;font-family:inherit;font-size:7px;';
    for (const m of CAR_MODES) {
      const o = document.createElement('option');
      o.value = m;
      o.textContent = CAR_MODE_LABELS[m];
      if (m === args.selectedCarMode) o.selected = true;
      cSel.appendChild(o);
    }
    pSel.onchange = () => args.onChangeTrack!(pSel.value as PlanetId, 1, cSel.value as OnlineCarMode);
    tSel.onchange = () => args.onChangeTrack!(pSel.value as PlanetId, Number(tSel.value) || 1, cSel.value as OnlineCarMode);
    cSel.onchange = () => args.onChangeTrack!(pSel.value as PlanetId, Number(tSel.value) || 1, cSel.value as OnlineCarMode);
    cfgRow.append(pSel, tSel, cSel);
    out.push(cfgRow);
  }

  if (args.isHost && args.roomId) {
    const shareUrl = `${window.location.origin}${window.location.pathname}?arena=${args.roomId}`;
    const shareBox = document.createElement('div');
    shareBox.style.cssText = 'background:#0f172a;border:1px solid #334155;border-radius:4px;padding:9px;display:flex;flex-direction:column;gap:6px;text-align:left;';
    const shareHint = document.createElement('div');
    shareHint.style.cssText = 'font-size:7px;color:#94a3b8;line-height:1.5;';
    shareHint.textContent = 'TU AMIGO VERÁ ESTA SALA AUTOMÁTICAMENTE EN "ONLINE ARENA", O PASALE ESTE LINK DIRECTO:';
    const shareRow = document.createElement('div');
    shareRow.style.cssText = 'display:flex;gap:6px;align-items:center;';
    const urlOut = document.createElement('input');
    urlOut.readOnly = true;
    urlOut.value = shareUrl;
    urlOut.style.cssText = 'flex:1;background:#020617;color:#38bdf8;border:1px solid #334155;border-radius:4px;padding:6px;font-family:monospace;font-size:11px;';
    const copyBtn = mkLobbyBtn('COPIAR LINK', '#0284c7', () => {
      navigator.clipboard?.writeText(shareUrl).catch(() => {});
      copyBtn.textContent = '✓ COPIADO';
      window.setTimeout(() => { copyBtn.textContent = 'COPIAR LINK'; }, 1500);
    }, 7);
    shareRow.append(urlOut, copyBtn);
    shareBox.append(shareHint, shareRow);
    out.push(shareBox);
  }

  const rosterBox = document.createElement('div');
  rosterBox.id = 'lobby-player-roster';
  rosterBox.style.cssText = 'background:#020617;border:2px solid #1e293b;border-radius:6px;padding:10px;display:flex;flex-direction:column;gap:6px;';
  const rosterTitle = document.createElement('div');
  rosterTitle.style.cssText = 'display:flex;justify-content:space-between;font-size:8px;color:#94a3b8;margin-bottom:2px;';
  rosterTitle.innerHTML = `<span>JUGADORES EN SALA (${args.members.length || 1}/6)</span><span style="color:${allReady ? '#4ade80' : '#facc15'}">LISTOS: ${readyCount}/${Math.max(1, racers.length)}</span>`;
  rosterBox.appendChild(rosterTitle);

  const displayMembers: LobbyMember[] = args.members.length > 0
    ? args.members
    : [{ slotIndex: args.localPlayerIndex, name: args.localName, ready: args.localReady, isHost: args.isHost, spectator: args.isSpectator }];

  for (const m of displayMembers) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;background:#0f172a;padding:7px 9px;border-radius:4px;border:1px solid #1e293b;font-size:8px;';
    const who = document.createElement('span');
    who.textContent = `${m.spectator ? '👁' : `P${m.slotIndex + 1}`}  ${m.name}${m.isHost ? ' (HOST)' : ''}`;
    who.style.color = m.isHost ? '#facc15' : '#f8fafc';
    const badge = document.createElement('span');
    badge.textContent = m.spectator ? 'ESPECTADOR' : m.ready ? '✓ LISTO' : '⏳ ESPERANDO';
    badge.style.cssText = `font-size:7px;padding:3px 6px;border-radius:3px;background:${m.ready ? '#14532d' : '#422006'};color:${m.ready ? '#4ade80' : '#fbbf24'};`;
    row.append(who, badge);
    rosterBox.appendChild(row);
  }
  out.push(rosterBox);

  const controls = document.createElement('div');
  controls.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

  if (!args.isSpectator) {
    const readyBtn = mkLobbyBtn(
      args.localReady ? '✓ ESTOY LISTO (TOCÁ PARA CANCELAR)' : 'MARCAR COMO LISTO',
      args.localReady ? '#15803d' : '#d97706',
      args.onToggleReady,
      9,
    );
    readyBtn.id = 'btn-toggle-ready';
    controls.appendChild(readyBtn);
  }

  if (args.isHost) {
    const launchLabel = args.peerCount === 0
      ? 'LANZAR CARRERA (SOLO / SIN INVITADOS AÚN)'
      : allReady
        ? `LANZAR CARRERA (${readyCount}/${racers.length} LISTOS)`
        : `LANZAR CARRERA (${readyCount}/${racers.length} LISTOS — FALTAN CONFIRMAR)`;
    const launchBtn = mkLobbyBtn(launchLabel, allReady && args.peerCount > 0 ? '#16a34a' : '#dc2626', args.onLaunch, 9);
    launchBtn.id = 'btn-launch-race';
    controls.appendChild(launchBtn);
  } else {
    const waitNote = document.createElement('div');
    waitNote.style.cssText = 'font-size:8px;color:#38bdf8;background:#0f172a;padding:9px;border:1px solid #1e3a8a;border-radius:4px;line-height:1.5;';
    waitNote.textContent = args.connected
      ? `CONECTADO CON ${args.joinedHostName || 'EL HOST'} — MARCÁ "LISTO" Y ESPERÁ QUE EL HOST LANCE LA CARRERA`
      : 'ESTABLECIENDO CONEXIÓN P2P CON EL HOST...';
    controls.appendChild(waitNote);
  }

  const leaveBtn = mkLobbyBtn('✕ SALIR DE LA SALA', '#475569', args.onLeave, 8);
  leaveBtn.id = 'btn-leave-room';
  controls.appendChild(leaveBtn);
  out.push(controls);
  return out;
}
