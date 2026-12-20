// creatures.js — World Creature Roster, Elemental Types, Movesets & Champions for TerraKin

(function (global) {
  'use strict';

  const TYPES = {
    fire:     { name: 'Fire',     icon: '🔥', color: '#ff6b4a', rgb: [1.0, 0.42, 0.29], strong: ['grass', 'ice'],        weak: ['water', 'fire'] },
    water:    { name: 'Water',    icon: '💧', color: '#38b6ff', rgb: [0.22, 0.71, 1.0], strong: ['fire', 'spirit'],      weak: ['grass', 'water'] },
    grass:    { name: 'Grass',    icon: '🌿', color: '#4ad66d', rgb: [0.29, 0.84, 0.43], strong: ['water', 'electric'],  weak: ['fire', 'grass'] },
    electric: { name: 'Electric', icon: '⚡', color: '#ffd13b', rgb: [1.0, 0.82, 0.23], strong: ['water', 'ice'],        weak: ['grass', 'electric'] },
    ice:      { name: 'Ice',      icon: '❄️', color: '#7be7ff', rgb: [0.48, 0.91, 1.0], strong: ['grass', 'spirit'],     weak: ['fire', 'ice'] },
    spirit:   { name: 'Spirit',   icon: '✨', color: '#c07bff', rgb: [0.75, 0.48, 1.0], strong: ['electric', 'fire', 'spirit'], weak: ['water', 'ice'] }
  };

  function getEffectiveness(moveType, defenderTypes) {
    const info = TYPES[moveType];
    if (!info) return 1.0;
    let mult = 1.0;
    for (const dt of defenderTypes) {
      if (info.strong.includes(dt)) mult *= 1.55;
      else if (info.weak.includes(dt)) mult *= 0.68;
    }
    return Math.round(mult * 100) / 100;
  }

  const MOVES = {
    // Fire
    ember_hop:    { id: 'ember_hop',    name: 'Ember Hop',     type: 'fire',     power: 44, acc: 98, vfx: 'fire',     desc: 'A playful leaping tackle wrapped in warm sparks.' },
    fox_flame:    { id: 'fox_flame',    name: 'Kitsune Flame', type: 'fire',     power: 64, acc: 95, vfx: 'fire',     desc: 'Launches twin dancing fireballs of folklore fire.' },
    solar_flare:  { id: 'solar_flare',  name: 'Solar Flare',   type: 'fire',     power: 82, acc: 90, vfx: 'fire',     desc: 'A dazzling burst of Sahara sunlight that scorches foes.' },
    // Water
    bubble_pop:   { id: 'bubble_pop',   name: 'Bubble Pop',    type: 'water',    power: 44, acc: 98, vfx: 'water',    desc: 'Fires shimmering river bubbles that burst on contact.' },
    cenote_wave:  { id: 'cenote_wave',  name: 'Cenote Wave',   type: 'water',    power: 66, acc: 95, vfx: 'water',    desc: 'Summons a glowing turquoise splash from hidden springs.' },
    koi_cascade:  { id: 'koi_cascade',  name: 'Koi Cascade',   type: 'water',    power: 80, acc: 92, vfx: 'water',    desc: 'A swirling waterfall surge that washes enemies back.' },
    // Grass
    bamboo_bonk:  { id: 'bamboo_bonk',  name: 'Bamboo Bonk',   type: 'grass',    power: 45, acc: 98, vfx: 'grass',    desc: 'A bouncy strike infused with lush forest energy.' },
    petal_gust:   { id: 'petal_gust',   name: 'Petal Gust',    type: 'grass',    power: 64, acc: 95, vfx: 'grass',    desc: 'Whips up a dazzling cyclone of blossoms and leaves.' },
    canopy_roar:  { id: 'canopy_roar',  name: 'Canopy Bloom',  type: 'grass',    power: 82, acc: 90, vfx: 'grass',    desc: 'Unleashes ancient emerald vines and sunlit spores.' },
    // Electric
    spark_dash:   { id: 'spark_dash',   name: 'Spark Dash',    type: 'electric', power: 46, acc: 98, vfx: 'electric', desc: 'Zips forward in a flash of crackling golden static.' },
    dune_bolt:    { id: 'dune_bolt',    name: 'Thunder Ear',   type: 'electric', power: 68, acc: 95, vfx: 'electric', desc: 'Channels desert lightning into a crisp arc bolt.' },
    storm_dive:   { id: 'storm_dive',   name: 'Storm Wing',    type: 'electric', power: 84, acc: 90, vfx: 'electric', desc: 'Calls down a Nordic thunderclap from the sky.' },
    // Ice
    frost_slide:  { id: 'frost_slide',  name: 'Frost Slide',   type: 'ice',      power: 45, acc: 98, vfx: 'ice',      desc: 'Glides in with a crisp flurry of powdered snow.' },
    glacier_chime:{ id: 'glacier_chime',name: 'Glacier Chime', type: 'ice',      power: 66, acc: 95, vfx: 'ice',      desc: 'Rings out crystalline shards of shimmering frost.' },
    aurora_beam:  { id: 'aurora_beam',  name: 'Aurora Shard',  type: 'ice',      power: 84, acc: 90, vfx: 'ice',      desc: 'A radiant polar blast painted with northern lights.' },
    // Spirit
    star_wink:    { id: 'star_wink',    name: 'Starlight Wink',type: 'spirit',   power: 46, acc: 98, vfx: 'spirit',   desc: 'Sends whimsical glowing stardust spiraling at the foe.' },
    mirage_pulse: { id: 'mirage_pulse', name: 'Mirage Pulse',  type: 'spirit',   power: 68, acc: 95, vfx: 'spirit',   desc: 'Unleashes a shimmering wave of ancient mythic energy.' },
    celestial_ray:{ id: 'celestial_ray',name: 'Celestial Ray', type: 'spirit',   power: 88, acc: 92, vfx: 'spirit',   desc: 'A breathtaking beam of constellations and pure wonder.' },
    // Utility / Buff / Heal moves
    cozy_cheer:   { id: 'cozy_cheer',   name: 'Buddy Cheer',   type: 'spirit',   power: 0,  acc: 100, vfx: 'heal',    kind: 'buff',   desc: 'Boosts Attack by 25% and restores 25% Max HP!' },
    yuzu_nap:     { id: 'yuzu_nap',     name: 'Yuzu Soak',     type: 'water',    power: 0,  acc: 100, vfx: 'heal',    kind: 'heal',   desc: 'Relaxes completely to recover 45% Max HP.' },
    sun_shield:   { id: 'sun_shield',   name: 'Sun Guard',     type: 'fire',     power: 0,  acc: 100, vfx: 'buff',    kind: 'guard',  desc: 'Raises Defense by 30% and restores 20% Max HP.' }
  };

  // 14 World Creatures — blend of stylized real-world wildlife, elemental twists, and world folklore
  const SPECIES = [
    {
      id: 'fennspark',
      num: '001',
      name: 'Fennspark',
      title: 'Static Fennec',
      origin: 'Sahara (North Africa)',
      category: 'Wildlife + Elemental',
      region: 'sunspire',
      starter: true,
      types: ['electric', 'fire'],
      catchRate: 0.56,
      base: { hp: 56, atk: 58, def: 44, spd: 66 },
      moves: ['spark_dash', 'ember_hop', 'dune_bolt', 'cozy_cheer'],
      palette: { main: '#f6c87a', accent: '#ff7b3b', ear: '#ffd94a', belly: '#fff4dc' },
      shinyPalette: { main: '#fff2b2', accent: '#4de4ff', ear: '#ff6ec7', belly: '#ffffff' },
      lore: 'Its oversized ears capture warm desert breezes and turn them into playful golden sparks.'
    },
    {
      id: 'axolume',
      num: '002',
      name: 'Axolume',
      title: 'Starlight Axolotl',
      origin: 'Xochimilco (Americas)',
      category: 'Wildlife + Elemental',
      region: 'emerald',
      starter: true,
      types: ['water', 'spirit'],
      catchRate: 0.56,
      base: { hp: 62, atk: 52, def: 52, spd: 54 },
      moves: ['bubble_pop', 'star_wink', 'cenote_wave', 'yuzu_nap'],
      palette: { main: '#ffb4d2', accent: '#ff5d9e', ear: '#53e3ff', belly: '#fff0f7' },
      shinyPalette: { main: '#8af0ff', accent: '#ffd34d', ear: '#ff85d4', belly: '#f2ffff' },
      lore: 'Glides through glowing cenotes with pastel coral gills that shimmer brighter when it makes friends.'
    },
    {
      id: 'panbambu',
      num: '003',
      name: 'Panbambu',
      title: 'Sprout Red Panda',
      origin: 'Himalaya / East Asia',
      category: 'Wildlife + Elemental',
      region: 'sakura',
      starter: true,
      types: ['grass'],
      catchRate: 0.56,
      base: { hp: 60, atk: 55, def: 54, spd: 55 },
      moves: ['bamboo_bonk', 'petal_gust', 'cozy_cheer', 'canopy_roar'],
      palette: { main: '#d85b36', accent: '#48c764', ear: '#3c251d', belly: '#fff3e2' },
      shinyPalette: { main: '#f2a541', accent: '#ff82c4', ear: '#4a2e5c', belly: '#fff8ec' },
      lore: 'A joyful red panda whose bamboo head-sprout spins like a pinwheel whenever adventure calls.'
    },
    {
      id: 'kitsunabi',
      num: '004',
      name: 'Kitsunabi',
      title: 'Lantern Kitsune',
      origin: 'Japan Folklore',
      category: 'World Folklore',
      region: 'sakura',
      types: ['fire', 'spirit'],
      catchRate: 0.42,
      base: { hp: 58, atk: 65, def: 48, spd: 68 },
      moves: ['ember_hop', 'fox_flame', 'mirage_pulse', 'cozy_cheer'],
      palette: { main: '#fff7ee', accent: '#ff4e3a', ear: '#ff9b42', belly: '#ffe4c8' },
      shinyPalette: { main: '#e6e8ff', accent: '#62d9ff', ear: '#b87cff', belly: '#ffffff' },
      lore: 'A mischievous shrine fox whose twin flame-tipped tails float like warm paper lanterns at dusk.'
    },
    {
      id: 'tanukoi',
      num: '005',
      name: 'Tanukoi',
      title: 'Lotus Tanuki',
      origin: 'Japan Folklore',
      category: 'World Folklore',
      region: 'sakura',
      types: ['water', 'grass'],
      catchRate: 0.50,
      base: { hp: 68, atk: 50, def: 62, spd: 46 },
      moves: ['bubble_pop', 'petal_gust', 'koi_cascade', 'yuzu_nap'],
      palette: { main: '#a87c56', accent: '#4ec969', ear: '#493529', belly: '#f4e3c8' },
      shinyPalette: { main: '#7a8ea8', accent: '#ffd452', ear: '#2b384d', belly: '#edf7ff' },
      lore: 'Wears a giant dewy lotus leaf as a parasol and drums its round belly to summon gentle rain.'
    },
    {
      id: 'scarabeam',
      num: '006',
      name: 'Scarabeam',
      title: 'Solar Scarab',
      origin: 'Egypt Mythology',
      category: 'World Mythology',
      region: 'sunspire',
      types: ['fire', 'electric'],
      catchRate: 0.45,
      base: { hp: 58, atk: 62, def: 64, spd: 52 },
      moves: ['ember_hop', 'dune_bolt', 'solar_flare', 'sun_shield'],
      palette: { main: '#f3be3c', accent: '#25b8d4', ear: '#ff7034', belly: '#5b3c1b' },
      shinyPalette: { main: '#d8e9ff', accent: '#ff5ea8', ear: '#ffe65b', belly: '#2d3b5c' },
      lore: 'Polishes a miniature floating sun-orb between its horns and hovers over warm sandstone ruins.'
    },
    {
      id: 'sphinxlet',
      num: '007',
      name: 'Sphinxlet',
      title: 'Riddle Cub',
      origin: 'Egypt Mythology',
      category: 'World Mythology',
      region: 'sunspire',
      types: ['spirit', 'electric'],
      catchRate: 0.36,
      base: { hp: 62, atk: 66, def: 58, spd: 62 },
      moves: ['star_wink', 'dune_bolt', 'mirage_pulse', 'sun_shield'],
      palette: { main: '#e7b971', accent: '#2c6fe6', ear: '#ffd64d', belly: '#fff0d2' },
      shinyPalette: { main: '#d8c5ff', accent: '#ff69a8', ear: '#5bf2e6', belly: '#ffffff' },
      lore: 'Loves posing cheerful riddles to travelers; its lapis-striped wings hum with desert starlight.'
    },
    {
      id: 'jackabolt',
      num: '008',
      name: 'Jackabolt',
      title: 'Antlered Jackalope',
      origin: 'North American Folklore',
      category: 'World Folklore',
      region: 'sunspire',
      types: ['electric', 'grass'],
      catchRate: 0.48,
      base: { hp: 54, atk: 60, def: 46, spd: 74 },
      moves: ['spark_dash', 'bamboo_bonk', 'dune_bolt', 'cozy_cheer'],
      palette: { main: '#c88e5d', accent: '#ffe14d', ear: '#fff1d6', belly: '#fff7eb' },
      shinyPalette: { main: '#9bb5ff', accent: '#ff7b52', ear: '#ffffff', belly: '#eef4ff' },
      lore: 'Sprints faster than tumbleweeds while tiny golden sparks dance across its branching antlers.'
    },
    {
      id: 'capybreeze',
      num: '009',
      name: 'Capybreeze',
      title: 'Yuzu Capybara',
      origin: 'Amazon (South America)',
      category: 'Wildlife + Elemental',
      region: 'emerald',
      types: ['grass', 'water'],
      catchRate: 0.54,
      base: { hp: 76, atk: 48, def: 64, spd: 42 },
      moves: ['bubble_pop', 'bamboo_bonk', 'cenote_wave', 'yuzu_nap'],
      palette: { main: '#b37b4c', accent: '#ffca2c', ear: '#50c966', belly: '#e2bd96' },
      shinyPalette: { main: '#d6a47c', accent: '#ff71a8', ear: '#54e8d2', belly: '#fff0dc' },
      lore: 'Unfazed by anything in the jungle, it balances a fragrant yuzu citrus on its head to calm nearby allies.'
    },
    {
      id: 'quetzalor',
      num: '010',
      name: 'Quetzalor',
      title: 'Plumed Serpent',
      origin: 'Mesoamerican Mythology',
      category: 'World Mythology',
      region: 'emerald',
      types: ['grass', 'fire'],
      catchRate: 0.34,
      base: { hp: 64, atk: 70, def: 54, spd: 68 },
      moves: ['petal_gust', 'fox_flame', 'canopy_roar', 'solar_flare'],
      palette: { main: '#1fc47a', accent: '#ff4f42', ear: '#ffd642', belly: '#fff0a8' },
      shinyPalette: { main: '#46b4ff', accent: '#ff7ad9', ear: '#fff16b', belly: '#e8fffb' },
      lore: 'A dazzling winged sky-serpent draped in emerald feathers that glides between sunlit jungle spires.'
    },
    {
      id: 'pingulet',
      num: '011',
      name: 'Pingulet',
      title: 'Aurora Penguin',
      origin: 'Antarctica / Polar',
      category: 'Wildlife + Elemental',
      region: 'frostfjord',
      types: ['ice', 'water'],
      catchRate: 0.52,
      base: { hp: 62, atk: 54, def: 58, spd: 56 },
      moves: ['frost_slide', 'bubble_pop', 'glacier_chime', 'koi_cascade'],
      palette: { main: '#2c4268', accent: '#ff9f2e', ear: '#7ceeff', belly: '#f7fbff' },
      shinyPalette: { main: '#5b3f82', accent: '#ff6eb4', ear: '#ffe96b', belly: '#ffffff' },
      lore: 'Belly-slides down glittering ice slopes at thrilling speeds while wearing a natural frost crest.'
    },
    {
      id: 'yetibell',
      num: '012',
      name: 'Yetibell',
      title: 'Chime Yeti',
      origin: 'Himalayan Folklore',
      category: 'World Folklore',
      region: 'frostfjord',
      types: ['ice', 'grass'],
      catchRate: 0.40,
      base: { hp: 78, atk: 66, def: 64, spd: 44 },
      moves: ['frost_slide', 'glacier_chime', 'canopy_roar', 'sun_shield'],
      palette: { main: '#eef7ff', accent: '#56c2ff', ear: '#ffd24c', belly: '#c6e5ff' },
      shinyPalette: { main: '#ffeef8', accent: '#a87dff', ear: '#63ffd8', belly: '#e4d6ff' },
      lore: 'A gentle mountain giant whose golden neck-bell chimes softly to guide lost explorers through snow.'
    },
    {
      id: 'valkyraven',
      num: '013',
      name: 'Valkyraven',
      title: 'Thunder Raven',
      origin: 'Nordic Mythology',
      category: 'World Mythology',
      region: 'frostfjord',
      types: ['electric', 'ice'],
      catchRate: 0.34,
      base: { hp: 62, atk: 70, def: 52, spd: 72 },
      moves: ['spark_dash', 'glacier_chime', 'storm_dive', 'aurora_beam'],
      palette: { main: '#2b3556', accent: '#ffd54a', ear: '#74e8ff', belly: '#7588b8' },
      shinyPalette: { main: '#ffffff', accent: '#ff6e9c', ear: '#59e5ff', belly: '#d7e3ff' },
      lore: 'Soars beneath the northern lights with storm-charged wings, scouting brave challengers from above.'
    },
    {
      id: 'kirinova',
      num: '014',
      name: 'Kirinova',
      title: 'Celestial Qilin',
      origin: 'East Asian Mythology',
      category: 'Mythic Folklore',
      region: 'sakura',
      mythic: true,
      types: ['spirit', 'electric'],
      catchRate: 0.25,
      base: { hp: 74, atk: 76, def: 64, spd: 76 },
      moves: ['mirage_pulse', 'storm_dive', 'celestial_ray', 'cozy_cheer'],
      palette: { main: '#fff8e8', accent: '#ffbf3f', ear: '#9c6bff', belly: '#e5f6ff' },
      shinyPalette: { main: '#2b2254', accent: '#62f5ff', ear: '#ff85d8', belly: '#b5a8ff' },
      lore: 'A legendary harmony spirit said to walk lightly upon flower petals and appear only to dedicated Tamers.'
    }
  ];

  const SPECIES_MAP = {};
  for (const sp of SPECIES) SPECIES_MAP[sp.id] = sp;

  function calcStats(speciesId, level) {
    const sp = SPECIES_MAP[speciesId];
    const lv = Math.max(1, level);
    const maxHp = Math.floor((sp.base.hp * 2 * lv) / 38) + lv + 18;
    const atk = Math.floor((sp.base.atk * 2 * lv) / 42) + 8;
    const def = Math.floor((sp.base.def * 2 * lv) / 42) + 7;
    const spd = Math.floor((sp.base.spd * 2 * lv) / 42) + 7;
    return { maxHp, atk, def, spd };
  }

  function xpForNextLevel(level) {
    return Math.floor(28 + level * level * 7.5);
  }

  function createCreatureInstance(speciesId, level = 5, shiny = false) {
    const sp = SPECIES_MAP[speciesId] || SPECIES[0];
    const stats = calcStats(sp.id, level);
    return {
      uid: sp.id + '_' + Math.random().toString(36).slice(2, 8),
      speciesId: sp.id,
      nickname: sp.name,
      level,
      xp: 0,
      nextXp: xpForNextLevel(level),
      shiny: !!shiny,
      maxHp: stats.maxHp,
      hp: stats.maxHp,
      atk: stats.atk,
      def: stats.def,
      spd: stats.spd,
      moves: sp.moves.slice(0, 4),
      friendship: 20
    };
  }

  function levelUpCreature(mon, gainedXp) {
    const events = [];
    mon.xp += gainedXp;
    while (mon.xp >= mon.nextXp && mon.level < 50) {
      mon.xp -= mon.nextXp;
      mon.level += 1;
      mon.nextXp = xpForNextLevel(mon.level);
      const oldMax = mon.maxHp;
      const stats = calcStats(mon.speciesId, mon.level);
      mon.maxHp = stats.maxHp;
      mon.atk = stats.atk;
      mon.def = stats.def;
      mon.spd = stats.spd;
      mon.hp = Math.min(mon.maxHp, mon.hp + (mon.maxHp - oldMax) + 4);
      events.push({ level: mon.level, maxHp: mon.maxHp, atk: mon.atk });
    }
    return events;
  }

  // Regional Champions + Grand Champion + Trail Tamers
  const CHAMPIONS = {
    sakura: {
      id: 'champ_sakura',
      name: 'Master Ren',
      title: 'Blossom Champion',
      emblemId: 'blossom',
      emblemName: 'Blossom Emblem',
      emblemIcon: '🌸',
      region: 'sakura',
      outfitColor: '#e8536d',
      hatColor: '#2d324d',
      intro: 'Welcome to Sakura Valley! Show me the bond between you and your world buddies!',
      defeatLine: 'Magnificent teamwork! Take the Blossom Emblem — the petals salute your spirit!',
      rewardCoins: 240,
      team: [
        { speciesId: 'panbambu', level: 7 },
        { speciesId: 'tanukoi', level: 8 },
        { speciesId: 'kitsunabi', level: 9 }
      ]
    },
    sunspire: {
      id: 'champ_sunspire',
      name: 'Warden Amara',
      title: 'Sunspire Champion',
      emblemId: 'sun',
      emblemName: 'Solar Emblem',
      emblemIcon: '☀️',
      region: 'sunspire',
      outfitColor: '#e99c2c',
      hatColor: '#1f6ed4',
      intro: 'The dunes test every traveler’s spark! Can your squad withstand the Sunspire heat?',
      defeatLine: 'Bright as the noon sun! You have earned the Solar Emblem!',
      rewardCoins: 300,
      team: [
        { speciesId: 'jackabolt', level: 10 },
        { speciesId: 'scarabeam', level: 11 },
        { speciesId: 'sphinxlet', level: 12 }
      ]
    },
    emerald: {
      id: 'champ_emerald',
      name: 'Ranger Mateo',
      title: 'Canopy Champion',
      emblemId: 'canopy',
      emblemName: 'Canopy Emblem',
      emblemIcon: '🌿',
      region: 'emerald',
      outfitColor: '#28a86b',
      hatColor: '#f3be3c',
      intro: 'Feel the rhythm of the Emerald Canopy! Let our creatures dance in battle!',
      defeatLine: 'Unstoppable flow! The Canopy Emblem belongs on your explorer sash!',
      rewardCoins: 360,
      team: [
        { speciesId: 'capybreeze', level: 12 },
        { speciesId: 'axolume', level: 13 },
        { speciesId: 'quetzalor', level: 14 }
      ]
    },
    frostfjord: {
      id: 'champ_frostfjord',
      name: 'Jarl Freya',
      title: 'Aurora Champion',
      emblemId: 'frost',
      emblemName: 'Aurora Emblem',
      emblemIcon: '❄️',
      region: 'frostfjord',
      outfitColor: '#3a7ce8',
      hatColor: '#e8f4ff',
      intro: 'Beneath the northern lights, only bold Tamers prevail. Show me your courage!',
      defeatLine: 'Warm hearts melt even the frostiest gale! Claim the Aurora Emblem!',
      rewardCoins: 420,
      team: [
        { speciesId: 'pingulet', level: 14 },
        { speciesId: 'yetibell', level: 15 },
        { speciesId: 'valkyraven', level: 16 }
      ]
    },
    grand: {
      id: 'champ_grand',
      name: 'Prof. Aria',
      title: 'Grand Atlas Champion',
      emblemId: 'atlas',
      emblemName: 'Atlas Crown',
      emblemIcon: '👑',
      region: 'town',
      outfitColor: '#8d53f5',
      hatColor: '#ffd447',
      intro: 'You gathered all four World Emblems! Now face my All-World Team for the Atlas Crown!',
      defeatLine: 'Incredible!! You are officially the Grand Atlas Tamer of TerraKin!',
      rewardCoins: 800,
      team: [
        { speciesId: 'kitsunabi', level: 17 },
        { speciesId: 'sphinxlet', level: 18 },
        { speciesId: 'quetzalor', level: 18 },
        { speciesId: 'kirinova', level: 20, shiny: true }
      ]
    }
  };

  const TRAIL_TAMERS = {
    sakura: [
      {
        id: 'tamer_sakura_1',
        name: 'Scout Hana',
        title: 'Petal Tamer',
        outfitColor: '#ff7fa6',
        hatColor: '#fff2cc',
        intro: 'Our eyes met under the cherry blossoms — let’s have a friendly clash!',
        defeatLine: 'Whoa, your buddy is super strong! Here are some coins for your journey!',
        rewardCoins: 110,
        team: [{ speciesId: 'panbambu', level: 5 }, { speciesId: 'tanukoi', level: 6 }]
      }
    ],
    sunspire: [
      {
        id: 'tamer_sun_1',
        name: 'Nomad Tariq',
        title: 'Dune Runner',
        outfitColor: '#f28544',
        hatColor: '#ffe082',
        intro: 'Want to test your speed against my desert runners?',
        defeatLine: 'Sharp moves! Warden Amara is going to love battling you!',
        rewardCoins: 145,
        team: [{ speciesId: 'fennspark', level: 8 }, { speciesId: 'jackabolt', level: 9 }]
      }
    ],
    emerald: [
      {
        id: 'tamer_emerald_1',
        name: 'Botanist Elena',
        title: 'Cenote Explorer',
        outfitColor: '#36c2a8',
        hatColor: '#ff7f50',
        intro: 'My rainforest buddies just finished their yuzu snack — battle time!',
        defeatLine: 'What a refreshing match! Good luck against Ranger Mateo!',
        rewardCoins: 175,
        team: [{ speciesId: 'axolume', level: 10 }, { speciesId: 'capybreeze', level: 11 }]
      }
    ],
    frostfjord: [
      {
        id: 'tamer_frost_1',
        name: 'Skier Soren',
        title: 'Glacier Scout',
        outfitColor: '#56a6f5',
        hatColor: '#ff5d6c',
        intro: 'Brrr! Nothing warms us up faster than a spirited buddy battle!',
        defeatLine: 'Heated up in no time! Jarl Freya waits near the rune peak!',
        rewardCoins: 210,
        team: [{ speciesId: 'pingulet', level: 12 }, { speciesId: 'yetibell', level: 13 }]
      }
    ]
  };

  global.CreatureDB = {
    TYPES,
    MOVES,
    SPECIES,
    SPECIES_MAP,
    CHAMPIONS,
    TRAIL_TAMERS,
    getEffectiveness,
    calcStats,
    xpForNextLevel,
    createCreatureInstance,
    levelUpCreature
  };
})(window);
