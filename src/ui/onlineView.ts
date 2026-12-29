// src/ui/onlineView.ts - Clear LAN & Localhost Online Arena Lobby (auto room discovery, roster, Ready, Host launch)

import { onlineArena } from '../net/arenaRuntime';
import type { OnlineCarMode } from '../net/onlineLobby';
import {
  generateShortId,
  RoomDiscoveryClient,
  type DiscoveredRoom,
  type SignalEnvelope,
} from '../net/roomDiscovery';
import type { ChampionshipState } from '../sim/championship';
import { buildBrowsePanel, buildRoomPanel, PLANET_IDS, renderRoomsInto, type PlanetId } from './onlineViewPanels';

export interface OnlineViewHandle {
  element: HTMLElement;
  dispose(): void;
}

function loadSavedName(): string {
  try {
    const saved = localStorage.getItem('flint_online_name');
    if (saved && saved.trim()) return saved.trim().slice(0, 16);
  } catch { /* ignore */ }
  const gen = `PILOTO-${generateShortId(3)}`;
  try { localStorage.setItem('flint_online_name', gen); } catch { /* ignore */ }
  return gen;
}

export function renderOnlineView(
  champ: ChampionshipState,
  onLaunchRace: () => void,
  onBack: () => void,
): OnlineViewHandle {
  const root = document.createElement('div');
  root.id = 'online-arena-view';
  root.style.cssText = `
    background: rgba(8, 15, 30, 0.94); backdrop-filter: blur(6px);
    border: 4px outset #38bdf8; border-radius: 6px;
    box-shadow: 0 0 36px rgba(14, 165, 233, 0.45);
    padding: 16px; width: 640px; max-width: 96vw; max-height: 92dvh; overflow-y: auto;
    -webkit-overflow-scrolling: touch; touch-action: pan-y;
    color: #fff; font-family: 'Press Start 2P', monospace;
    display: flex; flex-direction: column; gap: 11px; text-align: center; box-sizing: border-box;
  `;

  let playerName = loadSavedName();
  onlineArena.localName = playerName;
  let currentRoomId: string | null = onlineArena.roomId;
  let joinedHostName = onlineArena.hostName;
  let roomsList: DiscoveredRoom[] = [];
  let selectedPlanet: PlanetId = (PLANET_IDS.includes(onlineArena.lobbyPlanet as PlanetId) ? onlineArena.lobbyPlanet : champ.planet) as PlanetId;
  let selectedTrackNum = Math.max(1, onlineArena.lobbyTrackNum || 1);
  let selectedCarMode: OnlineCarMode = onlineArena.lobbyCarMode || 'dirtDevil';
  let autoJoinTarget = new URLSearchParams(window.location.search).get('arena')?.trim().toUpperCase() || null;
  let autoJoinTried = false;

  const header = document.createElement('div');
  header.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;';
  const title = document.createElement('div');
  title.textContent = 'ONLINE / LAN ARENA (2–6P)';
  title.style.cssText = 'font-size:12px;color:#38bdf8;text-shadow:0 0 10px rgba(56,189,248,0.6);';
  const netBadge = document.createElement('div');
  netBadge.id = 'online-transport-badge';
  netBadge.textContent = 'BUSCANDO RED...';
  netBadge.style.cssText = 'font-size:7px;padding:4px 7px;border-radius:4px;background:#1e293b;color:#94a3b8;border:1px solid #334155;';
  header.append(title, netBadge);

  const nameBar = document.createElement('div');
  nameBar.style.cssText = 'display:flex;align-items:center;gap:8px;background:#0f172a;padding:8px 10px;border:1px solid #334155;border-radius:4px;';
  const nameLbl = document.createElement('span');
  nameLbl.textContent = 'TU NOMBRE:';
  nameLbl.style.cssText = 'font-size:8px;color:#94a3b8;white-space:nowrap;';
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.maxLength = 16;
  nameInput.value = playerName;
  nameInput.style.cssText = 'flex:1;background:#020617;color:#facc15;border:1px solid #475569;border-radius:4px;padding:6px 8px;font-family:inherit;font-size:9px;text-transform:uppercase;';
  nameInput.oninput = () => {
    playerName = nameInput.value.trim().toUpperCase() || 'PILOTO';
    onlineArena.localName = playerName;
    try { localStorage.setItem('flint_online_name', playerName); } catch { /* ignore */ }
    if (onlineArena.role === 'host') publishHostRoom();
  };
  nameBar.append(nameLbl, nameInput);

  const statusLine = document.createElement('div');
  statusLine.id = 'online-status-line';
  statusLine.style.cssText = 'font-size:8px;color:#facc15;background:#0f172a;padding:8px;border:1px solid #334155;border-radius:4px;line-height:1.5;';
  statusLine.textContent = 'ELEGÍ: CREÁ UNA SALA (HOST) O UNITE A UNA SALA DISPONIBLE';

  const bodyBox = document.createElement('div');
  bodyBox.style.cssText = 'display:flex;flex-direction:column;gap:10px;';

  const discovery = new RoomDiscoveryClient({
    onTransport: (mode) => {
      if (mode === 'lan+local') {
        netBadge.textContent = '● LAN + LOCALHOST ACTIVO';
        netBadge.style.color = '#4ade80';
        netBadge.style.borderColor = '#16a34a';
      } else {
        netBadge.textContent = '● LOCALHOST (MISMO NAVEGADOR)';
        netBadge.style.color = '#38bdf8';
        netBadge.style.borderColor = '#0284c7';
      }
    },
    onRooms: (rooms) => {
      roomsList = rooms;
      if (autoJoinTarget && !autoJoinTried && onlineArena.role === 'idle') {
        const match = rooms.find((r) => r.roomId.toUpperCase() === autoJoinTarget && r.status === 'waiting');
        if (match) {
          autoJoinTried = true;
          void joinDiscoveredRoom(match, false);
          return;
        }
      }
      if (onlineArena.role === 'idle') {
        const listEl = bodyBox.querySelector('#available-rooms-list') as HTMLElement | null;
        const titleEl = bodyBox.querySelector('#available-rooms-title') as HTMLElement | null;
        if (listEl && titleEl) {
          titleEl.textContent = `2. SALAS DISPONIBLES (${rooms.length})`;
          renderRoomsInto(listEl, rooms, (room, spec) => { void joinDiscoveredRoom(room, spec); });
        } else {
          renderCurrent();
        }
      }
    },
    onSignal: (msg) => { void handleSignal(msg); },
  });

  function publishHostRoom(status: 'waiting' | 'racing' = 'waiting'): void {
    if (onlineArena.role !== 'host' || !currentRoomId) return;
    const members = onlineArena.getLobbyMembers();
    const racers = members.filter((m) => !m.spectator);
    discovery.announceHostedRoom({
      roomId: currentRoomId,
      hostName: playerName,
      planet: selectedPlanet,
      playerCount: members.length,
      maxPlayers: 6,
      readyCount: racers.filter((m) => m.ready).length,
      status,
      updatedAt: Date.now(),
    });
  }

  async function handleSignal(msg: SignalEnvelope): Promise<void> {
    try {
      if (msg.kind === 'join-req' && onlineArena.role === 'host' && msg.roomId === currentRoomId) {
        if (onlineArena.inRace) return;
        const p = (msg.payload || {}) as { name?: string; spectator?: boolean };
        statusLine.textContent = `${p.name || 'UN JUGADOR'} SE ESTÁ UNIENDO...`;
        const offer = await onlineArena.createHostOfferForPeer(msg.from, p.name || 'PILOTO', Boolean(p.spectator));
        discovery.sendSignal({ roomId: msg.roomId, to: msg.from, from: 'host', kind: 'offer', payload: { offer } });
      } else if (msg.kind === 'offer' && msg.roomId === currentRoomId && onlineArena.role !== 'host') {
        const p = (msg.payload || {}) as { offer?: string };
        if (!p.offer) return;
        const answer = await onlineArena.joinWithOffer(p.offer, onlineArena.role === 'spectator', playerName);
        discovery.sendSignal({ roomId: msg.roomId, to: 'host', from: discovery.peerId, kind: 'answer', payload: { answer } });
      } else if (msg.kind === 'answer' && onlineArena.role === 'host' && msg.roomId === currentRoomId) {
        const p = (msg.payload || {}) as { answer?: string };
        if (!p.answer) return;
        await onlineArena.completeHostHandshakeForPeer(msg.from, p.answer);
      }
    } catch (err) {
      statusLine.textContent = `ERROR DE CONEXIÓN: ${String(err)}`;
    }
  }

  function startHosting(): void {
    currentRoomId = generateShortId(4);
    joinedHostName = playerName;
    onlineArena.startHostSession(playerName, selectedPlanet, selectedTrackNum, selectedCarMode);
    onlineArena.roomId = currentRoomId;
    onlineArena.hostName = playerName;
    publishHostRoom('waiting');
    statusLine.textContent = `SALA #${currentRoomId} ABIERTA — YA APARECE EN LAS SALAS DISPONIBLES`;
    renderCurrent();
  }

  async function joinDiscoveredRoom(room: DiscoveredRoom, spectator: boolean): Promise<void> {
    currentRoomId = room.roomId;
    joinedHostName = room.hostName;
    selectedPlanet = (PLANET_IDS.includes(room.planet as PlanetId) ? room.planet : 'chem6') as PlanetId;
    onlineArena.close();
    onlineArena.localName = playerName;
    onlineArena.roomId = room.roomId;
    onlineArena.hostName = room.hostName;
    onlineArena.role = spectator ? 'spectator' : 'guest';
    onlineArena.localReady = spectator;
    discovery.setActiveRoom(room.roomId, false);
    statusLine.textContent = `CONECTANDO A LA SALA DE ${room.hostName} (#${room.roomId})...`;
    renderCurrent();
    discovery.sendSignal({
      roomId: room.roomId,
      to: 'host',
      from: discovery.peerId,
      kind: 'join-req',
      payload: { name: playerName, spectator },
    });
  }

  function leaveRoom(): void {
    discovery.closeHostedRoom();
    discovery.setActiveRoom(null, false);
    if (onlineArena.role === 'host') onlineArena.closeRoomForAll();
    else onlineArena.close();
    currentRoomId = null;
    autoJoinTarget = null;
    statusLine.textContent = 'SALISTE DE LA SALA. CREÁ UNA NUEVA O UNITE A OTRA.';
    renderCurrent();
  }

  onlineArena.setListeners({
    onStatus: (s) => {
      statusLine.textContent = s;
      if (onlineArena.role !== 'idle') renderCurrent();
    },
    onPing: () => { if (onlineArena.role !== 'idle') renderCurrent(); },
    onLobbyChange: (_members, planet) => {
      if (PLANET_IDS.includes(planet as PlanetId)) selectedPlanet = planet as PlanetId;
      selectedTrackNum = Math.max(1, onlineArena.lobbyTrackNum || 1);
      selectedCarMode = onlineArena.lobbyCarMode || 'dirtDevil';
      if (onlineArena.role === 'host') publishHostRoom('waiting');
      if (onlineArena.role !== 'idle') renderCurrent();
    },
    onPacket: (pkt) => {
      if (pkt.type === 'start') {
        if (PLANET_IDS.includes(pkt.planet as PlanetId)) champ.planet = pkt.planet as PlanetId;
        if (typeof pkt.raceNumber === 'number') champ.raceNumber = Math.max(1, pkt.raceNumber);
        champ.division = 'A';
        if (pkt.carMode) onlineArena.lobbyCarMode = pkt.carMode;
      }
    },
  });

  function renderCurrent(): void {
    bodyBox.innerHTML = '';
    if (onlineArena.role === 'idle') {
      bodyBox.append(...buildBrowsePanel({
        selectedPlanet,
        selectedTrackNum,
        selectedCarMode,
        rooms: roomsList,
        onPlanetChange: (p) => { selectedPlanet = p; },
        onTrackNumChange: (n) => { selectedTrackNum = n; },
        onCarModeChange: (m) => { selectedCarMode = m; },
        onCreateRoom: startHosting,
        onJoinRoom: (room, spec) => { void joinDiscoveredRoom(room, spec); },
        onStatus: (s) => { statusLine.textContent = s; },
        onBack: () => { discovery.dispose(); onlineArena.close(); onBack(); },
      }));
    } else {
      bodyBox.append(...buildRoomPanel({
        roomId: currentRoomId,
        isHost: onlineArena.role === 'host',
        isSpectator: onlineArena.isSpectator(),
        connected: onlineArena.connected,
        localPlayerIndex: onlineArena.localPlayerIndex,
        localName: playerName,
        localReady: onlineArena.localReady,
        joinedHostName,
        selectedPlanet,
        selectedTrackNum,
        selectedCarMode,
        pingMs: onlineArena.pingMs,
        peerCount: onlineArena.getConnectedPeerCount(),
        members: onlineArena.getLobbyMembers(),
        onChangeTrack: (planet, trackNum, carMode) => {
          selectedPlanet = planet;
          selectedTrackNum = trackNum;
          selectedCarMode = carMode;
          onlineArena.setLobbyConfig(planet, trackNum, carMode);
          publishHostRoom('waiting');
          renderCurrent();
        },
        onToggleReady: () => { onlineArena.setLocalReady(!onlineArena.localReady); renderCurrent(); },
        onLaunch: () => {
          champ.planet = selectedPlanet;
          champ.raceNumber = selectedTrackNum;
          champ.division = 'A';
          onlineArena.lobbyTrackNum = selectedTrackNum;
          onlineArena.lobbyCarMode = selectedCarMode;
          onlineArena.inRace = true;
          onlineArena.raceSeq += 1;
          publishHostRoom('racing');
          onlineArena.send({ type: 'start', planet: selectedPlanet, raceNumber: selectedTrackNum, carMode: selectedCarMode, carCount: 6, raceSeq: onlineArena.raceSeq });
          onLaunchRace();
        },
        onLeave: leaveRoom,
      }));
    }
  }

  root.append(header, nameBar, statusLine, bodyBox);
  if (onlineArena.role === 'host' && currentRoomId) {
    onlineArena.resetLobbyReadiness();
    publishHostRoom('waiting');
    statusLine.textContent = `DE VUELTA EN LA SALA #${currentRoomId} — ESPERANDO QUE TODOS MARQUEN LISTO`;
  }
  renderCurrent();

  return {
    element: root,
    dispose() {
      // If Host is launching a race, mark room closed from discovery so nobody joins mid-race!
      discovery.dispose();
      // Keep live P2P WebRTC DataChannels open during the race!
      onlineArena.setListeners({});
    },
  };
}
