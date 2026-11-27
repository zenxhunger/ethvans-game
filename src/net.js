// Peer-to-peer WebRTC Online Multiplayer via PeerJS (lazy-loaded only when Online Room is used)
// Star topology: 1 Host (P1) + up to 3 Guests (P2, P3, P4) = up to 4 players!

const PEER_PREFIX = 'foodland-jfhs-';
export const MAX_ONLINE_PLAYERS = 4;
export const PUBLIC_GAME_URL = 'https://zenxhunger.github.io/junk-food-vs-healthy-stuff/';

const PEERJS_URLS = [
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',
  'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js',
];

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

let peerJsPromise = null;

function loadPeerJS() {
  if (window.Peer) return Promise.resolve(window.Peer);
  if (peerJsPromise) return peerJsPromise;

  peerJsPromise = new Promise((resolve, reject) => {
    const tryUrl = (idx) => {
      if (idx >= PEERJS_URLS.length) {
        peerJsPromise = null;
        reject(new Error('Could not load online networking library (PeerJS). Check internet connection.'));
        return;
      }
      const script = document.createElement('script');
      script.src = PEERJS_URLS[idx];
      script.async = true;
      script.onload = () => {
        if (window.Peer) resolve(window.Peer);
        else tryUrl(idx + 1);
      };
      script.onerror = () => {
        script.remove();
        tryUrl(idx + 1);
      };
      document.head.appendChild(script);
    };
    tryUrl(0);
  });

  return peerJsPromise;
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FOOD-${suffix}`;
}

export function normalizeRoomCode(raw) {
  const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('FOOD') && cleaned.length >= 8) {
    return `FOOD-${cleaned.slice(4, 8)}`;
  }
  if (cleaned.length === 4) {
    return `FOOD-${cleaned}`;
  }
  return cleaned;
}

export function buildInviteUrl(roomCode) {
  const isLocal = window.location.hostname === '127.0.0.1'
    || window.location.hostname === 'localhost'
    || window.location.protocol === 'file:';
  const base = isLocal ? PUBLIC_GAME_URL : `${window.location.origin}${window.location.pathname}`;
  const url = new URL(base);
  url.searchParams.set('room', roomCode);
  return url.toString();
}

export class OnlineManager {
  constructor({ onStatus, onMessage, onGuestLeave, onDisconnect }) {
    this.onStatus = onStatus || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onGuestLeave = onGuestLeave || (() => {});
    this.onDisconnect = onDisconnect || (() => {});

    this.peer = null;
    this.guests = new Map(); // Host only: slot (2|3|4) -> DataConnection
    this.hostConn = null;    // Guest only: DataConnection to Host
    this.role = null;        // 'host' | 'guest' | null
    this.mySlot = 1;         // 1 for host, 2..4 for guest
    this.roomCode = '';
    this.knownPlayerCount = 1;
    this.status = 'offline'; // 'offline' | 'connecting' | 'waiting' | 'connected' | 'error'
    this.statusText = 'Not connected to an online room.';
    this._connectTimer = null;
    this._helloTimer = null;
  }

  _clearTimers() {
    if (this._connectTimer) {
      clearTimeout(this._connectTimer);
      this._connectTimer = null;
    }
    if (this._helloTimer) {
      clearInterval(this._helloTimer);
      this._helloTimer = null;
    }
  }

  get activeSlots() {
    if (this.role === 'host') {
      const slots = [1];
      for (const [slot, conn] of this.guests.entries()) {
        if (conn && conn.open) slots.push(slot);
      }
      return slots.sort((a, b) => a - b);
    }
    if (this.role === 'guest' && this.isOnline) {
      return Array.from({ length: this.knownPlayerCount }, (_, i) => i + 1);
    }
    return [1];
  }

  get playerCount() {
    if (this.role === 'host') return this.activeSlots.length;
    if (this.role === 'guest' && this.isOnline) return Math.max(2, this.knownPlayerCount);
    return 1;
  }

  get isOnline() {
    if (this.role === 'host') return this.activeSlots.length > 1;
    if (this.role === 'guest') return this.status === 'connected' && Boolean(this.hostConn && this.hostConn.open);
    return false;
  }

  get isHost() {
    return this.role === 'host' && this.isOnline;
  }

  get isGuest() {
    return this.role === 'guest' && this.isOnline;
  }

  _emitStatus(status, text) {
    this.status = status;
    this.statusText = text;
    this.onStatus({
      status,
      text,
      role: this.role,
      mySlot: this.mySlot,
      roomCode: this.roomCode,
      playerCount: this.playerCount,
      maxPlayers: MAX_ONLINE_PLAYERS,
      activeSlots: this.activeSlots,
      isOnline: this.isOnline,
    });
  }

  _refreshHostStatus() {
    const count = this.activeSlots.length;
    if (count <= 1) {
      this._emitStatus('waiting', `Room ${this.roomCode} is open (1 / ${MAX_ONLINE_PLAYERS})! Share the code or invite link.`);
    } else {
      const slotsLabel = this.activeSlots.map((s) => `P${s}`).join(', ');
      this._emitStatus('connected', `Room ${this.roomCode}: ${count} / ${MAX_ONLINE_PLAYERS} players (${slotsLabel})! Ready to start.`);
    }
  }

  _sendWelcome(slot, conn) {
    try {
      conn.send({
        type: 'welcome',
        slot,
        playerCount: this.playerCount,
        activeSlots: this.activeSlots,
      });
    } catch {}
  }

  async hostRoom(customCode = '') {
    this.disconnect(true);
    const code = normalizeRoomCode(customCode) || generateRoomCode();
    this.role = 'host';
    this.mySlot = 1;
    this.roomCode = code;
    this._emitStatus('connecting', `Creating room ${code}...`);

    this._connectTimer = setTimeout(() => {
      if (this.status === 'connecting') {
        this.disconnect(true);
        this._emitStatus('error', 'Timed out reaching PeerJS server. Check internet connection and try again.');
      }
    }, 12000);

    try {
      const PeerCtor = await loadPeerJS();
      const peerId = `${PEER_PREFIX}${code.toLowerCase()}`;
      this.peer = new PeerCtor(peerId, { config: ICE_CONFIG });

      this.peer.on('open', () => {
        this._clearTimers();
        this._refreshHostStatus();
      });

      this.peer.on('connection', (conn) => {
        let assignedSlot = null;
        for (let s = 2; s <= MAX_ONLINE_PLAYERS; s++) {
          const existing = this.guests.get(s);
          if (!existing || !existing.open) {
            assignedSlot = s;
            break;
          }
        }
        if (!assignedSlot) {
          const rejectFull = () => {
            try { conn.send({ type: 'full', maxPlayers: MAX_ONLINE_PLAYERS }); } catch {}
            setTimeout(() => { try { conn.close(); } catch {} }, 150);
          };
          if (conn.open) rejectFull();
          else conn.on('open', rejectFull);
          return;
        }
        this.guests.set(assignedSlot, conn);
        this._wireHostGuest(assignedSlot, conn);
      });

      this.peer.on('error', (err) => {
        this._clearTimers();
        if (err.type === 'unavailable-id') {
          this.hostRoom(generateRoomCode());
          return;
        }
        this._emitStatus('error', `Online error: ${err.message || err.type || 'connection failed'}`);
      });

      this.peer.on('disconnected', () => {
        if (this.status === 'waiting') {
          this._emitStatus('error', 'Lost signaling server connection. Click Create Online Room to reopen.');
        }
      });
    } catch (err) {
      this._clearTimers();
      this._emitStatus('error', err.message || 'Failed to start online room.');
    }
  }

  _wireHostGuest(slot, conn) {
    const onOpen = () => {
      this._sendWelcome(slot, conn);
      this._refreshHostStatus();
      this.broadcast({
        type: 'roomRoster',
        playerCount: this.playerCount,
        activeSlots: this.activeSlots,
      });
    };

    if (conn.open) onOpen();
    else conn.on('open', onOpen);

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'hello') {
        this._sendWelcome(slot, conn);
        this._refreshHostStatus();
        return;
      }
      this.onMessage(msg, slot);
    });

    const handleLeave = () => {
      if (this.guests.get(slot) === conn) {
        this.guests.delete(slot);
        this.onGuestLeave(slot);
        this._refreshHostStatus();
        this.broadcast({
          type: 'roomRoster',
          playerCount: this.playerCount,
          activeSlots: this.activeSlots,
        });
        if (this.activeSlots.length <= 1) {
          this.onDisconnect();
        }
      }
    };

    conn.on('close', handleLeave);
    conn.on('error', handleLeave);
  }

  async joinRoom(rawCode) {
    const code = normalizeRoomCode(rawCode);
    if (!code || code.length < 4) {
      this._emitStatus('error', 'Please enter a valid room code (like FOOD-4821).');
      return;
    }

    this.disconnect(true);
    this.role = 'guest';
    this.mySlot = 2;
    this.roomCode = code;
    this.knownPlayerCount = 2;
    this._emitStatus('connecting', `Joining room ${code}...`);

    this._connectTimer = setTimeout(() => {
      if (this.status === 'connecting') {
        this.disconnect(true);
        this._emitStatus(
          'error',
          `Could not connect to ${code}. Make sure the Host's room is open (and if using a phone, try Wi-Fi instead of cellular).`
        );
      }
    }, 12000);

    try {
      const PeerCtor = await loadPeerJS();
      this.peer = new PeerCtor(undefined, { config: ICE_CONFIG });

      this.peer.on('open', () => {
        const targetId = `${PEER_PREFIX}${code.toLowerCase()}`;
        // Use JSON serialization (avoids PeerJS binarypack stalls on Safari / iOS!)
        const conn = this.peer.connect(targetId, { reliable: true, serialization: 'json' });
        this.hostConn = conn;
        this._wireGuestHost(conn);
      });

      this.peer.on('error', (err) => {
        this._clearTimers();
        const msg = err.type === 'peer-unavailable'
          ? `Room ${code} was not found. Double-check the code with the Host!`
          : `Could not connect: ${err.message || err.type}`;
        this._emitStatus('error', msg);
      });
    } catch (err) {
      this._clearTimers();
      this._emitStatus('error', err.message || 'Failed to join online room.');
    }
  }

  _wireGuestHost(conn) {
    const sendHello = () => {
      try { conn.send({ type: 'hello' }); } catch {}
    };

    const onOpen = () => {
      this._emitStatus('connecting', `Connected to ${this.roomCode} — joining squad...`);
      sendHello();
      // Retry hello every 1.2s until Host's welcome arrives (eliminates handshake races!)
      if (this._helloTimer) clearInterval(this._helloTimer);
      this._helloTimer = setInterval(() => {
        if (this.status === 'connected' || !conn.open) {
          clearInterval(this._helloTimer);
          this._helloTimer = null;
          return;
        }
        sendHello();
      }, 1200);
    };

    if (conn.open) onOpen();
    else conn.on('open', onOpen);

    // Watch ICE failure on WebRTC PeerConnection directly
    if (conn.peerConnection) {
      conn.peerConnection.addEventListener('iceconnectionstatechange', () => {
        const st = conn.peerConnection?.iceConnectionState;
        if (st === 'failed') {
          this._clearTimers();
          this._emitStatus('error', 'Direct connection blocked by network firewall/NAT. Try putting both devices on the same Wi-Fi!');
        }
      });
    }

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'full') {
        this._clearTimers();
        this.disconnect(true);
        this._emitStatus('error', `Room is full (${msg.maxPlayers || MAX_ONLINE_PLAYERS} / ${MAX_ONLINE_PLAYERS} players)!`);
        return;
      }
      if (msg.type === 'welcome') {
        this._clearTimers();
        this.mySlot = msg.slot || 2;
        this.knownPlayerCount = msg.playerCount || 2;
        this._emitStatus(
          'connected',
          `Connected to ${this.roomCode} as Player ${this.mySlot} (${this.knownPlayerCount} / ${MAX_ONLINE_PLAYERS} players)! Waiting for Host to start.`
        );
        this.onMessage(msg, 1);
        return;
      }
      if (msg.type === 'roomRoster') {
        this.knownPlayerCount = msg.playerCount || this.knownPlayerCount;
        this._emitStatus(
          'connected',
          `Connected to ${this.roomCode} as Player ${this.mySlot} (${this.knownPlayerCount} / ${MAX_ONLINE_PLAYERS} players)!`
        );
        return;
      }
      this.onMessage(msg, 1);
    });

    conn.on('close', () => {
      this._clearTimers();
      const wasConnected = this.status === 'connected';
      this.hostConn = null;
      this.disconnect(true);
      this._emitStatus('offline', 'Disconnected from online room.');
      if (wasConnected) this.onDisconnect();
    });

    conn.on('error', (err) => {
      this._clearTimers();
      this._emitStatus('error', `Connection issue: ${err.message || 'dropped'}`);
    });
  }

  broadcast(msg) {
    for (const conn of this.guests.values()) {
      if (conn && conn.open) {
        try { conn.send(msg); } catch {}
      }
    }
  }

  send(msg) {
    if (this.role === 'host') {
      this.broadcast(msg);
    } else if (this.hostConn && this.hostConn.open) {
      try { this.hostConn.send(msg); } catch {}
    }
  }

  disconnect(silent = false) {
    this._clearTimers();
    const wasOnline = this.isOnline;
    for (const conn of this.guests.values()) {
      try { conn.close(); } catch {}
    }
    this.guests.clear();
    if (this.hostConn) {
      try { this.hostConn.close(); } catch {}
      this.hostConn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch {}
      this.peer = null;
    }
    this.role = null;
    this.mySlot = 1;
    this.roomCode = '';
    this.knownPlayerCount = 1;
    if (!silent) {
      this._emitStatus('offline', 'Not connected to an online room.');
      if (wasOnline) this.onDisconnect();
    }
  }
}
