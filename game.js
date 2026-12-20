// game.js — Main 3D Adventure, Let's Go Ring-Throw Catching, & Turn-Based Battle Engine for TerraKin

(function () {
  'use strict';

  const { clamp, lerp, angleLerp, Mat4, hexToRgb } = window.Math3D;
  const {
    TYPES, MOVES, SPECIES, SPECIES_MAP, CHAMPIONS,
    getEffectiveness, createCreatureInstance, levelUpCreature
  } = window.CreatureDB;
  const { REGIONS, REGION_ORDER, WorldZone } = window.WorldData;

  const SAVE_KEY = 'terrakin_save_v1';

  const SHOP_ITEMS = [
    { id: 'normal', name: '🔴 Terra Orb',  price: 25, desc: 'Reliable capture orb for befriending wild world creatures.' },
    { id: 'great',  name: '🔵 Great Orb',  price: 60, desc: 'Enhanced orb with a 1.5x capture rate bonus!' },
    { id: 'ultra',  name: '🟡 Ultra Orb',  price: 120, desc: 'Master-crafted orb with a 2.1x capture bonus for rare folklore!' },
    { id: 'berry',  name: '🍓 Sweet Berry',price: 35, desc: 'Toss in wild encounters to calm the ring & boost catch rate.' },
    { id: 'potion', name: '🧪 Super Potion',price: 45, desc: 'Restores 55 HP to a buddy in battle or from your Squad menu.' }
  ];

  // ---------- DOM Shortcuts ----------
  const $ = (id) => document.getElementById(id);

  class TerraKinGame {
    constructor() {
      this.canvas = $('gameCanvas');
      this.renderer = new window.Renderer3D(this.canvas);
      this.models = new window.ModelLibrary(this.renderer);
      this.audio = new window.SoundEngine();

      this.mode = 'title'; // title | explore | catch | battle | modal
      this.activeModal = null;
      this.time = 0;
      this.lastTs = 0;

      // Player & Buddy 3D transforms
      this.player = { x: 0, y: 0.4, z: 12, yaw: Math.PI, speed: 0, movePhase: 0, invulnTimer: 0 };
      this.buddy  = { x: 1.4, y: 0.4, z: 13.5, yaw: Math.PI, hopPhase: 0, cheerTimer: 0 };

      // Camera state
      this.camYaw = 0;
      this.camEye = [0, 12, 26];
      this.camTarget = [0, 1.5, 12];
      this.isDraggingCam = false;
      this.lastMouseX = 0;

      // Input state
      this.keys = {};

      // World state
      this.currentRegionId = 'town';
      this.zone = null;
      this.wildSpawns = [];
      this.particles = [];
      this.floatingPops = [];
      this.nearestInteract = null;
      this.toastTimer = 0;

      // Persistent Player Profile
      this.state = this._createFreshState();

      // Active Encounter / Catching state
      this.catchCtx = null;

      // Active Battle state
      this.battleCtx = null;

      // Initialize Starter Town background for title screen
      this.loadRegion('town', true);
      this._bindUI();
      this._checkExistingSave();

      requestAnimationFrame((ts) => this._loop(ts));
    }

    _createFreshState() {
      return {
        regionId: 'town',
        coins: 220,
        bag: { normal: 12, great: 2, ultra: 0, berry: 5, potion: 4 },
        party: [],
        storage: [],
        emblems: {},       // blossom, sun, canopy, frost, atlas
        defeatedTamers: {},
        dex: {}            // speciesId -> { seen: true, caught: true, shiny: bool }
      };
    }

    _checkExistingSave() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.party) && parsed.party.length > 0) {
            $('continueBox').classList.remove('hidden');
            $('starterSection').classList.add('hidden');
            return;
          }
        }
      } catch (e) {}
      $('continueBox').classList.add('hidden');
      $('starterSection').classList.remove('hidden');
    }

    saveGame() {
      try {
        this.state.regionId = this.currentRegionId;
        localStorage.setItem(SAVE_KEY, JSON.stringify(this.state));
      } catch (e) {}
    }

    loadSavedGame() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;
        const data = JSON.parse(raw);
        if (!data || !data.party || !data.party.length) return false;
        this.state = data;
        $('startScreen').classList.add('hidden');
        $('hud').classList.remove('hidden');
        this.audio.ensure();
        this.audio.startMusic();
        this.mode = 'explore';
        this.loadRegion(this.state.regionId || 'town');
        this.refreshHUD();
        this.showToast('Welcome Back, Explorer!', 'Your World Buddy is ready for adventure!');
        return true;
      } catch (e) {
        return false;
      }
    }

    startNewWithStarter(speciesId) {
      this.state = this._createFreshState();
      const starter = createCreatureInstance(speciesId, 6, false);
      this.state.party.push(starter);
      this._markDex(speciesId, true, false);
      this.saveGame();

      $('startScreen').classList.add('hidden');
      $('hud').classList.remove('hidden');
      this.audio.ensure();
      this.audio.playCheer();
      this.audio.startMusic();
      this.mode = 'explore';
      this.loadRegion('town');
      this.refreshHUD();
      this.showToast(
        `${starter.nickname} joined you!`,
        'Step up to the north Compass Portal or press [M] to travel to Sakura Valley!'
      );
      this.spawnBurst(this.buddy.x, this.buddy.y + 1.2, this.buddy.z, [1, 0.85, 0.3], 24);
    }

    _markDex(speciesId, caught = false, shiny = false) {
      const cur = this.state.dex[speciesId] || { seen: false, caught: false, shiny: false };
      cur.seen = true;
      if (caught) cur.caught = true;
      if (shiny) cur.shiny = true;
      this.state.dex[speciesId] = cur;
    }

    // ---------- Region Loading & Wild Creature Spawning ----------
    loadRegion(regionId, silent = false) {
      if (this.zone) this.zone.dispose();
      this.currentRegionId = regionId;
      this.zone = new WorldZone(regionId, this.renderer, this.models);
      this.renderer.setTheme(this.zone.def.theme);

      const sp = this.zone.def.spawnPos;
      this.player.x = sp[0];
      this.player.z = sp[1];
      this.player.y = this.zone.getHeight(sp[0], sp[1]);
      this.player.yaw = Math.PI;
      this.player.invulnTimer = 2.0;

      this.buddy.x = sp[0] + 1.5;
      this.buddy.z = sp[1] + 1.4;
      this.buddy.y = this.zone.getHeight(this.buddy.x, this.buddy.z);
      this.camYaw = 0;

      this.particles = [];
      this._spawnWildCreatures();

      if (!silent) {
        this.audio.setMusicMode(regionId === 'town' ? 'town' : 'explore');
        this.refreshHUD();
        this.showToast(
          `${this.zone.def.flag} ${this.zone.def.name}`,
          this.zone.def.subtitle
        );
        this.saveGame();
      }
    }

    _spawnWildCreatures() {
      this.wildSpawns = [];
      const table = this.zone.def.wildTable;
      if (!table || table.length === 0) return;

      const emblemCount = ['blossom', 'sun', 'canopy', 'frost'].filter((k) => this.state.emblems[k]).length;
      const eligible = table.filter((e) => !e.requiresEmblems || emblemCount >= e.requiresEmblems);
      const totalW = eligible.reduce((s, e) => s + e.weight, 0);

      const desiredCount = 10;
      for (let i = 0; i < desiredCount; i++) {
        let roll = Math.random() * totalW;
        let pick = eligible[0];
        for (const item of eligible) {
          roll -= item.weight;
          if (roll <= 0) { pick = item; break; }
        }
        const [x, z] = this.zone.pickRandomWalkablePoint(5);
        const lv = pick.minLv + Math.floor(Math.random() * (pick.maxLv - pick.minLv + 1));
        const shiny = Math.random() < 0.08;
        const mon = createCreatureInstance(pick.speciesId, lv, shiny);
        this.wildSpawns.push({
          id: 'wild_' + i + '_' + Math.random().toString(36).slice(2, 6),
          mon,
          x, z,
          y: this.zone.getHeight(x, z),
          homeX: x, homeZ: z,
          targetX: x, targetZ: z,
          yaw: Math.random() * Math.PI * 2,
          waitTimer: 1 + Math.random() * 2.5,
          hopPhase: Math.random() * 6.28
        });
      }
    }

    _respawnOneWild() {
      const table = this.zone.def.wildTable;
      if (!table || !table.length || this.wildSpawns.length >= 10) return;
      const emblemCount = ['blossom', 'sun', 'canopy', 'frost'].filter((k) => this.state.emblems[k]).length;
      const eligible = table.filter((e) => !e.requiresEmblems || emblemCount >= e.requiresEmblems);
      const totalW = eligible.reduce((s, e) => s + e.weight, 0);
      let roll = Math.random() * totalW;
      let pick = eligible[0];
      for (const item of eligible) { roll -= item.weight; if (roll <= 0) { pick = item; break; } }
      const [x, z] = this.zone.pickRandomWalkablePoint(8);
      if (Math.hypot(x - this.player.x, z - this.player.z) < 9) return;
      const lv = pick.minLv + Math.floor(Math.random() * (pick.maxLv - pick.minLv + 1));
      const shiny = Math.random() < 0.08;
      this.wildSpawns.push({
        id: 'wild_' + Math.random().toString(36).slice(2, 7),
        mon: createCreatureInstance(pick.speciesId, lv, shiny),
        x, z, y: this.zone.getHeight(x, z),
        homeX: x, homeZ: z, targetX: x, targetZ: z,
        yaw: Math.random() * Math.PI * 2,
        waitTimer: 1.5,
        hopPhase: Math.random() * 6.28
      });
    }

    // ---------- UI Event Binding ----------
    _bindUI() {
      // Starter buttons
      document.querySelectorAll('.starter-card').forEach((btn) => {
        btn.addEventListener('click', () => this.startNewWithStarter(btn.dataset.starter));
      });
      $('btnContinueSave').addEventListener('click', () => this.loadSavedGame());
      $('btnResetSave').addEventListener('click', () => {
        localStorage.removeItem(SAVE_KEY);
        $('continueBox').classList.add('hidden');
        $('starterSection').classList.remove('hidden');
      });

      // Toolbar
      $('btnMap').addEventListener('click', () => { this.audio.playClick(); this.openMapModal(); });
      $('btnDex').addEventListener('click', () => { this.audio.playClick(); this.openDexModal(); });
      $('btnParty').addEventListener('click', () => { this.audio.playClick(); this.openPartyModal(); });
      $('btnMusic').addEventListener('click', () => {
        this.audio.ensure();
        this.audio.musicEnabled = !this.audio.musicEnabled;
        $('btnMusic').textContent = this.audio.musicEnabled ? '🎵' : '🔇';
      });
      $('btnSfx').addEventListener('click', () => {
        this.audio.ensure();
        this.audio.sfxEnabled = !this.audio.sfxEnabled;
        $('btnSfx').textContent = this.audio.sfxEnabled ? '🔊' : '🔈';
      });
      $('interactPrompt').addEventListener('click', () => this.triggerNearestInteraction());

      // Close modal buttons
      document.querySelectorAll('.close-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.closeModals();
        });
      });

      // Atlas Guide tabs
      document.querySelectorAll('.atlas-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.openDexModal(btn.dataset.tab);
        });
      });

      // Catching overlay buttons
      document.querySelectorAll('.orb-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!this.catchCtx || this.catchCtx.phase !== 'aim') return;
          this.catchCtx.selectedOrb = btn.dataset.orb;
          this.audio.playClick();
          this._refreshCatchUI();
        });
      });
      $('targetRingWrap').addEventListener('click', () => this.throwCatchOrb());
      $('btnThrowOrb').addEventListener('click', () => this.throwCatchOrb());
      $('btnTossBerry').addEventListener('click', () => this.tossCatchBerry());
      $('btnCatchToBattle').addEventListener('click', () => this.switchCatchToBattle());
      $('btnCatchFlee').addEventListener('click', () => this.endCatchMode(false));

      // Battle side buttons
      $('btnBattleCatch').addEventListener('click', () => this.switchBattleToCatch());
      $('btnBattlePotion').addEventListener('click', () => this.useBattlePotion());
      $('btnBattleSwitch').addEventListener('click', () => this.openBattleSwitchPrompt());
      $('btnBattleRun').addEventListener('click', () => this.tryRunFromBattle());

      // Keyboard input
      window.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        this.keys[k] = true;

        if (this.mode === 'explore') {
          if (k === 'e') this.triggerNearestInteraction();
          else if (k === 'm') this.openMapModal();
          else if (k === 'b') this.openDexModal();
          else if (k === 'p') this.openPartyModal();
          else if (k === 'f') this.cheerBuddy();
        } else if (this.mode === 'modal') {
          if (k === 'escape' || k === 'm' || k === 'b' || k === 'p') this.closeModals();
        } else if (this.mode === 'catch') {
          if (k === ' ') { e.preventDefault(); this.throwCatchOrb(); }
          else if (k === 'escape') this.endCatchMode(false);
        }
      });
      window.addEventListener('keyup', (e) => { this.keys[e.key.toLowerCase()] = false; });

      // Right-click or left-drag camera orbit on canvas
      this.canvas.addEventListener('mousedown', (e) => {
        if (this.mode === 'explore') {
          this.isDraggingCam = true;
          this.lastMouseX = e.clientX;
        }
      });
      window.addEventListener('mousemove', (e) => {
        if (this.isDraggingCam && this.mode === 'explore') {
          const dx = e.clientX - this.lastMouseX;
          this.lastMouseX = e.clientX;
          this.camYaw -= dx * 0.006;
        }
      });
      window.addEventListener('mouseup', () => { this.isDraggingCam = false; });
    }

    // ---------- HUD Refresh & Helpers ----------
    showToast(title, sub, duration = 3.6) {
      $('toastTitle').textContent = title;
      $('toastSub').textContent = sub;
      $('toastBanner').classList.remove('hidden');
      this.toastTimer = duration;
    }

    _renderTypeBadges(types) {
      return types.map((t) => {
        const info = TYPES[t];
        return `<span class="type-badge" style="background:${info.color}">${info.icon} ${info.name}</span>`;
      }).join('');
    }

    _hpClass(ratio) {
      return ratio <= 0.25 ? 'low' : ratio <= 0.55 ? 'mid' : '';
    }

    refreshHUD() {
      const def = this.zone.def;
      $('regionFlag').textContent = def.flag;
      $('regionName').textContent = def.name;
      $('regionSub').textContent = def.subtitle;

      ['blossom', 'sun', 'canopy', 'frost', 'atlas'].forEach((id) => {
        const el = $('emb_' + id);
        if (el) el.classList.toggle('earned', !!this.state.emblems[id]);
      });

      const totalOrbs = (this.state.bag.normal || 0) + (this.state.bag.great || 0) + (this.state.bag.ultra || 0);
      const caughtCnt = Object.values(this.state.dex).filter((d) => d.caught).length;
      $('coinCount').textContent = this.state.coins;
      $('orbCount').textContent = totalOrbs;
      $('berryCount').textContent = this.state.bag.berry || 0;
      $('dexCount').textContent = `${caughtCnt}/${SPECIES.length}`;

      // Party Strip
      const strip = $('partyStrip');
      strip.innerHTML = '';
      this.state.party.forEach((mon, idx) => {
        const sp = SPECIES_MAP[mon.speciesId];
        const ratio = clamp(mon.hp / mon.maxHp, 0, 1);
        const card = document.createElement('div');
        card.className = `party-card ${idx === 0 ? 'buddy-lead' : ''} ${mon.hp <= 0 ? 'fainted' : ''}`;
        card.title = idx === 0 ? 'Active Walking Buddy' : 'Click to set as Walking Buddy & Lead Battler';
        card.innerHTML = `
          <div class="pc-top">
            <span>${idx === 0 ? '⭐ ' : ''}${mon.nickname}${mon.shiny ? '✨' : ''}</span>
            <span>Lv.${mon.level}</span>
          </div>
          <div class="pc-sub">${sp.types.map((t) => TYPES[t].icon).join(' ')} • ${mon.hp}/${mon.maxHp} HP</div>
          <div class="hp-track thin-track"><div class="hp-fill ${this._hpClass(ratio)}" style="width:${ratio * 100}%"></div></div>
        `;
        card.addEventListener('click', () => {
          if (idx === 0) { this.cheerBuddy(); return; }
          const picked = this.state.party.splice(idx, 1)[0];
          this.state.party.unshift(picked);
          this.audio.playCheer();
          this.spawnBurst(this.buddy.x, this.buddy.y + 1.0, this.buddy.z, [1, 0.88, 0.35], 16);
          this.showToast(`${picked.nickname} is now your Walking Buddy!`, 'Your lead creature follows beside you and leads battles!');
          this.refreshHUD();
          this.saveGame();
        });
        strip.appendChild(card);
      });
    }

    // ---------- Cheer Walking Buddy ----------
    cheerBuddy() {
      const lead = this.state.party[0];
      if (!lead) return;
      this.buddy.cheerTimer = 1.0;
      lead.friendship = Math.min(100, (lead.friendship || 20) + 3);
      this.audio.playCheer();
      this.spawnBurst(this.buddy.x, this.buddy.y + 1.4, this.buddy.z, [1.0, 0.48, 0.68], 16);
      this.addWorldPop(this.buddy.x, this.buddy.y + 2.0, this.buddy.z, `💖 ${lead.nickname}!`, '#ff4f8b');
    }

    // ---------- Overworld Interactions ----------
    triggerNearestInteraction() {
      if (!this.nearestInteract) return;
      const act = this.nearestInteract;
      this.audio.playClick();

      if (act.kind === 'heal') {
        this.healFullParty();
      } else if (act.kind === 'travel') {
        this.openMapModal();
      } else if (act.kind === 'shop') {
        this.openShopModal();
      } else if (act.kind === 'professor') {
        this.talkToProfessor(act.npc);
      } else if (act.kind === 'champion') {
        this.talkToChampion(act.npc);
      } else if (act.kind === 'tamer') {
        this.talkToTamer(act.npc);
      } else if (act.kind === 'wild') {
        this.startWildCatch(act.wild);
      }
    }

    healFullParty() {
      this.state.party.forEach((m) => { m.hp = m.maxHp; });
      this.audio.playHeal();
      this.spawnBurst(0, this.zone.getHeight(0, 0) + 2.5, 0, [1.0, 0.52, 0.72], 32);
      this.spawnBurst(this.buddy.x, this.buddy.y + 1.2, this.buddy.z, [0.4, 0.96, 0.66], 20);
      this.showToast('💖 Full Party Restored!', 'All your world buddies feel refreshed and energized!');
      this.refreshHUD();
      this.saveGame();
    }

    talkToProfessor(npc) {
      const emblems = ['blossom', 'sun', 'canopy', 'frost'].filter((e) => this.state.emblems[e]);
      const hasCrown = !!this.state.emblems.atlas;
      const caughtCnt = Object.values(this.state.dex).filter((d) => d.caught).length;

      if (emblems.length >= 4 && !hasCrown) {
        this.openDialog('👑 Grand Atlas Trial Ready!', 'Prof. Aria', npc.championData.intro, [
          {
            label: '⚔️ Accept Grand Atlas Trial!',
            cls: 'btn-primary',
            onClick: () => {
              this.closeModals();
              this.startTrainerBattle(npc.championData, npc, true);
            }
          },
          { label: 'Heal First', cls: 'btn-ghost', onClick: () => this.closeModals() }
        ]);
      } else if (hasCrown) {
        this.openDialog(
          '👑 Grand Atlas Champion!',
          'Prof. Aria',
          `You conquered the Grand Atlas Trial and discovered ${caughtCnt}/${SPECIES.length} World Creatures! Keep exploring to find rare Starlit variants and complete your Atlas — or rematch me anytime!`,
          [
            {
              label: '⚔️ Rematch Grand Trial',
              cls: 'btn-amber',
              onClick: () => {
                this.closeModals();
                this.startTrainerBattle(npc.championData, npc, true);
              }
            },
            { label: 'Keep Exploring!', cls: 'btn-primary', onClick: () => this.closeModals() }
          ]
        );
      } else {
        this.openDialog(
          `🧭 World Research (${emblems.length}/4 Emblems)`,
          'Prof. Aria',
          `Hello Explorer! You have ${emblems.length} of 4 Regional Emblems and ${caughtCnt}/${SPECIES.length} creatures logged. Use the World Compass Portal (or press [M]) to visit Sakura Valley, Sunspire Oasis, Emerald Canopy, and Frostfjord Peaks! Collect all 4 Emblems to unlock the Grand Atlas Trial!`,
          [
            { label: '🗺️ Open World Travel Map', cls: 'btn-primary', onClick: () => { this.closeModals(); this.openMapModal(); } },
            { label: 'Thanks, Prof.!', cls: 'btn-ghost', onClick: () => this.closeModals() }
          ]
        );
      }
    }

    talkToChampion(npc) {
      const c = npc.championData;
      const beaten = !!this.state.emblems[c.emblemId];
      const badge = `${c.emblemIcon} ${c.title}${beaten ? ' • Defeated' : ''}`;
      const text = beaten
        ? `Great to see you again, Emblem holder! Want a spirited rematch against my ${c.emblemName} squad?`
        : c.intro;

      this.openDialog(badge, c.name, text, [
        {
          label: beaten ? '⚔️ Rematch Champion!' : `⚔️ Challenge for ${c.emblemName}!`,
          cls: 'btn-coral',
          onClick: () => {
            this.closeModals();
            this.startTrainerBattle(c, npc, true);
          }
        },
        { label: 'Not Yet', cls: 'btn-ghost', onClick: () => this.closeModals() }
      ]);
    }

    talkToTamer(npc) {
      const t = npc.tamerData;
      const beaten = !!this.state.defeatedTamers[t.id];
      this.openDialog(
        `⚔️ ${t.title}${beaten ? ' • Beaten' : ''}`,
        t.name,
        beaten ? 'Your squad keeps getting stronger! Up for another friendly training match?' : t.intro,
        [
          {
            label: '⚔️ Battle!',
            cls: 'btn-primary',
            onClick: () => {
              this.closeModals();
              this.startTrainerBattle(t, npc, false);
            }
          },
          { label: 'Maybe Later', cls: 'btn-ghost', onClick: () => this.closeModals() }
        ]
      );
    }

    // ---------- Modals: Dialog, Map, Dex, Party, Shop ----------
    openDialog(badge, speaker, text, buttons) {
      this.mode = 'modal';
      this.activeModal = 'dialogModal';
      $('dialogBadge').textContent = badge;
      $('dialogSpeaker').textContent = speaker;
      $('dialogText').textContent = text;
      const act = $('dialogActions');
      act.innerHTML = '';
      buttons.forEach((b) => {
        const el = document.createElement('button');
        el.className = `btn ${b.cls || 'btn-primary'}`;
        el.textContent = b.label;
        el.addEventListener('click', () => { this.audio.playClick(); b.onClick(); });
        act.appendChild(el);
      });
      $('dialogModal').classList.remove('hidden');
    }

    closeModals() {
      ['mapModal', 'dexModal', 'partyModal', 'shopModal', 'dialogModal'].forEach((id) => $(id).classList.add('hidden'));
      this.activeModal = null;
      if (this.mode === 'modal') this.mode = this.battleCtx ? 'battle' : 'explore';
    }

    openMapModal() {
      this.mode = 'modal';
      this.activeModal = 'mapModal';
      const grid = $('regionGrid');
      grid.innerHTML = '';

      REGION_ORDER.forEach((rid) => {
        const r = REGIONS[rid];
        const champ = CHAMPIONS[rid];
        const earned = champ ? !!this.state.emblems[champ.emblemId] : false;
        const isCur = rid === this.currentRegionId;
        const tile = document.createElement('div');
        tile.className = `region-tile ${isCur ? 'current' : ''}`;
        tile.innerHTML = `
          <div class="rt-head">
            <span class="rt-title">${r.flag} ${r.name}</span>
            <span class="lv-badge">${r.recLevel}</span>
          </div>
          <div class="rt-desc">${r.desc}</div>
          <div class="rt-meta">
            <span>${champ ? `${champ.emblemIcon} ${champ.name}` : '💖 Healing Hub & Shop'}</span>
            <span>${champ ? (earned ? '✅ Emblem Earned' : '⚔️ Unclaimed') : '🏠 Home Base'}</span>
          </div>
          <button class="btn ${isCur ? 'btn-ghost' : 'btn-primary'} btn-sm" ${isCur ? 'disabled' : ''}>
            ${isCur ? '📍 Currently Here' : `🧭 Fast Travel to ${r.name}`}
          </button>
        `;
        if (!isCur) {
          tile.querySelector('button').addEventListener('click', () => {
            this.audio.playCheer();
            this.closeModals();
            this.loadRegion(rid);
          });
        }
        grid.appendChild(tile);
      });
      $('mapModal').classList.remove('hidden');
    }

    openDexModal(tab = 'creatures') {
      this.mode = 'modal';
      this.activeModal = 'dexModal';
      document.querySelectorAll('.atlas-tab').forEach((el) => {
        el.classList.toggle('active', el.dataset.tab === tab);
      });
      const grid = $('dexGrid');
      grid.innerHTML = '';
      grid.classList.toggle('single-col', tab === 'types');

      if (tab === 'creatures') {
        SPECIES.forEach((sp) => {
          const entry = this.state.dex[sp.id] || { seen: false, caught: false, shiny: false };
          const weakList = [];
          const resistList = [];
          Object.keys(TYPES).forEach((atkType) => {
            const mult = getEffectiveness(atkType, sp.types);
            if (mult >= 1.35) weakList.push(`${TYPES[atkType].icon}${mult > 2 ? ' 2.4x' : ''}`);
            else if (mult <= 0.78) resistList.push(`${TYPES[atkType].icon}${mult < 0.55 ? ' 0.46x' : ''}`);
          });
          const moveRows = sp.moves.map((mid) => {
            const mv = MOVES[mid];
            const ti = TYPES[mv.type];
            const tag = mv.power > 0 ? `PWR ${mv.power}` : (mv.kind === 'heal' ? '+45% HP' : mv.kind === 'buff' ? '+ATK/+HP' : '+DEF/+HP');
            return `<div class="dex-move-row" title="${mv.desc}"><span>${ti.icon} ${mv.name}</span><span style="color:#4b6796">${tag}</span></div>`;
          }).join('');
          const statTotal = sp.base.hp + sp.base.atk + sp.base.def + sp.base.spd;

          const card = document.createElement('div');
          card.className = `dex-card ${entry.caught ? 'caught' : entry.seen ? '' : 'unseen'}`;
          card.innerHTML = `
            <div class="dex-top">
              <span class="dex-num">#${sp.num} • ${sp.category}</span>
              <span>${entry.caught ? '🔴 Caught' : entry.seen ? '👁️ Seen' : '📘 Guide'}${entry.shiny ? ' ✨' : ''}</span>
            </div>
            <div class="dex-name">${sp.name} <small style="font-weight:700;color:#627599">— ${sp.title}</small></div>
            <div class="dex-origin">🌍 ${sp.origin} • ${REGIONS[sp.region].flag} ${REGIONS[sp.region].name}${sp.mythic ? ' (2+ Emblems)' : ''}</div>
            <div class="type-row">${this._renderTypeBadges(sp.types)}</div>
            <div class="dex-lore">${sp.lore}</div>
            <div class="dex-stats">
              <span>HP ${sp.base.hp}</span><span>ATK ${sp.base.atk}</span><span>DEF ${sp.base.def}</span><span>SPD ${sp.base.spd}</span>
              <span style="color:#1f6ef0">TOT ${statTotal}</span>
            </div>
            <div class="dex-matchups">
              <div><strong>Weak To:</strong> ${weakList.length ? weakList.join(' ') : 'None'}</div>
              <div><strong>Resists:</strong> ${resistList.length ? resistList.join(' ') : 'None'} • <strong>Catch:</strong> ${Math.round(sp.catchRate * 100)}%</div>
            </div>
            <div class="dex-moves">${moveRows}</div>
          `;
          grid.appendChild(card);
        });
      } else if (tab === 'moves') {
        Object.values(MOVES).forEach((mv) => {
          const ti = TYPES[mv.type];
          const learners = SPECIES.filter((s) => s.moves.includes(mv.id)).map((s) => s.name).join(', ');
          const card = document.createElement('div');
          card.className = 'dex-card';
          card.innerHTML = `
            <div class="dex-top">
              <span class="type-badge" style="background:${ti.color}">${ti.icon} ${ti.name}</span>
              <span class="lv-badge">${mv.power > 0 ? 'PWR ' + mv.power : 'SUPPORT'}</span>
            </div>
            <div class="dex-name">${mv.name}</div>
            <div class="dex-lore">${mv.desc}</div>
            <div class="dex-origin" style="margin-top:4px"><strong>Learned By:</strong> ${learners}</div>
          `;
          grid.appendChild(card);
        });
      } else if (tab === 'types') {
        const rows = Object.values(TYPES).map((t) => `
          <tr>
            <td><span class="type-badge" style="background:${t.color}">${t.icon} ${t.name}</span></td>
            <td>${t.strong.map((k) => `${TYPES[k].icon} ${TYPES[k].name}`).join(', ')}</td>
            <td>${t.weak.map((k) => `${TYPES[k].icon} ${TYPES[k].name}`).join(', ')}</td>
          </tr>
        `).join('');
        const wrap = document.createElement('div');
        wrap.innerHTML = `
          <table class="type-chart-table">
            <thead>
              <tr><th>Attack Type</th><th>Super Effective (1.55×)</th><th>Resisted By (0.68×)</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <div class="guide-tips-box">
            <strong>⚔️ Battle &amp; Catching Quick Formulas</strong><br/>
            • <strong>STAB Bonus:</strong> Using a move matching your buddy's own type deals <strong>1.18×</strong> extra damage.<br/>
            • <strong>Dual-Type Stacking:</strong> Double weaknesses deal <strong>2.40×</strong> damage (e.g. Fire vs Yetibell, Water vs Kitsunabi, Spirit vs Fennspark/Scarabeam/Kirinova).<br/>
            • <strong>Support Moves:</strong> <em>Buddy Cheer</em> gives +25% ATK &amp; +25% HP; <em>Sun Guard</em> gives +30% DEF &amp; +20% HP; <em>Yuzu Soak</em> heals 45% Max HP!<br/>
            • <strong>Ring-Throw Catching:</strong> Tight <strong>EXCELLENT!</strong> throws add +34% catch rate, <strong>Sweet Berries</strong> add +24% and slow the ring, weakening a creature in Battle adds up to +42%, and <strong>Ultra Orbs</strong> multiply your total odds by <strong>2.1×</strong>!
          </div>
        `;
        grid.appendChild(wrap);
      }

      $('dexModal').classList.remove('hidden');
    }

    openPartyModal() {
      this.mode = 'modal';
      this.activeModal = 'partyModal';
      const body = $('partyModalBody');
      const potions = this.state.bag.potion || 0;

      const renderCard = (mon, idx, inParty) => {
        const sp = SPECIES_MAP[mon.speciesId];
        const ratio = clamp(mon.hp / mon.maxHp, 0, 1);
        return `
          <div class="squad-item ${inParty && idx === 0 ? 'lead' : ''}">
            <div class="pc-top">
              <span>${inParty && idx === 0 ? '⭐ ' : ''}${mon.nickname}${mon.shiny ? '✨' : ''}</span>
              <span class="lv-badge">Lv.${mon.level}</span>
            </div>
            <div class="type-row">${this._renderTypeBadges(sp.types)}</div>
            <div class="hp-track thin-track"><div class="hp-fill ${this._hpClass(ratio)}" style="width:${ratio * 100}%"></div></div>
            <div style="font-size:11px;font-weight:800;color:#516487;margin-top:4px">${mon.hp}/${mon.maxHp} HP • ATK ${mon.atk} • SPD ${mon.spd}</div>
            <div class="squad-btns">
              ${inParty && idx > 0 ? `<button class="btn btn-amber btn-sm" data-act="lead" data-i="${idx}">⭐ Make Buddy</button>` : ''}
              ${inParty && mon.hp < mon.maxHp && potions > 0 ? `<button class="btn btn-mint btn-sm" data-act="heal" data-i="${idx}">🧪 Potion (${potions})</button>` : ''}
              ${inParty && this.state.party.length > 1 ? `<button class="btn btn-ghost btn-sm" data-act="store" data-i="${idx}">📦 To Box</button>` : ''}
              ${!inParty && this.state.party.length < 4 ? `<button class="btn btn-primary btn-sm" data-act="take" data-i="${idx}">➕ Add to Squad</button>` : ''}
            </div>
          </div>
        `;
      };

      body.innerHTML = `
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:8px;font-size:13px;font-weight:800;color:#334a75;">
          <span>🔴 Terra Orbs: ${this.state.bag.normal || 0}</span>
          <span>🔵 Great Orbs: ${this.state.bag.great || 0}</span>
          <span>🟡 Ultra Orbs: ${this.state.bag.ultra || 0}</span>
          <span>🍓 Sweet Berries: ${this.state.bag.berry || 0}</span>
          <span>🧪 Super Potions: ${potions}</span>
        </div>
        <div class="squad-section-title">Active Squad (${this.state.party.length}/4)</div>
        <div class="squad-grid">${this.state.party.map((m, i) => renderCard(m, i, true)).join('')}</div>
        <div class="squad-section-title">World Sanctuary Box (${this.state.storage.length})</div>
        <div class="squad-grid">
          ${this.state.storage.length ? this.state.storage.map((m, i) => renderCard(m, i, false)).join('') : '<div style="font-size:13px;color:#6b7e9f">Caught creatures beyond 4 rest happily here!</div>'}
        </div>
      `;

      body.querySelectorAll('button[data-act]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.act;
          const i = parseInt(btn.dataset.i, 10);
          this.audio.playClick();
          if (act === 'lead') {
            const m = this.state.party.splice(i, 1)[0];
            this.state.party.unshift(m);
            this.audio.playCheer();
          } else if (act === 'heal') {
            if ((this.state.bag.potion || 0) > 0) {
              this.state.bag.potion--;
              const m = this.state.party[i];
              m.hp = Math.min(m.maxHp, m.hp + 55);
              this.audio.playHeal();
            }
          } else if (act === 'store') {
            const m = this.state.party.splice(i, 1)[0];
            this.state.storage.push(m);
          } else if (act === 'take') {
            const m = this.state.storage.splice(i, 1)[0];
            this.state.party.push(m);
          }
          this.refreshHUD();
          this.saveGame();
          this.openPartyModal();
        });
      });

      $('partyModal').classList.remove('hidden');
    }

    openShopModal() {
      this.mode = 'modal';
      this.activeModal = 'shopModal';
      $('shopCoins').textContent = this.state.coins;
      const grid = $('shopGrid');
      grid.innerHTML = '';

      SHOP_ITEMS.forEach((item) => {
        const owned = this.state.bag[item.id] || 0;
        const row = document.createElement('div');
        row.className = 'shop-row';
        row.innerHTML = `
          <div class="shop-info">
            <strong>${item.name} <small style="color:#4b6fa8">(Owned: ${owned})</small></strong>
            <span>${item.desc}</span>
          </div>
          <button class="btn btn-primary btn-sm" ${this.state.coins < item.price ? 'disabled' : ''}>
            Buy 🪙 ${item.price}
          </button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          if (this.state.coins < item.price) return;
          this.state.coins -= item.price;
          this.state.bag[item.id] = (this.state.bag[item.id] || 0) + 1;
          this.audio.playCheer();
          this.refreshHUD();
          this.saveGame();
          this.openShopModal();
        });
        grid.appendChild(row);
      });
      $('shopModal').classList.remove('hidden');
    }

    // =========================================================================
    //  WILD ENCOUNTER: LET'S GO RING-THROW CATCHING MODE
    // =========================================================================
    startWildCatch(wildObj) {
      this.mode = 'catch';
      this.audio.playEncounter();
      this.audio.setMusicMode('catch');
      this._markDex(wildObj.mon.speciesId, false, wildObj.mon.shiny);

      const dirAngle = Math.atan2(this.player.x - wildObj.x, this.player.z - wildObj.z);
      wildObj.yaw = dirAngle;

      this.catchCtx = {
        wildObj,
        mon: wildObj.mon,
        phase: 'aim', // aim | throw | wobble | caught | escaped
        ringPhase: 0,
        ringScale: 1.0,
        berryActive: false,
        selectedOrb: (this.state.bag.normal > 0) ? 'normal' : (this.state.bag.great > 0 ? 'great' : 'ultra'),
        orbPos: [0, 0, 0],
        orbStart: [0, 0, 0],
        orbTarget: [wildObj.x, wildObj.y + 0.85, wildObj.z],
        orbTimer: 0,
        orbScale: 1,
        monScale: 1,
        wobbleCount: 0,
        wobbleTarget: 0,
        wobbleTimer: 0,
        willCatch: false,
        gradeBonus: 0,
        gradeText: ''
      };

      $('hud').classList.add('hidden');
      $('battleOverlay').classList.add('hidden');
      $('catchOverlay').classList.remove('hidden');
      $('ringGrade').classList.add('hidden');
      $('targetRingWrap').classList.remove('hidden');
      this._refreshCatchUI();
    }

    _refreshCatchUI() {
      const ctx = this.catchCtx;
      if (!ctx) return;
      const mon = ctx.mon;
      const sp = SPECIES_MAP[mon.speciesId];
      $('catchName').textContent = mon.nickname;
      $('catchShiny').classList.toggle('hidden', !mon.shiny);
      $('catchLv').textContent = `Lv. ${mon.level}`;
      $('catchTypes').innerHTML = this._renderTypeBadges(sp.types);
      const ratio = clamp(mon.hp / mon.maxHp, 0, 1);
      $('catchHpFill').style.width = `${ratio * 100}%`;
      $('catchHpFill').className = `hp-fill ${this._hpClass(ratio)}`;

      $('cntNormalOrb').textContent = this.state.bag.normal || 0;
      $('cntGreatOrb').textContent = this.state.bag.great || 0;
      $('cntUltraOrb').textContent = this.state.bag.ultra || 0;
      $('cntBerryCatch').textContent = this.state.bag.berry || 0;

      document.querySelectorAll('.orb-chip').forEach((el) => {
        el.classList.toggle('active', el.dataset.orb === ctx.selectedOrb);
      });

      const canAct = ctx.phase === 'aim';
      const orbQty = this.state.bag[ctx.selectedOrb] || 0;
      $('btnThrowOrb').disabled = !canAct || orbQty <= 0;
      $('btnTossBerry').disabled = !canAct || ctx.berryActive || (this.state.bag.berry || 0) <= 0;
      $('btnCatchToBattle').disabled = !canAct || !this._firstAlivePartyMon();
      $('btnCatchFlee').disabled = !canAct;
    }

    tossCatchBerry() {
      const ctx = this.catchCtx;
      if (!ctx || ctx.phase !== 'aim' || ctx.berryActive || (this.state.bag.berry || 0) <= 0) return;
      this.state.bag.berry--;
      ctx.berryActive = true;
      this.audio.playCheer();
      const w = ctx.wildObj;
      this.spawnBurst(w.x, w.y + 1.2, w.z, [1.0, 0.45, 0.65], 22);
      $('catchStatus').textContent = `🍓 ${ctx.mon.nickname} loved the Sweet Berry! The ring slowed & turned easier!`;
      this._refreshCatchUI();
      this.saveGame();
    }

    throwCatchOrb() {
      const ctx = this.catchCtx;
      if (!ctx || ctx.phase !== 'aim') return;
      if ((this.state.bag[ctx.selectedOrb] || 0) <= 0) {
        $('catchStatus').textContent = 'No orbs of that type left! Pick another orb or buy more in Compass Harbor!';
        return;
      }

      this.state.bag[ctx.selectedOrb]--;
      this.audio.playThrow();

      // Evaluate Let's Go ring timing!
      const s = ctx.ringScale;
      if (s <= 0.36) { ctx.gradeText = '✨ EXCELLENT!'; ctx.gradeBonus = 0.34; }
      else if (s <= 0.62) { ctx.gradeText = '⭐ GREAT!'; ctx.gradeBonus = 0.2; }
      else if (s <= 0.86) { ctx.gradeText = '👍 NICE!'; ctx.gradeBonus = 0.1; }
      else { ctx.gradeText = 'THROW!'; ctx.gradeBonus = 0.0; }

      $('ringGrade').textContent = ctx.gradeText;
      $('ringGrade').classList.remove('hidden');
      $('catchStatus').textContent = `${ctx.gradeText} Terra Orb flying!`;

      // Compute final capture probability
      const sp = SPECIES_MAP[ctx.mon.speciesId];
      const orbMult = ctx.selectedOrb === 'ultra' ? 2.1 : ctx.selectedOrb === 'great' ? 1.5 : 1.0;
      const hpBonus = (1 - ctx.mon.hp / ctx.mon.maxHp) * 0.42;
      const berryBonus = ctx.berryActive ? 0.24 : 0;
      const chance = clamp((sp.catchRate + hpBonus + berryBonus + ctx.gradeBonus) * orbMult, 0.12, 0.97);
      ctx.willCatch = Math.random() < chance;
      ctx.wobbleTarget = ctx.willCatch ? 3 : (1 + Math.floor(Math.random() * 2));
      ctx.wobbleCount = 0;

      // 3D Orb throw trajectory from camera-front toward creature
      const w = ctx.wildObj;
      const ang = w.yaw;
      ctx.orbStart = [w.x + Math.sin(ang) * 5.2, w.y + 1.5, w.z + Math.cos(ang) * 5.2];
      ctx.orbTarget = [w.x, w.y + 0.9, w.z];
      ctx.orbPos = ctx.orbStart.slice();
      ctx.orbTimer = 0;
      ctx.phase = 'throw';
      this._refreshCatchUI();
    }

    _updateCatch(dt) {
      const ctx = this.catchCtx;
      if (!ctx) return;
      const w = ctx.wildObj;

      // Update camera gently framing wild creature
      const ang = w.yaw;
      const desiredEye = [w.x + Math.sin(ang) * 6.4, w.y + 2.6, w.z + Math.cos(ang) * 6.4];
      const desiredTgt = [w.x, w.y + 1.05, w.z];
      for (let i = 0; i < 3; i++) {
        this.camEye[i] = lerp(this.camEye[i], desiredEye[i], Math.min(1, dt * 6));
        this.camTarget[i] = lerp(this.camTarget[i], desiredTgt[i], Math.min(1, dt * 6));
      }

      if (ctx.phase === 'aim') {
        const speed = ctx.berryActive ? 0.52 : 0.85;
        ctx.ringPhase = (ctx.ringPhase + dt * speed) % 1.0;
        ctx.ringScale = 1.0 - ctx.ringPhase * 0.84;

        // Project 3D creature center to screen for target ring placement
        const proj = Mat4.projectToScreen([w.x, w.y + 0.95, w.z], this.renderer.viewProj, this.canvas.clientWidth, this.canvas.clientHeight);
        if (proj && proj.visible) {
          const wrap = $('targetRingWrap');
          wrap.style.left = `${proj.x}px`;
          wrap.style.top = `${proj.y}px`;
        }

        // Ring color communicates live catch difficulty!
        const sp = SPECIES_MAP[ctx.mon.speciesId];
        const est = sp.catchRate + (1 - ctx.mon.hp / ctx.mon.maxHp) * 0.4 + (ctx.berryActive ? 0.24 : 0);
        const ringColor = est >= 0.65 ? '#3be374' : est >= 0.45 ? '#ffd43b' : '#ff6b4a';
        const inner = $('ringInner');
        inner.style.transform = `translate(-50%, -50%) scale(${ctx.ringScale.toFixed(3)})`;
        inner.style.borderColor = ringColor;
        inner.style.boxShadow = `0 0 18px ${ringColor}`;
      } else if (ctx.phase === 'throw') {
        ctx.orbTimer += dt * 1.95;
        const t = clamp(ctx.orbTimer, 0, 1);
        ctx.orbPos[0] = lerp(ctx.orbStart[0], ctx.orbTarget[0], t);
        ctx.orbPos[2] = lerp(ctx.orbStart[2], ctx.orbTarget[2], t);
        ctx.orbPos[1] = lerp(ctx.orbStart[1], ctx.orbTarget[1], t) + Math.sin(t * Math.PI) * 2.2;
        if (t >= 1) {
          ctx.phase = 'wobble';
          ctx.wobbleTimer = 0;
          ctx.monScale = 0.01;
          ctx.orbPos = [w.x, w.y + 0.3, w.z];
          this.spawnBurst(w.x, w.y + 0.9, w.z, [0.55, 0.95, 1.0], 28);
          this.audio.playWobble();
          $('targetRingWrap').classList.add('hidden');
          $('catchStatus').textContent = 'Wobbling... hold your breath!';
        }
      } else if (ctx.phase === 'wobble') {
        ctx.wobbleTimer += dt;
        if (ctx.wobbleTimer >= 0.72) {
          ctx.wobbleTimer = 0;
          ctx.wobbleCount++;
          if (ctx.wobbleCount < ctx.wobbleTarget) {
            this.audio.playWobble();
            $('catchStatus').textContent = `Wobble ${ctx.wobbleCount}...`;
          } else if (ctx.willCatch) {
            ctx.phase = 'caught';
            ctx.wobbleTimer = 0;
            this._onCreatureCaught();
          } else {
            ctx.phase = 'escaped';
            ctx.wobbleTimer = 0;
            ctx.monScale = 1.0;
            this.audio.playBreakFree();
            this.spawnBurst(w.x, w.y + 0.9, w.z, [1.0, 0.55, 0.35], 20);
            $('catchStatus').textContent = `Oh! ${ctx.mon.nickname} popped free! Try a Berry or weaken it in Battle!`;
          }
        }
      } else if (ctx.phase === 'escaped') {
        ctx.wobbleTimer += dt;
        if (ctx.wobbleTimer >= 1.15) {
          ctx.phase = 'aim';
          $('ringGrade').classList.add('hidden');
          $('targetRingWrap').classList.remove('hidden');
          this._refreshCatchUI();
        }
      } else if (ctx.phase === 'caught') {
        ctx.wobbleTimer += dt;
        if (ctx.wobbleTimer >= 2.0) {
          this.endCatchMode(true);
        }
      }
    }

    _onCreatureCaught() {
      const ctx = this.catchCtx;
      const mon = ctx.mon;
      const w = ctx.wildObj;

      this.audio.playCatchFanfare();
      this.spawnBurst(w.x, w.y + 1.0, w.z, [1.0, 0.88, 0.25], 45);
      this._markDex(mon.speciesId, true, mon.shiny);

      // Heal freshly caught buddy & add to Party or Sanctuary Box
      mon.hp = mon.maxHp;
      let dest = 'Active Squad';
      if (this.state.party.length < 4) this.state.party.push(mon);
      else { this.state.storage.push(mon); dest = 'Sanctuary Box'; }

      // Let's Go-style team catch XP + coins!
      const catchXp = Math.floor(24 + mon.level * 5 * (1 + ctx.gradeBonus));
      const bonusCoins = 30 + mon.level * 4;
      this.state.coins += bonusCoins;
      this.state.party.forEach((p) => {
        if (p.uid !== mon.uid) {
          const evs = levelUpCreature(p, catchXp);
          if (evs.length) this.audio.playLevelUp();
        }
      });

      $('catchStatus').textContent = `🎉 Gotcha! ${mon.nickname} joined your ${dest}! (+${catchXp} Team XP, +🪙${bonusCoins})`;
      // Remove caught wild creature from map
      this.wildSpawns = this.wildSpawns.filter((o) => o.id !== w.id);
      this.saveGame();
    }

    endCatchMode(wasCaught) {
      $('catchOverlay').classList.add('hidden');
      $('hud').classList.remove('hidden');
      this.catchCtx = null;
      this.mode = 'explore';
      this.player.invulnTimer = 2.6;
      this.audio.setMusicMode(this.currentRegionId === 'town' ? 'town' : 'explore');
      this.refreshHUD();
      if (wasCaught) this._respawnOneWild();
    }

    switchCatchToBattle() {
      if (!this.catchCtx) return;
      const wildObj = this.catchCtx.wildObj;
      $('catchOverlay').classList.add('hidden');
      this.catchCtx = null;
      this.startWildBattle(wildObj);
    }

    // =========================================================================
    //  3D TURN-BASED BATTLE ENGINE (Wild, Trail Tamers & Regional Champions!)
    // =========================================================================
    _firstAlivePartyMon() {
      return this.state.party.find((m) => m.hp > 0) || null;
    }

    startWildBattle(wildObj) {
      const lead = this._firstAlivePartyMon();
      if (!lead) {
        this.showToast('Squad Needs Rest!', 'Visit Compass Harbor’s Healing Fountain!');
        this.endCatchMode(false);
        return;
      }
      this._initBattle({
        isTrainer: false,
        wildObj,
        enemyTeam: [wildObj.mon],
        trainerData: null,
        trainerNpc: null
      });
    }

    startTrainerBattle(trainerData, npc, isChampion) {
      const lead = this._firstAlivePartyMon();
      if (!lead) {
        this.showToast('All Buddies Fainted!', 'Head to Compass Harbor’s Healing Fountain first!');
        return;
      }
      const team = trainerData.team.map((t) => {
        const m = createCreatureInstance(t.speciesId, t.level, !!t.shiny);
        this._markDex(t.speciesId, false, !!t.shiny);
        return m;
      });
      this._initBattle({
        isTrainer: true,
        isChampion,
        wildObj: null,
        enemyTeam: team,
        trainerData,
        trainerNpc: npc
      });
    }

    _initBattle(cfg) {
      this.mode = 'battle';
      this.audio.playEncounter();
      this.audio.setMusicMode('battle');

      // Anchor 3D Battle Arena right where the encounter happened!
      const ax = cfg.wildObj ? cfg.wildObj.x : (cfg.trainerNpc ? cfg.trainerNpc.x : this.player.x);
      const az = cfg.wildObj ? cfg.wildObj.z : (cfg.trainerNpc ? cfg.trainerNpc.z : this.player.z);
      const ang = Math.atan2(this.player.x - ax, this.player.z - az);
      const fx = Math.sin(ang), fz = Math.cos(ang);

      const enemyPos  = [ax, this.zone.getHeight(ax, az), az];
      const px = ax + fx * 6.0, pz = az + fz * 6.0;
      const playerPos = [px, this.zone.getHeight(px, pz), pz];

      const leadIdx = this.state.party.findIndex((m) => m.hp > 0);

      this.battleCtx = {
        ...cfg,
        playerIdx: leadIdx,
        enemyIdx: 0,
        busy: false,
        ended: false,
        arenaAngle: ang,
        playerPos,
        enemyPos,
        playerLunge: 0,
        enemyLunge: 0,
        playerFlash: 0,
        enemyFlash: 0,
        playerAtkMult: 1.0,
        playerDefMult: 1.0,
        enemyAtkMult: 1.0,
        enemyDefMult: 1.0
      };

      $('hud').classList.add('hidden');
      $('catchOverlay').classList.add('hidden');
      $('battleOverlay').classList.remove('hidden');

      const enemyMon = this._enemyMon();
      $('battleLog').textContent = cfg.isTrainer
        ? `${cfg.trainerData.name} sent out ${enemyMon.nickname}! Go, ${this._playerMon().nickname}!`
        : `Wild ${enemyMon.nickname} gets ready to battle! Go, ${this._playerMon().nickname}!`;

      this._refreshBattleUI();
    }

    _playerMon() { return this.state.party[this.battleCtx.playerIdx]; }
    _enemyMon()  { return this.battleCtx.enemyTeam[this.battleCtx.enemyIdx]; }

    _refreshBattleUI() {
      const b = this.battleCtx;
      if (!b) return;
      const pMon = this._playerMon();
      const eMon = this._enemyMon();
      const pSp = SPECIES_MAP[pMon.speciesId];
      const eSp = SPECIES_MAP[eMon.speciesId];

      // Trainer row
      if (b.isTrainer) {
        $('battleTrainerRow').classList.remove('hidden');
        $('battleTrainerName').textContent = `${b.trainerData.emblemIcon || '⚔️'} ${b.trainerData.name}`;
        $('battleEnemyBalls').textContent = b.enemyTeam.map((m) => (m.hp > 0 ? '🔴' : '⚪')).join('');
      } else {
        $('battleTrainerRow').classList.add('hidden');
      }

      // Enemy Card
      $('enemyName').textContent = eMon.nickname;
      $('enemyShiny').classList.toggle('hidden', !eMon.shiny);
      $('enemyLv').textContent = `Lv. ${eMon.level}`;
      $('enemyTypes').innerHTML = this._renderTypeBadges(eSp.types);
      const eRatio = clamp(eMon.hp / eMon.maxHp, 0, 1);
      $('enemyHpFill').style.width = `${eRatio * 100}%`;
      $('enemyHpFill').className = `hp-fill ${this._hpClass(eRatio)}`;
      $('enemyHpText').textContent = `${Math.ceil(eMon.hp)} / ${eMon.maxHp} HP`;

      // Player Card
      $('playerMonName').textContent = pMon.nickname;
      $('playerMonShiny').classList.toggle('hidden', !pMon.shiny);
      $('playerMonLv').textContent = `Lv. ${pMon.level}`;
      $('playerMonTypes').innerHTML = this._renderTypeBadges(pSp.types);
      const pRatio = clamp(pMon.hp / pMon.maxHp, 0, 1);
      $('playerHpFill').style.width = `${pRatio * 100}%`;
      $('playerHpFill').className = `hp-fill ${this._hpClass(pRatio)}`;
      $('playerHpText').textContent = `${Math.ceil(pMon.hp)} / ${pMon.maxHp} HP`;
      $('playerXpFill').style.width = `${clamp((pMon.xp / pMon.nextXp) * 100, 0, 100)}%`;

      const buffs = [];
      if (b.playerAtkMult > 1.01) buffs.push(`ATK +${Math.round((b.playerAtkMult - 1) * 100)}%`);
      if (b.playerDefMult > 1.01) buffs.push(`DEF +${Math.round((b.playerDefMult - 1) * 100)}%`);
      $('playerBuffText').textContent = buffs.join(' • ');

      // Move Buttons with live Type Effectiveness preview!
      const grid = $('moveGrid');
      grid.innerHTML = '';
      pMon.moves.forEach((mid) => {
        const mv = MOVES[mid];
        const tInfo = TYPES[mv.type];
        const eff = mv.power > 0 ? getEffectiveness(mv.type, eSp.types) : 1.0;
        let effBadge = '';
        if (mv.power === 0) effBadge = `<span class="eff-pill">SUPPORT</span>`;
        else if (eff >= 1.35) effBadge = `<span class="eff-pill super">SUPER ${eff}x!</span>`;
        else if (eff <= 0.78) effBadge = `<span class="eff-pill weak">RESIST ${eff}x</span>`;

        const btn = document.createElement('button');
        btn.className = 'move-btn';
        btn.style.background = `linear-gradient(135deg, ${tInfo.color}, ${tInfo.color}dd)`;
        btn.disabled = b.busy || b.ended;
        btn.title = mv.desc;
        btn.innerHTML = `
          <div class="move-top"><span>${tInfo.icon} ${mv.name}</span>${effBadge}</div>
          <div class="move-meta"><span>${tInfo.name}</span><span>${mv.power > 0 ? 'PWR ' + mv.power : 'HEAL / BUFF'}</span></div>
        `;
        btn.addEventListener('click', () => this.executePlayerMove(mid));
        grid.appendChild(btn);
      });

      // Side action buttons
      $('cntPotionBattle').textContent = this.state.bag.potion || 0;
      $('btnBattleCatch').classList.toggle('hidden', b.isTrainer);
      $('btnBattleCatch').disabled = b.busy || b.ended;
      $('btnBattleRun').classList.toggle('hidden', b.isTrainer);
      $('btnBattleRun').disabled = b.busy || b.ended;
      $('btnBattlePotion').disabled = b.busy || b.ended || (this.state.bag.potion || 0) <= 0 || pMon.hp >= pMon.maxHp;
      $('btnBattleSwitch').disabled = b.busy || b.ended || this.state.party.filter((m) => m.hp > 0).length <= 1;
    }

    _sleep(ms) {
      return new Promise((res) => setTimeout(res, ms));
    }

    async executePlayerMove(moveId) {
      const b = this.battleCtx;
      if (!b || b.busy || b.ended) return;
      b.busy = true;
      this._refreshBattleUI();

      const pMon = this._playerMon();
      const eMon = this._enemyMon();
      const enemyMoveId = this._pickEnemyMove(eMon, pMon);

      const playerFirst = pMon.spd >= eMon.spd;
      if (playerFirst) {
        await this._performAttack(true, moveId);
        if (await this._checkBattleStepAfterHit()) return;
        await this._sleep(420);
        await this._performAttack(false, enemyMoveId);
        if (await this._checkBattleStepAfterHit()) return;
      } else {
        await this._performAttack(false, enemyMoveId);
        if (await this._checkBattleStepAfterHit()) return;
        await this._sleep(420);
        await this._performAttack(true, moveId);
        if (await this._checkBattleStepAfterHit()) return;
      }

      if (this.battleCtx && !this.battleCtx.ended) {
        this.battleCtx.busy = false;
        this._refreshBattleUI();
      }
    }

    _pickEnemyMove(eMon, pMon) {
      const pTypes = SPECIES_MAP[pMon.speciesId].types;
      let best = eMon.moves[0];
      let bestScore = -1;
      for (const mid of eMon.moves) {
        const mv = MOVES[mid];
        let score = 0;
        if (mv.power > 0) {
          score = mv.power * getEffectiveness(mv.type, pTypes) * (0.85 + Math.random() * 0.3);
        } else if (mv.kind === 'heal' && eMon.hp < eMon.maxHp * 0.45) {
          score = 88;
        } else {
          score = 32 * Math.random();
        }
        if (score > bestScore) { bestScore = score; best = mid; }
      }
      return best;
    }

    async _performAttack(isPlayer, moveId) {
      const b = this.battleCtx;
      if (!b) return;
      const attacker = isPlayer ? this._playerMon() : this._enemyMon();
      const defender = isPlayer ? this._enemyMon() : this._playerMon();
      if (attacker.hp <= 0 || defender.hp <= 0) return;

      const mv = MOVES[moveId];
      const atkPos = isPlayer ? b.playerPos : b.enemyPos;
      const defPos = isPlayer ? b.enemyPos : b.playerPos;
      const tInfo = TYPES[mv.type];

      $('battleLog').textContent = `${attacker.nickname} used ${mv.name}!`;
      this.audio.playAttack(mv.vfx);

      if (isPlayer) b.playerLunge = 1.0; else b.enemyLunge = 1.0;

      if (mv.power === 0) {
        // Heal or Buff move
        this.spawnBurst(atkPos[0], atkPos[1] + 1.2, atkPos[2], [0.42, 0.96, 0.65], 24);
        if (mv.kind === 'heal') {
          const heal = Math.max(12, Math.floor(attacker.maxHp * 0.45));
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          this.addWorldPop(atkPos[0], atkPos[1] + 2.0, atkPos[2], `+${heal} HP!`, '#28c76f');
        } else if (mv.kind === 'buff') {
          const heal = Math.floor(attacker.maxHp * 0.25);
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          if (isPlayer) b.playerAtkMult = Math.min(1.75, b.playerAtkMult + 0.25);
          else b.enemyAtkMult = Math.min(1.75, b.enemyAtkMult + 0.25);
          this.addWorldPop(atkPos[0], atkPos[1] + 2.0, atkPos[2], `ATK UP! +${heal} HP`, '#ffaa22');
        } else if (mv.kind === 'guard') {
          const heal = Math.floor(attacker.maxHp * 0.2);
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          if (isPlayer) b.playerDefMult = Math.min(1.75, b.playerDefMult + 0.3);
          else b.enemyDefMult = Math.min(1.75, b.enemyDefMult + 0.3);
          this.addWorldPop(atkPos[0], atkPos[1] + 2.0, atkPos[2], `DEF UP!`, '#3b9eff');
        }
        this._refreshBattleUI();
        await this._sleep(520);
        return;
      }

      await this._sleep(220);

      // Compute damage with STAB + Elemental Type Effectiveness
      const atkSp = SPECIES_MAP[attacker.speciesId];
      const defSp = SPECIES_MAP[defender.speciesId];
      const stab = atkSp.types.includes(mv.type) ? 1.18 : 1.0;
      const eff = getEffectiveness(mv.type, defSp.types);
      const atkStat = attacker.atk * (isPlayer ? b.playerAtkMult : b.enemyAtkMult);
      const defStat = defender.def * (isPlayer ? b.enemyDefMult : b.playerDefMult);
      const raw = (((2 * attacker.level / 5 + 2) * mv.power * (atkStat / Math.max(8, defStat))) / 26 + 3);
      const dmg = Math.max(3, Math.round(raw * stab * eff * (0.92 + Math.random() * 0.16)));

      defender.hp = Math.max(0, defender.hp - dmg);
      if (isPlayer) b.enemyFlash = 0.45; else b.playerFlash = 0.45;
      this.audio.playHit(eff >= 1.35);
      this.spawnBurst(defPos[0], defPos[1] + 1.1, defPos[2], tInfo.rgb, eff >= 1.35 ? 36 : 22);

      let popLabel = `-${dmg}`;
      let popCol = '#ff4b4b';
      if (eff >= 1.35) { popLabel = `-${dmg} SUPER!`; popCol = '#ff9500'; $('battleLog').textContent = `It’s SUPER EFFECTIVE! (${dmg} dmg)`; }
      else if (eff <= 0.78) { popLabel = `-${dmg} Resist`; popCol = '#6c88b8'; $('battleLog').textContent = `It’s resisted... (${dmg} dmg)`; }
      this.addWorldPop(defPos[0], defPos[1] + 2.0, defPos[2], popLabel, popCol);

      this._refreshBattleUI();
      await this._sleep(540);
    }

    async _checkBattleStepAfterHit() {
      const b = this.battleCtx;
      if (!b) return true;
      const pMon = this._playerMon();
      const eMon = this._enemyMon();

      // 1. Enemy fainted?
      if (eMon.hp <= 0) {
        const xpGain = Math.floor((26 + eMon.level * 11) * (b.isTrainer ? 1.35 : 1.0));
        $('battleLog').textContent = `${eMon.nickname} fainted! ${pMon.nickname} gained ${xpGain} XP!`;
        const lvEvs = levelUpCreature(pMon, xpGain);
        // Share 40% XP with rest of active squad
        this.state.party.forEach((m) => {
          if (m.uid !== pMon.uid && m.hp > 0) levelUpCreature(m, Math.floor(xpGain * 0.4));
        });
        if (lvEvs.length) {
          this.audio.playLevelUp();
          this.spawnBurst(b.playerPos[0], b.playerPos[1] + 1.2, b.playerPos[2], [1, 0.9, 0.3], 34);
          this.addWorldPop(b.playerPos[0], b.playerPos[1] + 2.3, b.playerPos[2], `LEVEL ${pMon.level}!`, '#ffae00');
          $('battleLog').textContent = `🎉 ${pMon.nickname} grew to Level ${pMon.level}!`;
        }
        this._refreshBattleUI();
        await this._sleep(1050);

        // Next enemy creature?
        const nextEnemy = b.enemyTeam.findIndex((m) => m.hp > 0);
        if (nextEnemy !== -1) {
          b.enemyIdx = nextEnemy;
          b.enemyAtkMult = 1.0;
          b.enemyDefMult = 1.0;
          $('battleLog').textContent = `${b.trainerData.name} sends out ${this._enemyMon().nickname}!`;
          this.spawnBurst(b.enemyPos[0], b.enemyPos[1] + 1.0, b.enemyPos[2], [0.55, 0.85, 1.0], 22);
          this._refreshBattleUI();
          await this._sleep(700);
          b.busy = false;
          this._refreshBattleUI();
          return true;
        }

        // Full Battle Victory!
        await this._handleBattleVictory();
        return true;
      }

      // 2. Player buddy fainted?
      if (pMon.hp <= 0) {
        $('battleLog').textContent = `${pMon.nickname} fainted!`;
        this._refreshBattleUI();
        await this._sleep(850);

        const nextAlive = this.state.party.findIndex((m) => m.hp > 0);
        if (nextAlive !== -1) {
          b.playerIdx = nextAlive;
          b.playerAtkMult = 1.0;
          b.playerDefMult = 1.0;
          $('battleLog').textContent = `Go, ${this._playerMon().nickname}! You can do it!`;
          this.spawnBurst(b.playerPos[0], b.playerPos[1] + 1.0, b.playerPos[2], [0.45, 0.9, 1.0], 22);
          this._refreshBattleUI();
          await this._sleep(680);
          b.busy = false;
          this._refreshBattleUI();
          return true;
        }

        // All buddies fainted -> Safe return to Compass Harbor Healing Fountain
        b.ended = true;
        $('battleLog').textContent = 'Your buddies need a rest! Hurrying back to Compass Harbor Fountain...';
        await this._sleep(1400);
        this._exitBattle();
        this.loadRegion('town');
        this.healFullParty();
        return true;
      }

      return false;
    }

    async _handleBattleVictory() {
      const b = this.battleCtx;
      b.ended = true;
      this.audio.playVictory();
      this.spawnBurst(b.playerPos[0], b.playerPos[1] + 1.4, b.playerPos[2], [1, 0.85, 0.25], 40);

      if (b.isTrainer) {
        const td = b.trainerData;
        const coins = td.rewardCoins || 120;
        this.state.coins += coins;
        let toastTitle = `🏆 Defeated ${td.name}!`;
        let toastSub = `Earned 🪙 ${coins} Coins!`;

        if (b.isChampion && td.emblemId) {
          const isFirst = !this.state.emblems[td.emblemId];
          this.state.emblems[td.emblemId] = true;
          if (isFirst) {
            toastTitle = `${td.emblemIcon} Earned the ${td.emblemName}!`;
            const count = ['blossom', 'sun', 'canopy', 'frost'].filter((k) => this.state.emblems[k]).length;
            toastSub = td.emblemId === 'atlas'
              ? '👑 You are the Grand Atlas Tamer of TerraKin!'
              : (count >= 4 ? 'All 4 Emblems collected! Return to Prof. Aria in Compass Harbor!' : `${count}/4 World Emblems collected! (+🪙${coins})`);
          }
        } else {
          this.state.defeatedTamers[td.id] = true;
        }

        $('battleLog').textContent = `${td.name}: "${td.defeatLine}" (+🪙${coins})`;
        await this._sleep(1900);
        this._exitBattle();
        this.showToast(toastTitle, toastSub, 5.0);
        this.saveGame();
      } else {
        const coins = 22 + this._enemyMon().level * 3;
        this.state.coins += coins;
        $('battleLog').textContent = `Victory! Wild ${this._enemyMon().nickname} bounded away! (+🪙${coins})`;
        if (b.wildObj) {
          this.wildSpawns = this.wildSpawns.filter((o) => o.id !== b.wildObj.id);
        }
        await this._sleep(1350);
        this._exitBattle();
        this._respawnOneWild();
        this.saveGame();
      }
    }

    async useBattlePotion() {
      const b = this.battleCtx;
      if (!b || b.busy || b.ended || (this.state.bag.potion || 0) <= 0) return;
      const pMon = this._playerMon();
      if (pMon.hp >= pMon.maxHp) return;
      b.busy = true;
      this.state.bag.potion--;
      const heal = Math.min(55, pMon.maxHp - pMon.hp);
      pMon.hp += heal;
      this.audio.playHeal();
      this.spawnBurst(b.playerPos[0], b.playerPos[1] + 1.2, b.playerPos[2], [0.35, 0.96, 0.65], 24);
      this.addWorldPop(b.playerPos[0], b.playerPos[1] + 2.0, b.playerPos[2], `+${heal} HP!`, '#28c76f');
      $('battleLog').textContent = `Used Super Potion! ${pMon.nickname} recovered ${heal} HP!`;
      this._refreshBattleUI();
      await this._sleep(720);

      // Enemy takes its turn
      const enemyMoveId = this._pickEnemyMove(this._enemyMon(), pMon);
      await this._performAttack(false, enemyMoveId);
      if (await this._checkBattleStepAfterHit()) return;
      b.busy = false;
      this._refreshBattleUI();
    }

    openBattleSwitchPrompt() {
      const b = this.battleCtx;
      if (!b || b.busy || b.ended) return;
      const choices = this.state.party
        .map((m, idx) => ({ m, idx }))
        .filter((x) => x.idx !== b.playerIdx && x.m.hp > 0);
      if (!choices.length) return;

      const btns = choices.map(({ m, idx }) => ({
        label: `${m.nickname} (Lv.${m.level} • ${m.hp}/${m.maxHp} HP)`,
        cls: 'btn-primary',
        onClick: async () => {
          $('dialogModal').classList.add('hidden');
          this.activeModal = null;
          this.mode = 'battle';
          b.busy = true;
          b.playerIdx = idx;
          b.playerAtkMult = 1.0;
          b.playerDefMult = 1.0;
          this.audio.playCheer();
          this.spawnBurst(b.playerPos[0], b.playerPos[1] + 1.1, b.playerPos[2], [0.5, 0.9, 1.0], 22);
          $('battleLog').textContent = `Go, ${m.nickname}!`;
          this._refreshBattleUI();
          await this._sleep(650);
          const enemyMoveId = this._pickEnemyMove(this._enemyMon(), m);
          await this._performAttack(false, enemyMoveId);
          if (await this._checkBattleStepAfterHit()) return;
          b.busy = false;
          this._refreshBattleUI();
        }
      }));
      btns.push({
        label: 'Cancel',
        cls: 'btn-ghost',
        onClick: () => {
          $('dialogModal').classList.add('hidden');
          this.activeModal = null;
          this.mode = 'battle';
        }
      });
      this.openDialog('🔄 Switch Buddy', 'Choose Your Next Fighter', 'Pick a healthy buddy to jump into the 3D arena!', btns);
    }

    switchBattleToCatch() {
      const b = this.battleCtx;
      if (!b || b.busy || b.ended || b.isTrainer || !b.wildObj) return;
      const wildObj = b.wildObj;
      $('battleOverlay').classList.add('hidden');
      this.battleCtx = null;
      this.startWildCatch(wildObj);
      $('catchStatus').textContent = `Weakened ${wildObj.mon.nickname}! Your capture odds are boosted!`;
    }

    tryRunFromBattle() {
      const b = this.battleCtx;
      if (!b || b.busy || b.ended || b.isTrainer) return;
      this.audio.playClick();
      this._exitBattle();
      this.showToast('Got Away Safely!', 'Explore further or heal up anytime in Compass Harbor.');
    }

    _exitBattle() {
      $('battleOverlay').classList.add('hidden');
      $('hud').classList.remove('hidden');
      this.battleCtx = null;
      this.mode = 'explore';
      this.player.invulnTimer = 2.6;
      this.audio.setMusicMode(this.currentRegionId === 'town' ? 'town' : 'explore');
      this.refreshHUD();
    }

    _updateBattle(dt) {
      const b = this.battleCtx;
      if (!b) return;
      b.playerLunge = Math.max(0, b.playerLunge - dt * 3.2);
      b.enemyLunge  = Math.max(0, b.enemyLunge - dt * 3.2);
      b.playerFlash = Math.max(0, b.playerFlash - dt);
      b.enemyFlash  = Math.max(0, b.enemyFlash - dt);

      // Dramatic angled 3D Let's Go battle camera framing both fighters!
      const midX = (b.playerPos[0] + b.enemyPos[0]) * 0.5;
      const midY = (b.playerPos[1] + b.enemyPos[1]) * 0.5 + 1.1;
      const midZ = (b.playerPos[2] + b.enemyPos[2]) * 0.5;
      const camAng = b.arenaAngle + 0.58 + Math.sin(this.time * 0.45) * 0.08;
      const desiredEye = [midX + Math.sin(camAng) * 9.8, midY + 3.4, midZ + Math.cos(camAng) * 9.8];
      const desiredTgt = [midX, midY, midZ];
      for (let i = 0; i < 3; i++) {
        this.camEye[i] = lerp(this.camEye[i], desiredEye[i], Math.min(1, dt * 5));
        this.camTarget[i] = lerp(this.camTarget[i], desiredTgt[i], Math.min(1, dt * 5));
      }
    }

    // =========================================================================
    //  PARTICLES & WORLD POPUPS
    // =========================================================================
    spawnBurst(x, y, z, color, count = 20) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 1.2 + Math.random() * 3.6;
        this.particles.push({
          x, y, z,
          vx: Math.cos(a) * sp,
          vy: 1.5 + Math.random() * 3.6,
          vz: Math.sin(a) * sp,
          color,
          size: 0.24 + Math.random() * 0.26,
          alpha: 1,
          life: 0.55 + Math.random() * 0.45,
          maxLife: 1.0,
          gravity: 5.5
        });
      }
    }

    addWorldPop(x, y, z, text, color = '#ff5252') {
      const proj = Mat4.projectToScreen([x, y, z], this.renderer.viewProj, this.canvas.clientWidth, this.canvas.clientHeight);
      if (!proj) return;
      const el = document.createElement('div');
      el.className = 'float-pop';
      el.style.left = `${proj.x}px`;
      el.style.top = `${proj.y}px`;
      el.style.color = color;
      el.textContent = text;
      $('worldOverlay').appendChild(el);
      setTimeout(() => el.remove(), 1050);
    }

    _updateParticles(dt) {
      // Ambient biome particles (sakura petals, snow, fireflies, sunlit dust)
      const kind = this.zone.def.ambientParticle;
      if (this.particles.length < 180 && Math.random() < 0.45) {
        const px = this.player.x + (Math.random() - 0.5) * 34;
        const pz = this.player.z + (Math.random() - 0.5) * 34;
        const py = this.zone.getHeight(px, pz) + (kind === 'firefly' ? 1.4 : 7.5);
        const col = kind === 'sakura' ? [1.0, 0.78, 0.88]
          : kind === 'snow' ? [0.95, 0.99, 1.0]
          : kind === 'firefly' ? [0.75, 1.0, 0.45]
          : [1.0, 0.95, 0.72];
        this.particles.push({
          x: px, y: py, z: pz,
          vx: kind === 'firefly' ? (Math.random() - 0.5) * 0.9 : (0.5 + Math.random() * 0.8),
          vy: kind === 'firefly' ? (Math.random() - 0.5) * 0.5 : (-1.1 - Math.random() * 0.6),
          vz: (Math.random() - 0.5) * 0.8,
          color: col,
          size: kind === 'firefly' ? 0.22 : 0.18,
          alpha: 0.85,
          life: 3.5 + Math.random() * 2.5,
          maxLife: 6.0,
          gravity: 0
        });
      }

      // Golden sparkles around Shiny wild creatures
      for (const w of this.wildSpawns) {
        if (w.mon.shiny && Math.random() < 0.18) {
          this.particles.push({
            x: w.x + (Math.random() - 0.5) * 1.4,
            y: w.y + 0.5 + Math.random() * 1.1,
            z: w.z + (Math.random() - 0.5) * 1.4,
            vx: 0, vy: 1.0, vz: 0,
            color: [1.0, 0.92, 0.35],
            size: 0.22, alpha: 1, life: 0.7, maxLife: 0.7, gravity: 0
          });
        }
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) { this.particles.splice(i, 1); continue; }
        p.vy -= p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.alpha = clamp(p.life / Math.min(0.6, p.maxLife), 0, 1);
      }
    }

    // =========================================================================
    //  EXPLORATION UPDATE LOOP
    // =========================================================================
    _updateExplore(dt) {
      if (this.player.invulnTimer > 0) this.player.invulnTimer -= dt;
      if (this.buddy.cheerTimer > 0) this.buddy.cheerTimer -= dt;

      // Camera rotation via Q / E (only Q when not interacting; allow Q & C or mouse drag)
      if (this.keys['q']) this.camYaw += dt * 1.8;
      if (this.keys['r']) this.camYaw -= dt * 1.8;

      // Movement input relative to camera yaw
      let ix = 0, iz = 0;
      if (this.keys['w'] || this.keys['arrowup']) iz -= 1;
      if (this.keys['s'] || this.keys['arrowdown']) iz += 1;
      if (this.keys['a'] || this.keys['arrowleft']) ix -= 1;
      if (this.keys['d'] || this.keys['arrowright']) ix += 1;

      const ilen = Math.hypot(ix, iz);
      const moveSpeed = 9.2;
      if (ilen > 0.01) {
        ix /= ilen; iz /= ilen;
        const c = Math.cos(this.camYaw), s = Math.sin(this.camYaw);
        const wx = ix * c + iz * s;
        const wz = -ix * s + iz * c;

        const [nx, nz] = this.zone.resolveMovement(this.player.x + wx * moveSpeed * dt, this.player.z + wz * moveSpeed * dt);
        this.player.x = nx;
        this.player.z = nz;
        this.player.y = this.zone.getHeight(nx, nz);
        this.player.yaw = angleLerp(this.player.yaw, Math.atan2(wx, wz), Math.min(1, dt * 12));
        this.player.speed = moveSpeed;
        this.player.movePhase += dt * 10.5;
      } else {
        this.player.speed = 0;
      }

      // Walking Buddy follows smoothly right behind the Explorer!
      const bdx = this.player.x - Math.sin(this.player.yaw) * 2.1 - this.buddy.x;
      const bdz = this.player.z - Math.cos(this.player.yaw) * 2.1 - this.buddy.z;
      const bdist = Math.hypot(bdx, bdz);
      if (bdist > 0.35) {
        const pull = Math.min(1, dt * (bdist > 4 ? 7.5 : 4.8));
        this.buddy.x += bdx * pull;
        this.buddy.z += bdz * pull;
        this.buddy.yaw = angleLerp(this.buddy.yaw, Math.atan2(bdx, bdz), Math.min(1, dt * 10));
        this.buddy.hopPhase += dt * 11;
      } else {
        this.buddy.hopPhase += dt * 3.5;
      }
      this.buddy.y = this.zone.getHeight(this.buddy.x, this.buddy.z);

      // Update roaming wild creatures & proximity encounter check
      for (const w of this.wildSpawns) {
        w.hopPhase += dt * 4.8;
        w.waitTimer -= dt;
        const dx = w.targetX - w.x;
        const dz = w.targetZ - w.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.4) {
          const sp = 2.6;
          const [nx, nz] = this.zone.resolveMovement(w.x + (dx / d) * sp * dt, w.z + (dz / d) * sp * dt, 0.7);
          w.x = nx; w.z = nz;
          w.y = this.zone.getHeight(nx, nz);
          w.yaw = angleLerp(w.yaw, Math.atan2(dx, dz), Math.min(1, dt * 7));
        } else if (w.waitTimer <= 0) {
          const a = Math.random() * Math.PI * 2;
          const r = 2 + Math.random() * 6.5;
          w.targetX = w.homeX + Math.cos(a) * r;
          w.targetZ = w.homeZ + Math.sin(a) * r;
          w.waitTimer = 1.8 + Math.random() * 2.8;
        }

        // Touch a wild creature -> instant Let's Go 3D Encounter!
        if (this.player.invulnTimer <= 0) {
          const pd = Math.hypot(w.x - this.player.x, w.z - this.player.z);
          if (pd < 2.05) {
            this.startWildCatch(w);
            return;
          }
        }
      }

      // Check nearest interactable (Fountain, Portal, NPCs, or nearby wild creature)
      let best = null;
      let bestDist = Infinity;

      for (const inter of this.zone.interactables) {
        const d = Math.hypot(inter.x - this.player.x, inter.z - this.player.z);
        if (d < inter.radius && d < bestDist) {
          bestDist = d;
          best = inter;
        }
      }
      for (const npc of this.zone.npcs) {
        const d = Math.hypot(npc.x - this.player.x, npc.z - this.player.z);
        if (d < 4.2 && d < bestDist) {
          bestDist = d;
          const lbl = npc.role === 'shop' ? `🛍️ Shop with ${npc.name} [E]`
            : npc.role === 'professor' ? `🧭 Talk to ${npc.name} [E]`
            : npc.role === 'champion' ? `${npc.championData.emblemIcon} Challenge ${npc.name} [E]`
            : `⚔️ Battle ${npc.name} [E]`;
          best = { kind: npc.role, npc, label: lbl };
        }
      }
      for (const w of this.wildSpawns) {
        const d = Math.hypot(w.x - this.player.x, w.z - this.player.z);
        if (d < 4.2 && d < bestDist) {
          bestDist = d;
          best = { kind: 'wild', wild: w, label: `🔴 Encounter ${w.mon.nickname} (Lv.${w.mon.level}) [E]` };
        }
      }

      this.nearestInteract = best;
      const prompt = $('interactPrompt');
      if (best) {
        prompt.textContent = best.label;
        prompt.classList.remove('hidden');
      } else {
        prompt.classList.add('hidden');
      }

      // Bright elevated Let's Go 3/4 Follow Camera
      const camDist = 14.5;
      const camHeight = 10.8;
      const desiredEye = [
        this.player.x + Math.sin(this.camYaw) * camDist,
        this.player.y + camHeight,
        this.player.z + Math.cos(this.camYaw) * camDist
      ];
      const desiredTgt = [this.player.x, this.player.y + 1.5, this.player.z];
      for (let i = 0; i < 3; i++) {
        this.camEye[i] = lerp(this.camEye[i], desiredEye[i], Math.min(1, dt * 7.5));
        this.camTarget[i] = lerp(this.camTarget[i], desiredTgt[i], Math.min(1, dt * 9));
      }
    }

    // =========================================================================
    //  3D RENDERING & MINIMAP
    // =========================================================================
    _renderScene() {
      const r = this.renderer;
      const fov = this.mode === 'catch' ? 40 : this.mode === 'battle' ? 42 : 46;
      r.beginFrame(this.camEye, this.camTarget, this.time, fov);

      const ident = Mat4.identity();
      r.drawMesh(this.zone.terrainMesh, ident, { rim: 0.06 });

      // World Props
      for (const p of this.zone.props) {
        const rotY = p.spin ? (p.rotY + this.time * 0.55) : p.rotY;
        const m = Mat4.fromTRS(p.x, p.y, p.z, 0, rotY, 0, p.scale, p.scale, p.scale);
        r.drawMesh(p.mesh, m, { emissive: p.emissive, rim: 0.14 });
      }

      // NPCs (Champions, Tamers, Professor, Shopkeeper)
      for (const npc of this.zone.npcs) {
        const ny = this.zone.getHeight(npc.x, npc.z);
        const bob = Math.sin(this.time * 2.5 + npc.x) * 0.05;
        r.drawShadow(npc.x, ny + 0.02, npc.z, 0.72);
        const m = Mat4.fromTRS(npc.x, ny + bob, npc.z, 0, npc.rotY, 0, 1.08, 1.08, 1.08);
        r.drawMesh(npc.mesh, m, { rim: 0.25 });

        // Floating golden marker above unbeaten Champions or red marker above unbeaten Trail Tamers
        if (npc.role === 'champion') {
          const beaten = !!this.state.emblems[npc.championData.emblemId];
          if (!beaten) {
            const mk = Mat4.fromTRS(npc.x, ny + 2.45 + Math.sin(this.time * 4) * 0.18, npc.z, 0, this.time * 2.2, 0, 1.1, 1.1, 1.1);
            r.drawMesh(this.models.props.markerGold, mk, { emissive: 0.55 });
          }
        } else if (npc.role === 'tamer' && !this.state.defeatedTamers[npc.id]) {
          const mk = Mat4.fromTRS(npc.x, ny + 2.45 + Math.sin(this.time * 4.5) * 0.16, npc.z, 0, this.time * 2.0, 0, 0.9, 0.9, 0.9);
          r.drawMesh(this.models.props.markerRed, mk, { emissive: 0.45 });
        }
      }

      // Wild Overworld Creatures (hidden if replaced by active battle arena)
      for (const w of this.wildSpawns) {
        if (this.battleCtx && this.battleCtx.wildObj && this.battleCtx.wildObj.id === w.id) continue;
        let sc = 1.0;
        let extraY = Math.abs(Math.sin(w.hopPhase)) * 0.22;
        if (this.catchCtx && this.catchCtx.wildObj.id === w.id) {
          sc = this.catchCtx.monScale;
          extraY = Math.abs(Math.sin(this.time * 4.2)) * 0.18;
        }
        if (sc > 0.02) {
          r.drawShadow(w.x, w.y + 0.02, w.z, 0.72 * sc);
          const mesh = this.models.getCreature(w.mon.speciesId, w.mon.shiny);
          const m = Mat4.fromTRS(w.x, w.y + extraY, w.z, 0, w.yaw, 0, sc, sc, sc);
          r.drawMesh(mesh, m, { rim: w.mon.shiny ? 0.55 : 0.28, emissive: w.mon.shiny ? 0.12 : 0 });
        }
      }

      // Draw Player Explorer & Walking Buddy (during Explore / Title / Modal)
      if (this.mode !== 'catch' && this.mode !== 'battle') {
        const pBob = this.player.speed > 0.1 ? Math.abs(Math.sin(this.player.movePhase)) * 0.22 : Math.sin(this.time * 2.8) * 0.03;
        const pTilt = this.player.speed > 0.1 ? Math.sin(this.player.movePhase) * 0.09 : 0;
        r.drawShadow(this.player.x, this.player.y + 0.02, this.player.z, 0.72);
        const pm = Mat4.fromTRS(this.player.x, this.player.y + pBob, this.player.z, 0, this.player.yaw, pTilt, 1.05, 1.05, 1.05);
        r.drawMesh(this.models.playerMesh, pm, { rim: 0.26 });

        const lead = this.state.party[0];
        if (lead) {
          const cheerJump = this.buddy.cheerTimer > 0 ? Math.abs(Math.sin(this.buddy.cheerTimer * Math.PI * 2)) * 0.85 : 0;
          const bHop = Math.abs(Math.sin(this.buddy.hopPhase)) * 0.2 + cheerJump;
          r.drawShadow(this.buddy.x, this.buddy.y + 0.02, this.buddy.z, 0.65);
          const bMesh = this.models.getCreature(lead.speciesId, lead.shiny);
          const bm = Mat4.fromTRS(this.buddy.x, this.buddy.y + bHop, this.buddy.z, 0, this.buddy.yaw, 0, 0.95, 0.95, 0.95);
          r.drawMesh(bMesh, bm, { rim: 0.34 });
        }
      }

      // Draw 3D Capture Orb during Throw / Wobble
      if (this.catchCtx && (this.catchCtx.phase === 'throw' || this.catchCtx.phase === 'wobble' || this.catchCtx.phase === 'caught')) {
        const c = this.catchCtx;
        const orbMesh = c.selectedOrb === 'ultra' ? this.models.props.orbUltra
          : c.selectedOrb === 'great' ? this.models.props.orbGreat
          : this.models.props.orbNormal;
        const wobbleTilt = c.phase === 'wobble' ? Math.sin(c.wobbleTimer * 16) * 0.42 : 0;
        const spinY = c.phase === 'throw' ? this.time * 12 : c.wildObj.yaw;
        r.drawShadow(c.orbPos[0], c.wildObj.y + 0.02, c.orbPos[2], 0.45);
        const om = Mat4.fromTRS(c.orbPos[0], c.orbPos[1], c.orbPos[2], 0, spinY, wobbleTilt, 1.25, 1.25, 1.25);
        r.drawMesh(orbMesh, om, { emissive: c.phase === 'caught' ? 0.35 : 0.08, rim: 0.35 });
      }

      // Draw Active 3D Battle Fighters!
      if (this.battleCtx) {
        const b = this.battleCtx;
        const pMon = this._playerMon();
        const eMon = this._enemyMon();
        const fx = Math.sin(b.arenaAngle), fz = Math.cos(b.arenaAngle);

        // Player Buddy
        const plOff = Math.sin(b.playerLunge * Math.PI) * 1.9;
        const px = b.playerPos[0] - fx * plOff;
        const pz = b.playerPos[2] - fz * plOff;
        const py = b.playerPos[1] + Math.abs(Math.sin(this.time * 4.5)) * 0.16;
        r.drawShadow(px, b.playerPos[1] + 0.02, pz, 0.82);
        const pMesh = this.models.getCreature(pMon.speciesId, pMon.shiny);
        const pm = Mat4.fromTRS(px, py, pz, 0, b.arenaAngle + Math.PI, 0, 1.15, 1.15, 1.15);
        r.drawMesh(pMesh, pm, {
          tint: b.playerFlash > 0 ? [1.6, 0.55, 0.55] : [1, 1, 1],
          emissive: b.playerFlash > 0 ? 0.45 : 0,
          rim: 0.32
        });

        // Opponent Creature
        const elOff = Math.sin(b.enemyLunge * Math.PI) * 1.9;
        const ex = b.enemyPos[0] + fx * elOff;
        const ez = b.enemyPos[2] + fz * elOff;
        const ey = b.enemyPos[1] + Math.abs(Math.sin(this.time * 4.2 + 1.2)) * 0.16;
        r.drawShadow(ex, b.enemyPos[1] + 0.02, ez, 0.85);
        const eMesh = this.models.getCreature(eMon.speciesId, eMon.shiny);
        const em = Mat4.fromTRS(ex, ey, ez, 0, b.arenaAngle, 0, 1.2, 1.2, 1.2);
        r.drawMesh(eMesh, em, {
          tint: b.enemyFlash > 0 ? [1.6, 0.55, 0.55] : [1, 1, 1],
          emissive: b.enemyFlash > 0 ? 0.45 : 0,
          rim: eMon.shiny ? 0.55 : 0.32
        });
      }

      // Stylized Animated Water & Particles
      r.drawWater(this.zone.waterMesh, ident);
      r.drawParticles(this.particles);
    }

    _updateFloatingLabels() {
      const overlay = $('worldOverlay');
      // Keep only active transient float-pops; rebuild tags cleanly when exploring
      overlay.querySelectorAll('.float-tag').forEach((n) => n.remove());
      if (this.mode !== 'explore') return;

      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      const addTag = (wx, wy, wz, text, cls) => {
        const dist = Math.hypot(wx - this.player.x, wz - this.player.z);
        if (dist > 26) return;
        const proj = Mat4.projectToScreen([wx, wy, wz], this.renderer.viewProj, w, h);
        if (!proj || !proj.visible) return;
        const div = document.createElement('div');
        div.className = `float-tag ${cls}`;
        div.style.left = `${proj.x}px`;
        div.style.top = `${proj.y}px`;
        div.textContent = text;
        overlay.appendChild(div);
      };

      for (const npc of this.zone.npcs) {
        const ny = this.zone.getHeight(npc.x, npc.z);
        const cls = npc.role === 'champion' ? 'champ-tag' : '';
        const icon = npc.role === 'champion' ? npc.championData.emblemIcon
          : npc.role === 'shop' ? '🛍️'
          : npc.role === 'professor' ? '🧭' : '⚔️';
        addTag(npc.x, ny + 2.35, npc.z, `${icon} ${npc.name}`, cls);
      }

      for (const wild of this.wildSpawns) {
        const dist = Math.hypot(wild.x - this.player.x, wild.z - this.player.z);
        if (dist > 16) continue;
        addTag(
          wild.x, wild.y + 1.95, wild.z,
          `${wild.mon.shiny ? '✨ ' : ''}${wild.mon.nickname} Lv.${wild.mon.level}`,
          wild.mon.shiny ? 'wild-tag shiny-tag' : 'wild-tag'
        );
      }
    }

    _renderMinimap() {
      if (this.mode !== 'explore') return;
      const c = $('minimapCanvas');
      const ctx = c.getContext('2d');
      const W = c.width, H = c.height;
      const cx = W / 2, cy = H / 2;
      const scale = (W * 0.44) / this.zone.def.radius;

      ctx.clearRect(0, 0, W, H);
      // Water bg
      ctx.fillStyle = '#4ec0f2';
      ctx.fillRect(0, 0, W, H);
      // Island disc
      ctx.beginPath();
      ctx.arc(cx, cy, this.zone.def.radius * scale, 0, Math.PI * 2);
      ctx.fillStyle = this.zone.def.groundColors.base;
      ctx.fill();

      const dot = (x, z, r, col) => {
        ctx.beginPath();
        ctx.arc(cx + x * scale, cy + z * scale, r, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      };

      // Portals & Fountain
      for (const inter of this.zone.interactables) {
        dot(inter.x, inter.z, 4.5, inter.kind === 'heal' ? '#ff5f8f' : '#257bff');
      }
      // Wild creatures
      for (const w of this.wildSpawns) {
        dot(w.x, w.z, w.mon.shiny ? 4 : 2.8, w.mon.shiny ? '#ffe14d' : '#ff6ba8');
      }
      // NPCs / Champions
      for (const npc of this.zone.npcs) {
        dot(npc.x, npc.z, npc.role === 'champion' ? 5.2 : 3.8, npc.role === 'champion' ? '#ffb700' : '#8b4dff');
      }
      // Player arrow
      ctx.save();
      ctx.translate(cx + this.player.x * scale, cy + this.player.z * scale);
      ctx.rotate(-this.player.yaw + Math.PI);
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 4.5);
      ctx.lineTo(-4.5, 4.5);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#1b2b4a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // ---------- Main Frame Loop ----------
    _loop(ts) {
      const dt = Math.min(0.05, (ts - (this.lastTs || ts)) / 1000);
      this.lastTs = ts;
      this.time += dt;

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) $('toastBanner').classList.add('hidden');
      }

      if (this.mode === 'title') {
        const a = this.time * 0.22;
        this.camEye = [Math.sin(a) * 26, 13.5, Math.cos(a) * 26];
        this.camTarget = [0, 1.5, -2];
      } else if (this.mode === 'explore') {
        this._updateExplore(dt);
      } else if (this.mode === 'catch') {
        this._updateCatch(dt);
      } else if (this.mode === 'battle') {
        this._updateBattle(dt);
      }

      this._updateParticles(dt);
      this._renderScene();
      this._updateFloatingLabels();
      this._renderMinimap();

      requestAnimationFrame((t) => this._loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.terraKin = new TerraKinGame();
  });
})();
