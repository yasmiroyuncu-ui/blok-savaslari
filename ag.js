(() => {
  'use strict';

  window.BLOK = window.BLOK || {};
  window.BLOK.devMode = Boolean(window.BLOK.devMode);
  // Yetki hiçbir ağ mesajıyla paylaşılmaz; yalnızca komutu bu tarayıcıda yazan oyuncuya aittir.
  window.BLOK.devOwnerId = window.BLOK.devOwnerId || null;

  const PEER_PREFIX = 'BLOK-';
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const TEAM_ORDER = ['red', 'blue', 'green', 'yellow'];
  const MAX_PLAYERS = 8;
  const MAX_PER_TEAM = 2;

  const TEAM_META = {
    red:    { id: 'red',    name: 'Kırmızı', short: 'K', css: '#ef4444' },
    blue:   { id: 'blue',   name: 'Mavi',    short: 'M', css: '#3b82f6' },
    green:  { id: 'green',  name: 'Yeşil',   short: 'Y', css: '#22c55e' },
    yellow: { id: 'yellow', name: 'Sarı',    short: 'S', css: '#eab308' }
  };

  function generateCode(len = 4) {
    let out = '';
    for (let i = 0; i < len; i++) {
      out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return out;
  }

  function getTeamInfo(teamId) {
    const meta = TEAM_META[teamId] || TEAM_META.red;
    const cfg = window.BLOK.TEAM_CONFIG && window.BLOK.TEAM_CONFIG[teamId];
    return {
      id: teamId,
      name: (cfg && cfg.name) || meta.name,
      short: meta.short,
      css: (cfg && cfg.css) || meta.css
    };
  }

  const NetManager = {
    peer: null,
    isHost: true,
    roomCode: '',
    localId: 'p-' + Math.random().toString(36).slice(2, 9),
    players: {},
    remotePlayers: new Map(),
    connections: new Map(),
    hostConn: null,
    inMatch: false,
    pingMs: null,
    peerPings: new Map(),
    _pingSeq: 0,
    _pingInFlightId: 0,
    _pingSentAt: 0,
    _pingTimerId: null,

    // =========================================================
    // 1. YEREL OYUNCU BİLGİSİ VE TAKIM YÖNETİMİ (1-8 OYUNCU, 4 TAKIM)
    // =========================================================
    getLocalProfile() {
      const nickEl = document.getElementById('nickname-input');
      const rawName = nickEl ? nickEl.value.trim() : '';
      const nickname = rawName || 'Oyuncu';

      const skinEl = document.querySelector('#skin-options .swatch-btn.active');
      const hatEl = document.querySelector('#hat-options .option-btn.active');
      const faceEl = document.querySelector('#face-options .option-btn.active');
      const shirtEl = document.querySelector('#shirt-options .swatch-btn.active');
      const capeEl = document.getElementById('toggle-cape');

      return {
        nickname,
        custom: {
          skin: skinEl ? skinEl.dataset.skin : '#ffdbac',
          hat: hatEl ? hatEl.dataset.hat : 'kisa_sac',
          face: faceEl ? faceEl.dataset.face : 'klasik',
          shirt: shirtEl ? shirtEl.dataset.shirt : '#334155',
          cape: capeEl ? capeEl.textContent.includes('Açık') : true
        }
      };
    },

    getTeamCount(teamId, excludePlayerId = null) {
      let count = 0;
      Object.values(this.players).forEach((p) => {
        if (p && p.id !== excludePlayerId && p.team === teamId) {
          count++;
        }
      });
      return count;
    },

    assignBalancedTeam() {
      let bestTeam = 'red';
      let minCount = Infinity;
      TEAM_ORDER.forEach((tid) => {
        const count = this.getTeamCount(tid);
        if (count < MAX_PER_TEAM && count < minCount) {
          minCount = count;
          bestTeam = tid;
        }
      });
      return bestTeam;
    },

    broadcastLobbyUpdate() {
      if (!this.isHost) return;
      this.broadcast({
        type: 'lobby_update',
        players: this.players
      });
    },

    requestTeamChange(targetPlayerId, newTeam) {
      if (!TEAM_META[newTeam]) return;
      const target = this.players[targetPlayerId];
      if (!target || target.team === newTeam) return;

      // Sadece Oda Kurucusu herkesi değiştirebilir; diğer oyuncular yalnızca kendisini değiştirebilir
      if (!this.isHost && targetPlayerId !== this.localId) return;

      if (this.getTeamCount(newTeam, targetPlayerId) >= MAX_PER_TEAM) {
        const tInfo = getTeamInfo(newTeam);
        this.addChatMessage('Sistem', `${tInfo.name} takımı dolu! (Takım başına maks. ${MAX_PER_TEAM} oyuncu)`, '#f87171', true);
        return;
      }

      if (this.isHost) {
        target.team = newTeam;
        if (targetPlayerId === this.localId && window.BLOK.Game) {
          window.BLOK.Game.myTeam = newTeam;
          window.BLOK.Game.refreshPreviewCharacter?.();
        }
        this.renderLobbyPlayers();
        this.broadcastLobbyUpdate();
      } else if (this.hostConn && this.hostConn.open) {
        target.team = newTeam;
        if (window.BLOK.Game) {
          window.BLOK.Game.myTeam = newTeam;
          window.BLOK.Game.refreshPreviewCharacter?.();
        }
        this.renderLobbyPlayers();
        this.hostConn.send({
          type: 'team_change_request',
          relay: false,
          playerId: this.localId,
          team: newTeam
        });
      }
    },

    syncLocalLobbyEntry() {
      const profile = this.getLocalProfile();
      const existing = this.players[this.localId];
      this.players[this.localId] = {
        id: this.localId,
        peerId: this.peer ? this.peer.id : this.localId,
        nickname: profile.nickname,
        team: existing ? existing.team : 'red',
        custom: profile.custom,
        isHost: this.isHost
      };

      if (this.isHost) {
        this.renderLobbyPlayers();
        this.broadcastLobbyUpdate();
      } else if (this.hostConn && this.hostConn.open) {
        this.hostConn.send({
          type: 'player_update',
          relay: false,
          player: this.players[this.localId]
        });
      }
    },

    // =========================================================
    // 2. PEERJS ODA KURMA, KATILMA VE LOBİ YÖNETİMİ
    // =========================================================
    cleanupPeer() {
      this._stopPingLoop();
      this.peerPings.clear();
      this.connections.forEach((conn) => {
        try { conn.close(); } catch (_) {}
      });
      this.connections.clear();
      if (this.hostConn) {
        try { this.hostConn.close(); } catch (_) {}
        this.hostConn = null;
      }
      if (this.peer) {
        try { this.peer.destroy(); } catch (_) {}
        this.peer = null;
      }
    },

    // Katılan oyuncu ~2 saniyede bir oda kurucusuna küçük ping mesajı gönderir;
    // cevap süresini kendi tarafında ölçer. Oda kurucusu gelen ping'e anında cevap verir.
    _startPingLoop() {
      this._stopPingLoop();
      this._sendPing();
      this._pingTimerId = setInterval(() => this._sendPing(), 2000);
    },

    _stopPingLoop() {
      if (this._pingTimerId !== null) {
        clearInterval(this._pingTimerId);
        this._pingTimerId = null;
      }
      this._pingInFlightId = 0;
      this.pingMs = null;
    },

    _sendPing() {
      if (this.isHost || !this.hostConn || !this.hostConn.open) return;
      const id = ++this._pingSeq;
      this._pingInFlightId = id;
      this._pingSentAt = performance.now();
      try {
        this.hostConn.send({
          type: 'ping',
          id,
          // Önceki ölçüm oda kurucusuna bildirilir; böylece o da en yüksek pingi gösterebilir
          rtt: typeof this.pingMs === 'number' ? Math.round(this.pingMs) : null,
          relay: false
        });
      } catch (_) {}
    },

    getPingDisplayText() {
      if (!this.isHost) {
        if (this.hostConn && this.hostConn.open && typeof this.pingMs === 'number' && Number.isFinite(this.pingMs)) {
          return `Ping: ${Math.round(this.pingMs)} ms`;
        }
        return 'Ping: -';
      }
      const others = Object.keys(this.players || {}).filter((pid) => pid !== this.localId);
      if (others.length === 0) return 'Ping: -';
      let maxPing = null;
      this.peerPings.forEach((val) => {
        if (typeof val === 'number' && Number.isFinite(val)) {
          maxPing = maxPing === null ? val : Math.max(maxPing, val);
        }
      });
      if (maxPing === null) return 'Ping: Sunucu';
      return `Ping: ${Math.round(maxPing)} ms`;
    },

    createRoom() {
      this.cleanupPeer();
      this.isHost = true;
      this.players = {};
      const code = generateCode(4);
      this.roomCode = code;

      const codeDisplay = document.getElementById('room-code-display');
      const lobbyPanel = document.getElementById('lobby-panel');
      const startBtn = document.getElementById('btn-start-match');

      if (codeDisplay) codeDisplay.textContent = '...';
      if (lobbyPanel) lobbyPanel.classList.remove('hidden');
      if (startBtn) {
        startBtn.disabled = false;
        startBtn.textContent = '⚔️ Maçı Başlat';
        startBtn.classList.remove('opacity-60', 'cursor-not-allowed');
      }

      const peer = new Peer(PEER_PREFIX + code);
      this.peer = peer;

      peer.on('open', () => {
        if (codeDisplay) codeDisplay.textContent = code;
        const profile = this.getLocalProfile();
        this.players[this.localId] = {
          id: this.localId,
          peerId: peer.id,
          nickname: profile.nickname,
          team: 'red',
          custom: profile.custom,
          isHost: true
        };
        this.renderLobbyPlayers();
      });

      peer.on('connection', (conn) => {
        if (Object.keys(this.players).length >= MAX_PLAYERS) {
          conn.on('open', () => {
            try { conn.send({ type: 'room_full', relay: false }); } catch (_) {}
            setTimeout(() => { try { conn.close(); } catch (_) {} }, 150);
          });
          return;
        }

        this.connections.set(conn.peer, conn);

        conn.on('data', (data) => {
          this.handleMessage(data, conn.peer);
        });

        conn.on('close', () => {
          this.connections.delete(conn.peer);
          this.peerPings.delete(conn.peer);
          let leftPlayer = null;
          Object.keys(this.players).forEach((pid) => {
            if (this.players[pid].peerId === conn.peer) {
              leftPlayer = this.players[pid];
              delete this.players[pid];
            }
          });
          if (leftPlayer) {
            this.renderLobbyPlayers();
            this.broadcastLobbyUpdate();
            this.broadcastChatSystem(`${leftPlayer.nickname} oyundan ayrıldı.`);
            window.BLOK.Game?.onPlayerLeave?.(leftPlayer.id);
          }
        });
      });

      peer.on('error', (err) => {
        if (err && err.type === 'unavailable-id') {
          this.createRoom();
        } else if (codeDisplay) {
          codeDisplay.textContent = 'HATA';
        }
      });
    },

    joinRoom(rawCode) {
      const code = (rawCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length !== 4) {
        const inputEl = document.getElementById('join-code-input');
        if (inputEl) {
          inputEl.focus();
          inputEl.classList.add('border-rose-500');
          setTimeout(() => inputEl.classList.remove('border-rose-500'), 1200);
        }
        return;
      }

      this.cleanupPeer();
      this.isHost = false;
      this.roomCode = code;
      this.players = {};

      const codeDisplay = document.getElementById('room-code-display');
      const lobbyPanel = document.getElementById('lobby-panel');
      const startBtn = document.getElementById('btn-start-match');

      if (codeDisplay) codeDisplay.textContent = code;
      if (lobbyPanel) lobbyPanel.classList.remove('hidden');
      if (startBtn) {
        startBtn.disabled = true;
        startBtn.textContent = '⏳ Oda Kurucusu Bekleniyor...';
        startBtn.classList.add('opacity-60', 'cursor-not-allowed');
      }

      const peer = new Peer();
      this.peer = peer;

      peer.on('open', () => {
        const conn = peer.connect(PEER_PREFIX + code, { reliable: true });
        this.hostConn = conn;

        conn.on('open', () => {
          const profile = this.getLocalProfile();
          conn.send({
            type: 'join_request',
            relay: false,
            player: {
              id: this.localId,
              peerId: peer.id,
              nickname: profile.nickname,
              custom: profile.custom
            }
          });
          this._startPingLoop();
        });

        conn.on('data', (data) => {
          this.handleMessage(data, conn.peer);
        });

        conn.on('close', () => {
          this._stopPingLoop();
          this.addChatMessage('Sistem', 'Oda kurucusu ile bağlantı kesildi.', '#f87171', true);
          if (codeDisplay && codeDisplay.textContent !== 'DOLU') {
            codeDisplay.textContent = 'KESİLDİ';
          }
        });
      });

      peer.on('error', () => {
        if (codeDisplay) codeDisplay.textContent = 'YOK';
      });
    },

    renderLobbyPlayers() {
      const listEl = document.getElementById('lobby-player-list');
      if (!listEl) return;

      listEl.innerHTML = '';
      const entries = Object.values(this.players);

      if (entries.length === 0) {
        this.syncLocalLobbyEntry();
        return;
      }

      const header = document.createElement('div');
      header.className = 'col-span-full flex justify-between items-center text-[11px] font-bold text-slate-400 px-1 pb-0.5';
      header.innerHTML = `<span>Aktif Oyuncular (${entries.length}/${MAX_PLAYERS})</span><span>Takım Seç (Maks. 2/Takım)</span>`;
      listEl.appendChild(header);

      entries.forEach((p) => {
        const t = getTeamInfo(p.team);
        const canEdit = this.isHost || p.id === this.localId;

        const card = document.createElement('div');
        card.className = 'flex items-center justify-between gap-2 bg-slate-900 border border-slate-700 px-2.5 py-2 text-xs';

        // Sol: Oyuncu Adı + Renkli Takım Rozeti
        const left = document.createElement('div');
        left.className = 'flex items-center gap-1.5 min-w-0 flex-1';

        const badge = document.createElement('span');
        badge.className = 'px-1.5 py-0.5 font-black text-[10px] text-slate-950 shrink-0';
        badge.style.backgroundColor = t.css;
        badge.textContent = t.name;

        const nameSpan = document.createElement('span');
        nameSpan.className = 'font-bold text-slate-100 truncate';
        nameSpan.textContent = `${p.nickname}${p.isHost ? ' 👑' : ''}${p.id === this.localId ? ' (Sen)' : ''}`;

        left.appendChild(badge);
        left.appendChild(nameSpan);

        // Sağ: 4 Kompakt Takım Seçim Butonu (K, M, Y, S)
        const btnGroup = document.createElement('div');
        btnGroup.className = 'flex items-center gap-1 shrink-0';

        TEAM_ORDER.forEach((tid) => {
          const info = getTeamInfo(tid);
          const isSelected = p.team === tid;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.title = `${info.name} Takımına Ata`;
          btn.textContent = info.short;
          btn.style.backgroundColor = info.css;
          btn.className = `w-5 h-5 text-[10px] font-black text-slate-950 flex items-center justify-center transition ${
            isSelected
              ? 'ring-2 ring-white scale-105 opacity-100'
              : canEdit
              ? 'opacity-55 hover:opacity-100 cursor-pointer'
              : 'opacity-30 cursor-default'
          }`;

          if (canEdit) {
            btn.addEventListener('click', () => this.requestTeamChange(p.id, tid));
          } else {
            btn.disabled = true;
          }

          btnGroup.appendChild(btn);
        });

        card.appendChild(left);
        card.appendChild(btnGroup);
        listEl.appendChild(card);
      });
    },

    // =========================================================
    // 3. YILDIZ TOPOLOJİLİ MESAJ İLETİMİ VE GERÇEK ZAMANLI EŞİTLEME
    // =========================================================
    broadcast(msg, excludePeerId = null) {
      if (this.isHost) {
        this.connections.forEach((conn, peerId) => {
          if (peerId !== excludePeerId && conn && conn.open) {
            try { conn.send(msg); } catch (_) {}
          }
        });
      } else if (this.hostConn && this.hostConn.open) {
        try { this.hostConn.send(msg); } catch (_) {}
      }
    },

    handleMessage(msg, fromPeerId = null) {
      if (!msg || !msg.type) return;

      if (this.isHost && fromPeerId && msg.relay !== false) {
        this.broadcast(msg, fromPeerId);
      }

      switch (msg.type) {
        case 'ping': {
          if (this.isHost && fromPeerId) {
            if (typeof msg.rtt === 'number' && Number.isFinite(msg.rtt) && msg.rtt >= 0) {
              this.peerPings.set(fromPeerId, msg.rtt);
            }
            const conn = this.connections.get(fromPeerId);
            if (conn && conn.open) {
              try { conn.send({ type: 'pong', id: msg.id, relay: false }); } catch (_) {}
            }
          }
          break;
        }

        case 'pong': {
          if (!this.isHost && msg.id === this._pingInFlightId) {
            this.pingMs = Math.max(0, Math.round(performance.now() - this._pingSentAt));
            this._pingInFlightId = 0;
          }
          break;
        }

        case 'room_full': {
          const codeDisplay = document.getElementById('room-code-display');
          if (codeDisplay) codeDisplay.textContent = 'DOLU';
          this.addChatMessage('Sistem', `Oda dolu! Maksimum ${MAX_PLAYERS} oyuncu katılabilir.`, '#f87171', true);
          break;
        }

        case 'join_request': {
          if (!this.isHost || !msg.player) return;
          if (Object.keys(this.players).length >= MAX_PLAYERS) {
            const conn = this.connections.get(fromPeerId);
            if (conn && conn.open) {
              try { conn.send({ type: 'room_full', relay: false }); } catch (_) {}
            }
            return;
          }

          const assignedTeam = this.assignBalancedTeam();
          const joined = {
            id: msg.player.id,
            peerId: fromPeerId || msg.player.peerId,
            nickname: (msg.player.nickname || 'Oyuncu').slice(0, 16),
            team: assignedTeam,
            custom: msg.player.custom || this.getLocalProfile().custom,
            isHost: false
          };
          this.players[joined.id] = joined;
          this.renderLobbyPlayers();
          this.broadcastLobbyUpdate();

          const teamName = getTeamInfo(assignedTeam).name;
          this.broadcastChatSystem(`${joined.nickname} lobiye katıldı (${teamName} Takım).`);
          break;
        }

        case 'team_change_request': {
          if (!this.isHost || !msg.playerId || !TEAM_META[msg.team]) return;
          const target = this.players[msg.playerId];
          if (!target) return;
          if (this.getTeamCount(msg.team, msg.playerId) < MAX_PER_TEAM) {
            target.team = msg.team;
          }
          this.renderLobbyPlayers();
          this.broadcastLobbyUpdate();
          break;
        }

        case 'player_update': {
          if (!this.isHost || !msg.player) return;
          const cur = this.players[msg.player.id];
          if (cur) {
            cur.nickname = (msg.player.nickname || cur.nickname).slice(0, 16);
            cur.custom = msg.player.custom || cur.custom;
            this.renderLobbyPlayers();
            this.broadcastLobbyUpdate();
          }
          break;
        }

        case 'lobby_update':
        case 'lobby_sync': {
          this.players = msg.players || {};
          const me = this.players[this.localId];
          if (me && window.BLOK.Game) {
            window.BLOK.Game.myTeam = me.team;
            window.BLOK.Game.refreshPreviewCharacter?.();
          }
          this.renderLobbyPlayers();
          break;
        }

        case 'start_match': {
          this.players = msg.players || this.players;
          this.inMatch = true;
          this.remotePlayers.clear();
          if (window.BLOK.Game && typeof window.BLOK.Game.startMatch === 'function') {
            window.BLOK.Game.startMatch(this.players, false);
          }
          break;
        }

        case 'player_state': {
          if (!msg.id || msg.id === this.localId) return;
          const prev = this.remotePlayers.get(msg.id) || {};
          const lobbyEntry = this.players[msg.id] || {};
          // Paket artık yalnızca değişen alanları taşır; gelmeyen alanlar önceki değerini korur.
          const resolvedNickname =
            msg.nickname !== undefined
              ? msg.nickname
              : (prev.nickname || lobbyEntry.nickname || 'Oyuncu');
          const resolvedArmor =
            msg.armor !== undefined
              ? msg.armor
              : (prev.armor !== undefined ? prev.armor : 'leather');
          if (this.players[msg.id] && msg.nickname !== undefined) {
            this.players[msg.id].nickname = msg.nickname || 'Oyuncu';
          }
          const updated = {
            ...prev,
            id: msg.id,
            nickname: resolvedNickname,
            armor: resolvedArmor,
            team: msg.team !== undefined ? msg.team : (prev.team || lobbyEntry.team || 'blue'),
            custom: msg.custom !== undefined ? msg.custom : (prev.custom !== undefined ? prev.custom : lobbyEntry.custom),
            x: msg.x !== undefined ? msg.x : (prev.x !== undefined ? prev.x : 0),
            y: msg.y !== undefined ? msg.y : (prev.y !== undefined ? prev.y : 0),
            z: msg.z !== undefined ? msg.z : (prev.z !== undefined ? prev.z : 0),
            yaw: msg.yaw !== undefined ? msg.yaw : (prev.yaw || 0),
            pitch: msg.pitch !== undefined ? msg.pitch : (prev.pitch || 0),
            swinging: msg.swinging !== undefined ? Boolean(msg.swinging) : Boolean(prev.swinging),
            heldItem: msg.heldItem !== undefined ? msg.heldItem : (prev.heldItem || null),
            health: msg.health !== undefined ? msg.health : (prev.health !== undefined ? prev.health : 20),
            alive: msg.alive !== undefined ? msg.alive : (prev.alive !== undefined ? prev.alive : true),
            spectator: msg.spectator !== undefined ? Boolean(msg.spectator) : Boolean(prev.spectator),
            sneaking: msg.sneaking !== undefined ? Boolean(msg.sneaking) : Boolean(prev.sneaking),
            lastUpdate: performance.now()
          };
          this.remotePlayers.set(msg.id, updated);
          window.BLOK.Game?.onRemotePlayerState?.(updated);
          break;
        }

        case 'block_place': {
          window.BLOK.Map?.placeBlock?.(msg.x, msg.y, msg.z, msg.blockType, false);
          break;
        }

        case 'block_break': {
          window.BLOK.Map?.removeBlock?.(msg.x, msg.y, msg.z);
          break;
        }

        case 'bed_break': {
          const destroyed = window.BLOK.Map?.destroyBed?.(msg.teamId);
          if (destroyed) {
            window.BLOK.Audio?.playBedBreak?.();
            const tInfo = getTeamInfo(msg.teamId);
            this.addChatMessage('Sistem', `${tInfo.name} Takımın yatağı kırıldı!`, tInfo.css, true);
            window.BLOK.Game?.onBedBreak?.(msg.teamId, msg.breakerName);
          }
          break;
        }

        case 'item_drop': {
          const drop = window.BLOK.Map?.spawnDroppedItem?.(
            msg.itemType,
            msg.count || 1,
            msg.x,
            msg.y,
            msg.z,
            msg.team || null
          );
          if (drop) {
            if (msg.dropId) {
              drop.netDropId = msg.dropId;
            }
            // Q ile atılan eşyaların hızı, uçuş durumu ve toplama gecikmesi de gelir;
            // böylece diğer istemcilerde de eşya aynı yayı çizip yere düşer.
            if (msg.isThrown) {
              drop.isThrown = true;
              drop.vx = Number(msg.vx) || 0;
              drop.vy = Number(msg.vy) || 0;
              drop.vz = Number(msg.vz) || 0;
              drop.baseY = drop.y;
              if (typeof msg.pickupDelay === 'number' && msg.pickupDelay >= 0) {
                drop.pickupDelay = msg.pickupDelay;
              }
            }
          }
          break;
        }

        case 'item_pickup': {
          const mapObj = window.BLOK.Map;
          if (mapObj && Array.isArray(mapObj.droppedItems)) {
            for (let i = mapObj.droppedItems.length - 1; i >= 0; i--) {
              const d = mapObj.droppedItems[i];
              const matchId = msg.dropId && d.netDropId === msg.dropId;
              const matchPos =
                msg.x !== undefined &&
                Math.hypot(d.x - msg.x, d.y - msg.y, d.z - msg.z) < 1.2;
              if (matchId || matchPos) {
                if (d.mesh) mapObj.worldGroup.remove(d.mesh);
                mapObj.droppedItems.splice(i, 1);
                break;
              }
            }
          }
          break;
        }

        case 'tnt_place': {
          window.BLOK.Game?.onRemoteTntPlace?.(msg);
          break;
        }

        case 'tnt_blast': {
          window.BLOK.Map?.clearRadius?.(msg.x, msg.y, msg.z, msg.radius || 3.5);
          window.BLOK.Game?.spawnExplosionEffect?.(msg.x, msg.y, msg.z, msg.radius || 3.5);
          window.BLOK.Audio?.playBlast?.();
          window.BLOK.Game?.onTntBlast?.(msg);
          break;
        }

        case 'player_hit': {
          window.BLOK.Game?.onPlayerHit?.(msg);
          break;
        }

        case 'player_kill': {
          window.BLOK.Game?.onPlayerKill?.(msg);
          break;
        }

        case 'chat': {
          this.addChatMessage(
            msg.sender || 'Oyuncu',
            msg.text || '',
            msg.teamColor || '#facc15',
            Boolean(msg.isSystem)
          );
          break;
        }

        default: {
          window.BLOK.Game?.onNetEvent?.(msg);
          break;
        }
      }
    },

    // =========================================================
    // 4. OYUN İÇİ OLAY GÖNDERİM YARDIMCILARI
    // =========================================================
    sendPlayerState(state) {
      // Görünüm/isim gibi değişmeyen alanlar oyun tarafında ayıklanır; paket yalnızca gelen alanları taşır.
      this.broadcast({
        type: 'player_state',
        id: this.localId,
        ...state
      });
    },

    sendBlockPlace(x, y, z, blockType) {
      this.broadcast({ type: 'block_place', x, y, z, blockType });
    },

    sendBlockBreak(x, y, z) {
      this.broadcast({ type: 'block_break', x, y, z });
    },

    sendBedBreak(teamId, breakerName = '') {
      const tInfo = getTeamInfo(teamId);
      this.addChatMessage('Sistem', `${tInfo.name} Takımın yatağı kırıldı!`, tInfo.css, true);
      this.broadcast({ type: 'bed_break', teamId, breakerName });
    },

    sendItemDrop(dropId, itemType, count, x, y, z, vx = 0, vy = 0, vz = 0, isThrown = false, pickupDelay = 0.25, team = null) {
      const packet = { type: 'item_drop', dropId, itemType, count, x, y, z };
      // Takım yünü gibi renkli blokların diğer oyuncuda da doğru renkte görünmesi için takım bilgisi
      if (team) packet.team = team;
      // Hız ve uçuş bilgisi yalnızca Q ile atılan eşyalarda eklenir
      if (isThrown) {
        packet.vx = vx;
        packet.vy = vy;
        packet.vz = vz;
        packet.isThrown = true;
        packet.pickupDelay = pickupDelay;
      }
      this.broadcast(packet);
    },

    sendItemPickup(dropId, x, y, z) {
      this.broadcast({ type: 'item_pickup', dropId, x, y, z });
    },

    sendTntPlace(x, y, z, ownerId = this.localId) {
      this.broadcast({ type: 'tnt_place', x, y, z, ownerId });
    },

    sendTntBlast(x, y, z, radius = 3.5) {
      this.broadcast({ type: 'tnt_blast', x, y, z, radius });
    },

    sendPlayerHit(targetId, damage, knockback, attackerId = this.localId) {
      this.broadcast({ type: 'player_hit', targetId, damage, knockback, attackerId });
    },

    sendPlayerKill(killerId, victimName = '', isFinal = false) {
      this.broadcast({ type: 'player_kill', killerId, victimName, isFinal });
    },

    // =========================================================
    // 5. ÇOK OYUNCULU METİN SOHBETİ VE GİZLİ GELİŞTİRİCİ KOMUTU (/yetki77)
    // =========================================================
    broadcastChatSystem(text) {
      this.addChatMessage('Sistem', text, '#38bdf8', true);
      this.broadcast({
        type: 'chat',
        sender: 'Sistem',
        text,
        teamColor: '#38bdf8',
        isSystem: true
      });
    },

    sendChat(rawText) {
      const text = (rawText || '').trim();
      if (!text) return;

      if (text.toLowerCase() === '/yetki77') {
        window.BLOK.devMode = !window.BLOK.devMode;
        window.BLOK.devOwnerId = window.BLOK.devMode ? this.localId : null;
        if (window.BLOK.Game) {
          window.BLOK.Game.adminMode = window.BLOK.devMode;
          if (!window.BLOK.devMode) {
            window.BLOK.Game.adminFlying = false;
          }
        }
        this.addChatMessage(
          'SİSTEM',
          window.BLOK.devMode
            ? 'Geliştirici Modu: AÇIK (Uçuş, Ölümsüzlük, Bedava Market)'
            : 'Geliştirici Modu: KAPALI',
          '#facc15',
          true
        );
        return;
      }

      const me = this.players[this.localId];
      const sender = me ? me.nickname : this.getLocalProfile().nickname;
      const teamColor = me ? getTeamInfo(me.team).css : '#facc15';

      this.addChatMessage(sender, text, teamColor, false);
      this.broadcast({
        type: 'chat',
        sender,
        text,
        teamColor,
        isSystem: false
      });
    },

    addChatMessage(sender, text, teamColor = '#facc15', isSystem = false) {
      const container = document.getElementById('chat-messages');
      if (!container) return;

      const row = document.createElement('div');
      row.className = 'chat-msg';
      row.style.borderLeftColor = isSystem ? '#38bdf8' : teamColor;

      if (isSystem) {
        const sysBadge = document.createElement('span');
        sysBadge.className = 'font-extrabold text-amber-300 mr-1.5';
        sysBadge.textContent = `[${sender}]`;

        const bodySpan = document.createElement('span');
        bodySpan.className = 'text-slate-200';
        bodySpan.textContent = text;

        row.appendChild(sysBadge);
        row.appendChild(bodySpan);
      } else {
        const nameSpan = document.createElement('span');
        nameSpan.className = 'font-extrabold mr-1.5';
        nameSpan.style.color = teamColor;
        nameSpan.textContent = `<${sender}>`;

        const bodySpan = document.createElement('span');
        bodySpan.className = 'text-slate-100';
        bodySpan.textContent = text;

        row.appendChild(nameSpan);
        row.appendChild(bodySpan);
      }

      container.appendChild(row);
      while (container.children.length > 40) {
        container.firstElementChild.remove();
      }
      container.scrollTop = container.scrollHeight;

      const scheduleFade = () => {
        row._fadeTimer = setTimeout(() => {
          const inputBox = document.getElementById('chat-input-box');
          const isChatOpen = inputBox && !inputBox.classList.contains('hidden');
          if (!isChatOpen) {
            row.classList.add('fading');
          } else {
            scheduleFade();
          }
        }, 7000);
      };
      scheduleFade();
    },

    // =========================================================
    // 6. DOM OLAY BAĞLANTILARI
    // =========================================================
    bindUI() {
      const btnCreate = document.getElementById('btn-create-room');
      const btnCopy = document.getElementById('btn-copy-code');
      const btnJoin = document.getElementById('btn-join-room');
      const inputJoin = document.getElementById('join-code-input');
      const btnStart = document.getElementById('btn-start-match');
      const nickInput = document.getElementById('nickname-input');
      const chatInputBox = document.getElementById('chat-input-box');
      const chatMessages = document.getElementById('chat-messages');

      if (btnCreate) {
        btnCreate.addEventListener('click', () => this.createRoom());
      }

      if (btnCopy) {
        btnCopy.addEventListener('click', () => {
          if (!this.roomCode) return;
          navigator.clipboard?.writeText(this.roomCode).catch(() => {});
          const prevText = btnCopy.textContent;
          btnCopy.textContent = 'Kopyalandı!';
          setTimeout(() => {
            btnCopy.textContent = prevText || 'Kodu Kopyala';
          }, 1600);
        });
      }

      if (btnJoin) {
        btnJoin.addEventListener('click', () => {
          this.joinRoom(inputJoin ? inputJoin.value : '');
        });
      }

      if (inputJoin) {
        inputJoin.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') this.joinRoom(inputJoin.value);
        });
      }

      if (btnStart) {
        btnStart.addEventListener('click', () => {
          if (!this.isHost) return;
          this.syncLocalLobbyEntry();
          const playerCount = Object.keys(this.players).length;
          if (playerCount < 1 || playerCount > MAX_PLAYERS) return;

          this.inMatch = true;
          this.remotePlayers.clear();

          this.broadcast({
            type: 'start_match',
            players: this.players
          });

          if (window.BLOK.Game && typeof window.BLOK.Game.startMatch === 'function') {
            window.BLOK.Game.startMatch(this.players, false);
          }
        });
      }

      if (nickInput) {
        nickInput.addEventListener('input', () => this.syncLocalLobbyEntry());
      }

      if (chatInputBox && chatMessages) {
        const observer = new MutationObserver(() => {
          const isOpen = !chatInputBox.classList.contains('hidden');
          if (isOpen) {
            chatMessages.querySelectorAll('.chat-msg.fading').forEach((el) => {
              el.classList.remove('fading');
            });
            chatMessages.scrollTop = chatMessages.scrollHeight;
          }
        });
        observer.observe(chatInputBox, { attributes: true, attributeFilter: ['class'] });
      }

      this.syncLocalLobbyEntry();
    }
  };

  window.BLOK.Net = NetManager;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => NetManager.bindUI());
  } else {
    NetManager.bindUI();
  }
})();
