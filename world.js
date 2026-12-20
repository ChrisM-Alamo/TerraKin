// world.js — Starter Town & 4 Fast-Travel World Regions with Terrain, Props, NPCs & Spawns

(function (global) {
  'use strict';

  const { clamp, lerp, smoothstep, fbm2D, hash2D, hexToRgb } = global.Math3D;
  const { createMeshBuilder } = global;
  const { CHAMPIONS, TRAIL_TAMERS } = global.CreatureDB;

  const REGIONS = {
    town: {
      id: 'town',
      name: 'Compass Harbor',
      subtitle: 'Starter Town • Safe Hub',
      flag: '🧭',
      recLevel: 'Hub',
      desc: 'A sunny coastal hometown with a Healing Fountain, Supply Stall, Prof. Aria’s Lab, and the World Compass Portal.',
      radius: 36,
      waterLevel: -0.95,
      waterColor: [0.18, 0.72, 0.94],
      spawnPos: [0, 12],
      ambientParticle: 'petal_light',
      theme: {
        skyTop: [0.22, 0.62, 0.98],
        skyHorizon: [0.78, 0.93, 1.0],
        skyGround: [0.45, 0.76, 0.54],
        sunDir: [0.46, 0.84, 0.36],
        sunColor: [1.0, 0.97, 0.88],
        skyAmbient: [0.74, 0.88, 1.0],
        groundAmbient: [0.44, 0.58, 0.46],
        fogColor: [0.8, 0.93, 1.0],
        fogStart: 48,
        fogEnd: 135,
        aurora: 0.0
      },
      groundColors: { base: '#5ed16e', alt: '#4ec062', path: '#ecd7b1', shore: '#f4dfad' },
      wildTable: []
    },
    sakura: {
      id: 'sakura',
      name: 'Sakura Valley',
      subtitle: 'East Asia • Blossom Shrine',
      flag: '🌸',
      recLevel: 'Lv. 5–10',
      desc: 'Rolling cherry-blossom hills, vermilion torii gates, and tranquil koi waters home to Kitsunabi, Panbambu & Tanukoi.',
      radius: 42,
      waterLevel: -0.75,
      waterColor: [0.22, 0.74, 0.88],
      spawnPos: [0, 22],
      ambientParticle: 'sakura',
      theme: {
        skyTop: [0.46, 0.72, 0.98],
        skyHorizon: [1.0, 0.86, 0.92],
        skyGround: [0.56, 0.76, 0.56],
        sunDir: [0.52, 0.78, 0.42],
        sunColor: [1.0, 0.94, 0.9],
        skyAmbient: [0.92, 0.86, 0.98],
        groundAmbient: [0.5, 0.6, 0.46],
        fogColor: [0.98, 0.88, 0.93],
        fogStart: 44,
        fogEnd: 126,
        aurora: 0.0
      },
      groundColors: { base: '#6bd475', alt: '#8be082', path: '#f2d8d0', shore: '#f5dfb8' },
      wildTable: [
        { speciesId: 'panbambu', weight: 38, minLv: 4, maxLv: 7 },
        { speciesId: 'tanukoi',  weight: 34, minLv: 5, maxLv: 8 },
        { speciesId: 'kitsunabi',weight: 28, minLv: 6, maxLv: 9 },
        { speciesId: 'kirinova', weight: 7,  minLv: 14, maxLv: 17, requiresEmblems: 2 }
      ]
    },
    sunspire: {
      id: 'sunspire',
      name: 'Sunspire Oasis',
      subtitle: 'Sahara • Golden Dunes',
      flag: '☀️',
      recLevel: 'Lv. 8–13',
      desc: 'Warm golden sand dunes surrounding a sparkling oasis pool and ancient obelisks. Home to Fennspark, Jackabolt, Scarabeam & Sphinxlet.',
      radius: 44,
      waterLevel: -0.65,
      waterColor: [0.16, 0.82, 0.86],
      spawnPos: [0, 23],
      ambientParticle: 'sun_mote',
      theme: {
        skyTop: [0.22, 0.58, 0.96],
        skyHorizon: [1.0, 0.9, 0.72],
        skyGround: [0.85, 0.68, 0.44],
        sunDir: [0.35, 0.9, 0.28],
        sunColor: [1.0, 0.94, 0.76],
        skyAmbient: [0.98, 0.9, 0.76],
        groundAmbient: [0.76, 0.6, 0.42],
        fogColor: [0.99, 0.91, 0.76],
        fogStart: 46,
        fogEnd: 132,
        aurora: 0.0
      },
      groundColors: { base: '#f2cb79', alt: '#e7b962', path: '#d89b56', shore: '#f8dfa0' },
      wildTable: [
        { speciesId: 'fennspark', weight: 32, minLv: 7, maxLv: 10 },
        { speciesId: 'jackabolt', weight: 28, minLv: 8, maxLv: 11 },
        { speciesId: 'scarabeam', weight: 24, minLv: 9, maxLv: 12 },
        { speciesId: 'sphinxlet', weight: 16, minLv: 10, maxLv: 13 }
      ]
    },
    emerald: {
      id: 'emerald',
      name: 'Emerald Canopy',
      subtitle: 'Amazon • Cenote Ruins',
      flag: '🌿',
      recLevel: 'Lv. 10–15',
      desc: 'Lush jungle terraces, ancient mossy stone pillars, and glowing turquoise pools where Axolume, Capybreeze & Quetzalor thrive.',
      radius: 44,
      waterLevel: -0.65,
      waterColor: [0.16, 0.84, 0.76],
      spawnPos: [0, 23],
      ambientParticle: 'firefly',
      theme: {
        skyTop: [0.18, 0.64, 0.84],
        skyHorizon: [0.72, 0.96, 0.88],
        skyGround: [0.28, 0.58, 0.36],
        sunDir: [0.42, 0.84, 0.35],
        sunColor: [1.0, 0.98, 0.84],
        skyAmbient: [0.68, 0.94, 0.86],
        groundAmbient: [0.34, 0.56, 0.36],
        fogColor: [0.74, 0.94, 0.86],
        fogStart: 42,
        fogEnd: 124,
        aurora: 0.0
      },
      groundColors: { base: '#34b864', alt: '#279e54', path: '#b9a67d', shore: '#73cc92' },
      wildTable: [
        { speciesId: 'axolume',    weight: 36, minLv: 9,  maxLv: 12 },
        { speciesId: 'capybreeze', weight: 36, minLv: 10, maxLv: 13 },
        { speciesId: 'quetzalor',  weight: 28, minLv: 11, maxLv: 14 }
      ]
    },
    frostfjord: {
      id: 'frostfjord',
      name: 'Frostfjord Peaks',
      subtitle: 'Nordic • Aurora Glaciers',
      flag: '❄️',
      recLevel: 'Lv. 12–17',
      desc: 'Crisp snowy ridges lit by dancing northern lights, crystal spires, and frosted pines. Home to Pingulet, Yetibell & Valkyraven.',
      radius: 44,
      waterLevel: -0.7,
      waterColor: [0.28, 0.74, 0.96],
      spawnPos: [0, 23],
      ambientParticle: 'snow',
      theme: {
        skyTop: [0.14, 0.28, 0.62],
        skyHorizon: [0.64, 0.86, 0.98],
        skyGround: [0.68, 0.82, 0.94],
        sunDir: [0.4, 0.72, 0.52],
        sunColor: [0.95, 0.97, 1.0],
        skyAmbient: [0.74, 0.88, 1.0],
        groundAmbient: [0.58, 0.72, 0.86],
        fogColor: [0.74, 0.89, 0.99],
        fogStart: 46,
        fogEnd: 132,
        aurora: 1.0
      },
      groundColors: { base: '#eef7ff', alt: '#d6ecff', path: '#a8cbe8', shore: '#cde7fa' },
      wildTable: [
        { speciesId: 'pingulet',   weight: 38, minLv: 11, maxLv: 14 },
        { speciesId: 'yetibell',   weight: 34, minLv: 12, maxLv: 15 },
        { speciesId: 'valkyraven', weight: 28, minLv: 13, maxLv: 16 }
      ]
    }
  };

  const REGION_ORDER = ['town', 'sakura', 'sunspire', 'emerald', 'frostfjord'];

  class WorldZone {
    constructor(regionId, renderer, models) {
      this.regionId = regionId;
      this.def = REGIONS[regionId];
      this.renderer = renderer;
      this.models = models;
      this.seed = REGION_ORDER.indexOf(regionId) * 197 + 42;

      this.props = [];
      this.colliders = [];
      this.interactables = [];
      this.npcs = [];

      this.terrainMesh = this._buildTerrain();
      this.waterMesh = this._buildWater();
      this._populateZone();
    }

    getHeight(x, z) {
      const r = Math.hypot(x, z);
      const R = this.def.radius;
      const edgeDrop = smoothstep(R - 5.5, R + 5.5, r) * 3.8;

      if (this.regionId === 'town') {
        // Mostly flat cozy town plaza with gentle rolling edges
        const plazaFlat = smoothstep(14, 24, r);
        const h = (fbm2D(x * 0.06, z * 0.06, 2, this.seed) - 0.5) * 1.6 * plazaFlat;
        return 0.4 + h - edgeDrop;
      }

      // Central oasis / cenote / koi pond depression in biomes
      const pondDist = Math.hypot(x - 10, z - 2);
      const pondDip = (1 - smoothstep(4.5, 10.5, pondDist)) * 1.85;

      // Champion northern terrace slightly elevated
      const terrace = (1 - smoothstep(6, 14, Math.hypot(x, z + 21))) * 1.45;
      // Arrival dock area gently flattened
      const arrivalFlat = 1 - smoothstep(4, 11, Math.hypot(x, z - 22));

      const rolling = (fbm2D(x * 0.055, z * 0.055, 3, this.seed) - 0.45) * 3.1 * (1 - arrivalFlat * 0.7);
      return 0.65 + rolling + terrace - pondDip - edgeDrop;
    }

    isPath(x, z) {
      if (this.regionId === 'town') {
        const dCenter = Math.hypot(x, z);
        if (dCenter < 8.5) return true;
        if (Math.abs(x) < 2.6 && z > -20 && z < 20) return true;
        if (Math.abs(z) < 2.6 && x > -18 && x < 18) return true;
        return false;
      }
      // Winding main adventure trail from South arrival (z=+22) to North Champion platform (z=-21)
      const curveX = Math.sin(z * 0.11) * 4.5 - 3.5;
      if (Math.abs(x - curveX) < 2.5 && z > -24 && z < 25) return true;
      if (Math.hypot(x, z + 21) < 6.8) return true;
      if (Math.hypot(x, z - 22) < 4.5) return true;
      return false;
    }

    _buildTerrain() {
      const mb = createMeshBuilder();
      const size = this.def.radius + 14;
      const segs = 76;
      const step = (size * 2) / segs;

      const cBase = hexToRgb(this.def.groundColors.base);
      const cAlt = hexToRgb(this.def.groundColors.alt);
      const cPath = hexToRgb(this.def.groundColors.path);
      const cShore = hexToRgb(this.def.groundColors.shore);

      const gridH = [];
      for (let gz = 0; gz <= segs; gz++) {
        gridH[gz] = [];
        for (let gx = 0; gx <= segs; gx++) {
          const wx = -size + gx * step;
          const wz = -size + gz * step;
          gridH[gz][gx] = this.getHeight(wx, wz);
        }
      }

      for (let gz = 0; gz <= segs; gz++) {
        for (let gx = 0; gx <= segs; gx++) {
          const wx = -size + gx * step;
          const wz = -size + gz * step;
          const wy = gridH[gz][gx];

          const hL = gridH[gz][Math.max(0, gx - 1)];
          const hR = gridH[gz][Math.min(segs, gx + 1)];
          const hD = gridH[Math.max(0, gz - 1)][gx];
          const hU = gridH[Math.min(segs, gz + 1)][gx];
          let nx = hL - hR, ny = 2 * step, nz = hD - hU;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl; ny /= nl; nz /= nl;

          const n = fbm2D(wx * 0.12, wz * 0.12, 2, this.seed + 99);
          let col = [
            lerp(cBase[0], cAlt[0], n),
            lerp(cBase[1], cAlt[1], n),
            lerp(cBase[2], cAlt[2], n)
          ];
          if (this.isPath(wx, wz) && wy > this.def.waterLevel + 0.35) {
            col = cPath;
          } else if (wy < this.def.waterLevel + 0.45) {
            col = cShore;
          }

          mb.pushVert(wx, wy, wz, nx, ny, nz, col);
        }
      }

      const stride = segs + 1;
      for (let gz = 0; gz < segs; gz++) {
        for (let gx = 0; gx < segs; gx++) {
          const a = gz * stride + gx;
          const b = a + stride;
          mb.addTri(a, b, a + 1);
          mb.addTri(a + 1, b, b + 1);
        }
      }

      return this.renderer.uploadMesh(mb.toData());
    }

    _buildWater() {
      const mb = createMeshBuilder();
      const s = 135;
      const segs = 40;
      const step = (s * 2) / segs;
      const wc = this.def.waterColor;
      const wy = this.def.waterLevel;
      for (let gz = 0; gz <= segs; gz++) {
        for (let gx = 0; gx <= segs; gx++) {
          mb.pushVert(-s + gx * step, wy, -s + gz * step, 0, 1, 0, wc);
        }
      }
      const stride = segs + 1;
      for (let gz = 0; gz < segs; gz++) {
        for (let gx = 0; gx < segs; gx++) {
          const a = gz * stride + gx;
          const b = a + stride;
          mb.addTri(a, b, a + 1);
          mb.addTri(a + 1, b, b + 1);
        }
      }
      return this.renderer.uploadMesh(mb.toData());
    }

    _addProp(meshKey, x, z, scale = 1, rotY = 0, colliderR = 0, extra = {}) {
      const y = this.getHeight(x, z);
      this.props.push({
        mesh: this.models.props[meshKey],
        meshKey,
        x, y, z, scale, rotY,
        spin: extra.spin || false,
        emissive: extra.emissive || 0
      });
      if (colliderR > 0) {
        this.colliders.push({ x, z, r: colliderR * scale });
      }
    }

    _populateZone() {
      if (this.regionId === 'town') {
        this._populateTown();
      } else {
        this._populateBiome();
      }
    }

    _populateTown() {
      // Healing Fountain in exact town square center
      this._addProp('fountain', 0, 0, 1.1, 0, 2.7);
      this.interactables.push({
        id: 'heal_fountain',
        kind: 'heal',
        x: 0, z: 0, radius: 5.2,
        label: '💖 Healing Fountain [E] — Restore Full Party'
      });

      // World Compass Fast-Travel Portal (North Plaza)
      this._addProp('portal', 0, -15.5, 1.15, 0, 2.3, { spin: true });
      this.interactables.push({
        id: 'world_portal',
        kind: 'travel',
        x: 0, z: -15.5, radius: 5.0,
        label: '🧭 World Compass Portal [E] — Fast Travel'
      });

      // Cozy Pastel Town Cottages
      this._addProp('houseCoral', -13.5, -6.5, 1.25, 0.42, 3.6); // Prof. Aria's Lab
      this._addProp('houseMint',   13.5, -6.5, 1.25, -0.42, 3.6); // Supply Stall Cottage
      this._addProp('houseSky',   -13.0,  10.5, 1.15, 0.9, 3.4);  // Player Home
      this._addProp('houseCoral',  13.0,  10.5, 1.15, -0.9, 3.4); // Tamer Club

      // NPC: Professor Aria (gives quest tips & Grand Atlas Trial when 4 Emblems earned!)
      const ariaDef = CHAMPIONS.grand;
      this.npcs.push({
        id: 'npc_aria',
        role: 'professor',
        name: 'Prof. Aria',
        title: 'World Creature Researcher',
        x: -9.5, z: -3.2, rotY: 1.0,
        mesh: this.models.getHuman('aria', { outfitColor: ariaDef.outfitColor, hatColor: ariaDef.hatColor, hairColor: '#6d3c2e' }),
        championData: ariaDef
      });
      this.colliders.push({ x: -9.5, z: -3.2, r: 0.9 });

      // NPC: Shopkeeper Pip (Supplies: Orbs, Berries, Potions)
      this.npcs.push({
        id: 'npc_shop',
        role: 'shop',
        name: 'Merchant Pip',
        title: 'Adventure Outfitter',
        x: 9.5, z: -3.2, rotY: -1.0,
        mesh: this.models.getHuman('shop', { outfitColor: '#3ec48f', hatColor: '#ffbe3d', hairColor: '#4e3524' })
      });
      this.colliders.push({ x: 9.5, z: -3.2, r: 0.9 });

      // Ring of lush oak & sakura trees + flower patches around Compass Harbor
      const treeRing = 26;
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + 0.14;
        const rad = treeRing + (hash2D(i, 1, this.seed) - 0.5) * 6;
        const tx = Math.cos(a) * rad;
        const tz = Math.sin(a) * rad;
        if (Math.abs(tx) < 5 && tz > 16) continue; // keep harbor view open
        const key = i % 3 === 0 ? 'treeSakura' : 'treeOak';
        this._addProp(key, tx, tz, 0.95 + hash2D(i, 2, this.seed) * 0.4, hash2D(i, 3, this.seed) * 6.28, 1.0);
      }

      for (let i = 0; i < 28; i++) {
        const a = hash2D(i, 10, this.seed) * Math.PI * 2;
        const rad = 10 + hash2D(i, 11, this.seed) * 17;
        const fx = Math.cos(a) * rad;
        const fz = Math.sin(a) * rad;
        if (!this.isPath(fx, fz) && Math.hypot(fx, fz) > 6) {
          this._addProp('flowers', fx, fz, 0.85 + hash2D(i, 12, this.seed) * 0.45, hash2D(i, 13, this.seed) * 6.28, 0);
        }
      }
    }

    _populateBiome() {
      const id = this.regionId;
      // Return Compass Portal near South landing
      this._addProp('portal', -5.5, 22.5, 0.95, 0, 2.0, { spin: true });
      this.interactables.push({
        id: 'return_portal',
        kind: 'travel',
        x: -5.5, z: 22.5, radius: 4.5,
        label: '🧭 World Compass Portal [E] — Fast Travel'
      });

      // Regional Champion at North Terrace (0, -21)
      const champ = CHAMPIONS[id];
      if (champ) {
        this.npcs.push({
          id: champ.id,
          role: 'champion',
          name: champ.name,
          title: champ.title,
          x: 0, z: -21, rotY: 0,
          mesh: this.models.getHuman(champ.id, { outfitColor: champ.outfitColor, hatColor: champ.hatColor }),
          championData: champ
        });
        this.colliders.push({ x: 0, z: -21, r: 1.0 });
      }

      // Trail Tamer along the mid-trail
      const tamers = TRAIL_TAMERS[id] || [];
      tamers.forEach((t, idx) => {
        const tx = -4.5 + idx * 6;
        const tz = 4 - idx * 10;
        this.npcs.push({
          id: t.id,
          role: 'tamer',
          name: t.name,
          title: t.title,
          x: tx, z: tz, rotY: 0.4,
          mesh: this.models.getHuman(t.id, { outfitColor: t.outfitColor, hatColor: t.hatColor }),
          tamerData: t
        });
        this.colliders.push({ x: tx, z: tz, r: 0.9 });
      });

      // Signature biome landmarks flanking Champion platform & trail
      if (id === 'sakura') {
        this._addProp('torii', -2.5, 10, 1.1, 0.12, 0);
        this._addProp('torii', 0, -14.5, 1.25, 0, 0);
      } else if (id === 'sunspire') {
        this._addProp('obelisk', -6.5, -19, 1.25, 0.2, 1.2);
        this._addProp('obelisk', 6.5, -19, 1.25, -0.2, 1.2);
        this._addProp('obelisk', 14, 10, 1.05, 0.6, 1.1);
      } else if (id === 'emerald') {
        this._addProp('ruinPillar', -6.2, -18.5, 1.15, 0.15, 1.3);
        this._addProp('ruinPillar', 6.2, -18.5, 1.15, -0.15, 1.3);
        this._addProp('ruinPillar', 14, -5, 1.1, 0.4, 1.2);
      } else if (id === 'frostfjord') {
        this._addProp('iceCrystal', -6.0, -19, 1.35, 0.4, 1.3, { emissive: 0.28 });
        this._addProp('iceCrystal', 6.0, -19, 1.35, -0.5, 1.3, { emissive: 0.28 });
        this._addProp('iceCrystal', 15, 11, 1.15, 1.2, 1.1, { emissive: 0.25 });
      }

      // Biome trees & scenery
      const treeKey = id === 'sakura' ? 'treeSakura'
        : id === 'sunspire' ? 'treePalm'
        : id === 'emerald' ? 'treeJungle'
        : 'treePine';

      for (let i = 0; i < 34; i++) {
        const a = hash2D(i, 21, this.seed) * Math.PI * 2;
        const rad = 12 + hash2D(i, 22, this.seed) * (this.def.radius - 16);
        const px = Math.cos(a) * rad;
        const pz = Math.sin(a) * rad;
        if (this.isPath(px, pz)) continue;
        if (Math.hypot(px, pz + 21) < 9.5) continue;
        if (Math.hypot(px, pz - 22) < 9.0) continue;
        if (this.getHeight(px, pz) < this.def.waterLevel + 0.55) continue;

        const sc = 0.85 + hash2D(i, 23, this.seed) * 0.55;
        const rot = hash2D(i, 24, this.seed) * Math.PI * 2;
        if (i % 5 === 0) {
          const rockKey = id === 'frostfjord' ? 'iceCrystal' : 'rock';
          this._addProp(rockKey, px, pz, sc * 0.85, rot, 0.9, { emissive: rockKey === 'iceCrystal' ? 0.22 : 0 });
        } else {
          this._addProp(treeKey, px, pz, sc, rot, 0.95);
        }
      }

      // Flowers / grass accents
      if (id !== 'frostfjord') {
        for (let i = 0; i < 24; i++) {
          const a = hash2D(i, 41, this.seed) * Math.PI * 2;
          const rad = 6 + hash2D(i, 42, this.seed) * (this.def.radius - 10);
          const fx = Math.cos(a) * rad;
          const fz = Math.sin(a) * rad;
          if (this.getHeight(fx, fz) > this.def.waterLevel + 0.55 && !this.isPath(fx, fz)) {
            this._addProp('flowers', fx, fz, 0.9 + hash2D(i, 43, this.seed) * 0.4, hash2D(i, 44, this.seed) * 6.28, 0);
          }
        }
      }
    }

    pickRandomWalkablePoint(minDistFromCenter = 6, maxR = null) {
      const limit = maxR || (this.def.radius - 7);
      for (let tries = 0; tries < 40; tries++) {
        const a = Math.random() * Math.PI * 2;
        const r = minDistFromCenter + Math.random() * Math.max(4, limit - minDistFromCenter);
        const x = Math.cos(a) * r;
        const z = Math.sin(a) * r;
        if (this.getHeight(x, z) < this.def.waterLevel + 0.5) continue;
        if (Math.hypot(x, z + 21) < 8.5) continue;
        if (Math.hypot(x, z - 22) < 7.5) continue;
        let blocked = false;
        for (const c of this.colliders) {
          if (Math.hypot(x - c.x, z - c.z) < c.r + 1.2) { blocked = true; break; }
        }
        if (!blocked) return [x, z];
      }
      return [6, 8];
    }

    resolveMovement(x, z, radius = 0.65) {
      // Keep inside circular island + above water
      const maxR = this.def.radius - 2.2;
      const dist = Math.hypot(x, z);
      if (dist > maxR) {
        x = (x / dist) * maxR;
        z = (z / dist) * maxR;
      }
      for (const c of this.colliders) {
        const dx = x - c.x;
        const dz = z - c.z;
        const d = Math.hypot(dx, dz) || 0.001;
        const minD = c.r + radius;
        if (d < minD) {
          x = c.x + (dx / d) * minD;
          z = c.z + (dz / d) * minD;
        }
      }
      // Keep out of deep biome pond water
      if (this.regionId !== 'town' && Math.hypot(x - 10, z - 2) < 9.5 && this.getHeight(x, z) < this.def.waterLevel + 0.12) {
        const dx = x - 10;
        const dz = z - 2;
        const d = Math.hypot(dx, dz) || 1;
        x = 10 + (dx / d) * 6.8;
        z = 2 + (dz / d) * 6.8;
      }
      return [x, z];
    }

    dispose() {
      this.renderer.deleteMesh(this.terrainMesh);
      this.renderer.deleteMesh(this.waterMesh);
    }
  }

  global.WorldData = {
    REGIONS,
    REGION_ORDER,
    WorldZone
  };
})(window);
