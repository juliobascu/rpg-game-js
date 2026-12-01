(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const canvas = $('game-canvas');
  const ctx = canvas.getContext('2d');
  const modal = $('modal-layer');
  const inventoryOverlay = $('inventory-overlay');
  const W = canvas.width, H = canvas.height, MAP_W = 8192, MAP_H = 6144, TILE = 32, CHUNK = 640;
  const SAVE_KEY = 'anomalia-reborn-save-v2';
  const keys = new Set(), virtualKeys = new Set(), padKeys = new Set(), previousPad = new Set();
  let padNavDirection = '', padNavTimer = 0;
  const atlas = new Image();
  atlas.src = 'assets/kenney/rpg/Spritesheet/roguelikeSheet_transparent.png';
  const soundFiles = {
    click: 'sounds/kenney_interface-sounds/Audio/click_001.ogg',
    select: 'sounds/kenney_interface-sounds/Audio/select_001.ogg',
    confirm: 'sounds/kenney_interface-sounds/Audio/confirmation_001.ogg',
    open: 'sounds/kenney_interface-sounds/Audio/open_001.ogg',
    close: 'sounds/kenney_interface-sounds/Audio/close_001.ogg',
    error: 'sounds/kenney_interface-sounds/Audio/error_001.ogg',
    pluck: 'sounds/kenney_interface-sounds/Audio/pluck_001.ogg',
    toggle: 'sounds/kenney_interface-sounds/Audio/toggle_001.ogg',
    attack: 'sounds/kenney_rpg-audio/Audio/drawKnife1.ogg',
    hit: 'sounds/kenney_rpg-audio/Audio/knifeSlice.ogg',
    hurt: 'sounds/kenney_rpg-audio/Audio/chop.ogg',
    chest: 'sounds/kenney_rpg-audio/Audio/doorOpen_1.ogg',
    gather: 'sounds/kenney_rpg-audio/Audio/cloth1.ogg',
    coins: 'sounds/kenney_rpg-audio/Audio/handleCoins.ogg',
    cook: 'sounds/kenney_rpg-audio/Audio/metalPot1.ogg',
    cast: 'sounds/kenney_rpg-audio/Audio/clothBelt.ogg',
    step: 'sounds/kenney_rpg-audio/Audio/footstep00.ogg',
    step2: 'sounds/kenney_rpg-audio/Audio/footstep01.ogg',
    page: 'sounds/kenney_rpg-audio/Audio/bookFlip1.ogg',
    creak: 'sounds/kenney_rpg-audio/Audio/creak1.ogg'
  };
  const ENV = 'assets/Cute_Fantasy_Free/Cute_Fantasy_Free/';
  function loadEnv(file) { const img = new Image(); img.src = ENV + file; return img; }
  const grassTile = loadEnv('Tiles/Grass_Middle.png');
  const waterTile = loadEnv('Tiles/Water_Middle.png');
  const pathTile = loadEnv('Tiles/Path_Middle.png');
  const oakTree = loadEnv('Outdoor decoration/Oak_Tree.png');
  const oakSmall = loadEnv('Outdoor decoration/Oak_Tree_Small.png');
  const chestArt = loadEnv('Outdoor decoration/Chest.png');
  const npcSheet = new Image();
  npcSheet.src = ENV + 'Player/Player.png';
  const animalNames = ['Chicken', 'Cow', 'Pig', 'Sheep'];
  const animalSheets = animalNames.map(name => { const img = new Image(); img.src = `${ENV}Animals/${name}/${name}.png`; return img; });
  const treeSprites = [];
  const FX = 'assets/Super Pixel Effects Gigapack (Free Version) v3.0.0/Super Pixel Effects Gigapack (Free Version)/spritesheet/';
  function loadFx(path) { const img = new Image(); img.src = FX + path + '/spritesheet.png'; return img; }
  const fxImg = {
    heal: loadFx('Fantasy Spells/spell_heal_001/spell_heal_001_small_red'),
    bolt: loadFx('Lightning/lightning_strike_001/lightning_strike_001_small_violet'),
    hit: loadFx('Impacts/directional_impact_001/directional_impact_001_small_blue'),
    boom: loadFx('Explosions/epic_explosion_001/epic_explosion_001_small_orange'),
    poison: loadFx('Fantasy Spells/spell_poison_001/spell_poison_001_small_green'),
    buff: loadFx('Fantasy Spells/spell_attack_up_001/spell_attack_up_001_small_red'),
    shield: loadFx('Fantasy Spells/spell_defense_up_001/spell_defense_up_001_small_blue'),
    haste: loadFx('Fantasy Spells/spell_haste_001/spell_haste_001_small_green')
  };
  const envAssets = { grass: [], water: [], path: [], snow: [], sand: [], forest: [], trees: [], rocks: [], bushes: [], plants: [], houses: [], props: [] };
  const sideSheets = {};
  const slimeSheets = {};
  const bakedTrees = { meadow: [], gloam: [], frost: [], ash: [] };
  const chunkCache = new Map();
  let worldRevision = 0;
  const audioPool = new Map();
  const playerSheet = new Image();
  const slimeSheet = new Image();
  const dustSheet = new Image();
  playerSheet.src = 'assets/mystic_woods_free_2.2/sprites/characters/player.png';
  slimeSheet.src = 'assets/mystic_woods_free_2.2/sprites/characters/slime.png';
  dustSheet.src = 'assets/mystic_woods_free_2.2/sprites/particles/dust_particles_01.png';
  let playerAnim = null, slimeAnim = null, dustAnim = null;
  const dustMotes = [];
  const slimeLook = {
    slime: '',
    shade: 'hue-rotate(250deg) saturate(1.35)',
    frost_wisp: 'hue-rotate(155deg) brightness(1.35)',
    ember_imp: 'hue-rotate(335deg) saturate(1.55)'
  };

  const zones = [
    { id:'meadow', name:'Praderas del Renacer', level:[1,5], color:'#68835b', ground:[[0,15],[1,15],[2,15],[3,15],[4,15]], enemies:['slime','mushroom','wild_boar'], accent:'#9bb77a' },
    { id:'gloam', name:'Bosque Susurrante', level:[6,12], color:'#2a4034', ground:[[0,15],[1,15],[2,15],[3,15],[4,15]], enemies:['shade','wolf','demon','blood_monster','moss_golem'], accent:'#6d9478' },
    { id:'frost', name:'Cumbres del Hielo', level:[13,20], color:'#8c9eaa', ground:[[5,15],[6,15],[7,15],[8,15],[9,15]], enemies:['ice_wolf','frost_wisp','ice_golem'], accent:'#d1e4eb' },
    { id:'ash', name:'Desierto de Ceniza', level:[21,30], color:'#a96c4d', ground:[[10,15],[11,15],[12,15],[13,15],[14,15]], enemies:['ember_imp','demon','ash_drake','obsidian_golem'], accent:'#e5a773' }
  ];
  const lakes = [
    { x:2350,y:2370,rx:315,ry:235,zone:'meadow' }, { x:6360,y:2320,rx:400,ry:290,zone:'gloam' },
    { x:2380,y:4780,rx:340,ry:260,zone:'frost' }, { x:6460,y:4780,rx:370,ry:255,zone:'ash' }
  ];
  const fishingSpots = lakes.map((l,i)=>({x:l.x+l.rx-24,y:l.y,zone:l.zone,id:`lake-${i}`}));
  const cookStations = [{x:845,y:1536},{x:4270,y:1536},{x:845,y:3200},{x:4270,y:3200}];
  const alchemyStations = [{x:740,y:1690},{x:4100,y:1680}];
  const smithStations = [{x:1020,y:1505},{x:4480,y:1505}];
  const questDefs = [
    {id:'herbs',title:'Una bolsa de hierbas',desc:'Recolecta 4 hierbas silvestres para Mara.',goal:4,kind:'gather:herb',reward:90,xp:70},
    {id:'hunt',title:'Limpia los caminos',desc:'Derrota 6 monstruos en cualquier región.',goal:6,kind:'kill',reward:160,xp:130},
    {id:'fish',title:'La pesca del amanecer',desc:'Pesca 3 criaturas de cualquier lago.',goal:3,kind:'fish',reward:120,xp:90},
    {id:'cook',title:'Una receta para el viaje',desc:'Cocina 2 platos en un fogón.',goal:2,kind:'cook',reward:140,xp:110},
    {id:'elixir',title:'Elixir de camino',desc:'Mezcla 1 elixir estable en el caldero.',goal:1,kind:'alchemy',reward:150,xp:120},
    {id:'edge',title:'Filo para la ruta',desc:'Templa 1 filo en el yunque.',goal:1,kind:'smith',reward:160,xp:120},
    {id:'into-gloam',title:'Cruza el susurro',desc:'Entra al Bosque Susurrante.',goal:1,kind:'visit:gloam',reward:120,xp:90},
    {id:'into-frost',title:'La primera escarcha',desc:'Entra a las Cumbres del Hielo.',goal:1,kind:'visit:frost',reward:180,xp:140},
    {id:'into-ash',title:'El borde de la ceniza',desc:'Entra al Desierto de Ceniza.',goal:1,kind:'visit:ash',reward:220,xp:170}
  ];
  const monsterInfo = {
    slime:{name:'Slime musgoso',color:'#6ec2a1',hp:43,damage:6,xp:24}, mushroom:{name:'Hongo errante',color:'#d89572',hp:54,damage:7,xp:29}, wild_boar:{name:'Jabalí de zarza',color:'#a77e64',hp:76,damage:11,xp:38},
    shade:{name:'Sombra del bosque',color:'#8b83b5',hp:80,damage:12,xp:54}, wolf:{name:'Lobo de ceniza',color:'#8d9a84',hp:93,damage:14,xp:61}, moss_golem:{name:'Gólem de musgo',color:'#79905e',hp:145,damage:19,xp:90},
    demon:{name:'Demonio del umbral',color:'#d15a4a',hp:124,damage:17,xp:78}, blood_monster:{name:'Bestia de sangre',color:'#9a2436',hp:176,damage:19,xp:96},
    ice_wolf:{name:'Lobo de escarcha',color:'#a5d4df',hp:158,damage:23,xp:110}, frost_wisp:{name:'Fuego fatuo',color:'#8cdbeb',hp:116,damage:18,xp:95}, ice_golem:{name:'Gólem glaciar',color:'#91aabd',hp:240,damage:30,xp:155},
    ember_imp:{name:'Diablillo de brasa',color:'#e78456',hp:260,damage:33,xp:185}, ash_drake:{name:'Draco de ceniza',color:'#c95747',hp:335,damage:42,xp:230}, obsidian_golem:{name:'Gólem de obsidiana',color:'#765c75',hp:490,damage:55,xp:320},
    guardian:{name:'Guardián del umbral',color:'#ca8ee3',hp:440,damage:30,xp:260}
  };

  const powers = [
    { id: 'admin', name: 'COMANDO DE ADMINISTRADOR', title: 'El mundo obedece', desc: 'Q ejecuta un borrado de sistema: elimina a todos los monstruos que ya descubriste y deja al guardián del portal al borde de la derrota.', rarity: 'ERROR DEL SISTEMA', color: '#ffe19c' },
    { id: 'loot', name: 'BOLSILLO INTERDIMENSIONAL', title: 'Todo cabe aquí', desc: 'Q abre de golpe los cofres que has descubierto y atrae su botín hasta ti. Los fragmentos de éter vienen incluidos.', rarity: 'FUERA DE CATÁLOGO', color: '#a6e5d6' },
    { id: 'time', name: 'DEUDA CON EL TIEMPO', title: 'Un minuto robado', desc: 'Q congela a todo enemigo, te restaura la vida y el maná completos y deja el mundo esperando durante 9 segundos.', rarity: 'PARADOJA', color: '#a9c1ff' },
    { id: 'hero', name: 'PROTAGONISMO ABSOLUTO', title: 'La cámara te ama', desc: 'Q invoca una lluvia de estrellas que golpea a todos los enemigos. Durante 8 segundos recibes la mitad del daño.', rarity: 'DESTINO ILEGAL', color: '#e9a8ff' },
    { id: 'void', name: 'PASO POR EL VACÍO', title: 'Aquí y en ninguna parte', desc: 'Q te teletransporta hacia donde miras, atraviesa el bosque y corta a los enemigos del camino con daño enorme.', rarity: 'FUERA DE ESCALA', color: '#d5b6ff' },
    { id: 'clone', name: 'LÍNEA TEMPORAL GEMELA', title: 'Nunca peleas a solas', desc: 'Q crea una copia espectral durante 14 segundos. Busca monstruos cercanos y los golpea mientras tú sigues moviéndote.', rarity: 'INCONGRUENCIA', color: '#b5e8ff' },
    { id: 'rewrite', name: 'REESCRITURA DE LA MUERTE', title: 'Ese final no cuenta', desc: 'Si caes, vuelves con vida completa y una explosión borra a los enemigos cercanos. Q también puede activarlo antes para curarte.', rarity: 'CLÁUSULA DIVINA', color: '#ffc0a9' },
    { id: 'chaos', name: 'RUEDA DEL CAOS', title: 'La suerte hace trampa', desc: 'Q desencadena tres efectos a la vez: lluvia estelar, botín atraído y curación total. La diosa jura que era aleatorio.', rarity: 'PROBABILIDAD: 0%', color: '#ffe68a' }
  ];
  const classes = {
    arcanist:{name:'ARQUIMAGO DEL ÉTER',title:'Arcanista',icon:'✧',color:'#c7a6ff',passive:'+25 maná máximo',description:'Domina proyectiles, control astral y magia de área.',skills:[
      {id:'arc-bolt',name:'Orbe de éter',icon:'✦',level:5,mana:12,cooldown:5,desc:'Dispara un orbe mágico que atraviesa enemigos.'},
      {id:'arc-prison',name:'Prisión astral',icon:'◈',level:7,mana:20,cooldown:11,desc:'Daña y congela a los enemigos cercanos.'},
      {id:'arc-rain',name:'Lluvia de estrellas',icon:'☄',level:10,mana:30,cooldown:19,desc:'Invoca estrellas sobre todos los enemigos próximos.'}
    ]},
    duelist:{name:'ESPADACHÍN DEL UMBRAL',title:'Espadachín',icon:'⚔',color:'#f2be83',passive:'+4 ataque · +14 velocidad',description:'Acorta distancias y encadena tajos de gran alcance.',skills:[
      {id:'duel-dash',name:'Corte relámpago',icon:'➶',level:5,mana:12,cooldown:6,desc:'Atraviesa el campo con un tajo veloz.'},
      {id:'duel-blades',name:'Danza de hojas',icon:'✣',level:7,mana:20,cooldown:11,desc:'Desata una espiral de cortes alrededor.'},
      {id:'duel-counter',name:'Contraataque perfecto',icon:'✧',level:10,mana:24,cooldown:17,desc:'Te vuelve intocable y castiga a quienes se acercan.'}
    ]},
    guardian:{name:'BASTIÓN DE ASTERIA',title:'Guardián',icon:'⬡',color:'#92d7c4',passive:'+22 vida máxima · +2 defensa',description:'Protege al grupo con barreras, control y resistencia.',skills:[
      {id:'guard-shield',name:'Escudo de bastión',icon:'⬡',level:5,mana:12,cooldown:9,desc:'Absorbe hasta 100 de daño durante 9 segundos.'},
      {id:'guard-wave',name:'Onda sísmica',icon:'◉',level:7,mana:20,cooldown:12,desc:'Golpea y aturde a los enemigos cercanos.'},
      {id:'guard-oath',name:'Juramento de roca',icon:'♜',level:10,mana:28,cooldown:20,desc:'Te cura, refuerza tu defensa y renueva la barrera.'}
    ]}
  };
  const itemInfo = {
    ether_shard: { name: 'Fragmento de éter', symbol: '✧', desc: 'Energía cristalizada del portal. La diosa pidió tres.', rare: true },
    potion: { name: 'Poción vital', symbol: '⚗', desc: 'Restaura 55 puntos de vida.', consumable:true },
    moonleaf: { name: 'Hoja lunar', symbol: '❋', desc: 'Una hierba que restaura 20 de maná.', consumable:true },
    herb: { name: 'Hierba silvestre', symbol: '❋', desc: 'Ingrediente de cocina y alquimia.' }, mushroom: { name:'Hongo comestible',symbol:'◉',desc:'Ingrediente para una comida sencilla.' },
    fish_river:{name:'Pez de río',symbol:'♧',desc:'Carne fresca para cocinar.',consumable:false}, fish_silver:{name:'Carpa plateada',symbol:'♧',desc:'Un pez raro de aguas profundas.',rare:true},
    fish_frost:{name:'Trucha glacial',symbol:'♧',desc:'Carne fría que restaura energía.',rare:true}, fish_ash:{name:'Koi de ceniza',symbol:'♧',desc:'Solo vive en oasis volcánicos.',rare:true},
    ore:{name:'Mineral opaco',symbol:'⬡',desc:'Metal crudo para comerciar y fabricar.'},
    grilled_fish:{name:'Pescado a la brasa',symbol:'♨',desc:'Restaura 75 de vida.',consumable:true}, hearty_stew:{name:'Estofado del viajero',symbol:'♨',desc:'Restaura vida y maná.',consumable:true}, herbal_skewer:{name:'Brocheta silvestre',symbol:'♨',desc:'Restaura 45 de vida.',consumable:true},
    gold: { name: 'Monedas', symbol: '◉', desc: 'La economía entre mundos también existe.' },
    moonblade: { name: 'Filo de luna', symbol: '⚔', desc: 'Una espada ligera. ATQ +14.', rare: true, gear: true },
    rift_charm: { name: 'Amuleto de grieta', symbol: '◈', desc: 'El portal no podrá reclamarte. DEF +5.', rare: true, gear: true }
  };

  const story = [
    { eyebrow: 'PRÓLOGO · ÚLTIMO DÍA', title: 'Un camión. Una luz. Fin.', text: 'El último recuerdo de tu antigua vida es el frenazo, la lluvia contra el asfalto y un camión que no alcanzó a detenerse. Después, silencio. Cuando abriste los ojos, estabas de pie sobre nubes que brillaban como vidrio.', quote: '«Lo siento. Ese cruce estaba mal señalizado incluso para los dioses.»' },
    { eyebrow: 'PRÓLOGO · FUERA DEL MUNDO', title: 'La diosa de las segundas oportunidades', text: 'Elya, guardiana de los mundos olvidados, te recibió en un salón suspendido sobre las estrellas. Asteria está siendo devorada por una grieta. Sin embargo, no puede elegir tu destino: tu alma llegó con una anomalía que ni ella entiende.', quote: '«Puedo darte una sola ventaja. La ruleta decidirá cuál.»' },
    { eyebrow: 'PRÓLOGO · PACTO DIVINO', title: 'Un poder que no debería existir', text: 'La diosa señala una ruleta imposible: sus premios son habilidades tan absurdas que rompen las reglas de cualquier mundo. En Asteria tendrás que explorar, combatir, reunir fragmentos y hallar el portal. Lo que te toque cambiará el viaje.', quote: '«Gira. El poder será tuyo solo cuando se detenga.»' }
  ];

  const state = {
    phase: 'intro', storyIndex: 0, chosenPower: null, spinCount: 0, classId:null, classChoicePending:false,
    player: { name: 'EL DESCONOCIDO', x: 620, y: 1536, faceX: 1, faceY: 0, hp: 120, maxHp: 120, mp: 60, maxMp: 60, level: 1, xp: 0, gold: 0, atk: 18, def: 8, speed: 168 },
    camera: { x: 0, y: 0 }, inventory: [], equipment: { weapon: null, relic: null }, shards: 0,
    enemies: [], animals: [], chests: [], resources: [], generatedChunks: [], opened: 0, kills: 0, portalOpen: false, bossSpawned: false, bossDefeated: false,
    professions: { fishing:{level:1,xp:0}, cooking:{level:1,xp:0}, herbalism:{level:1,xp:0}, alchemy:{level:1,xp:0}, smithing:{level:1,xp:0} }, buffs: [], sideQuests: [], completedQuests: [], seen: {}, fishing: null,
    attackCd: 0, powerCd: 0, classSkillCooldowns:[0,0,0], projectiles:[], skillEffects:[], barrierHp:0, barrierTimer:0, guardianResolve:0, timeLeft: 0, invulnerable: 0, cloneTimer: 0, cloneHit: 0, frozen: 0,
    paused: false, lastTime: 0, frame: 0, toastTimer: 0, elapsed: 0, boss: null, stepTimer: 0, currentZone:null,
    moving: false, respawning: false, downTimer: 0, deathTime: 0, levelBanner: null, dustTimer: 0, sound: true, musicVolume: .55
  };

  function hash(x, y) {
    let n = (x * 374761393 + y * 668265263) | 0;
    n = (n ^ (n >>> 13)) * 1274126177;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function zoneAt(x,y) {
    const east=x>=MAP_W/2, south=y>=MAP_H/2;
    return zones[south?(east?3:2):(east?1:0)];
  }
  function inWater(x,y) {
    return lakes.some(l=>((x-l.x)*(x-l.x))/(l.rx*l.rx)+((y-l.y)*(y-l.y))/(l.ry*l.ry)<1);
  }
  function isRoad(x,y) {
    const midX=MAP_W/2, midY=MAP_H/2;
    return Math.abs(y-midY)<72 || Math.abs(x-midX)<72 || (x<MAP_W/2&&Math.abs(y-1536)<82);
  }
  function isTrail(x, y) {
    const wave = Math.sin(x * 0.0032) * 210;
    if (Math.abs(y - (2280 + wave)) < 34 && x > 280 && x < MAP_W - 280) return true;
    const wave2 = Math.cos(y * 0.0028) * 190;
    if (Math.abs(x - (1680 + wave2)) < 32 && y > 280 && y < MAP_H - 280) return true;
    const wave3 = Math.sin(y * 0.004 + 2) * 160;
    if (Math.abs(x - (5200 + wave3)) < 30) return true;
    return false;
  }
  function isCliff(wx, wy) {
    if (isPathTile(wx, wy) || inWater(wx, wy)) return false;
    const wave = Math.sin(wx * 0.007) * 80;
    const along = (wy + wave) % 280;
    const band = along < 0 ? along + 280 : along;
    if (band > 26) return false;
    return hash(Math.floor(wx / 80), Math.floor((wy + wave) / 280)) > .4;
  }
  function isPathTile(x,y) {
    if (isRoad(x,y) || isTrail(x, y)) return true;
    if (x>550 && x<940 && y>1370 && y<1700) return true;
    return cookStations.some(s => Math.abs(x - s.x) < 48 && Math.abs(y - s.y) < 36);
  }
  function inSanctuary(x,y) { return x<1110&&y>1240&&y<1825; }
  function whenImageReady(img, fn) {
    if (img.complete && img.naturalWidth) fn();
    else img.addEventListener('load', fn, { once: true });
  }
  function sampleCell(g, col, row, size) {
    const data = g.getImageData(col * size, row * size, size, size).data;
    const alpha = new Uint8Array(size * size);
    let n = 0, skin = 0, sym = 0, pairs = 0, maxY = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4, a = data[i + 3];
      alpha[y * size + x] = a;
      if (a < 32) continue;
      n++;
      if (y > maxY) maxY = y;
      const r = data[i], gg = data[i + 1], b = data[i + 2];
      if (r > 150 && gg > 100 && b > 70 && r > b + 35 && gg > b + 10 && r < 245) skin++;
    }
    if (n < 8) return null;
    const half = size >> 1;
    for (let y = 0; y < size; y++) for (let x = 0; x < half; x++) {
      sym += Math.abs(alpha[y * size + x] - alpha[y * size + (size - 1 - x)]);
      pairs++;
    }
    return { n, skin, symmetry: 1 - sym / (pairs * 255), maxY };
  }
  function analyzeCharacter(img, frame) {
    const cols = Math.floor(img.naturalWidth / frame), rows = Math.floor(img.naturalHeight / frame);
    if (!cols || !rows) return null;
    const off = document.createElement('canvas');
    off.width = img.naturalWidth; off.height = img.naturalHeight;
    const g = off.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const rowFrames = [], rowStats = [];
    for (let r = 0; r < rows; r++) {
      let count = 0, sample = null, foot = 0;
      for (let c = 0; c < cols; c++) {
        const cell = sampleCell(g, c, r, frame);
        if (!cell) { if (count) break; continue; }
        count++;
        if (!sample) sample = cell;
        foot = Math.max(foot, cell.maxY);
      }
      rowFrames.push(count);
      rowStats.push(sample ? { ...sample, foot } : null);
    }
    // Cada grupo de 3 filas va: abajo, perfil derecho, arriba. Izquierda = perfil invertido.
    const order = ['down', 'side', 'up'];
    const pack = (base) => {
      const out = {};
      for (let i = 0; i < 3; i++) {
        const row = base + i;
        if (rowFrames[row]) out[order[i]] = { row, frames: rowFrames[row] };
      }
      return out;
    };
    let deathRow = -1;
    for (let r = rows - 1; r >= 0; r--) if (rowFrames[r]) { deathRow = r; break; }
    const foot = (rowStats[order.indexOf('down')] || rowStats[0])?.foot ?? Math.round(frame * 0.75);
    return {
      frame, cols, rows, foot: (foot + 1) / frame,
      idle: pack(0), move: pack(3), attack: pack(6),
      hurt: rows > 12 ? pack(9) : null,
      death: deathRow >= 0 ? { row: deathRow, frames: rowFrames[deathRow] } : null
    };
  }
  function analyzeDust(img) {
    const h = img.naturalHeight, w = img.naturalWidth;
    if (!w || !h) return null;
    if (h >= 4 && h <= 64 && w % h === 0) return { frame: h, frames: w / h, height: h };
    return { frame: w, frames: 1, height: h };
  }
  function paintPortrait() {
    const el = document.querySelector('.portrait-sprite');
    const host = document.querySelector('.character-portrait');
    if (!el || !host || !playerAnim) return;
    const zoom = 1.8, view = 48, framePx = playerAnim.frame * zoom;
    const row = playerAnim.idle.down?.row || 0;
    const ox = (framePx - view) / 2, oy = (framePx - view) / 2 + 2;
    el.style.backgroundImage = `url("${playerSheet.src}")`;
    el.style.backgroundSize = `${playerSheet.naturalWidth * zoom}px ${playerSheet.naturalHeight * zoom}px`;
    el.style.backgroundPosition = `${-ox}px ${-(row * framePx + oy)}px`;
    host.classList.add('has-sprite');
  }
  function animFrame(count, time, fps, loop) {
    const index = Math.floor(Math.max(0, time) * fps);
    return loop ? index % Math.max(1, count) : Math.min(count - 1, index);
  }
  function drawSheetSprite(img, spec, dir, action, time, fps, loop, x, y, scale) {
    if (!img.complete || !img.naturalWidth || !spec) return false;
    const key = dir === 'left' || dir === 'right' ? 'side' : dir;
    const group = spec[action]?.[key] || spec.idle?.[key] || spec.idle?.down || spec.idle?.side;
    const useDeath = action === 'death' && spec.death;
    const row = useDeath ? spec.death.row : group?.row;
    const frames = useDeath ? spec.death.frames : group?.frames;
    if (row == null || !frames) return false;
    const frame = animFrame(frames, time, fps, useDeath ? false : loop);
    const size = spec.frame, dw = size * scale, dh = size * scale;
    const dy = Math.round(y - dh * spec.foot);
    const sx = frame * size, sy = row * size;
    ctx.save();
    if (dir === 'left') {
      ctx.translate(Math.round(x), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, size, size, Math.round(-dw / 2), dy, dw, dh);
    } else ctx.drawImage(img, sx, sy, size, size, Math.round(x - dw / 2), Math.round(dy), dw, dh);
    ctx.restore();
    return true;
  }
  function heroDir() {
    const p = state.player;
    if (Math.abs(p.faceX) >= Math.abs(p.faceY)) return p.faceX < 0 ? 'left' : 'right';
    return p.faceY < 0 ? 'up' : 'down';
  }
  function enemyDir(e) {
    const dx = state.player.x - e.x, dy = state.player.y - e.y;
    if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
    return dy < 0 ? 'up' : 'down';
  }
  whenImageReady(playerSheet, () => { try { playerAnim = analyzeCharacter(playerSheet, 48); paintPortrait(); } catch { playerAnim = null; } });
  whenImageReady(slimeSheet, () => { try { slimeAnim = analyzeCharacter(slimeSheet, 32); bakeSlimeSheets(); } catch { slimeAnim = null; } });
  whenImageReady(dustSheet, () => { try { dustAnim = analyzeDust(dustSheet); } catch { dustAnim = null; } });
  function sliceSprites(img, minHeight) {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (!w || !h) return [];
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const g = off.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, w, h).data;
    const seen = new Uint8Array(w * h);
    const sprites = [];
    const floor = minHeight || Math.max(22, Math.floor(h * 0.45));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (seen[start] || data[start * 4 + 3] < 24) continue;
      let minX = x, maxX = x, minY = y, maxY = y;
      const stack = [start];
      seen[start] = 1;
      while (stack.length) {
        const p = stack.pop();
        const px = p % w, py = (p / w) | 0;
        if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py;
        const next = [p - 1, p + 1, p - w, p + w];
        for (const n of next) {
          if (n < 0 || n >= w * h || seen[n]) continue;
          const nx = n % w;
          if (Math.abs(nx - px) > 1) continue;
          if (data[n * 4 + 3] < 24) continue;
          seen[n] = 1; stack.push(n);
        }
      }
      const sw = maxX - minX + 1, sh = maxY - minY + 1;
      if (sh >= floor && sw >= 8) sprites.push({ img, sx: minX, sy: minY, sw, sh });
    }
    return sprites;
  }
  function rememberTrees(img) {
    const parts = sliceSprites(img);
    if (parts.length) treeSprites.push(...parts);
    else if (img.naturalWidth) treeSprites.push({ img, sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight });
    rebuildTrees();
    bumpWorld();
  }
  whenImageReady(oakTree, () => rememberTrees(oakTree));
  whenImageReady(oakSmall, () => rememberTrees(oakSmall));
  whenImageReady(grassTile, bumpWorld);
  whenImageReady(waterTile, bumpWorld);
  whenImageReady(pathTile, bumpWorld);
  whenImageReady(atlas, bumpWorld);
  function bumpWorld() { worldRevision++; chunkCache.clear(); }
  function bakeSlimeSheets() {
    if (!slimeSheet.naturalWidth) return;
    for (const [type, filter] of Object.entries(slimeLook)) {
      if (!filter) { slimeSheets[type] = slimeSheet; continue; }
      const c = document.createElement('canvas');
      c.width = slimeSheet.naturalWidth; c.height = slimeSheet.naturalHeight;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.filter = filter;
      g.drawImage(slimeSheet, 0, 0);
      slimeSheets[type] = c;
    }
  }
  function tintSprite(sprite, filter) {
    if (!sprite?.sw || !sprite?.sh) return null;
    const maxH = 112;
    const scale = Math.min(2, maxH / sprite.sh);
    const dw = Math.max(8, Math.round(sprite.sw * scale));
    const dh = Math.max(8, Math.round(sprite.sh * scale));
    const c = document.createElement('canvas');
    c.width = dw; c.height = dh;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (filter) g.filter = filter;
    g.drawImage(sprite.img, sprite.sx, sprite.sy, sprite.sw, sprite.sh, 0, 0, dw, dh);
    return c;
  }
  function rebuildTrees() {
    const filters = { meadow: '', gloam: 'brightness(.72) saturate(1.2)', frost: 'hue-rotate(168deg) saturate(.55) brightness(1.22)', ash: 'hue-rotate(330deg) saturate(1.35) brightness(.9)' };
    for (const id of Object.keys(bakedTrees)) bakedTrees[id].length = 0;
    const named = envAssets.trees;
    if (named.length) {
      for (const sprite of named) {
        const name = (sprite.name || '').toLowerCase();
        const zone = /snow|ice|winter|frost/.test(name) ? 'frost' : /dead|lava|desert|ash|palm|cactus|dry/.test(name) ? 'ash' : /dark|pine|swamp|spook|night/.test(name) ? 'gloam' : '';
        if (zone) { const painted = tintSprite(sprite, ''); if (painted) bakedTrees[zone].push(painted); }
        else for (const id of Object.keys(filters)) { const painted = tintSprite(sprite, filters[id]); if (painted) bakedTrees[id].push(painted); }
      }
    }
    for (const id of Object.keys(filters)) {
      if (bakedTrees[id].length) continue;
      for (const sprite of treeSprites) { const painted = tintSprite(sprite, filters[id]); if (painted) bakedTrees[id].push(painted); }
    }
  }
  function drawEnvTile(img, x, y, size = TILE) {
    if (!img.complete || !img.naturalWidth) return false;
    ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, x, y, size, size);
    return true;
  }
  function atlasTile(col,row,x,y,size=TILE) {
    if(!atlas.complete||!atlas.naturalWidth)return false;
    ctx.drawImage(atlas,col*17+1,row*17+1,16,16,x,y,size,size);return true;
  }
  function playSfx(id,volume=.13) {
    if(!state.sound||!soundFiles[id])return;
    let pool=audioPool.get(id);if(!pool){pool=[];audioPool.set(id,pool);}
    let audio=pool.find(a=>a.paused||a.ended);
    if(!audio){audio=new Audio(soundFiles[id]);pool.push(audio);}
    audio.currentTime=0;audio.volume=volume;audio.play().catch(()=>{});
  }
  function loadGame() {
    try {
      const saved=localStorage.getItem(SAVE_KEY);if(saved)return JSON.parse(saved);
      const legacy=localStorage.getItem('anomalia-reborn-save-v1');if(!legacy)return null;
      const old=JSON.parse(legacy);if(!old?.chosenPower)return null;
      return {...old,player:{...old.player,x:620,y:1536},enemies:[],chests:[],resources:[],generatedChunks:[],shards:0,bossSpawned:false,bossDefeated:false,boss:null,portalOpen:false,sideQuests:[],completedQuests:[],professions:{fishing:{level:1,xp:0},cooking:{level:1,xp:0},gathering:{level:1,xp:0}},opened:0,migrated:true};
    } catch { return null; }
  }
  function saveGame() {
    if (!state.chosenPower || state.phase === 'intro' || state.phase === 'spin') return;
    const data = {
      chosenPower: state.chosenPower.id, classId:state.classId, player: state.player, inventory: state.inventory,
      equipment: state.equipment, shards: state.shards, enemies: state.enemies, chests: state.chests, resources:state.resources,
      generatedChunks:state.generatedChunks,professions:state.professions,sideQuests:state.sideQuests,completedQuests:state.completedQuests,
      opened: state.opened, kills: state.kills, seen: state.seen, portalOpen: state.portalOpen, bossSpawned: state.bossSpawned,
      bossDefeated: state.bossDefeated, boss: state.boss, phase: state.phase === 'ending' ? 'game' : state.phase
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); $('save-label').textContent = 'GUARDADO'; } catch { $('save-label').textContent = 'SIN ESPACIO'; }
  }
  function initWorld() {
    state.enemies = []; state.resources=[]; state.generatedChunks=[];
    state.chests = [
      { x: 1260, y: 1500, opened: false, loot: [['ether_shard',1], ['gold',45]] },
      { x: 2500, y: 1560, opened: false, loot: [['ether_shard',1], ['potion',2], ['gold',55]] },
      { x: 3320, y: 1500, opened: false, loot: [['ether_shard',1], ['moonblade',1], ['gold',90]] },
      { x: 900, y: 1320, opened: false, loot: [['potion',1], ['herb',3]] }
    ];
  }
  function makeEnemy(type,x,y,level=1,zoneId='meadow') {
    const info=monsterInfo[type]||monsterInfo.slime,scale=1+Math.max(0,level-1)*.11;
    const hp=Math.round(info.hp*scale);
    return { type,x,y,homeX:x,homeY:y,level,zone:zoneId,hp,maxHp:hp,damage:Math.round(info.damage+level*1.25),xp:info.xp+level*4,alive:true,attackCd:0,windup:0,hitFlash:0,phase:Math.random()*5,frozen:0,notice:false,respawnAt:0 };
  }
  function spawnAnimal(kind, x, y) {
    state.animals.push({ kind: kind % animalSheets.length, x, y, homeX: x, homeY: y, phase: Math.random() * 6 });
  }
  function seedCampLife() {
    if (state.animals.some(a => a.camp)) return;
    [[0, 780, 1620], [1, 980, 1410], [2, 1080, 1700], [3, 860, 1760], [0, 1180, 1560], [2, 700, 1380]].forEach(([kind, x, y]) => {
      const animal = { kind, x, y, homeX: x, homeY: y, phase: Math.random() * 6, camp: true };
      state.animals.push(animal);
    });
  }
  function chunkOwnsEnemy(gx, gy) {
    return state.enemies.some(e => Math.floor((e.homeX ?? e.x) / CHUNK) === gx && Math.floor((e.homeY ?? e.y) / CHUNK) === gy);
  }
  function placeChunkMobs(gx, gy, salt) {
    const biome = zoneAt(gx * CHUNK + CHUNK / 2, gy * CHUNK + CHUNK / 2);
    const rand = (n) => hash(gx * 811 + n * 29 + salt, gy * 613 + n * 47 + salt);
    let placed = 0;
    const mobCount = 3 + Math.floor(rand(1) * 3);
    for (let i = 0; i < mobCount; i++) {
      let x = 0, y = 0, ok = false;
      for (let attempt = 0; attempt < 8 && !ok; attempt++) {
        x = gx * CHUNK + 48 + rand(i * 9 + attempt + 2) * (CHUNK - 96);
        y = gy * CHUNK + 48 + rand(i * 9 + attempt + 11) * (CHUNK - 96);
        ok = x > 40 && y > 80 && x < MAP_W - 40 && y < MAP_H - 40 && !inWater(x, y) && !isPathTile(x, y) && !inSanctuary(x, y);
      }
      if (!ok) continue;
      const [lo, hi] = biome.level;
      const level = lo + Math.floor(rand(i + 41) * (hi - lo + 1));
      const type = biome.enemies[Math.floor(rand(i + 51) * biome.enemies.length)];
      state.enemies.push(makeEnemy(type, x, y, level, biome.id));
      placed++;
    }
    return placed;
  }
  function seedFrontier() {
    if (state.enemies.some(e => e.frontier)) return;
    [['slime', 1160, 1400, 1], ['mushroom', 1220, 1700, 2], ['wild_boar', 1340, 1520, 2], ['slime', 1480, 1640, 1]].forEach(([type, x, y, level]) => {
      if (inWater(x, y) || inSanctuary(x, y)) return;
      const enemy = makeEnemy(type, x, y, level, 'meadow');
      enemy.frontier = true;
      state.enemies.push(enemy);
    });
  }
  function ensureChunks() {
    const p=state.player,cx=Math.floor(p.x/CHUNK),cy=Math.floor(p.y/CHUNK);
    for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
      const gx=cx+ox,gy=cy+oy,key=`${gx}:${gy}`;
      if(gx<0||gy<0||gx*CHUNK>=MAP_W||gy*CHUNK>=MAP_H)continue;
      const known=state.generatedChunks.includes(key);
      if(!known){
      state.generatedChunks.push(key);
      const biome=zoneAt(gx*CHUNK+CHUNK/2,gy*CHUNK+CHUNK/2);
      const rand=(n)=>hash(gx*811+n*29+431,gy*613+n*47+119);
      if (rand(55) > .45 && !inSanctuary(gx * CHUNK + 200, gy * CHUNK + 200)) {
        const ax = gx * CHUNK + 80 + rand(56) * (CHUNK - 160);
        const ay = gy * CHUNK + 80 + rand(57) * (CHUNK - 160);
        if (!inWater(ax, ay) && !isPathTile(ax, ay)) spawnAnimal(Math.floor(rand(58) * animalSheets.length), ax, ay);
      }
      const nodeCount=1+Math.floor(rand(61)*3);
      for(let i=0;i<nodeCount;i++){
        const types=biome.id==='meadow'?['herb','mushroom']:biome.id==='gloam'?['herb','mushroom','ore']:biome.id==='frost'?['herb','ore']:['ore','mushroom'];
        let x=gx*CHUNK+90+rand(i+71)*(CHUNK-180),y=gy*CHUNK+90+rand(i+81)*(CHUNK-180);
        if(inWater(x,y)||isPathTile(x,y))x+=125;
        if(!inWater(x,y)&&x<MAP_W-40&&y<MAP_H-40)state.resources.push({x,y,type:types[Math.floor(rand(i+91)*types.length)],taken:false});
      }
      if(rand(101)>.83){
        let x=gx*CHUNK+130+rand(102)*(CHUNK-260),y=gy*CHUNK+130+rand(103)*(CHUNK-260);
        if(!inWater(x,y)){const loot=biome.id==='meadow'?[['gold',35],['potion',1]]:[['gold',70],['potion',2]];state.chests.push({x,y,opened:false,loot});}
      }
      }
      if(!chunkOwnsEnemy(gx,gy))placeChunkMobs(gx,gy,known?1700+Math.floor(state.elapsed||0):431);
    }
    seedFrontier();
  }
  function restoreSaved(save) {
    const power = powers.find(p => p.id === save.chosenPower);
    if (!power) return false;
    state.chosenPower = power;
    state.classId=Object.prototype.hasOwnProperty.call(classes,save.classId)?save.classId:null;
    state.player = { ...state.player, ...save.player };
    state.inventory = Array.isArray(save.inventory) ? save.inventory : [];
    state.equipment = save.equipment || { weapon: null, relic: null };
    state.shards = save.shards || 0;
    state.enemies = save.enemies || [];
    state.enemies=state.enemies.filter(e=>{
      const hx=e.homeX??e.x, hy=e.homeY??e.y;
      if(inSanctuary(e.x,e.y)){ if(inSanctuary(hx,hy))return false; e.x=hx; e.y=hy; e.notice=false; }
      return true;
    });
    state.chests = save.chests || [];
    state.resources=save.resources||[];state.generatedChunks=save.generatedChunks||[];
    state.professions=save.professions||state.professions;state.sideQuests=save.sideQuests||[];state.completedQuests=save.completedQuests||[];state.seen=save.seen||{};
    state.opened = save.opened || 0; state.kills = save.kills || 0;
    state.portalOpen = !!save.portalOpen; state.bossSpawned = !!save.bossSpawned;
    state.bossDefeated = !!save.bossDefeated; state.boss = save.boss || null;
    state.phase = 'game'; state.player.hp = Math.max(1, state.player.hp);
    if(save.migrated)initWorld();
    state.currentZone=zoneAt(state.player.x,state.player.y).id;
    if (state.bossSpawned && !state.bossDefeated && !state.boss) state.boss = makeEnemy('guardian', 3660, 1536, 8, 'meadow');
    $('save-label').textContent = 'PARTIDA CARGADA';
    ensureChunks();
    return true;
  }

  const musicDirs = ['music/', 'musica/', 'Música/'];
  const musicNames = ['tema', 'music', 'musica', 'bgm', 'intro', 'isekai', 'audio', 'theme', 'loop', 'main', 'soundtrack', 'fondo', 'inicio', 'ost', 'opening', 'song', 'track', '1', '01', 'ambient', 'ambiente', 'menu', 'title', 'asteria', 'anomalia', 'reborn', 'fantasy', 'rpg', 'bosque', 'main theme', 'tema principal', 'video isekai intro', 'isekai intro', 'musica de fondo', 'musica del juego'];
  const musicExts = ['mp3', 'ogg', 'wav', 'm4a'];
  let musicAudio = null;
  let musicReady = false;
  let musicSearching = false;
  let musicSearchDone = false;
  function ensureMusic() {
    if (musicAudio) return musicAudio;
    musicAudio = new Audio();
    musicAudio.loop = true;
    musicAudio.preload = 'auto';
    musicAudio.volume = state.musicVolume;
    return musicAudio;
  }
  function applyMusic() {
    const audio = musicAudio;
    if (!audio || !audio.src || !musicReady) return;
    audio.volume = state.musicVolume;
    if (!state.sound) { audio.pause(); return; }
    if (audio.paused) audio.play().catch(() => {});
  }
  function audioCanPlay(src) {
    return new Promise(resolve => {
      const test = new Audio();
      let settled = false;
      const finish = (ok) => { if (settled) return; settled = true; test.src = ''; resolve(ok); };
      test.addEventListener('canplay', () => finish(true), { once: true });
      test.addEventListener('error', () => finish(false), { once: true });
      test.src = src;
    });
  }
  async function findMusicSrc() {
    const found = [];
    for (const dir of musicDirs) {
      try {
        const res = await fetch(dir);
        if (!res.ok) continue;
        const text = await res.text();
        const re = /href=["']([^"']+\.(?:mp3|ogg|wav|m4a|flac|aac|opus|webm))(?:\?[^"']*)?["']/gi;
        let match;
        while ((match = re.exec(text))) {
          const name = decodeURIComponent(match[1].split('/').pop().split('?')[0]);
          found.push(dir + name);
        }
      } catch { /* file:// no lista carpetas */ }
    }
    if (found.length) return encodeURI(found[0]);
    for (const ext of musicExts) {
      for (const dir of musicDirs) {
        for (const name of musicNames) {
          const src = encodeURI(`${dir}${name}.${ext}`);
          if (await audioCanPlay(src)) return src;
        }
      }
    }
    return '';
  }
  function startMusic() {
    if (!state.sound) return;
    if (musicReady) { applyMusic(); return; }
    if (musicSearching || musicSearchDone) return;
    musicSearching = true;
    findMusicSrc().then(src => {
      musicSearching = false;
      musicSearchDone = true;
      if (!src) return;
      const audio = ensureMusic();
      audio.src = src;
      audio.loop = true;
      musicReady = true;
      applyMusic();
    });
  }
  const introVideoSources = ['video isekai intro.mp4', 'assets/video isekai intro.mp4', 'assets/intro/video isekai intro.mp4'];
  function showIntro() {
    state.phase = 'intro';
    modal.innerHTML = `<div class="intro-film"><div class="intro-screen"><video id="intro-video" playsinline autoplay></video><button class="intro-play" id="intro-play" type="button">VER LA INTRO</button><button class="intro-skip" id="intro-skip" type="button">SALTAR</button><div class="intro-progress"><i id="intro-bar"></i></div></div></div>`;
    const video = $('intro-video');
    video.muted = false;
    video.volume = 1;
    let source = 0;
    const useSource = () => { video.src = encodeURI(introVideoSources[source]); video.muted = false; video.volume = 1; };
    const playIntro = () => { video.muted = false; video.volume = 1; const run = video.play(); if (run) run.catch(() => $('intro-play').classList.add('show')); };
    video.addEventListener('ended', skipIntro);
    video.addEventListener('timeupdate', () => { if (video.duration) $('intro-bar').style.width = `${video.currentTime / video.duration * 100}%`; });
    video.addEventListener('error', () => {
      source += 1;
      if (source < introVideoSources.length) { useSource(); video.play().catch(() => {}); return; }
      const button = $('intro-play');
      button.textContent = 'NO SE PUDO ABRIR EL VIDEO · CONTINUAR';
      button.classList.add('show');
      button.onclick = skipIntro;
    });
    $('intro-skip').addEventListener('click', skipIntro);
    $('intro-play').addEventListener('click', () => {
      startMusic();
      if (source >= introVideoSources.length) { skipIntro(); return; }
      $('intro-play').classList.remove('show');
      video.muted = false;
      video.play();
    });
    useSource();
    startMusic();
    playIntro();
  }
  function skipIntro() {
    if (state.phase !== 'intro') return;
    const video = $('intro-video');
    if (video) video.pause();
    showRoulette();
    applyMusic();
  }
  function showRoulette() {
    state.phase = 'spin';
    const labels = ['ADMIN','BOLSILLO','TIEMPO','PROTAGONISTA','VACÍO','GEMELO','REESCRITURA','CAOS'];
    modal.innerHTML = `<div class="roulette-modal"><span class="eyebrow">PACTO DIVINO · ELECCIÓN IRREVERSIBLE</span><h2>¿Qué tan roto será tu destino?</h2><p>Los ocho dones están fuera de las reglas normales de Asteria. Gira una vez. El resultado define tu poder especial para toda la partida.</p><div class="roulette-body"><div class="wheel-box"><div class="wheel-pointer"></div><div class="wheel" id="wheel">${labels.map((l,i)=>`<span class="wheel-label" data-i="${i}">${l}</span>`).join('')}</div></div><div class="roulette-side"><div class="result-rarity" id="result-rarity"></div><div class="power-reveal" id="power-reveal"><h3 id="result-name"></h3><p id="result-description"></p></div><h3 id="roulette-heading">Elya espera tu decisión</h3><p id="roulette-description">Tu vida anterior terminó en un cruce. Tu vida nueva comienza con una sola tirada.</p><button class="primary-button" id="spin-button">✧ GIRAR LA RULETA</button><button class="spin-again" id="spin-again">VOLVER A GIRAR · SOLO UNA VEZ</button><div class="roulette-hint">EL PODER NO SE REVELA HASTA QUE LA RULETA SE DETIENE.<br>NO HAY PODERES NORMALES.</div></div></div></div>`;
    $('spin-button').addEventListener('click', spinRoulette);
    $('spin-again').addEventListener('click', spinRoulette);
  }
  function spinRoulette() {
    if (state.spinCount >= 1) return;
    state.spinCount++;
    const idx = Math.floor(Math.random() * powers.length);
    const power = powers[idx];
    const wheel = $('wheel');
    const base = ((360 - (idx * 45 + 22.5)) % 360 + 360) % 360;
    wheel.classList.add('is-spinning');
    wheel.style.transform = `rotate(${state.spinCount * 360 * 5 + base}deg)`;
    $('spin-button').disabled = true; $('spin-button').textContent = 'LA RULETA ESTÁ DECIDIENDO…';
    $('spin-again').style.display = 'none';
    playSfx('pluck', .16);
    let ticks = 0;
    const ticker = window.setInterval(() => { ticks++; playSfx(ticks % 2 ? 'toggle' : 'click', .07); if (ticks > 16) window.clearInterval(ticker); }, 210);
    window.setTimeout(() => {
      state.chosenPower = power;
      $('result-rarity').style.display = 'block'; $('result-rarity').textContent = `✧ ${power.rarity} ✧`;
      $('result-rarity').style.color = power.color;
      $('result-name').textContent = power.name; $('result-description').textContent = power.desc;
      $('power-reveal').classList.add('show'); $('roulette-heading').textContent = 'La anomalía ha elegido';
      $('roulette-description').textContent = `ELYA: «${power.title}. No creo que estuviera en la lista… pero ya es tuyo.»`;
      $('spin-button').textContent = 'COMENZAR EN ASTERIA →'; $('spin-button').disabled = false;
      $('spin-button').removeEventListener('click', spinRoulette);
      $('spin-button').onclick = beginGame;
      playSfx('confirm', .22);
    }, 4400);
  }
  function beginGame() {
    modal.innerHTML = ''; state.phase = 'game'; state.paused = false;
    if (!state.enemies.length) initWorld();
    if (!state.inventory.length && state.kills === 0 && state.opened === 0) { addItem('potion', 2); addItem('moonleaf', 1); }
    ensureChunks();
    seedCampLife();
    $('hero-name').textContent = state.player.name || 'EL DESCONOCIDO';
    $('hero-title').textContent = 'Recién llegado · Humano';
    $('power-name').textContent = state.chosenPower.name;
    $('power-description').textContent = state.chosenPower.desc;
    $('power-mini-label').textContent = powerLabel(state.chosenPower.id);
    $('power-mini-button').disabled = false;
    state.currentZone=zoneAt(state.player.x,state.player.y).id;
    updateUI(); saveGame(); toast('Asteria se extiende ante ti. Explora sus cuatro regiones.');
  }
  function powerLabel(id) {
    return ({ admin:'BORRAR MONSTRUOS',loot:'ABRIR BOTÍN DESCUBIERTO',time:'DETENER EL TIEMPO',hero:'LLUVIA ESTELAR',void:'PASO POR EL VACÍO',clone:'INVOCAR GEMELO',rewrite:'REESCRIBIR LA MUERTE',chaos:'ALTERAR EL CAOS' })[id] || 'USAR PODER';
  }
  function toast(message, seconds = 2.4) {
    const el = $('toast'); el.textContent = message; el.classList.add('show'); state.toastTimer = seconds;
    const box = $('log-lines');
    if (!box) return;
    const now = new Date();
    const stamp = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    const row = document.createElement('p');
    row.innerHTML = `<span>${stamp}</span> ${String(message).replace(/[<>]/g, '')}`;
    box.appendChild(row);
    while (box.children.length > 6) box.removeChild(box.firstChild);
  }
  const professionNames = { fishing:'Pesca', cooking:'Cocina', herbalism:'Herbolistería', alchemy:'Alquimia', smithing:'Herrería' };
  function ensureProfessions() {
    if (!state.professions) state.professions = {};
    for (const id of Object.keys(professionNames)) if (!state.professions[id]) state.professions[id] = { level: 1, xp: 0 };
    if (state.professions.gathering && !state.professions.herbalism.kept) {
      state.professions.herbalism.level = Math.max(state.professions.herbalism.level, state.professions.gathering.level || 1);
      state.professions.herbalism.xp = Math.max(state.professions.herbalism.xp, state.professions.gathering.xp || 0);
      state.professions.herbalism.kept = true;
    }
    if (!state.buffs) state.buffs = [];
  }
  function professionXp(kind,amount) {
    ensureProfessions();
    const prof=state.professions[kind];if(!prof)return;
    prof.xp+=amount;
    while(prof.xp>=prof.level*60){prof.xp-=prof.level*60;prof.level++;toast(`${professionNames[kind]||kind} subió a nivel ${prof.level}.`,3);}
    updateUI();
  }
  function buffTotals() {
    ensureProfessions();
    return state.buffs.reduce((sum,buff)=>({
      speed:sum.speed+(buff.speed||0), regen:sum.regen+(buff.regen||0), mana:sum.mana+(buff.mana||0), def:sum.def+(buff.def||0), atk:sum.atk+(buff.atk||0)
    }),{speed:0,regen:0,mana:0,def:0,atk:0});
  }
  function tickBuffs(dt) {
    ensureProfessions();
    state.buffs.forEach(buff=>{buff.time-=dt;});
    state.buffs=state.buffs.filter(buff=>buff.time>0);
    return buffTotals();
  }
  function grantBuff(kind, quality) {
    ensureProfessions();
    const level = state.professions[kind]?.level || 1;
    const bonus = Math.max(1, Math.round(quality * (1 + level * .35)));
    const seconds = 36 + level * 4;
    const made = {
      fishing:{id:'fishing',name:'Paso de río',speed:10+bonus*3},
      cooking:{id:'cooking',name:'Plato caliente',regen:1+bonus},
      herbalism:{id:'herbalism',name:'Savia verde',mana:1+bonus},
      alchemy:{id:'alchemy',name:'Elixir estable',def:1+bonus},
      smithing:{id:'smithing',name:'Filo templado',atk:1+bonus*2}
    }[kind];
    if (!made) return;
    state.buffs = state.buffs.filter(buff=>buff.id!==made.id);
    state.buffs.push({...made,time:seconds,max:seconds});
    toast(`${made.name} durante ${seconds}s.`, 3);
  }
  let craftTimer = 0;
  let craftFrame = 0;
  let craftWaits = [];
  function closeCraft() {
    if (craftTimer) { clearInterval(craftTimer); craftTimer = 0; }
    if (craftFrame) { cancelAnimationFrame(craftFrame); craftFrame = 0; }
    craftWaits.forEach(clearTimeout); craftWaits = [];
    const layer = $('craft-layer');
    if (layer) { layer.classList.add('hidden'); layer.innerHTML = ''; }
    state.paused = false;
  }
  function waitCraft(fn, ms) { const id = setTimeout(fn, ms); craftWaits.push(id); return id; }
  function openCraftCard(title, text, body) {
    state.paused = true;
    const layer = $('craft-layer');
    layer.classList.remove('hidden');
    layer.innerHTML = `<div class="craft-card"><h2>${title}</h2><p>${text}</p>${body}</div>`;
  }
  function playSpots(title, text, onDone) {
    const total = 6;
    openCraftCard(title, text, `<div class="stir-ring" id="stir-ring">${Array.from({length:total},(_,i)=>`<button type="button" class="stir-dot" data-i="${i}"></button>`).join('')}<i class="stir-pot"></i></div><b id="stir-score">0 / ${total}</b>`);
    const dots = [...$('stir-ring').querySelectorAll('.stir-dot')];
    let step = 0, score = 0, active = -1, live = true;
    const finish = () => { if (!live) return; live = false; const ratio = score / total; closeCraft(); onDone(ratio); };
    const light = () => {
      if (!live) return;
      if (step >= total) { finish(); return; }
      active = Math.floor(Math.random() * total);
      dots.forEach((dot,index)=>dot.classList.toggle('lit', index===active));
      step += 1;
    };
    dots.forEach(dot=>dot.addEventListener('click',()=>{
      if (!live || active < 0) return;
      if (Number(dot.dataset.i)===active) { score += 1; $('stir-score').textContent = `${score} / ${total}`; playSfx('click',.12); active = -1; dots.forEach(item=>item.classList.remove('lit')); }
      else playSfx('error',.12);
    }));
    light();
    craftTimer = setInterval(light, 850);
  }
  function playTiming(title, text, tries, onDone) {
    openCraftCard(title, text, `<div class="timing-bar"><i id="timing-zone"></i><b id="timing-mark"></b></div><button class="primary-button" id="timing-hit" type="button">AHORA</button><b id="timing-score">0 / ${tries}</b>`);
    let pos = 0, dir = 1, hits = 0, used = 0, live = true;
    const mark = $('timing-mark');
    const tick = () => {
      if (!live) return;
      pos += dir * .014;
      if (pos >= 1 || pos <= 0) { dir *= -1; pos = Math.max(0, Math.min(1, pos)); }
      mark.style.left = `${pos * 100}%`;
      craftFrame = requestAnimationFrame(tick);
    };
    $('timing-hit').addEventListener('click',()=>{
      if (!live) return;
      used += 1;
      if (pos >= .38 && pos <= .62) { hits += 1; playSfx('confirm',.12); } else playSfx('error',.12);
      $('timing-score').textContent = `${hits} / ${tries}`;
      if (used >= tries) { live = false; if (craftFrame) cancelAnimationFrame(craftFrame); closeCraft(); onDone(hits / tries); }
    });
    tick();
  }
  function playSequence(title, text, labels, rounds, onDone) {
    openCraftCard(title, text, `<div class="flask-row">${labels.map((label,i)=>`<button type="button" class="flask" data-i="${i}">${label}</button>`).join('')}</div><b id="seq-order">Mira el orden</b>`);
    const buttons = [...document.querySelectorAll('#craft-layer .flask')];
    let pattern = [], input = [], round = 0, showing = true, live = true, score = 0;
    const nextRound = () => {
      if (!live) return;
      if (round >= rounds) { live = false; closeCraft(); onDone(score / rounds); return; }
      pattern = Array.from({length:3},()=>Math.floor(Math.random()*labels.length));
      input = []; showing = true; round += 1;
      $('seq-order').textContent = 'Mira…';
      let i = 0;
      const flash = () => {
        if (!live) return;
        buttons.forEach(button=>button.classList.remove('lit'));
        if (i >= pattern.length) { showing = false; $('seq-order').textContent = `Repite · ronda ${round}/${rounds}`; return; }
        buttons[pattern[i]].classList.add('lit');
        i += 1;
        waitCraft(flash, 420);
      };
      flash();
    };
    buttons.forEach(button=>button.addEventListener('click',()=>{
      if (!live || showing) return;
      const picked = Number(button.dataset.i);
      input.push(picked);
      if (picked !== pattern[input.length-1]) { playSfx('error',.12); nextRound(); return; }
      playSfx('click',.1);
      if (input.length === pattern.length) { score += 1; playSfx('confirm',.12); nextRound(); }
    }));
    nextRound();
  }
  function countItem(id) { return state.inventory.find(x=>x.id===id)?.count||0; }
  function consumeItem(id,amount=1) {
    const found=state.inventory.find(x=>x.id===id);if(!found||found.count<amount)return false;
    found.count-=amount;state.inventory=state.inventory.filter(x=>x.count>0);return true;
  }
  function recordQuest(kind,amount=1) {
    for(const quest of state.sideQuests){
      const def=questDefs.find(d=>d.id===quest.id);if(!def||quest.done||def.kind!==kind)continue;
      quest.progress=Math.min(def.goal,quest.progress+amount);
      if(quest.progress>=def.goal){quest.done=true;state.player.gold+=def.reward;state.player.xp+=def.xp;levelCheck();toast(`Encargo completado: ${def.title} · +${def.reward} oro · +${def.xp} EXP`,4);}
    }
    updateUI();saveGame();
  }
  function acceptQuest(id) {
    if(state.sideQuests.some(q=>q.id===id)||state.completedQuests.includes(id))return;
    state.sideQuests.push({id,progress:0,done:false});playSfx('page',.08);openQuestBoard();saveGame();
  }
  function openQuestBoard() {
    if(state.phase!=='game'||state.classChoicePending)return;
    state.paused=true;
    modal.innerHTML=`<div class="activity-modal book-shell"><div class="activity-head"><div><span class="eyebrow">ENCARGOS DE MARA · TABLÓN DEL CAMINO</span><h2>Pequeñas ayudas, grandes viajes</h2></div><button class="activity-close" id="activity-close">×</button></div><p class="activity-intro">Mara paga por suministros y seguridad. Puedes tener varios encargos activos a la vez; las recompensas se entregan automáticamente.</p><div class="activity-grid">${questDefs.map(d=>{const q=state.sideQuests.find(x=>x.id===d.id),done=q?.done||state.completedQuests.includes(d.id);return `<article class="activity-card"><h3>${d.title}</h3><p>${d.desc}</p><small>${done?'COMPLETADO':q?`PROGRESO ${q.progress} / ${d.goal}`:`RECOMPENSA ${d.reward} ORO · ${d.xp} EXP`}</small><button data-quest="${d.id}" ${done||q?'disabled':''}>${done?'COMPLETADO':q?'EN CURSO':'ACEPTAR ENCARGO'}</button></article>`}).join('')}</div><p class="activity-tip">Consejo: la pesca sube de nivel con cada captura. Más nivel mejora la posibilidad de encontrar peces raros.</p></div>`;
    $('activity-close').addEventListener('click',closeActivity);modal.querySelectorAll('[data-quest]').forEach(b=>b.addEventListener('click',()=>acceptQuest(b.dataset.quest)));focusMenuDefault();
  }
  let bookBusy = false;
  function turnBookPage(root) {
    if (!root) return;
    root.classList.remove('turning');
    void root.offsetWidth;
    root.classList.add('turning');
    playSfx('page', .1);
    window.setTimeout(() => root.classList.remove('turning'), 760);
  }
  function closeBookShell(shell, done) {
    if (!shell || bookBusy) { done(); return; }
    bookBusy = true;
    shell.classList.add('is-closing');
    playSfx('close', .14);
    window.setTimeout(() => { bookBusy = false; done(); }, 720);
  }
  function closeActivity(){
    const shell = modal.querySelector('.book-shell');
    closeBookShell(shell, () => { modal.innerHTML=''; state.paused=false; });
  }
  function focusMenuDefault() {
    const preferred=document.querySelector('#modal-layer [data-class]:not(:disabled),#modal-layer [data-quest]:not(:disabled),#modal-layer [data-recipe]:not(:disabled),#modal-layer #open-recipes,#modal-layer #resume-button,#modal-layer #help-close,#inventory-overlay:not(.hidden) [data-use],#inventory-overlay:not(.hidden) [data-unequip],#inventory-overlay:not(.hidden) #hero-name-save');
    const fallback=document.querySelector('#modal-layer button:not(:disabled),#inventory-overlay:not(.hidden) button:not(:disabled)');
    (preferred||fallback)?.focus({preventScroll:true});
  }
  function moveMenuFocus(direction) {
    const buttons=[...document.querySelectorAll('#modal-layer button:not(:disabled),#inventory-overlay:not(.hidden) button:not(:disabled)')].filter(button=>button.getClientRects().length);
    if(!buttons.length)return;
    let index=buttons.indexOf(document.activeElement);
    if(index<0)index=direction==='up'||direction==='left'?0:-1;
    index=(index+(direction==='up'||direction==='left'?-1:1)+buttons.length)%buttons.length;
    buttons[index].focus({preventScroll:true});
  }
  function closeMenuFromPad() {
    if(!inventoryOverlay.classList.contains('hidden')){toggleInventory();return;}
    const close=$('activity-close')||$('help-close')||$('resume-button')||$('ending-continue');
    if(close){close.click();return;}
    if(state.phase==='game'&&state.paused)togglePause();
  }
  function openProfessionMenu() {
    if(state.phase!=='game'||state.classChoicePending)return;
    ensureProfessions();
    state.paused=true;
    const prof=state.professions;
    const card=(title,level,xp,text)=>`<article class="activity-card"><h3>${title} · nivel ${level}</h3><p>${text}</p><small>${xp} / ${level*60} EXP</small></article>`;
    modal.innerHTML=`<div class="activity-modal book-shell"><div class="activity-head"><div><span class="eyebrow">OFICIOS · CAMPAMENTO DE MARA</span><h2>Aprende haciendo</h2></div><button class="activity-close" id="activity-close">×</button></div><p class="activity-intro">Cada oficio se hace en el mundo y deja un beneficio temporal. La orilla, el fogón, las plantas, el caldero y el yunque están en el campamento.</p><div class="activity-grid">${card('Pesca',prof.fishing.level,prof.fishing.xp,'En la orilla, espera el tirón y detén la marca en la franja verde. Paso de río aumenta la velocidad.')}${card('Cocina',prof.cooking.level,prof.cooking.xp,'Elige la receta y pulsa las chispas alrededor del caldero. Plato caliente regenera vida.')}${card('Herbolistería',prof.herbalism.level,prof.herbalism.xp,'Cosecha el brote que se enciende. Savia verde regenera maná.')}${card('Alquimia',prof.alchemy.level,prof.alchemy.xp,'En el caldero morado, repite el orden de los frascos. Elixir estable sube la defensa.')}${card('Herrería',prof.smithing.level,prof.smithing.xp,'En el yunque, golpea cuando la marca cruce el centro. Filo templado sube el ataque.')}</div></div>`;
    $('activity-close').addEventListener('click',closeActivity);focusMenuDefault();
  }
  function openCookingMenu() {
    state.paused=true;
    const fish=state.inventory.find(x=>x.id.startsWith('fish_'));
    const recipes=[
      {id:'grilled_fish',name:'Pescado a la brasa',desc:'Pescado ×1 + hierba ×1 · restaura 75 de vida.',cost:()=>!!fish&&countItem('herb')>=1,craft:()=>{consumeItem(fish.id);consumeItem('herb');}},
      {id:'hearty_stew',name:'Estofado del viajero',desc:'Pescado ×1 + hierbas ×2 · restaura vida y maná.',cost:()=>!!fish&&countItem('herb')>=2,craft:()=>{consumeItem(fish.id);consumeItem('herb',2);}},
      {id:'herbal_skewer',name:'Brocheta silvestre',desc:'Hongos ×2 · restaura 45 de vida.',cost:()=>countItem('mushroom')>=2,craft:()=>consumeItem('mushroom',2)}
    ];
    modal.innerHTML=`<div class="activity-modal book-shell"><div class="activity-head"><div><span class="eyebrow">FOGÓN · RECETAS DE ASTERIA</span><h2>¿Qué cocinamos?</h2></div><button class="activity-close" id="activity-close">×</button></div><p class="activity-intro">Cada receta aumenta tu oficio de cocina. Puedes comer los platos desde la mochila o los espacios rápidos.</p><div class="activity-grid">${recipes.map(r=>`<article class="activity-card"><h3>${r.name}</h3><p>${r.desc}</p><small>${r.cost()?'INGREDIENTES DISPONIBLES':'FALTAN INGREDIENTES'}</small><button data-recipe="${r.id}" ${r.cost()?'':'disabled'}>REVOLVER</button></article>`).join('')}</div><p class="activity-tip">Mochila: ${state.inventory.map(x=>`${itemInfo[x.id]?.name||x.id} ×${x.count}`).join(' · ')||'vacía'}</p></div>`;
    $('activity-close').addEventListener('click',closeActivity);
    modal.querySelectorAll('[data-recipe]').forEach(b=>b.addEventListener('click',()=>{
      const r=recipes.find(x=>x.id===b.dataset.recipe);if(!r||!r.cost())return;
      modal.innerHTML='';
      playSpots('Revuelve el caldo','Pulsa solo la chispa encendida.',quality=>{
        if(quality<.34){toast('Se te quemó el guiso.');professionXp('cooking',6);return;}
        if(!r.cost()){toast('Ya no tienes los ingredientes.');return;}
        r.craft();addItem(r.id,1);professionXp('cooking',24);grantBuff('cooking',quality);recordQuest('cook');playSfx('cook',.1);
        toast(`Preparaste ${itemInfo[r.id].name}.`);updateUI();saveGame();
      });
    }));focusMenuDefault();
  }
  function openWorldMap() {
    if(state.phase!=='game'||state.classChoicePending)return;
    state.paused=true;
    modal.innerHTML=`<div class="map-modal book-shell"><div class="activity-head"><div><span class="eyebrow">ASTERIA · MAPA DEL MUNDO</span><h2>Cuatro regiones, un camino</h2></div><button class="activity-close" id="activity-close">×</button></div><div class="map-canvas-wrap"><canvas id="world-map" width="800" height="600"></canvas></div><div class="map-legend"><span style="--legend:#738e62">Praderas · Nv. 1–5</span><span style="--legend:#40584c">Bosque · Nv. 6–12</span><span style="--legend:#9ab5c2">Cumbres · Nv. 13–20</span><span style="--legend:#a96c4d">Ceniza · Nv. 21–30</span><span style="--legend:#f2d783">Tú estás aquí</span></div><p class="activity-tip">Los caminos centrales conectan todos los biomas. La dificultad sube lejos de las praderas.</p></div>`;
    $('activity-close').addEventListener('click',closeActivity);drawWorldMap();focusMenuDefault();
  }
  function drawWorldMap() {
    const map=$('world-map');if(!map)return;const c=map.getContext('2d');
    c.fillStyle='#182027';c.fillRect(0,0,800,600);c.fillStyle='#667f55';c.fillRect(24,24,376,276);c.fillStyle='#374e45';c.fillRect(400,24,376,276);c.fillStyle='#91a8b3';c.fillRect(24,300,376,276);c.fillStyle='#a46149';c.fillRect(400,300,376,276);
    c.globalAlpha=.55;c.fillStyle='#c6b291';c.fillRect(24,285,752,29);c.fillRect(386,24,29,552);c.fillRect(24,142,376,17);c.globalAlpha=1;
    for(let i=0;i<180;i++){const x=32+hash(i,88)*735,y=32+hash(i,99)*535;c.fillStyle=i%3?'#d4d1a5':'#273d35';c.globalAlpha=.24;c.fillRect(x,y,2+hash(i,77)*4,2+hash(i,66)*4);}c.globalAlpha=1;
    const labels=[['PRADERAS DEL RENACER','Nv. 1–5',212,116],['BOSQUE SUSURRANTE','Nv. 6–12',588,116],['CUMBRES DEL HIELO','Nv. 13–20',212,426],['DESIERTO DE CENIZA','Nv. 21–30',588,426]];
    c.textAlign='center';for(const [name,lv,x,y] of labels){c.fillStyle='#f4eee1';c.font='bold 14px Manrope';c.fillText(name,x,y);c.fillStyle='#d0c59f';c.font='12px DM Mono';c.fillText(lv,x,y+23);}
    c.fillStyle='#ffe795';c.beginPath();c.arc(24+state.player.x/MAP_W*752,24+state.player.y/MAP_H*552,8,0,Math.PI*2);c.fill();c.strokeStyle='#17141a';c.lineWidth=3;c.stroke();
    c.fillStyle='#f2d783';c.beginPath();c.arc(24+3620/MAP_W*752,24+1536/MAP_H*552,5,0,Math.PI*2);c.fill();
  }

  function addItem(id, amount = 1) {
    if (id === 'gold') { state.player.gold += amount; return; }
    if (id === 'ether_shard') { state.shards += amount; }
    const found = state.inventory.find(x => x.id === id);
    if (found) found.count += amount; else state.inventory.push({ id, count: amount });
  }
  function giveLoot(id, amount = 1) {
    addItem(id, amount);
    const name = itemInfo[id]?.name || id;
    toast(id === 'gold' ? `+${amount} monedas` : `Obtuviste ${name}${amount > 1 ? ` ×${amount}` : ''}`);
    if (id === 'moonblade' && !state.equipment.weapon) { equip('weapon', 'moonblade'); }
    if (id === 'rift_charm' && !state.equipment.relic) { equip('relic', 'rift_charm'); }
    updateUI(); saveGame();
  }
  function equip(slot, id) {
    const existing = state.equipment[slot];
    if (existing) addItem(existing, 1);
    state.equipment[slot] = id;
    const item = state.inventory.find(x => x.id === id);
    if (item) { item.count--; if (item.count <= 0) state.inventory = state.inventory.filter(x => x !== item); }
    if (id === 'moonblade') state.player.atk += 14;
    if (id === 'rift_charm') state.player.def += 5;
    if (existing === 'moonblade') state.player.atk -= 14;
    if (existing === 'rift_charm') state.player.def -= 5;
    toast(`${itemInfo[id].name} equipado.`); updateUI(); saveGame();
  }
  function openChest(chest) {
    if (chest.opened) return;
    chest.opened = true; state.opened++;
    playSfx('chest',.12);
    for (const [id, amount] of chest.loot) addItem(id, amount);
    const treasure = chest.loot.map(([id, amount]) => id === 'gold' ? `${amount} oro` : `${itemInfo[id]?.name || id}${amount > 1 ? ` ×${amount}` : ''}`).join(' · ');
    toast(`Cofre abierto: ${treasure}`, 3.5);
    if (chest.loot.some(x => x[0] === 'moonblade') && !state.equipment.weapon) equip('weapon', 'moonblade');
    if (chest.loot.some(x=>x[0]==='gold'))playSfx('coins',.12);
    if (state.shards >= 3) activateGuardian();
    updateUI(); saveGame();
  }
  function activateGuardian() {
    if (state.bossSpawned) return;
    state.bossSpawned = true; state.boss = makeEnemy('guardian', 3660, 1536, 8, 'meadow');
    toast('Tres fragmentos reaccionan. El guardián del portal ha despertado.', 3.3);
  }
  function targetNear() {
    const p=state.player,candidates=[];
    const add=(type,x,y,ref,radius=66)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<radius)candidates.push({type,x,y,ref,d});};
    for(const c of state.chests)if(!c.opened)add('chest',c.x,c.y,c,62);
    for(const node of state.resources)if(!node.taken)add('resource',node.x,node.y,node,58);
    for(const spot of fishingSpots)add('fish',spot.x,spot.y,spot,66);
    add('elder',620,1470,null,74);
    cookStations.forEach((spot,i)=>add('cook',spot.x,spot.y,{...spot,id:i},65));
    alchemyStations.forEach(spot=>add('alchemy',spot.x,spot.y,spot,65));
    smithStations.forEach(spot=>add('smith',spot.x,spot.y,spot,65));
    add('portal',3620,1536,null,75);
    return candidates.sort((a,b)=>a.d-b.d)[0]||null;
  }
  function interact() {
    if (state.phase !== 'game' || state.paused || state.respawning || inventoryOverlay.classList.contains('hidden') === false) return;
    if(state.fishing?.active){if(state.fishing.biteWindow>0)catchFish();else{state.fishing=null;toast('Guardaste la caña.');}return;}
    const target = targetNear();
    if (!target) { playSfx('error', .12); toast('No hay nada con lo que interactuar cerca.'); return; }
    if (target.type === 'chest') openChest(target.ref);
    if (target.type === 'resource') gatherNode(target.ref);
    if (target.type === 'fish') castLine(target.ref);
    if (target.type === 'cook') openCookingMenu();
    if (target.type === 'alchemy') beginAlchemy();
    if (target.type === 'smith') beginSmith();
    if (target.type === 'elder') openQuestBoard();
    if (target.type === 'portal') {
      if (!state.bossDefeated) { toast(state.shards < 3 ? `El portal necesita ${3-state.shards} fragmento${state.shards === 2 ? '' : 's'} más.` : 'El guardián sigue protegiendo el umbral.'); return; }
      finishGame();
    }
  }
  function gatherNode(node) {
    if(node.taken)return;
    if(node.type==='ore'){
      node.taken=true;addItem('ore',1);professionXp('smithing',8);recordQuest('gather:ore',1);playSfx('gather',.08);
      toast('Sacaste mineral. Llévalo al yunque.');updateUI();saveGame();return;
    }
    playSpots('Cosecha la planta','Pulsa el brote que se enciende.',quality=>{
      if(node.taken)return;
      if(quality<.34){toast('La planta se te escapó.');professionXp('herbalism',4);return;}
      node.taken=true;
      const amount=node.type==='herb'?1+Math.floor(Math.random()*2):1;
      addItem(node.type,amount);professionXp('herbalism',16);grantBuff('herbalism',quality);recordQuest(`gather:${node.type}`,amount);playSfx('gather',.08);
      toast(`Cosechaste ${itemInfo[node.type]?.name||node.type}${amount>1?` ×${amount}`:''}.`);updateUI();saveGame();
    });
  }
  function beginAlchemy() {
    if(countItem('herb')<1||countItem('mushroom')<1){toast('El caldero pide 1 hierba y 1 hongo.');return;}
    playSequence('Mezcla el elixir','Repite el orden de los frascos.',['VERDE','AZUL','ROJO'],2,quality=>{
      if(quality<.5){toast('La mezcla se echó a perder.');professionXp('alchemy',6);return;}
      if(countItem('herb')<1||countItem('mushroom')<1){toast('Te faltan ingredientes.');return;}
      consumeItem('herb');consumeItem('mushroom');addItem('moonleaf',1);professionXp('alchemy',24);grantBuff('alchemy',quality);recordQuest('alchemy');playSfx('confirm',.12);
      toast('El elixir quedó estable. También obtuviste una hoja lunar.');updateUI();saveGame();
    });
  }
  function beginSmith() {
    if(countItem('ore')<1){toast('El yunque necesita 1 mineral.');return;}
    playTiming('Templa el filo','Golpea cuando la marca cruce la franja verde.',4,quality=>{
      if(quality<.5){toast('El golpe salió torcido. El mineral sigue en la mochila.');professionXp('smithing',6);return;}
      if(countItem('ore')<1){toast('Ya no tienes mineral.');return;}
      consumeItem('ore');professionXp('smithing',26);grantBuff('smithing',quality);recordQuest('smith');playSfx('hit',.12);
      toast('El filo quedó templado.');updateUI();saveGame();
    });
  }
  function castLine(spot) {
    state.fishing={active:true,zone:spot.zone,biteIn:2.6+Math.random()*3.3,biteWindow:0,x:state.player.x,y:state.player.y,spotX:spot.x,spotY:spot.y};
    const aimX=spot.x-state.player.x, aimY=spot.y-state.player.y, aim=Math.hypot(aimX,aimY)||1;
    state.player.faceX=aimX/aim; state.player.faceY=aimY/aim;
    playSfx('cast',.08);toast('Lanzaste la caña. Espera el tirón…',2.7);
  }
  function catchFish(quality = .7) {
    if(!state.fishing?.active)return;
    const zone=zones.find(z=>z.id===state.fishing.zone)||zoneAt(state.player.x,state.player.y);
    let fish=zone.id==='frost'?'fish_frost':zone.id==='ash'?'fish_ash':Math.random()<.22+state.professions.fishing.level*.025?'fish_silver':'fish_river';
    if(zone.id==='gloam'&&Math.random()<.22)fish='fish_silver';
    addItem(fish,1);state.fishing=null;professionXp('fishing',18);grantBuff('fishing',quality);recordQuest('fish');playSfx('coins',.09);
    toast(`¡Buena captura! ${itemInfo[fish].name}.`);updateUI();saveGame();
  }
  function finishGame() {
    state.phase = 'ending'; state.paused = true; saveGame();
    modal.innerHTML = `<div class="ending-card book-shell"><span class="eyebrow">ASTERIA · PRIMER ARCO COMPLETADO</span><h2>El portal se abre</h2><p>La grieta deja de consumir las praderas. Al cruzar el umbral, una voz conocida se filtra desde el otro lado.</p><div class="story-quote">ELYA: «Tu poder no debería existir. Por eso tendremos que averiguar quién lo puso en esa ruleta.»</div><p>El primer portal está a salvo. Tu aventura continúa por las otras regiones de Asteria.</p><button class="primary-button" id="ending-continue">SEGUIR EXPLORANDO</button></div>`;
    $('ending-continue').addEventListener('click', () => { modal.innerHTML = ''; state.phase = 'game'; state.paused = false; toast('Próximo destino: las ruinas del cielo.'); });focusMenuDefault();
  }

  function attack() {
    if (state.phase !== 'game' || state.paused || state.respawning || state.attackCd > 0 || !inventoryOverlay.classList.contains('hidden')) return;
    state.attackCd = .48;
    state.swingTimer = .42;
    playSfx('attack', .08);
    const p = state.player; let target = null, best = 102;
    const all = [...state.enemies, ...(state.boss ? [state.boss] : [])];
    for (const e of all) {
      if (!e.alive) continue;
      const dx=e.x-p.x, dy=e.y-p.y, d=Math.hypot(dx,dy);
      const dot = d ? (dx*p.faceX+dy*p.faceY)/d : 1;
      if (d < best && (dot > -.25 || d < 50)) { target=e; best=d; }
    }
    if (target) {
      playSfx('hit',.1);
      let damage = p.atk + buffTotals().atk + Math.floor(Math.random()*7);
      if (state.timeLeft > 0) damage = Math.floor(damage * 3.5);
      if (state.chosenPower.id === 'hero' && state.heroBoost > 0) damage *= 3;
      target.hp -= damage; target.hitFlash = .18;
      const d = Math.max(1, Math.hypot(target.x-p.x,target.y-p.y)); target.x += (target.x-p.x)/d * 19; target.y += (target.y-p.y)/d*19;
      floatText(target.x, target.y-30, `-${damage}`, '#ffe3a5');
      skillEffect(target.x, target.y - 8, 26, '#ffe3a5', 'hit');
      if (target.hp <= 0) defeatEnemy(target);
    }
    updateUI();
  }
  const floating = [];
  function floatText(x,y,text,color) { floating.push({x,y,text,color,life:.8}); }
  function defeatEnemy(enemy) {
    if (!enemy.alive) return;
    enemy.alive = false; enemy.dying = (slimeLook[enemy.type] || sideSheets[enemy.type]) ? .8 : 0; state.kills++; noteSeen(enemy.type);
    if (enemy.type !== 'guardian') enemy.respawnAt = state.elapsed + 24 + Math.random() * 12;
    if (enemy.type === 'guardian') {
      state.bossDefeated = true; state.portalOpen = true; state.player.xp += 200; state.player.gold += 220;
      giveLoot('rift_charm',1);
      toast('Guardián derrotado. El portal está abierto: pulsa E.', 3.2);
    } else {
      const xp = enemy.xp||28; state.player.xp += xp; state.player.gold += 7 + Math.floor(Math.random()*9);
      toast(`${monsterInfo[enemy.type]?.name||'Monstruo'} derrotado · +${xp} EXP`);
      recordQuest('kill');
      if (Math.random() < .1) giveLoot('ether_shard', 1);
      else if (Math.random() < .18) giveLoot('potion',1);
    }
    levelCheck(); updateUI(); saveGame();
  }
  function levelCheck() {
    if(state.classChoicePending)return;
    while (state.player.xp >= state.player.level * 100) {
      state.player.xp -= state.player.level * 100; state.player.level++;
      state.player.maxHp += 18; state.player.maxMp += 8; state.player.atk += 3; state.player.def += 1;
      state.player.hp = state.player.maxHp; state.player.mp = state.player.maxMp;
      state.levelBanner = { level: state.player.level, life: 2.4 };
      document.querySelector('.stat-row')?.classList.add('is-up');
      window.setTimeout(() => document.querySelector('.stat-row')?.classList.remove('is-up'), 900);
      playSfx('confirm', .2);
      toast(`Nivel ${state.player.level}: +18 vida, +8 maná, +3 ataque y +1 defensa.`, 3.2);
      if(state.player.level>=5&&!state.classId){openClassSelection();return;}
    }
  }
  function openClassSelection() {
    if(state.phase!=='game'||state.classId||state.classChoicePending)return;
    state.paused=true;state.classChoicePending=true;
    modal.innerHTML=`<div class="class-modal book-shell"><span class="eyebrow">NIVEL 5 · ESPECIALIZACIÓN</span><h2>Elige tu clase</h2><p>Tu poder de la ruleta sigue siendo tuyo. La clase añade un estilo de combate y tres técnicas que se desbloquean en los niveles 5, 7 y 10. Esta decisión es permanente.</p><div class="class-choice-grid">${Object.entries(classes).map(([id,c])=>`<article class="class-choice" style="--class-accent:${c.color}"><div class="class-choice-mark">${c.icon}</div><h3>${c.name}</h3><p>${c.description}</p><small>RASGO · ${c.passive}</small><ul>${c.skills.map(skill=>`<li><b>Nv. ${skill.level} · ${skill.name}</b><span>${skill.desc}</span></li>`).join('')}</ul><button data-class="${id}">ELEGIR ${c.title.toUpperCase()}</button></article>`).join('')}</div><div class="class-choice-foot">CONTROLES · ↑ / ↓ O STICK PARA ELEGIR · A / ENTER CONFIRMA</div></div>`;
    modal.querySelectorAll('[data-class]').forEach(button=>button.addEventListener('click',()=>chooseClass(button.dataset.class)));
    focusMenuDefault();
  }
  function chooseClass(id) {
    const chosen=classes[id];if(!chosen||!state.classChoicePending)return;
    state.classId=id;state.classChoicePending=false;state.paused=false;modal.innerHTML='';
    if(id==='arcanist'){state.player.maxMp+=25;state.player.mp=Math.min(state.player.maxMp,state.player.mp+25);}
    if(id==='duelist'){state.player.atk+=4;state.player.speed+=14;}
    if(id==='guardian'){state.player.maxHp+=22;state.player.hp=Math.min(state.player.maxHp,state.player.hp+22);state.player.def+=2;}
    playSfx('page',.1);toast(`${chosen.title}: ${chosen.passive}. Técnica inicial desbloqueada.`,4);
    updateUI();saveGame();levelCheck();
  }
  function livingEnemies() { return [...state.enemies.filter(enemy=>enemy.alive),...(state.boss?.alive?[state.boss]:[])]; }
  function skillEffect(x,y,radius,color,kind) {
    const life = kind && kind !== 'ring' ? .85 : .48;
    state.skillEffects.push({ x, y, radius, color, kind: kind || 'ring', life, maxLife: life, scale: kind === 'hit' ? 2.5 : 2.15 });
  }
  function hitWithSkill(enemy,damage,color,freeze=0,knockback=0) {
    if(!enemy.alive)return;
    enemy.hp-=damage;enemy.hitFlash=.24;if(freeze)enemy.frozen=Math.max(enemy.frozen||0,freeze);
    if(knockback){const d=Math.max(1,Math.hypot(enemy.x-state.player.x,enemy.y-state.player.y));enemy.x+=(enemy.x-state.player.x)/d*knockback;enemy.y+=(enemy.y-state.player.y)/d*knockback;}
    floatText(enemy.x,enemy.y-30,`-${damage}`,color);if(enemy.hp<=0)defeatEnemy(enemy);
  }
  function useClassSkill(index) {
    if(state.phase!=='game'||state.paused||state.respawning||!inventoryOverlay.classList.contains('hidden'))return;
    const player=state.player,chosen=classes[state.classId],skill=chosen?.skills[index];
    if(!skill){toast(`Elige una clase al nivel 5 para desbloquear técnicas.`);return;}
    if(player.level<skill.level){toast(`${skill.name} se desbloquea en el nivel ${skill.level}.`);return;}
    if(state.classSkillCooldowns[index]>0){toast(`${skill.name}: espera ${Math.ceil(state.classSkillCooldowns[index])} s.`);return;}
    if(player.mp<skill.mana){toast(`Necesitas ${skill.mana} de maná para ${skill.name}.`);return;}
    const enemies=livingEnemies(),near=(radius)=>enemies.filter(enemy=>Math.hypot(enemy.x-player.x,enemy.y-player.y)<=radius);
    if(['arc-prison','arc-rain','duel-blades','guard-wave'].includes(skill.id)){
      const radius=skill.id==='arc-prison'?310:skill.id==='arc-rain'?850:skill.id==='duel-blades'?230:270;
      if(!near(radius).length){toast('No hay enemigos al alcance de esa técnica.');return;}
    }
    player.mp-=skill.mana;state.classSkillCooldowns[index]=skill.cooldown;
    if(skill.id==='arc-bolt'){
      state.projectiles.push({x:player.x+player.faceX*24,y:player.y-14+player.faceY*24,vx:player.faceX*520,vy:player.faceY*520,life:1.25,radius:20,damage:88+player.level*9,color:'#c69aff',kind:'haste'});
      toast('Orbe de éter: apunta y lánzalo.');playSfx('cast',.11);
    }else if(skill.id==='arc-prison'){
      skillEffect(player.x,player.y,285,'#b39bff','shield');for(const enemy of near(285))hitWithSkill(enemy,64+player.level*7,'#dfc7ff',2.4);
      toast('Prisión astral: los enemigos quedan suspendidos.');playSfx('page',.12);
    }else if(skill.id==='arc-rain'){
      const targets=near(850);for(const enemy of targets){hitWithSkill(enemy,130+player.level*12,'#f4d18a');skillEffect(enemy.x,enemy.y-8,34,'#eed6ff','bolt');}
      player.hp=Math.min(player.maxHp,player.hp+28);toast(`Lluvia de estrellas · ${targets.length} objetivos alcanzados.`);playSfx('page',.15);
    }else if(skill.id==='duel-dash'){
      const startX=player.x,startY=player.y;let endX=startX,endY=startY;
      for(let step=18;step<=300;step+=18){const nx=Math.max(45,Math.min(MAP_W-45,startX+player.faceX*step)),ny=Math.max(100,Math.min(MAP_H-90,startY+player.faceY*step));if(collides(nx,ny))break;endX=nx;endY=ny;}
      const distanceToPath=(enemy)=>{const vx=endX-startX,vy=endY-startY,len2=vx*vx+vy*vy;if(!len2)return Math.hypot(enemy.x-startX,enemy.y-startY);const t=Math.max(0,Math.min(1,((enemy.x-startX)*vx+(enemy.y-startY)*vy)/len2));return Math.hypot(enemy.x-(startX+t*vx),enemy.y-(startY+t*vy));};
      player.x=endX;player.y=endY;state.invulnerable=Math.max(state.invulnerable,.45);skillEffect(endX,endY-8,76,'#ffd29a','hit');
      for(const enemy of enemies)if(distanceToPath(enemy)<78)hitWithSkill(enemy,76+player.level*12,'#ffe0af',0,35);
      toast('Corte relámpago: atraviesas el campo con un tajo.');playSfx('attack',.14);
    }else if(skill.id==='duel-blades'){
      skillEffect(player.x,player.y,235,'#f6ba87','haste');for(const enemy of near(230))hitWithSkill(enemy,90+player.level*11,'#ffd2a2',0,60);
      toast('Danza de hojas: una espiral de acero te rodea.');playSfx('attack',.16);
    }else if(skill.id==='duel-counter'){
      state.invulnerable=Math.max(state.invulnerable,3.1);skillEffect(player.x,player.y,250,'#ffe1ae','buff');
      for(const enemy of near(250))hitWithSkill(enemy,150+player.level*14,'#fff0c8',.7,75);
      toast('Contraataque perfecto: el siguiente golpe no te alcanza.');playSfx('attack',.16);
    }else if(skill.id==='guard-shield'){
      state.barrierHp=100+player.level*12;state.barrierTimer=9;skillEffect(player.x,player.y,72,'#98ead6','shield');
      toast(`Escudo de bastión · ${Math.round(state.barrierHp)} de barrera.`);playSfx('page',.12);
    }else if(skill.id==='guard-wave'){
      skillEffect(player.x,player.y,270,'#8fe0cf','boom');for(const enemy of near(270))hitWithSkill(enemy,102+player.level*12,'#aaf4e3',1.8,28);
      toast('Onda sísmica: el suelo detiene a tus enemigos.');playSfx('attack',.13);
    }else if(skill.id==='guard-oath'){
      player.hp=Math.min(player.maxHp,player.hp+72);state.barrierHp=150;state.barrierTimer=7;state.guardianResolve=10;
      skillEffect(player.x,player.y-10,100,'#a5e7d5','heal');toast('Juramento de roca: recuperas vida y refuerzas tu defensa.');playSfx('page',.14);
    }
    updateUI();saveGame();
  }
  function updateSkillEffects(dt) {
    for(const projectile of state.projectiles){
      projectile.life-=dt;projectile.x+=projectile.vx*dt;projectile.y+=projectile.vy*dt;
      if(collides(projectile.x,projectile.y)){projectile.life=0;continue;}
      const target=livingEnemies().find(enemy=>Math.hypot(enemy.x-projectile.x,enemy.y-projectile.y)<projectile.radius+(enemy.type==='guardian'?25:15));
      if(target){hitWithSkill(target,projectile.damage,projectile.color);skillEffect(projectile.x,projectile.y,30,projectile.color,'boom');projectile.life=0;}
    }
    state.projectiles=state.projectiles.filter(projectile=>projectile.life>0);
    for(const effect of state.skillEffects)effect.life-=dt;
    state.skillEffects=state.skillEffects.filter(effect=>effect.life>0);
  }
  function usePower() {
    if (state.phase !== 'game' || state.paused || state.respawning || !state.chosenPower || state.powerCd > 0 || !inventoryOverlay.classList.contains('hidden')) return;
    const all = [...state.enemies.filter(e=>e.alive), ...(state.boss?.alive ? [state.boss] : [])];
    const clearSmall = () => state.enemies.filter(e=>e.alive).forEach(e=>{ e.hp=0; defeatEnemy(e); });
    const strikeAll = (dmg=120) => all.forEach(e=>{ e.hp-=dmg; e.hitFlash=.4; if(e.hp<=0) defeatEnemy(e); else floatText(e.x,e.y-30,`-${dmg}`,'#e5caff'); });
    const lootAll = () => { let count=0; for(const c of state.chests) if(!c.opened){ openChest(c); count++; } if(!count) toast('Ya encontraste todo el botín descubierto.'); };
    switch(state.chosenPower.id) {
      case 'admin': clearSmall(); if(state.boss?.alive){state.boss.hp-=200;floatText(state.boss.x,state.boss.y-35,'SYSTEM DELETE','#fff0a5');if(state.boss.hp<=0)defeatEnemy(state.boss);} toast('SISTEMA: todos los monstruos menores han sido borrados.'); break;
      case 'loot': lootAll(); break;
      case 'time': state.frozen=9; state.timeLeft=9; state.player.hp=state.player.maxHp; state.player.mp=state.player.maxMp; all.forEach(e=>e.frozen=9); toast('El tiempo se detiene. Vida y maná completos.'); break;
      case 'hero': strikeAll(150); state.heroBoost=8; toast('Protagonismo absoluto: estrellas y defensa divina.'); break;
      case 'void': {
        const ox=state.player.x, oy=state.player.y; state.player.x=Math.max(70,Math.min(MAP_W-70,ox+state.player.faceX*450)); state.player.y=Math.max(100,Math.min(MAP_H-100,oy+state.player.faceY*450));
        for(const e of all) if(Math.hypot(e.x-(ox+state.player.faceX*220),e.y-(oy+state.player.faceY*220))<280){e.hp-=180;floatText(e.x,e.y-25,'VOID CUT','#d5b6ff');if(e.hp<=0)defeatEnemy(e);}
        state.invulnerable=1.4; toast('Un corte en el espacio. Apareces 450 metros más allá.'); break;
      }
      case 'clone': state.cloneTimer=14; state.cloneHit=0; toast('Tu otro yo acaba de llegar.'); break;
      case 'rewrite': state.player.hp=state.player.maxHp;state.player.mp=state.player.maxMp;strikeAll(75);state.invulnerable=2;toast('El final se reescribe.');break;
      case 'chaos': strikeAll(110);lootAll();state.player.hp=state.player.maxHp;state.player.mp=state.player.maxMp;toast('Probabilidad imposible: caos completo.');break;
    }
    playSfx('page',.09);
    state.powerCd = 27;
    if (state.shards >= 3) activateGuardian();
    updateUI(); saveGame();
  }
  function useItem(id) {
    const item = state.inventory.find(x=>x.id===id); if(!item) return;
    const heals={potion:55,grilled_fish:75,herbal_skewer:45};
    if (heals[id]) { if(state.player.hp>=state.player.maxHp){toast('Tu vida ya está completa.');return;} state.player.hp=Math.min(state.player.maxHp,state.player.hp+heals[id]); item.count--; skillEffect(state.player.x,state.player.y-18,40,'#b6ffd0','heal'); toast(`${itemInfo[id].name}: vida restaurada.`); }
    else if (id==='hearty_stew') {if(state.player.hp>=state.player.maxHp&&state.player.mp>=state.player.maxMp){toast('Vida y maná ya están completos.');return;}state.player.hp=Math.min(state.player.maxHp,state.player.hp+90);state.player.mp=Math.min(state.player.maxMp,state.player.mp+45);item.count--;skillEffect(state.player.x,state.player.y-18,46,'#ffe1a8','buff');toast('Estofado del viajero: vida y maná restaurados.');}
    else if (id==='moonleaf') { state.player.mp=Math.min(state.player.maxMp,state.player.mp+20); item.count--; skillEffect(state.player.x,state.player.y-18,36,'#c9b6ff','shield'); toast('La hoja lunar restaura 20 de maná.'); }
    else if (itemInfo[id]?.gear) { equip(itemInfo[id].gear && id==='moonblade'?'weapon':'relic',id); return; }
    state.inventory=state.inventory.filter(x=>x.count>0); renderInventory(); updateUI(); saveGame();
  }
  function useQuickSlot(index) {
    const item=state.inventory.filter(x=>itemInfo[x.id]?.consumable)[index];
    if(item)useItem(item.id);
  }
  function toggleInventory() {
    if(state.phase!=='game'||state.paused) return;
    const opening=inventoryOverlay.classList.contains('hidden');
    if(opening){inventoryOverlay.classList.remove('hidden');renderInventory('objects');playSfx('open',.16);focusMenuDefault();}
    else closeBookShell(inventoryOverlay.querySelector('.book-shell'), () => inventoryOverlay.classList.add('hidden'));
  }
  function renderInventory(tab='objects') {
    const host=$('inventory-content'); const tabs=[...document.querySelectorAll('.inventory-tabs button')];
    const book = inventoryOverlay.querySelector('.book-shell');
    const nextIndex = tab === 'gear' ? 1 : tab === 'stats' ? 2 : 0;
    const changed = tabs.some((b, i) => b.classList.contains('selected') !== (i === nextIndex));
    tabs.forEach((b,i)=>b.classList.toggle('selected', i === nextIndex));
    if (changed && book) turnBookPage(book);
    $('inventory-count').textContent=state.inventory.reduce((a,x)=>a+x.count,0);
    if(tab==='gear') {
      const weapon=state.equipment.weapon, relic=state.equipment.relic;
      host.innerHTML=`<div class="inventory-item rare"><span class="item-symbol">⚔</span><strong>${weapon?itemInfo[weapon].name:'Puños de otro mundo'}</strong><small>Arma equipada · ATQ ${state.player.atk}</small>${weapon?'<button data-unequip="weapon">QUITAR</button>':'<small>Tu arma inicial.</small>'}</div><div class="inventory-item rare"><span class="item-symbol">◈</span><strong>${relic?itemInfo[relic].name:'Espacio vacío'}</strong><small>Reliquia equipada · DEF ${state.player.def}</small>${relic?'<button data-unequip="relic">QUITAR</button>':'<small>Encuentra una reliquia en Asteria.</small>'}</div>`;
      host.querySelectorAll('[data-unequip]').forEach(b=>b.addEventListener('click',()=>{const slot=b.dataset.unequip,id=state.equipment[slot];state.equipment[slot]=null;addItem(id,1);if(id==='moonblade')state.player.atk-=14;if(id==='rift_charm')state.player.def-=5;renderInventory('gear');updateUI();saveGame();}));focusMenuDefault();
      return;
    }
    if(tab==='stats') {
      host.innerHTML=`<div class="name-editor"><label for="hero-name-input">NOMBRE DEL AVENTURERO</label><div><input id="hero-name-input" maxlength="18" value="${(state.player.name||'EL DESCONOCIDO').replaceAll('"','&quot;')}"><button id="hero-name-save">GUARDAR</button></div></div><div class="inventory-item"><span class="item-symbol">⚔</span><strong>ATAQUE</strong><small>${state.player.atk} · daño base por golpe</small></div><div class="inventory-item"><span class="item-symbol">⬡</span><strong>DEFENSA</strong><small>${state.player.def} · reduce el daño recibido</small></div><div class="inventory-item"><span class="item-symbol">➤</span><strong>VELOCIDAD</strong><small>${state.player.speed} · ritmo de movimiento</small></div><div class="inventory-item"><span class="item-symbol">◈</span><strong>SUERTE</strong><small>La ruleta ya tomó la decisión.</small></div><div class="inventory-item"><span class="item-symbol">✧</span><strong>DON DIVINO</strong><small>${state.chosenPower?.name || 'Sin elegir'}</small></div>`;
      const classProfile=classes[state.classId];host.insertAdjacentHTML('afterbegin',`<div class="inventory-item rare"><span class="item-symbol">${classProfile?.icon||'◇'}</span><strong>${classProfile?.name||'CLASE AÚN NO ELEGIDA'}</strong><small>${classProfile?`Rasgo: ${classProfile.passive} · Técnicas propias en la barra.`:'La especialización se ofrece al alcanzar el nivel 5.'}</small></div>`);
      $('hero-name-save').addEventListener('click',()=>{const value=$('hero-name-input').value.trim().replace(/[<>]/g,'').slice(0,18);if(!value){toast('Escribe un nombre para tu aventurero.');return;}state.player.name=value.toLocaleUpperCase('es');$('hero-name').textContent=state.player.name;toast(`Nombre actualizado: ${state.player.name}`);saveGame();});focusMenuDefault();
      return;
    }
    if(!state.inventory.length){host.innerHTML='<div class="empty-inventory">La mochila está vacía. Explora, abre cofres y vence monstruos.</div>';focusMenuDefault();return;}
    host.innerHTML=state.inventory.map(entry=>{const info=itemInfo[entry.id]||{};const usable=info.consumable||info.gear;return `<div class="inventory-item ${info.rare?'rare':''}"><span class="item-count">×${entry.count}</span><span class="item-symbol">${info.symbol||'◇'}</span><strong>${info.name||entry.id}</strong><small>${info.desc||''}</small>${usable?`<button data-use="${entry.id}">${info.gear?'EQUIPAR':'USAR'}</button>`:''}</div>`}).join('');
    host.querySelectorAll('[data-use]').forEach(b=>b.addEventListener('click',()=>useItem(b.dataset.use)));focusMenuDefault();
  }
  function noteSeen(type) {
    if (!state.seen) state.seen = {};
    if (!monsterInfo[type] || state.seen[type]) return;
    state.seen[type] = (state.seen[type] || 0) + 1;
    toast(`Nuevo avistamiento: ${monsterInfo[type].name}.`, 2.6);
  }
  function openBestiary() {
    if (state.phase !== 'game') return;
    state.paused = true;
    const cards = Object.keys(monsterInfo).map(id => {
      const info = monsterInfo[id];
      const known = state.seen?.[id];
      return `<article class="activity-card"><h3 style="color:${info.color}">${known ? info.name : '???'} </h3><p>${known ? `Vida ${info.hp} · daño ${info.damage} · ${info.xp} EXP` : 'Todavía no lo has enfrentado.'}</p><small>${known ? 'REGISTRADO' : 'DESCONOCIDO'}</small></article>`;
    }).join('');
    modal.innerHTML = `<div class="activity-modal book-shell"><div class="activity-head"><div><span class="eyebrow">BITÁCORA DE ASTERIA</span><h2>Bestiario</h2></div><button class="activity-close" id="activity-close">×</button></div><p class="activity-intro">Cada criatura que derrotas queda escrita aquí. Las que faltan siguen en blanco.</p><div class="activity-grid">${cards}</div></div>`;
    $('activity-close').addEventListener('click', closeActivity);
    focusMenuDefault();
  }
  function questMarkers() {
    const p = state.player;
    const near = (x, y) => Math.hypot(x - p.x, y - p.y);
    const closest = (list) => list.slice().sort((a, b) => near(a.x, b.y) - near(b.x, b.y))[0];
    const marks = [];
    for (const quest of state.sideQuests) {
      if (quest.done) continue;
      const def = questDefs.find(d => d.id === quest.id);
      if (!def) continue;
      if (def.kind === 'gather:herb') { const node = closest(state.resources.filter(n => !n.taken && n.type === 'herb')); if (node) marks.push({ x: node.x, y: node.y, color: '#b6e7a2' }); }
      else if (def.kind === 'fish') { const spot = closest(fishingSpots); if (spot) marks.push({ x: spot.x, y: spot.y, color: '#8fd0ff' }); }
      else if (def.kind === 'cook') { const spot = closest(cookStations); if (spot) marks.push({ x: spot.x, y: spot.y, color: '#ffb067' }); }
      else if (def.kind === 'alchemy') { const spot = closest(alchemyStations); if (spot) marks.push({ x: spot.x, y: spot.y, color: '#d7c4ff' }); }
      else if (def.kind === 'smith') { const spot = closest(smithStations); if (spot) marks.push({ x: spot.x, y: spot.y, color: '#f0d48a' }); }
      else if (def.kind.startsWith('visit:')) {
        const id = def.kind.slice(6);
        if (state.currentZone === id) continue;
        const centers = { gloam: [MAP_W * .75, MAP_H * .25], frost: [MAP_W * .25, MAP_H * .75], ash: [MAP_W * .75, MAP_H * .75] };
        const spot = centers[id];
        if (spot) marks.push({ x: spot[0], y: spot[1], color: '#f2d48a' });
      }
    }
    if (state.bossSpawned && !state.bossDefeated) marks.push({ x: 3620, y: 1536, color: '#e7a8ff' });
    return marks;
  }
  function restartGame() {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem('anomalia-reborn-save-v1');
    location.reload();
  }
  function togglePause() {
    if(state.phase!=='game'||state.classChoicePending) return;
    if(!inventoryOverlay.classList.contains('hidden')){inventoryOverlay.classList.add('hidden');return;}
    state.paused=!state.paused;
    if(state.paused){
      modal.innerHTML=`<div class="pause-card book-shell"><span class="eyebrow">ASTERIA · PARTIDA EN PAUSA</span><h2>Respira. El mundo espera.</h2><p>Tu aventura se guarda sola. Desde aquí puedes volver al prólogo y ver la intro otra vez.</p><div class="pause-actions"><button class="primary-button" id="resume-button">VOLVER AL JUEGO</button><button class="secondary-button" id="pause-inventory">MOCHILA</button><button class="secondary-button" id="bestiary-button">BESTIARIO</button><button class="secondary-button" id="restart-button">EMPEZAR DE NUEVO</button></div></div>`;
      $('resume-button').addEventListener('click',togglePause);
      $('pause-inventory').addEventListener('click',()=>{modal.innerHTML='';state.paused=false;inventoryOverlay.classList.remove('hidden');renderInventory('objects');focusMenuDefault();});
      $('bestiary-button').addEventListener('click',openBestiary);
      $('restart-button').addEventListener('click',()=>{
        const button=$('restart-button');
        if(button.dataset.confirm!=='1'){button.dataset.confirm='1';button.textContent='SÍ, BORRAR LA PARTIDA';return;}
        restartGame();
      });
      focusMenuDefault();
    }
    else modal.innerHTML='';
  }
  function showHelp() {
    if(state.phase!=='game') return;
    state.paused=true;
    modal.innerHTML=`<div class="help-card book-shell"><span class="eyebrow">GUÍA DE ASTERIA</span><h2>Controles</h2><div class="help-list"><div><span>WASD / FLECHAS</span> Moverte por el mundo</div><div><span>ESPACIO / X</span> Atacar al enemigo cercano</div><div><span>E</span> Abrir, pescar y hablar</div><div><span>Q / Y</span> Usar el poder de la ruleta</div><div><span>R / F / C · LB / RB / RT</span> Técnicas de clase</div><div><span>I / B</span> Abrir o cerrar la mochila</div><div><span>M / BACK</span> Mapa del mundo</div><div><span>ESC / START</span> Pausar. Ahí puedes empezar de nuevo</div><div><span>1 — 4</span> Usar objetos rápidos</div><div><span>MANDO · MENÚS</span> Stick o cruceta · A aceptar · B volver</div></div><button class="primary-button" id="help-close">ENTENDIDO</button></div>`;
    $('help-close').addEventListener('click',()=>{modal.innerHTML='';state.paused=false;});focusMenuDefault();
  }

  function renderClassSkills() {
    const chosen=classes[state.classId],player=state.player;
    $('class-name').textContent=chosen?`${chosen.name} · RASGO ${chosen.passive}`:player.level>=5?'ELIGE TU CLASE PARA DESBLOQUEAR TÉCNICAS':`CLASE DISPONIBLE EN NIVEL 5 · ${5-player.level} NIVEL${5-player.level===1?'':'ES'}`;
    document.querySelectorAll('[data-skill-slot]').forEach((button,index)=>{
      const skill=chosen?.skills[index];if(!skill){button.disabled=true;return;}
      const cooldown=state.classSkillCooldowns[index]||0,unlocked=player.level>=skill.level,hasMana=player.mp>=skill.mana;
      button.querySelector('.skill-sigil').textContent=skill.icon;button.querySelector('.skill-name').textContent=skill.name;
      button.querySelector('.skill-hint').textContent=!unlocked?`DESBLOQUEA EN NIV. ${skill.level}`:cooldown>0?`RECARGA ${Math.ceil(cooldown)} S`:!hasMana?`FALTAN ${Math.ceil(skill.mana-player.mp)} DE MANÁ`:`${skill.mana} MANÁ · ${skill.cooldown} S`;
      button.title=`${skill.name} · ${skill.desc}`;button.setAttribute('aria-label',`${skill.name}. Nivel ${skill.level}. ${skill.desc}`);
      button.classList.toggle('is-locked',!unlocked);button.classList.toggle('is-cooldown',cooldown>0);button.classList.toggle('is-empty-mana',unlocked&&!hasMana);
      button.disabled=!unlocked||cooldown>0||!hasMana;
    });
  }
  function updateUI() {
    const p=state.player;
    const biome=zoneAt(p.x,p.y);
    $('hero-name').textContent=p.name||'EL DESCONOCIDO';
    document.querySelector('.character-portrait').style.setProperty('--hero-accent',classes[state.classId]?.color||'#b89bcf');
    if(state.chosenPower){$('power-name').textContent=state.chosenPower.name;$('power-description').textContent=state.chosenPower.desc;}
    $('level').textContent=String(p.level).padStart(2,'0'); $('xp-value').textContent=p.xp; $('xp-next').textContent=p.level*100;
    $('xp-fill').style.width=`${Math.min(100,p.xp/(p.level*100)*100)}%`;
    $('hp-text').textContent=`${Math.ceil(p.hp)} / ${p.maxHp}`; $('mp-text').textContent=`${Math.ceil(p.mp)} / ${p.maxMp}`;
    $('hp-fill').style.width=`${Math.max(0,p.hp/p.maxHp*100)}%`; $('mp-fill').style.width=`${Math.max(0,p.mp/p.maxMp*100)}%`;
    $('stat-atk').textContent=p.atk; $('stat-def').textContent=p.def; $('gold-count').textContent=p.gold;
    $('shard-count').textContent=state.shards; $('quest-fill').style.width=`${Math.min(100,state.shards/3*100)}%`;
    const active=state.sideQuests.filter(q=>!q.done).length;
    $('quest-note').innerHTML=`<span class="note-dot"></span> ${state.bossDefeated?'Portal abierto: pulsa E para cruzar.':state.bossSpawned?'Vence al guardián del portal.':state.shards>=3?'El guardián apareció al este.':`Explora Asteria · ${active} encargo${active===1?'':'s'} activo${active===1?'':'s'}.`}`;
    const side=state.sideQuests.find(q=>!q.done),sideDef=side&&questDefs.find(d=>d.id===side.id);
    $('sidequest-note').textContent=side&&sideDef?`↳ ${sideDef.title} · ${side.progress}/${sideDef.goal}`:'Habla con Mara para aceptar encargos.';
    $('weapon-name').textContent=state.equipment.weapon?itemInfo[state.equipment.weapon].name:'Puños de otro mundo'; $('weapon-bonus').textContent=`+${state.equipment.weapon==='moonblade'?14:0}`;
    $('relic-name').textContent=state.equipment.relic?itemInfo[state.equipment.relic].name:'Espacio vacío'; $('relic-bonus').textContent=state.equipment.relic==='rift_charm'?'+5':'—';
    $('bag-summary').textContent=`${state.inventory.reduce((a,x)=>a+x.count,0)} objetos`;
    $('bag-slots').style.opacity=state.inventory.length?'.9':'.35';
    const quick=state.inventory.filter(x=>itemInfo[x.id]?.consumable).slice(0,4);
    $('hotbar').innerHTML=Array.from({length:4},(_,i)=>{const entry=quick[i],id=entry?.id,info=id?itemInfo[id]:null;return `<button class="hot-slot" data-hot="${id||''}" title="${info?.name||'Espacio rápido vacío'}" ${id?'':'disabled'}><small>${i+1}</small>${info?.symbol||'·'}<b>${entry?.count||''}</b></button>`}).join('');
    document.querySelectorAll('[data-hot]:not(:disabled)').forEach(b=>b.addEventListener('click',()=>useItem(b.dataset.hot)));
    const ready=state.powerCd<=0; $('power-button').disabled=!ready; $('power-mini-button').disabled=!ready||!state.chosenPower;
    $('power-button').innerHTML=`<small>Q</small><span class="button-glyph">✧</span><b>${ready?'':Math.ceil(state.powerCd)}</b>`;
    $('power-mini-label').textContent=ready?powerLabel(state.chosenPower?.id):`RECARGA ${Math.ceil(state.powerCd)}s`;
    $('hero-title').textContent=classes[state.classId]?.title || 'Aventurero';
    $('location-label').textContent=`${biome.name} · Nivel ${biome.level[0]}–${biome.level[1]}`;
    const now = new Date();
    $('clock-label').textContent=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    renderClassSkills();
    ensureProfessions();
    for(const name of Object.keys(professionNames)){
      const profile=state.professions[name],label=$(`profession-${name}`),fill=$(`profession-${name}-fill`);
      if(!profile||!label||!fill)continue;
      label.textContent=`Nv. ${profile.level}`;fill.style.width=`${Math.min(100,profile.xp/(profile.level*60)*100)}%`;
    }
    const liveBuffs=(state.buffs||[]).filter(buff=>buff.time>0);
    $('profession-places').textContent=liveBuffs.length?liveBuffs.map(buff=>`${buff.name} ${Math.ceil(buff.time)}s`).join(' · '):'Orilla, fogón, hierbas, caldero y yunque';
  }

  function keyDown(e) {
    const k=e.key.toLowerCase();
    if(['arrowup','arrowdown','arrowleft','arrowright',' ','tab'].includes(k)) e.preventDefault();
    if((k==='enter'||k===' '||k==='escape') && state.phase==='intro') { skipIntro(); return; }
    if(k==='enter' && state.phase==='spin'){const b=$('spin-button');if(b&&!b.disabled)b.click();return;}
    if(state.classChoicePending&&['arrowup','arrowdown','arrowleft','arrowright'].includes(k)){moveMenuFocus(({arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'})[k]);return;}
    if(state.classChoicePending&&(k==='enter'||k===' ')){document.activeElement?.click?.();return;}
    if(state.classChoicePending&&k==='escape')return;
    if(e.repeat)return;
    keys.add(k);
    if(k===' '||k==='x'){attack();}
    else if(k==='e'){interact();}
    else if(k==='q'||k==='y'){usePower();}
    else if(k==='r'){useClassSkill(0);}
    else if(k==='f'){useClassSkill(1);}
    else if(k==='c'){useClassSkill(2);}
    else if(k==='i'||k==='b'){toggleInventory();}
    else if(k==='escape'||k==='enter'&&state.phase==='game'){if($('craft-layer')&&!$('craft-layer').classList.contains('hidden')){const wasFishing=!!state.fishing;closeCraft();if(wasFishing){state.fishing=null;toast('Soltaste la caña.');}return;}togglePause();}
    else if(k==='m')openWorldMap();
    else if(['1','2','3','4'].includes(k))useQuickSlot(Number(k)-1);
  }
  function keyUp(e){keys.delete(e.key.toLowerCase());}
  window.addEventListener('keydown',e=>{startMusic();keyDown(e);});window.addEventListener('keyup',keyUp);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.phase==='game'&&!state.paused)togglePause();});
  $('attack-button').addEventListener('click',attack); $('power-button').addEventListener('click',usePower); $('power-mini-button').addEventListener('click',usePower);
  document.querySelectorAll('[data-skill-slot]').forEach(button=>button.addEventListener('click',()=>useClassSkill(Number(button.dataset.skillSlot))));
  $('inventory-button').addEventListener('click',toggleInventory); $('inventory-close').addEventListener('click',toggleInventory); $('character-button').addEventListener('click',()=>{if(state.phase==='game'){inventoryOverlay.classList.remove('hidden');renderInventory('stats');}});
  $('inventory-overlay').addEventListener('click',e=>{if(e.target===inventoryOverlay)toggleInventory();});
  $('pause-button').addEventListener('click',togglePause); $('help-button').addEventListener('click',showHelp);
  $('map-button').addEventListener('click',openWorldMap);$('professions-button').addEventListener('click',openProfessionMenu);
  document.querySelectorAll('[data-dock]').forEach(button=>button.addEventListener('click',()=>{
    const name=button.dataset.dock;
    document.querySelectorAll('[data-dock]').forEach(item=>item.classList.toggle('is-on', item===button));
    document.querySelectorAll('[data-dock-page]').forEach(page=>page.classList.toggle('is-on', page.dataset.dockPage===name));
  }));
  $('quest-button').addEventListener('click',openQuestBoard);
  try { const savedVol = localStorage.getItem('anomalia-music-volume'); if (savedVol != null) state.musicVolume = Math.max(0, Math.min(1, Number(savedVol))); } catch {}
  $('music-volume').value = String(Math.round(state.musicVolume * 100));
  $('music-volume').addEventListener('input', (e) => {
    state.musicVolume = Math.max(0, Math.min(1, Number(e.target.value) / 100));
    try { localStorage.setItem('anomalia-music-volume', String(state.musicVolume)); } catch {}
    if (musicAudio) musicAudio.volume = state.musicVolume;
    if (state.musicVolume <= 0) { if (musicAudio) musicAudio.pause(); return; }
    if (state.sound) startMusic();
  });
  $('sound-toggle').addEventListener('click',()=>{state.sound=!state.sound;$('sound-toggle').classList.toggle('is-on',state.sound);toast(state.sound?'Sonido activado.':'Sonido desactivado.');if(state.sound){playSfx('toggle',.18);startMusic();}else if(musicAudio)musicAudio.pause();});
  document.addEventListener('pointerdown',()=>{
    startMusic();
    const video = $('intro-video');
    if (video && state.phase === 'intro') { video.muted = false; video.volume = 1; video.play().catch(() => {}); }
  },{capture:true});
  document.addEventListener('pointerdown',(e)=>{
    const btn=e.target.closest('button');
    if(!btn||btn.disabled||btn.id==='sound-toggle'||btn.id==='attack-button'||btn.id==='power-button')return;
    if(btn.dataset.skillSlot!=null||btn.dataset.action||btn.dataset.move)return;
    playSfx('click',.12);
  },true);
  $('sound-toggle').classList.toggle('is-on',state.sound);
  $('gear-tab').addEventListener('click',()=>renderInventory('gear')); $('stats-tab').addEventListener('click',()=>renderInventory('stats'));
  document.querySelector('.inventory-tabs button').addEventListener('click',()=>renderInventory('objects'));
  $('game-canvas').addEventListener('pointerdown',e=>{if(e.button===0&&state.phase==='game'&&!state.paused)attack();});
  document.querySelectorAll('[data-move]').forEach(b=>{
    const movement={up:'w',down:'s',left:'a',right:'d'}[b.dataset.move];
    b.addEventListener('pointerdown',e=>{e.preventDefault();virtualKeys.add(movement);b.setPointerCapture(e.pointerId);});
    ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>b.addEventListener(ev,()=>virtualKeys.delete(movement)));
  });
  document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(b.dataset.action==='attack')attack();if(b.dataset.action==='power')usePower();if(b.dataset.action==='interact')interact();if(b.dataset.action.startsWith('skill-'))useClassSkill(Number(b.dataset.action.slice(-1)));}));

  function updatePad(dt) {
    const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
    $('gamepad-state').textContent=pad?'SÍ':'NO';
    if(!pad){padKeys.clear();previousPad.clear();padNavDirection='';padNavTimer=0;return;}
    const pressed=(i)=>!!pad.buttons[i]?.pressed;
    let dx=pad.axes[0]||0,dy=pad.axes[1]||0;
    if(pressed(14))dx=-1;if(pressed(15))dx=1;if(pressed(12))dy=-1;if(pressed(13))dy=1;
    if(Math.abs(dx)>.17)padKeys.add(dx<0?'a':'d');else{padKeys.delete('a');padKeys.delete('d');}
    if(Math.abs(dy)>.17)padKeys.add(dy<0?'w':'s');else{padKeys.delete('w');padKeys.delete('s');}
    const edge=(i)=>{const now=pressed(i);const prev=previousPad.has(i);if(now)previousPad.add(i);else previousPad.delete(i);return now&&!prev;};
    const confirm=edge(0);
    if(state.phase==='intro'&&confirm){skipIntro();return;}
    if(state.phase==='spin'&&confirm){const button=$('spin-button');if(button&&!button.disabled)button.click();return;}
    const menuOpen=state.paused||!inventoryOverlay.classList.contains('hidden')||state.phase==='ending';
    if(menuOpen){
      const left=pressed(14)||dx<-.55,right=pressed(15)||dx>.55,up=pressed(12)||dy<-.55,down=pressed(13)||dy>.55;
      const direction=left?'left':right?'right':up?'up':down?'down':'';
      padNavTimer=Math.max(0,padNavTimer-dt);
      if(direction&&(direction!==padNavDirection||padNavTimer===0)){moveMenuFocus(direction);padNavDirection=direction;padNavTimer=.24;}
      if(!direction){padNavDirection='';padNavTimer=0;}
      const back=edge(1),start=edge(9),map=edge(8);
      edge(2);edge(3);edge(4);edge(5);edge(7);
      if(confirm){if(!document.activeElement?.matches?.('#modal-layer button:not(:disabled),#inventory-overlay:not(.hidden) button:not(:disabled)'))focusMenuDefault();else document.activeElement.click();}
      if(back||start||map)closeMenuFromPad();
      padKeys.clear();return;
    }
    padNavDirection='';padNavTimer=0;
    if(edge(2))attack();if(edge(3))usePower();if(edge(4))useClassSkill(0);if(edge(5))useClassSkill(1);if(edge(7))useClassSkill(2);if(edge(1))toggleInventory();if(edge(9))togglePause();if(edge(8))openWorldMap();if(confirm)interact();
  }
  window.addEventListener('gamepadconnected',()=>toast('Mando conectado. ¡A jugar!'));

  function update(dt) {
    state.frame++; state.elapsed+=dt;
    if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)$('toast').classList.remove('show');}
    if(state.levelBanner){state.levelBanner.life-=dt;if(state.levelBanner.life<=0)state.levelBanner=null;}
    state.attackCd=Math.max(0,state.attackCd-dt);state.powerCd=Math.max(0,state.powerCd-dt);state.invulnerable=Math.max(0,state.invulnerable-dt);
    state.classSkillCooldowns=state.classSkillCooldowns.map(cooldown=>Math.max(0,cooldown-dt));
    state.barrierTimer=Math.max(0,state.barrierTimer-dt);if(!state.barrierTimer)state.barrierHp=0;
    state.guardianResolve=Math.max(0,state.guardianResolve-dt);
    state.timeLeft=Math.max(0,state.timeLeft-dt);state.frozen=Math.max(0,state.frozen-dt);state.cloneTimer=Math.max(0,state.cloneTimer-dt);state.cloneHit-=dt;state.heroBoost=Math.max(0,(state.heroBoost||0)-dt);state.swingTimer=Math.max(0,(state.swingTimer||0)-dt);
    updatePad(dt);
    if(state.phase!=='game'||state.paused||!inventoryOverlay.classList.contains('hidden'))return;
    const p=state.player;let vx=0,vy=0;
    if(state.respawning){state.deathTime+=dt;state.downTimer-=dt;if(state.downTimer<=0)finishRespawn();}
    else{
      if(keys.has('w')||keys.has('arrowup')||virtualKeys.has('w')||padKeys.has('w'))vy--;
      if(keys.has('s')||keys.has('arrowdown')||virtualKeys.has('s')||padKeys.has('s'))vy++;
      if(keys.has('a')||keys.has('arrowleft')||virtualKeys.has('a')||padKeys.has('a'))vx--;
      if(keys.has('d')||keys.has('arrowright')||virtualKeys.has('d')||padKeys.has('d'))vx++;
    }
    if(vx||vy){const len=Math.hypot(vx,vy);vx/=len;vy/=len;p.faceX=vx;p.faceY=vy;const mult=state.chosenPower?.id==='void'&&state.heroBoost>0?1.8:1; const pace=p.speed+buffTotals().speed; const nx=Math.max(45,Math.min(MAP_W-45,p.x+vx*pace*mult*dt)),ny=Math.max(100,Math.min(MAP_H-90,p.y+vy*pace*mult*dt));if(!collides(nx,p.y))p.x=nx;if(!collides(p.x,ny))p.y=ny;}
    state.moving=!!(vx||vy);
    if(state.moving){state.dustTimer-=dt;if(state.dustTimer<=0){state.dustTimer=.14;dustMotes.push({x:p.x-p.faceX*8,y:p.y+2,life:.42,max:.42});if(dustMotes.length>24)dustMotes.shift();}}
    for(const mote of dustMotes)mote.life-=dt;
    while(dustMotes.length&&dustMotes[0].life<=0)dustMotes.shift();
    if(state.fishing?.active){
      if(Math.hypot(p.x-state.fishing.x,p.y-state.fishing.y)>22){state.fishing=null;toast('Te alejaste de la orilla y guardaste la caña.');}
      else if(state.fishing.biteIn>0)state.fishing.biteIn-=dt;
      else if(state.fishing.biteWindow===0){state.fishing.biteWindow=1;playSfx('pluck',.16);playTiming('¡Pica!','Detén la marca dentro de la franja verde.',3,quality=>{if(!state.fishing)return;if(quality<.34){state.fishing=null;toast('El pez se soltó.');return;}catchFish(quality);});}
      else {state.fishing.biteWindow-=dt;if(state.fishing.biteWindow<=0){state.fishing=null;toast('El pez escapó. Inténtalo de nuevo.');}}
    }
    if(state.frame%30===0){ensureChunks();seedCampLife();}
    for(const animal of state.animals){
      animal.wait=(animal.wait||0)-dt;
      if(animal.wait>0||!animal.target){
        animal.moving=false;
        if(animal.wait<=0){
          const ang=Math.random()*Math.PI*2, dist=26+Math.random()*54;
          animal.target={x:animal.homeX+Math.cos(ang)*dist,y:animal.homeY+Math.sin(ang)*dist*.65};
        }
        continue;
      }
      const dx=animal.target.x-animal.x, dy=animal.target.y-animal.y, d=Math.hypot(dx,dy);
      if(d<5){animal.moving=false;animal.target=null;animal.wait=1.1+Math.random()*2.4;continue;}
      const step=36*dt, nx=animal.x+dx/d*step, ny=animal.y+dy/d*step;
      if(inWater(nx,ny)||collides(nx,ny)){animal.moving=false;animal.target=null;animal.wait=.5;continue;}
      animal.face=dx<0?-1:1; animal.x=nx; animal.y=ny; animal.moving=true; animal.phase+=dt;
    }
    const current=zoneAt(p.x,p.y);
    if(state.currentZone!==current.id){state.currentZone=current.id;recordQuest('visit:'+current.id);toast(`Nueva región: ${current.name} · niveles ${current.level[0]}–${current.level[1]}.`,4);updateUI();saveGame();}
    if(state.frame%900===0)saveGame();
    if(vx||vy){state.stepTimer-=dt;if(state.stepTimer<=0){playSfx(state.frame%2?'step2':'step',.045);state.stepTimer=.42;}}
    updateSkillEffects(dt);if(state.classChoicePending)return;
    for(const e of [...state.enemies,...(state.boss?[state.boss]:[])]){
      if(!e.alive){
        if(e.dying>0)e.dying-=dt;
        else if(e.type!=='guardian'){
          if(!e.respawnAt)e.respawnAt=state.elapsed+8;
          if(state.elapsed<e.respawnAt)continue;
          const hx=e.homeX??e.x, hy=e.homeY??e.y;
          const away=Math.hypot(state.player.x-hx,state.player.y-hy);
          if(away>180||state.elapsed>e.respawnAt+22){if(away<90)continue;e.alive=true;e.hp=e.maxHp;e.x=hx;e.y=hy;e.homeX=hx;e.homeY=hy;e.respawnAt=0;e.hitFlash=0;e.notice=false;e.windup=0;e.attackCd=1.4;}
        }
        continue;
      }e.phase+=dt*2.2;e.hitFlash=Math.max(0,e.hitFlash-dt);e.frozen=Math.max(0,e.frozen-dt);e.attackCd=Math.max(0,e.attackCd-dt);
      if(inSanctuary(e.x,e.y)){const hx=e.homeX??e.x,hy=e.homeY??e.y;e.x=inSanctuary(hx,hy)?1240:hx;e.y=hy;e.notice=false;e.windup=0;continue;}
      if(inSanctuary(p.x,p.y)){e.notice=false;continue;}
      if(e.frozen>0||state.frozen>0)continue;
      const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);if(d>900){e.notice=false;continue;}if(d<350){if(!e.notice)noteSeen(e.type);e.notice=true;}
      if(e.notice&&d>42){const speed=42+e.level*.7;const nx=e.x+dx/d*speed*dt,ny=e.y+dy/d*speed*dt;if(!inSanctuary(nx,ny)){e.x=nx;e.y=ny;}}
      e.windup=Math.max(0,e.windup||0);
      if(d<54&&e.attackCd<=0&&e.windup<=0){e.windup=e.type==='guardian'?0.72:0.5;e.attackCd=e.type==='guardian'?1.45:1.6;}
      if(e.windup>0){e.windup-=dt;if(e.windup<=0){e.windup=0;if(d<66&&state.invulnerable<=0){let damage=Math.max(2,(e.damage||8)-p.def-buffTotals().def-(state.guardianResolve>0?10:0));if(state.heroBoost>0)damage=Math.ceil(damage*.5);const absorbed=Math.min(state.barrierHp,damage);state.barrierHp-=absorbed;damage-=absorbed;if(damage>0){p.hp-=damage;playSfx('hurt',.1);floatText(p.x,p.y-38,`-${damage}`,'#ff9aa6');}else if(absorbed>0)floatText(p.x,p.y-38,`BARRERA -${absorbed}`,'#aaf4e3');if(p.hp<=0)onPlayerDown();updateUI();}}}
    }
    if(state.cloneTimer>0&&state.cloneHit<=0){const target=[...state.enemies,...(state.boss?[state.boss]:[])].filter(e=>e.alive).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];if(target&&Math.hypot(target.x-p.x,target.y-p.y)<500){state.cloneHit=.72;target.hp-=42;floatText(target.x,target.y-30,'-42 ✧','#b5e8ff');if(target.hp<=0)defeatEnemy(target);}}
    const buffs=tickBuffs(dt);
    if(buffs.regen&&p.hp>0&&p.hp<p.maxHp)p.hp=Math.min(p.maxHp,p.hp+buffs.regen*dt);
    if(p.mp<p.maxMp)p.mp=Math.min(p.maxMp,p.mp+(2+(buffs.mana||0))*dt);
    const desiredX=Math.max(0,Math.min(MAP_W-W,p.x-W/2)),desiredY=Math.max(0,Math.min(MAP_H-H,p.y-H/2));
    state.camera.x+=(desiredX-state.camera.x)*Math.min(1,dt*7);state.camera.y+=(desiredY-state.camera.y)*Math.min(1,dt*7);
    floating.forEach(f=>{f.y-=20*dt;f.life-=dt;});while(floating.length&&floating[0].life<=0)floating.shift();
    const target=targetNear(),prompt=$('interaction-prompt');
    if(state.fishing?.active){prompt.textContent=$('craft-layer')&&!$('craft-layer').classList.contains('hidden')?'ENGANCHA EL PEZ':`ESPERANDO EL TIRÓN · ${Math.ceil(state.fishing.biteIn)}s`;prompt.classList.add('show');}
    else if(target){const labels={chest:'ABRIR COFRE',elder:'TABLÓN DE ENCARGOS',portal:state.bossDefeated?'CRUZAR EL PORTAL':'EXAMINAR EL PORTAL',resource:target.ref?.type==='ore'?'RECOGER MINERAL':'COSECHAR',fish:'LANZAR LA CAÑA',cook:'COCINAR',alchemy:'MEZCLAR ELIXIR',smith:'TEMPLAR EL FILO'};prompt.textContent=`[ E ] ${labels[target.type]}`;prompt.classList.add('show');}
    else prompt.classList.remove('show');
    if(state.frame%12===0)updateUI();
  }
  function collides(x,y) {
    if(inWater(x,y))return true;
    const tx=Math.floor(x/TILE),ty=Math.floor(y/TILE);
    for(let yy=ty-1;yy<=ty+1;yy++)for(let xx=tx-1;xx<=tx+1;xx++){
      const h=hash(xx+900,yy-40),wx=xx*TILE+16,wy=yy*TILE+17;
      if(h>treeCutoff(zoneAt(wx,wy).id)&&!isPathTile(wx,wy)&&!inWater(wx,wy)){
        if(Math.hypot(x-wx,y-wy)<21)return true;
      }
    }
    return false;
  }
  function onPlayerDown() {
    if (state.respawning) return;
    state.barrierHp=0;state.barrierTimer=0;state.guardianResolve=0;
    if(state.chosenPower?.id==='rewrite'){
      state.player.hp=state.player.maxHp;state.invulnerable=3;
      const enemies=[...state.enemies,...(state.boss?[state.boss]:[])];for(const e of enemies)if(e.alive&&Math.hypot(e.x-state.player.x,e.y-state.player.y)<330){e.hp-=220;if(e.hp<=0)defeatEnemy(e);}
      toast('La muerte intentó alcanzarte. RECHAZADA.');
      updateUI();saveGame();
      return;
    }
    state.respawning = true; state.downTimer = .85; state.deathTime = 0; state.invulnerable = 1.6; state.fishing = null; state.moving = false;
  }
  function finishRespawn() {
    state.respawning = false; state.downTimer = 0;
    state.player.hp = Math.ceil(state.player.maxHp * .55); state.player.x = 620; state.player.y = 1536;
    state.invulnerable = 3; state.player.gold = Math.max(0, state.player.gold - 15);
    toast('Reapareciste junto al campamento. Perdiste 15 monedas.');
    updateUI(); saveGame();
  }

  function draw() {
    ctx.clearRect(0,0,W,H);
    ctx.imageSmoothingEnabled = false;
    const cam=state.camera;
    ctx.save();ctx.translate(-Math.floor(cam.x),-Math.floor(cam.y));
    drawGround(cam);drawLakeRim();drawFishingSpots();drawStations();drawQuestMarks(cam);
    for(const c of state.chests)if(c.x>cam.x-50&&c.x<cam.x+W+50&&c.y>cam.y-50&&c.y<cam.y+H+50)drawChest(c);
    for(const node of state.resources)if(!node.taken&&node.x>cam.x-50&&node.x<cam.x+W+50&&node.y>cam.y-50&&node.y<cam.y+H+50)drawResource(node);
    drawElder();drawPortal();drawDust();
    const actors=[];
    const visible=(e)=>e.x>cam.x-90&&e.x<cam.x+W+90&&e.y>cam.y-90&&e.y<cam.y+H+90;
    collectTrees(cam, actors);
    for(const animal of state.animals)if(visible(animal))actors.push({y:animal.y,draw:()=>drawAnimal(animal)});
    for(const e of state.enemies)if((e.alive||e.dying>0)&&visible(e))actors.push({y:e.y,draw:()=>drawEnemy(e)});
    if(state.boss&&(state.boss.alive||state.boss.dying>0)&&visible(state.boss))actors.push({y:state.boss.y,draw:()=>drawEnemy(state.boss)});
    actors.push({y:state.player.y,draw:drawPlayer});
    actors.sort((a,b)=>a.y-b.y);
    for(const actor of actors)actor.draw();
    for(const projectile of state.projectiles)drawSkillProjectile(projectile);
    drawEffects();ctx.restore();
    if(state.phase==='game'){
      const veil=zoneAt(state.player.x,state.player.y).id;
      if(veil==='gloam'){ctx.fillStyle='rgba(6,18,12,.16)';ctx.fillRect(0,0,W,H);}
      else if(veil==='frost'){ctx.fillStyle='rgba(186,214,230,.07)';ctx.fillRect(0,0,W,H);}
      else if(veil==='ash'){ctx.fillStyle='rgba(70,28,12,.1)';ctx.fillRect(0,0,W,H);}
      const night=Math.max(0,Math.sin(state.elapsed/42));
      if(night>0){ctx.fillStyle=`rgba(8,12,28,${(night*night*.26).toFixed(3)})`;ctx.fillRect(0,0,W,H);}
    }
    drawScreenHud();
    drawMinimap();
  }
  function drawMinimap() {
    const map = $('minimap');
    if (!map || state.phase !== 'game') return;
    const g = map.getContext('2d');
    const w = map.width, h = map.height;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#6d8b52'; g.fillRect(0, 0, w / 2, h / 2);
    g.fillStyle = '#355246'; g.fillRect(w / 2, 0, w / 2, h / 2);
    g.fillStyle = '#8aa6b4'; g.fillRect(0, h / 2, w / 2, h / 2);
    g.fillStyle = '#a56a48'; g.fillRect(w / 2, h / 2, w / 2, h / 2);
    g.strokeStyle = '#e7c98a88'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.moveTo(6, h / 2); g.lineTo(w - 6, h / 2); g.stroke();
    for (const mark of questMarkers()) {
      g.fillStyle = mark.color;
      g.fillRect(mark.x / MAP_W * w - 1.5, mark.y / MAP_H * h - 1.5, 3, 3);
    }
    const px = state.player.x / MAP_W * w, py = state.player.y / MAP_H * h;
    g.fillStyle = '#fff1c2'; g.beginPath(); g.arc(px, py, 4, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#1a1208'; g.stroke();
  }
  function drawQuestMarks(cam) {
    const pulse = .45 + Math.sin(state.elapsed * 4) * .35;
    for (const mark of questMarkers()) {
      if (mark.x < cam.x - 30 || mark.x > cam.x + W + 30 || mark.y < cam.y - 40 || mark.y > cam.y + H + 40) continue;
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = mark.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mark.x, mark.y - 22);
      ctx.lineTo(mark.x + 7, mark.y - 10);
      ctx.lineTo(mark.x, mark.y);
      ctx.lineTo(mark.x - 7, mark.y - 10);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }
  function mediaSize(img) { return { w: img.naturalWidth || img.width || 0, h: img.naturalHeight || img.height || 0 }; }
  function blitTo(g, img, x, y, size = TILE) {
    if (!img) return false;
    const { w, h } = mediaSize(img);
    if (!w || !h || (img.complete === false)) return false;
    g.drawImage(img, 0, 0, w, h, x, y, size, size);
    return true;
  }
  function blitAtlas(g, col, row, x, y, size = TILE) {
    if (!atlas.complete || !atlas.naturalWidth) return false;
    g.drawImage(atlas, col * 17 + 1, row * 17 + 1, 16, 16, x, y, size, size);
    return true;
  }
  function pickTile(list, n) { return list.length ? list[Math.floor(n * 997) % list.length] : null; }
  function paintProp(g, img, x, y, maxH) {
    const { w, h } = mediaSize(img);
    if (!w || !h) return;
    const scale = Math.min(2, maxH / h);
    const dw = Math.max(4, Math.round(w * scale)), dh = Math.max(4, Math.round(h * scale));
    g.drawImage(img, 0, 0, w, h, Math.round(x - dw / 2), Math.round(y - dh + 4), dw, dh);
  }
  function bakeChunk(gx, gy) {
    const c = document.createElement('canvas');
    c.width = CHUNK; c.height = CHUNK;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const ox = gx * CHUNK, oy = gy * CHUNK;
    const wash = { gloam: 'rgba(10,32,20,.38)', frost: 'rgba(186,214,228,.42)', ash: 'rgba(132,62,28,.34)' };
    for (let ty = 0; ty < CHUNK / TILE; ty++) for (let tx = 0; tx < CHUNK / TILE; tx++) {
      const wx = ox + tx * TILE, wy = oy + ty * TILE, px = tx * TILE, py = ty * TILE;
      const biome = zoneAt(wx + 16, wy + 16);
      const n = hash(Math.floor(wx / TILE), Math.floor(wy / TILE));
      const water = inWater(wx + 16, wy + 16);
      const road = isPathTile(wx + 16, wy + 16);
      let painted = false;
      if (road) painted = blitTo(g, pickTile(envAssets.path, n) || pathTile, px, py);
      else if (biome.id === 'frost' && envAssets.snow.length) painted = blitTo(g, pickTile(envAssets.snow, n), px, py);
      else if (biome.id === 'ash' && envAssets.sand.length) painted = blitTo(g, pickTile(envAssets.sand, n), px, py);
      else if (biome.id === 'gloam' && envAssets.forest.length) painted = blitTo(g, pickTile(envAssets.forest, n), px, py);
      else if (envAssets.grass.length) painted = blitTo(g, pickTile(envAssets.grass, n), px, py);
      if (!painted) {
        if (!blitTo(g, road ? pathTile : grassTile, px, py)) {
          g.fillStyle = water ? '#3c92d0' : road ? '#c4a574' : biome.color;
          g.fillRect(px, py, TILE, TILE);
          if (!water && !road) { const tile = biome.ground[Math.floor(n * biome.ground.length)]; blitAtlas(g, tile[0], tile[1], px, py); }
        } else if (!water && !road && n > .8 && atlas.complete) {
          const tile = biome.ground[Math.floor(n * biome.ground.length)];
          g.globalAlpha = .55; blitAtlas(g, tile[0], tile[1], px, py); g.globalAlpha = 1;
        }
      }
      const ownTiles = (biome.id === 'frost' && envAssets.snow.length) || (biome.id === 'ash' && envAssets.sand.length) || (biome.id === 'gloam' && envAssets.forest.length);
      if (!water && !road && wash[biome.id] && !ownTiles) { g.fillStyle = wash[biome.id]; g.fillRect(px, py, TILE, TILE); }
      if (!water && n > .9) { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(px, py, TILE, TILE); }
      else if (!water && n < .07) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(px, py, TILE, TILE); }
      if (isCliff(wx + 16, wy + 16)) {
        g.fillStyle = '#5b3d28'; g.fillRect(px, py + 16, TILE, 16);
        g.fillStyle = '#8a6244'; g.fillRect(px, py + 16, TILE, 5);
        g.fillStyle = '#3f6b34'; g.fillRect(px, py + 12, TILE, 5);
        g.fillStyle = '#6d8f55'; g.fillRect(px + (n * 20 | 0), py + 12, 6, 3);
      }
      if (water || road) continue;
      const clutter = hash(tx + gx * 19, ty + gy * 23);
      if (clutter > .972 && envAssets.rocks.length) paintProp(g, pickTile(envAssets.rocks, clutter), px + 16, py + 24, 28);
      else if (clutter > .955 && envAssets.bushes.length) paintProp(g, pickTile(envAssets.bushes, clutter), px + 16, py + 26, 30);
      else if (clutter > .94 && envAssets.plants.length && (biome.id === 'meadow' || biome.id === 'gloam')) paintProp(g, pickTile(envAssets.plants, clutter), px + 16, py + 26, 24);
      else if (biome.id === 'meadow' && clutter > .8) {
        const colors = ['#f2d15a', '#f08aa8', '#f7f3ea', '#8fd0ff'];
        g.fillStyle = colors[Math.floor(clutter * 10) % colors.length];
        g.fillRect(px + 10, py + 14, 3, 3); g.fillStyle = '#2f7a3a'; g.fillRect(px + 11, py + 17, 1, 3);
      } else if (biome.id === 'gloam' && clutter > .945) {
        g.fillStyle = '#1d4a30'; g.beginPath(); g.ellipse(px + 16, py + 18, 9, 5, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#e6caa0'; g.fillRect(px + 14, py + 12, 4, 7); g.fillStyle = '#8d3d4a'; g.fillRect(px + 10, py + 10, 12, 4);
      } else if (biome.id === 'frost' && clutter > .95) {
        g.fillStyle = '#f4fbff'; g.beginPath(); g.ellipse(px + 16, py + 18, 8, 4, 0, 0, Math.PI * 2); g.fill();
      } else if (biome.id === 'ash' && clutter > .955) {
        g.fillStyle = '#6a4034'; g.fillRect(px + 8, py + 16, 16, 5); g.fillStyle = '#c9a48a'; g.fillRect(px + 11, py + 14, 5, 3);
      } else if (clutter > .965) {
        g.fillStyle = biome.id === 'ash' ? '#5c463c' : biome.id === 'frost' ? '#d5e4ee' : '#667064';
        g.fillRect(px + 8, py + 16, 14, 7); g.fillStyle = '#9aa392'; g.fillRect(px + 10, py + 12, 8, 5);
      }
    }
    for (const lake of lakes) {
      if (lake.x + lake.rx < ox || lake.x - lake.rx > ox + CHUNK || lake.y + lake.ry < oy || lake.y - lake.ry > oy + CHUNK) continue;
      g.save();
      g.beginPath();
      g.ellipse(lake.x - ox, lake.y - oy, lake.rx, lake.ry, 0, 0, Math.PI * 2);
      g.clip();
      const x0 = Math.max(0, Math.floor((lake.x - lake.rx - ox) / TILE));
      const y0 = Math.max(0, Math.floor((lake.y - lake.ry - oy) / TILE));
      const x1 = Math.min(CHUNK / TILE, Math.ceil((lake.x + lake.rx - ox) / TILE));
      const y1 = Math.min(CHUNK / TILE, Math.ceil((lake.y + lake.ry - oy) / TILE));
      for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
        const n = hash(gx * 17 + tx, gy * 13 + ty);
        if (!blitTo(g, pickTile(envAssets.water, n) || waterTile, tx * TILE, ty * TILE)) {
          g.fillStyle = '#3c92d0'; g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
        }
        if (n > .72) {
          g.fillStyle = n > .86 ? '#7dcc6a' : '#3f8f4a';
          g.beginPath(); g.ellipse(tx * TILE + 16, ty * TILE + 18, 7, 4, n * 3, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#d7f4c8'; g.fillRect(tx * TILE + 14, ty * TILE + 16, 3, 2);
        }
      }
      g.restore();
    }
    for (let ty = 0; ty < CHUNK / TILE; ty++) for (let tx = 0; tx < CHUNK / TILE; tx++) {
      const wx = ox + tx * TILE + 16, wy = oy + ty * TILE + 16;
      if (!isPathTile(wx, wy) || !inWater(wx, wy)) continue;
      const px = tx * TILE, py = ty * TILE;
      g.fillStyle = '#6b4a30'; g.fillRect(px, py + 8, TILE, 16);
      g.fillStyle = '#c4a06a';
      for (let plank = 0; plank < 4; plank++) g.fillRect(px + 1, py + 8 + plank * 4, TILE - 2, 3);
      g.fillStyle = '#4e3422'; g.fillRect(px, py + 8, 3, 16); g.fillRect(px + TILE - 3, py + 8, 3, 16);
    }
    return c;
  }
  function drawGround(cam) {
    const gx0 = Math.max(0, Math.floor(cam.x / CHUNK));
    const gy0 = Math.max(0, Math.floor(cam.y / CHUNK));
    const gx1 = Math.min(Math.floor((MAP_W - 1) / CHUNK), Math.floor((cam.x + W) / CHUNK));
    const gy1 = Math.min(Math.floor((MAP_H - 1) / CHUNK), Math.floor((cam.y + H) / CHUNK));
    let baked = 0;
    for (let gy = gy0; gy <= gy1; gy++) for (let gx = gx0; gx <= gx1; gx++) {
      const key = worldRevision + ':' + gx + ':' + gy;
      let canvas = chunkCache.get(key);
      if (!canvas && baked < 6) { canvas = bakeChunk(gx, gy); chunkCache.set(key, canvas); baked++; }
      if (canvas) ctx.drawImage(canvas, gx * CHUNK, gy * CHUNK);
      else { const biome = zoneAt(gx * CHUNK + 16, gy * CHUNK + 16); ctx.fillStyle = biome.color; ctx.fillRect(gx * CHUNK, gy * CHUNK, CHUNK, CHUNK); }
    }
    const edge = 34; ctx.fillStyle = '#253438';
    ctx.fillRect(0, 0, MAP_W, edge); ctx.fillRect(0, 0, edge, MAP_H); ctx.fillRect(0, MAP_H - edge, MAP_W, edge); ctx.fillRect(MAP_W - edge, 0, edge, MAP_H);
  }
  function drawLakeRim() {
    for (const lake of lakes) {
      if (lake.x + lake.rx < state.camera.x - 40 || lake.x - lake.rx > state.camera.x + W + 40) continue;
      if (lake.y + lake.ry < state.camera.y - 40 || lake.y - lake.ry > state.camera.y + H + 40) continue;
      const shimmer = Math.sin(state.elapsed * 2) * .08 + .1;
      ctx.fillStyle = `rgba(255,255,255,${shimmer})`;
      ctx.fillRect(lake.x - lake.rx * .4, lake.y - lake.ry * .25, lake.rx * .5, 3);
      ctx.strokeStyle = '#2c6b38'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(lake.x, lake.y, lake.rx + 2, lake.ry + 2, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#d7f4ff88'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(lake.x, lake.y, lake.rx - 8, lake.ry - 6, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  function treeCutoff(zoneId) { return zoneId === 'gloam' ? .9 : zoneId === 'meadow' ? .945 : .93; }
  function collectTrees(cam, actors) {
    const sx = Math.floor(cam.x / TILE) - 2, sy = Math.floor(cam.y / TILE) - 2;
    const ex = Math.ceil((cam.x + W) / TILE) + 2, ey = Math.ceil((cam.y + H) / TILE) + 2;
    for (let y = sy; y < ey; y++) for (let x = sx; x < ex; x++) {
      const h = hash(x + 900, y - 40), wx = x * TILE + 16, wy = y * TILE + 17;
      if (inWater(wx, wy) || isPathTile(wx, wy)) continue;
      const zone = zoneAt(wx, wy);
      if (h > treeCutoff(zone.id)) actors.push({ y: wy, draw: () => drawTree(wx, wy, h, zone) });
      else if (h > .88 && Math.abs(wy - 1536) < 170 && wx < 3900) actors.push({ y: wy, draw: () => {
        ctx.fillStyle = '#e5d78d'; ctx.globalAlpha = .72; ctx.fillRect(wx, wy, 5, 4); ctx.fillStyle = '#f8f1ba'; ctx.fillRect(wx + 2, wy - 3, 3, 3); ctx.globalAlpha = 1;
      } });
    }
  }
  function drawTree(x, y, h, zone) {
    ctx.fillStyle = '#17231f55'; ctx.beginPath(); ctx.ellipse(x, y + 4, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    const list = bakedTrees[zone.id];
    if (list && list.length) {
      const sprite = list[Math.floor(h * 997) % list.length];
      const flip = h > .62;
      const w = sprite.width, ht = sprite.height;
      ctx.drawImage(sprite, Math.round(x + (flip ? w / 2 : -w / 2)), Math.round(y - ht + 6), flip ? -w : w, ht);
      return;
    }
    if (atlas.complete && atlas.naturalWidth) {
      const c = zone.id === 'ash' ? 21 : zone.id === 'frost' ? 17 : zone.id === 'gloam' ? 15 : 13, r = zone.id === 'ash' ? 9 : 10;
      atlasTile(c + Math.floor(h * 100) % 3, r, x - 34, y - 61, 68);
    } else { ctx.fillStyle = zone.accent; ctx.fillRect(x - 20, y - 42, 40, 43); ctx.fillRect(x - 7, y - 57, 14, 20); ctx.fillStyle = '#493a30'; ctx.fillRect(x - 4, y, 8, 18); }
  }
  function drawFishingSpots(){
    for(const s of fishingSpots){ctx.fillStyle='#554536';ctx.fillRect(s.x-32,s.y-10,56,12);ctx.fillStyle='#987650';ctx.fillRect(s.x-28,s.y-12,48,5);ctx.fillStyle='#d5b777';ctx.fillRect(s.x+10,s.y-24,3,21);ctx.strokeStyle='#eee2b6';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(s.x+11,s.y-23);ctx.quadraticCurveTo(s.x+17,s.y-5,s.x+20,s.y+4);ctx.stroke();ctx.fillStyle='#e5d789';ctx.fillRect(s.x+17,s.y+3,5,4);}
  }
  function drawStations(){
    for(let i=0;i<cookStations.length;i++){const s=cookStations[i];ctx.fillStyle='#24312c';ctx.fillRect(s.x-26,s.y+9,52,8);ctx.fillStyle='#6f604a';ctx.fillRect(s.x-24,s.y-2,48,12);ctx.fillStyle='#b69160';ctx.fillRect(s.x-19,s.y-6,38,8);const pulse=.55+Math.sin(state.elapsed*3+i)*.25;ctx.fillStyle=`rgba(255,157,81,${pulse})`;ctx.fillRect(s.x-6,s.y-19,12,17);ctx.fillStyle='#fff1b5';ctx.fillRect(s.x-2,s.y-11,5,8);atlasTile(55,6,s.x+22,s.y-22,28);}
    for(const s of alchemyStations){ctx.fillStyle='#2c3148';ctx.fillRect(s.x-18,s.y-6,36,16);ctx.fillStyle='#6d4bb8';ctx.fillRect(s.x-7,s.y-22,12,16);ctx.fillStyle='#e4d4ff';ctx.fillRect(s.x-4,s.y-18,6,6);ctx.fillStyle='#49b7c4';ctx.fillRect(s.x+4,s.y-16,5,10);}
    for(const s of smithStations){ctx.fillStyle='#3d342c';ctx.fillRect(s.x-22,s.y-2,44,12);ctx.fillStyle='#8b8e98';ctx.fillRect(s.x-16,s.y-12,30,8);ctx.fillStyle='#d7c08a';ctx.fillRect(s.x+10,s.y-24,5,16);ctx.fillStyle='#6a5644';ctx.fillRect(s.x-8,s.y-20,6,14);}
    if (envAssets.houses.length) { drawHouseSprite(561, 1448, 0); drawHouseSprite(646, 1604, 1); }
    else {
      ctx.fillStyle='#614f45';ctx.fillRect(528,1393,66,52);ctx.fillStyle='#a98162';ctx.fillRect(520,1384,82,16);ctx.fillStyle='#dbbe8d';ctx.fillRect(538,1413,15,32);ctx.fillStyle='#45525a';ctx.fillRect(560,1405,20,14);
      ctx.fillStyle='#493d3d';ctx.fillRect(606,1559,64,43);ctx.fillStyle='#96725d';ctx.fillRect(598,1550,80,15);ctx.fillStyle='#dec28e';ctx.fillRect(631,1575,15,27);
    }
  }
  function drawHouseSprite(x, y, i) {
    const img = envAssets.houses[i % envAssets.houses.length];
    const { w, h } = mediaSize(img || {});
    if (!w || !h) return;
    const dh = 84, dw = Math.round(w * (dh / h));
    ctx.fillStyle = '#1c282866'; ctx.beginPath(); ctx.ellipse(x, y + 6, dw * .28, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.drawImage(img, 0, 0, w, h, Math.round(x - dw / 2), Math.round(y - dh + 8), dw, dh);
  }
  function drawResource(node){
    const {x,y,type}=node;ctx.fillStyle='#1e2827';ctx.globalAlpha=.4;ctx.fillRect(x-12,y+5,25,5);ctx.globalAlpha=1;
    if(type==='herb'){
      if(atlas.complete&&atlas.naturalWidth)atlasTile(1+Math.floor(hash(Math.floor(x),Math.floor(y))*3),6,x-16,y-20,32);
      else{ctx.fillStyle='#8bc782';ctx.fillRect(x-7,y-10,14,14);ctx.fillStyle='#f4d783';ctx.fillRect(x-2,y-14,5,5);}
    }else if(type==='mushroom'){
      ctx.fillStyle='#e6caa0';ctx.fillRect(x-3,y-8,7,12);ctx.fillStyle='#bd6d63';ctx.fillRect(x-11,y-13,21,8);ctx.fillStyle='#f3d9ad';ctx.fillRect(x-5,y-11,3,2);ctx.fillRect(x+3,y-8,3,2);
    }else{
      ctx.fillStyle='#546477';ctx.fillRect(x-11,y-9,22,16);ctx.fillStyle='#9aabb8';ctx.fillRect(x-6,y-13,12,8);ctx.fillStyle='#d6e6df';ctx.fillRect(x-2,y-11,4,4);
    }
  }
  function drawChest(c){
    const x=c.x,y=c.y;
    if(chestArt.complete&&chestArt.naturalWidth){
      const frames=chestArt.naturalWidth>chestArt.naturalHeight*1.45?2:1;
      const fw=chestArt.naturalWidth/frames,fh=chestArt.naturalHeight;
      const frame=c.opened&&frames>1?1:0;
      const scale=2,dw=fw*scale,dh=fh*scale;
      ctx.save();
      if(c.opened&&frames===1)ctx.globalAlpha=.72;
      ctx.fillStyle='#1c282866';ctx.beginPath();ctx.ellipse(x,y+6,dw*.35,5,0,0,Math.PI*2);ctx.fill();
      ctx.drawImage(chestArt,frame*fw,0,fw,fh,Math.round(x-dw/2),Math.round(y-dh+10),dw,dh);
      ctx.restore();
      return;
    }
    ctx.fillStyle='#1c2828';ctx.fillRect(x-17,y+7,35,7);
    ctx.fillStyle=c.opened?'#55483d':'#805734';ctx.fillRect(x-16,y-11,32,20);
    ctx.fillStyle=c.opened?'#746353':'#b7884d';ctx.fillRect(x-18,y-15,36,9);
    ctx.fillStyle='#e0bb72';ctx.fillRect(x-3,y-6,6,9);ctx.fillRect(x-15,y+1,30,3);
    if(!c.opened){ctx.fillStyle='#f8d98f';ctx.fillRect(x-2,y-3,4,5);}
    else {ctx.fillStyle='#b9a4ed';ctx.fillRect(x-5,y-11,10,2);}
  }
  function drawSheetFrame(img, col, row, x, y, scale) {
    if (!img.complete || !img.naturalWidth) return false;
    const frame = img.naturalWidth % 32 === 0 && img.naturalHeight % 32 === 0 ? 32 : (img.naturalWidth % 16 === 0 && img.naturalHeight % 16 === 0 ? 16 : img.naturalHeight);
    const cols = Math.max(1, Math.floor(img.naturalWidth / frame));
    const rows = Math.max(1, Math.floor(img.naturalHeight / frame));
    const c = ((col % cols) + cols) % cols;
    const r = ((row % rows) + rows) % rows;
    const dw = Math.round(frame * scale), dh = dw;
    ctx.drawImage(img, c * frame, r * frame, frame, frame, Math.round(x - dw / 2), Math.round(y - dh + 8), dw, dh);
    return true;
  }
  function drawElder(){
    const people = [{ x: 620, y: 1470, row: 0 }, { x: 860, y: 1608, row: 3 }];
    for (const npc of people) {
      ctx.fillStyle = '#17231f66'; ctx.beginPath(); ctx.ellipse(npc.x, npc.y + 4, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
      const frame = Math.floor(state.elapsed * 5) % 4;
      if (!drawSheetFrame(npcSheet, frame, npc.row, npc.x, npc.y, 2)) {
        ctx.fillStyle = '#544655'; ctx.fillRect(npc.x - 10, npc.y - 13, 21, 25);
        ctx.fillStyle = '#c8ab81'; ctx.fillRect(npc.x - 8, npc.y - 31, 16, 19);
        ctx.fillStyle = '#71937b'; ctx.fillRect(npc.x - 14, npc.y - 14, 28, 6);
      }
    }
  }
  function drawAnimal(animal) {
    const img = animalSheets[animal.kind] || animalSheets[0];
    ctx.fillStyle = '#17231f55'; ctx.beginPath(); ctx.ellipse(animal.x, animal.y + 3, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
    if (!img || !img.complete || !img.naturalHeight) { ctx.fillStyle = '#f4f0e8'; ctx.fillRect(animal.x - 6, animal.y - 8, 12, 8); return; }
    const frames = Math.max(1, Math.round(img.naturalWidth / img.naturalHeight));
    const fw = img.naturalWidth / frames, fh = img.naturalHeight;
    const frame = animal.moving ? Math.floor((animal.phase || 0) * 8) % frames : 0;
    const scale = fh > 40 ? 1 : 2, dw = fw * scale, dh = fh * scale;
    ctx.save();
    ctx.translate(Math.round(animal.x), Math.round(animal.y));
    ctx.scale(animal.face || 1, 1);
    ctx.drawImage(img, frame * fw, 0, fw, fh, Math.round(-dw / 2), Math.round(-dh + 6), dw, dh);
    ctx.restore();
  }
  function drawPortal(){
    const x=3620,y=1536;const pulse=.5+Math.sin(state.elapsed*2.4)*.5;
    ctx.fillStyle='#1e252d';ctx.fillRect(x-40,y+32,80,7);
    ctx.fillStyle=state.bossDefeated?`rgba(139,219,208,${.38+pulse*.22})`:`rgba(126,102,160,${.25+pulse*.15})`;
    ctx.fillRect(x-27,y-56,54,90);ctx.fillStyle=state.bossDefeated?'#91e1d7':'#7f708f';ctx.fillRect(x-18,y-46,36,75);
    ctx.fillStyle=state.bossDefeated?'#d7fff0':'#a18fb5';ctx.fillRect(x-13,y-37,26,60);ctx.fillStyle='#222633';ctx.fillRect(x-7,y-30,14,50);
    ctx.fillStyle='#6f6a77';ctx.fillRect(x-37,y+20,11,20);ctx.fillRect(x+27,y+18,11,22);ctx.fillRect(x-43,y+13,15,8);ctx.fillRect(x+28,y+11,15,8);
    ctx.fillStyle=state.bossDefeated?'#9ef2dc':'#c4a2dd';ctx.globalAlpha=.55+pulse*.4;ctx.fillRect(x-2,y-34,4,4);ctx.fillRect(x+9,y-21,3,3);ctx.fillRect(x-11,y+3,3,3);ctx.globalAlpha=1;
    if(state.boss?.alive){ctx.fillStyle='#e8b8f9';ctx.font='11px DM Mono';ctx.textAlign='center';ctx.fillText('GUARDIÁN',x,y-80);}
  }
  function drawSlimeActor(e, x) {
    if (!slimeLook.hasOwnProperty(e.type) || !slimeAnim) return false;
    const y = Math.round(e.y);
    ctx.fillStyle = '#16211d88';
    ctx.beginPath(); ctx.ellipse(x, y + 3, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    const dir = enemyDir(e);
    let action = 'idle', time = e.phase, fps = 6, loop = true;
    if (!e.alive) { action = 'death'; time = .8 - e.dying; fps = 8; loop = false; }
    else if (e.hitFlash > 0 && slimeAnim.hurt) { action = 'hurt'; fps = 10; }
    else if (e.attackCd > .85) { action = 'attack'; time = 1.3 - e.attackCd; fps = 12; loop = false; }
    else if (e.notice && Math.hypot(state.player.x - e.x, state.player.y - e.y) > 42) { action = 'move'; fps = 8; }
    const sheet = slimeSheets[e.type] || slimeSheet;
    ctx.save();
    drawSheetSprite(sheet, slimeAnim, dir, action, time, fps, loop, x, y, 2);
    if (e.hitFlash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(.8, e.hitFlash * 5); drawSheetSprite(sheet, slimeAnim, dir, action, time, fps, loop, x, y, 2); }
    ctx.restore();
    const info = monsterInfo[e.type] || monsterInfo.slime;
    if (e.alive && (e.hp < e.maxHp || Math.hypot(e.x - state.player.x, e.y - state.player.y) < 155)) {
      ctx.fillStyle = '#261e2d'; ctx.fillRect(x - 19, y - 34, 38, 4);
      ctx.fillStyle = info.color; ctx.fillRect(x - 19, y - 34, Math.max(0, 38 * e.hp / e.maxHp), 4);
    }
    if (e.alive && Math.hypot(e.x - state.player.x, e.y - state.player.y) < 155) {
      ctx.fillStyle = '#f3e9d7'; ctx.font = '8px DM Mono'; ctx.textAlign = 'center';
      ctx.fillText(`Nv.${e.level} · ${info.name}`, x, y - 40);
    }
    return true;
  }
  function drawSideMonster(e, x) {
    const spec = sideSheets[e.type];
    if (!spec) return false;
    const y = Math.round(e.y);
    ctx.fillStyle = '#16211d88';
    ctx.beginPath(); ctx.ellipse(x, y + 4, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    const dir = state.player.x < e.x ? 'left' : 'right';
    let action = 'idle', time = e.phase, fps = 8, loop = true;
    if (!e.alive) { action = 'death'; time = .8 - e.dying; fps = 8; loop = false; }
    else if (e.hitFlash > 0 && spec.hurt) { action = 'hurt'; fps = 10; }
    else if (e.attackCd > .85) { action = 'attack'; time = 1.3 - e.attackCd; fps = 12; loop = false; }
    else if (e.notice && Math.hypot(state.player.x - e.x, state.player.y - e.y) > 42) { action = 'move'; fps = 10; }
    ctx.save();
    if (!drawSheetSprite(spec.img, spec, dir, action, time, fps, loop, x, y, spec.scale || .84)) { ctx.restore(); return false; }
    if (e.hitFlash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(.75, e.hitFlash * 4); drawSheetSprite(spec.img, spec, dir, action, time, fps, loop, x, y, spec.scale || .84); }
    ctx.restore();
    const info = monsterInfo[e.type] || monsterInfo.slime;
    if (e.alive && (e.hp < e.maxHp || Math.hypot(e.x - state.player.x, e.y - state.player.y) < 170)) {
      ctx.fillStyle = '#261e2d'; ctx.fillRect(x - 22, y - 52, 44, 4);
      ctx.fillStyle = info.color; ctx.fillRect(x - 22, y - 52, Math.max(0, 44 * e.hp / e.maxHp), 4);
    }
    if (e.alive && Math.hypot(e.x - state.player.x, e.y - state.player.y) < 170) {
      ctx.fillStyle = '#f3e9d7'; ctx.font = '8px DM Mono'; ctx.textAlign = 'center';
      ctx.fillText(`Nv.${e.level} · ${info.name}`, x, y - 58);
    }
    return true;
  }
  function drawEnemy(e){
    const x=Math.round(e.x);
    if((e.windup||0)>0){ctx.save();ctx.globalAlpha=.4+(1-Math.min(1,e.windup/.7))*.5;ctx.strokeStyle='#ff6d6d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,e.y,e.type==='guardian'?40:28,0,Math.PI*2);ctx.stroke();ctx.restore();}
    if(drawSideMonster(e,x))return;
    if(drawSlimeActor(e,x))return;
    const y=Math.round(e.y+Math.sin(e.phase)*2),boss=e.type==='guardian';
    const info=monsterInfo[e.type]||monsterInfo.slime;
    ctx.fillStyle='#16211d';ctx.globalAlpha=.48;ctx.fillRect(x-(boss?24:15),y+10,boss?49:31,7);ctx.globalAlpha=1;
    if(boss){
      ctx.fillStyle=e.hitFlash>0?'#fff1f8':'#5d436f';ctx.fillRect(x-17,y-38,34,42);ctx.fillRect(x-24,y-28,9,22);ctx.fillRect(x+15,y-28,9,22);
      ctx.fillStyle='#c3a5cf';ctx.fillRect(x-15,y-45,30,12);ctx.fillRect(x-23,y-52,7,12);ctx.fillRect(x+16,y-52,7,12);
      ctx.fillStyle='#f5c6e4';ctx.fillRect(x-9,y-40,5,4);ctx.fillRect(x+5,y-40,5,4);ctx.fillStyle='#d39bcb';ctx.fillRect(x-4,y-26,8,4);
      ctx.fillStyle='#45314f';ctx.fillRect(x-19,y+1,14,18);ctx.fillRect(x+6,y+1,14,18);
    }else{
      const shade=e.type==='shade'||e.type==='frost_wisp';
      ctx.globalAlpha=shade?0.78:1;
      const body=e.hitFlash>0?'#fff3e5':info.color;
      const large=e.type.includes('golem'),wide=e.type==='wild_boar'||e.type.includes('wolf')||e.type==='ash_drake';
      ctx.fillStyle=body;
      if(large){ctx.fillRect(x-17,y-22,34,31);ctx.fillRect(x-22,y-11,8,19);ctx.fillRect(x+14,y-11,8,19);}
      else if(e.type==='mushroom'){ctx.fillRect(x-10,y-8,20,18);ctx.fillRect(x-17,y-18,34,12);ctx.fillStyle='#f0d7b8';ctx.fillRect(x-8,y-14,4,3);ctx.fillRect(x+8,y-11,4,3);}
      else if(wide){ctx.fillRect(x-17,y-11,34,20);ctx.fillRect(x-11,y-17,22,11);ctx.fillRect(x-16,y-17,6,8);ctx.fillRect(x+10,y-17,6,8);}
      else{ctx.fillRect(x-13,y-12,26,19);ctx.fillRect(x-9,y-19,18,9);ctx.fillRect(x-17,y-6,5,8);ctx.fillRect(x+12,y-6,5,8);}
      ctx.fillStyle=e.type==='shade'||e.type==='frost_wisp'?'#f2e8ff':'#24313b';
      ctx.fillRect(x-7,y-8,4,4);ctx.fillRect(x+4,y-8,4,4);ctx.fillStyle='#fff7ce';ctx.fillRect(x-6,y-7,2,2);ctx.fillRect(x+5,y-7,2,2);
      if(e.type==='wild_boar'||e.type.includes('golem')){ctx.fillStyle='#e5d0a0';ctx.fillRect(x-15,y-3,5,7);ctx.fillRect(x+10,y-3,5,7);}
      ctx.globalAlpha=1;
    }
    if(e.hp<e.maxHp||boss){ctx.fillStyle='#261e2d';ctx.fillRect(x-(boss?35:19),y-(boss?64:31),boss?70:38,4);ctx.fillStyle=boss?'#d891da':info.color;ctx.fillRect(x-(boss?35:19),y-(boss?64:31),Math.max(0,(boss?70:38)*e.hp/e.maxHp),4);}
    if(Math.hypot(e.x-state.player.x,e.y-state.player.y)<155){ctx.fillStyle='#f3e9d7';ctx.font='8px DM Mono';ctx.textAlign='center';ctx.fillText(`Nv.${e.level} · ${info.name}`,x,y-(boss?72:39));}
  }
  function drawPlayer(){
    const p=state.player,x=Math.round(p.x),y=Math.round(p.y);
    if(playerAnim){
      ctx.fillStyle='#1d222788';ctx.beginPath();ctx.ellipse(x,y+2,12,4.5,0,0,Math.PI*2);ctx.fill();
      let action='idle',time=state.elapsed,fps=6,loop=true;
      if(state.respawning){action='death';time=state.deathTime;fps=8;loop=false;}
      else if((state.swingTimer||0)>0){action='attack';time=.42-state.swingTimer;fps=14;loop=false;}
      else if(state.moving){action='move';fps=10;}
      const blink=state.invulnerable>0&&!state.respawning&&Math.floor(state.elapsed*12)%2===0;
      if(!blink)drawSheetSprite(playerSheet,playerAnim,heroDir(),action,time,fps,loop,x,y,2);
      if(state.cloneTimer>0){ctx.save();ctx.globalAlpha=.34;drawSheetSprite(playerSheet,playerAnim,heroDir(),state.moving?'move':'idle',state.elapsed,state.moving?10:6,true,x-16,y-8,2);ctx.restore();}
      if(state.barrierHp>0&&state.barrierTimer>0){const pulse=.72+Math.sin(state.elapsed*7)*.12;ctx.globalAlpha=pulse;ctx.strokeStyle='#9cf0da';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y-16,22,28,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
      return;
    }
    const yLegacy=Math.round(p.y+Math.sin(state.elapsed*8)*(keys.size||virtualKeys.size||padKeys.size?1.5:0.5));
    const outfit=state.classId==='duelist'?{shadow:'#634333',robe:'#d4985f',trim:'#f2c582'}:state.classId==='guardian'?{shadow:'#31534d',robe:'#73baaa',trim:'#b6e9d9'}:{shadow:'#4e3f68',robe:'#ad91d2',trim:'#d8c5fa'};
    if(state.barrierHp>0&&state.barrierTimer>0){const pulse=.72+Math.sin(state.elapsed*7)*.12;ctx.globalAlpha=pulse;ctx.strokeStyle='#9cf0da';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,yLegacy-7,25,36,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.1;ctx.fillStyle='#8be3d1';ctx.fill();ctx.globalAlpha=1;}
    if(state.invulnerable>0&&Math.floor(state.elapsed*12)%2===0)ctx.globalAlpha=.4;
    ctx.fillStyle='#1d2227';ctx.fillRect(x-11,yLegacy+12,23,6);
    ctx.fillStyle='#26253a';ctx.fillRect(x-9,y+6,8,10);ctx.fillRect(x+2,y+6,8,10);
    ctx.fillStyle=outfit.shadow;ctx.fillRect(x-12,y-13,24,22);ctx.fillStyle=outfit.robe;ctx.fillRect(x-10,y-11,20,16);ctx.fillStyle=outfit.shadow;ctx.fillRect(x-13,y-10,5,17);ctx.fillRect(x+8,y-10,5,17);ctx.fillStyle=outfit.trim;ctx.fillRect(x-3,y-9,6,3);
    ctx.fillStyle='#edc79c';ctx.fillRect(x-8,y-29,16,17);ctx.fillStyle='#342b3b';ctx.fillRect(x-9,y-32,18,8);ctx.fillRect(x+4,y-27,6,6);
    ctx.fillStyle='#2b2838';ctx.fillRect(x+p.faceX*4-2,y-23+p.faceY*2,3,2);
    ctx.fillStyle='#d8c49c';ctx.fillRect(x-13,y-12,4,11);
    if(state.swingTimer>0){ctx.save();ctx.translate(x,y-3);ctx.rotate(Math.atan2(p.faceY,p.faceX));ctx.fillStyle='#fff2c9';ctx.globalAlpha=.65;ctx.fillRect(8,-11,28,3);ctx.fillRect(31,-15,3,12);ctx.restore();}
    if(state.cloneTimer>0){ctx.globalAlpha=.3+.12*Math.sin(state.elapsed*11);ctx.fillStyle='#b9e8ff';ctx.fillRect(x-10,y-28,20,37);ctx.fillRect(x-13,y-35,26,8);ctx.globalAlpha=1;}
    if(state.invulnerable>0)ctx.globalAlpha=1;
  }
  function drawDust() {
    if (!dustAnim || !dustSheet.complete) return;
    for (const mote of dustMotes) {
      const frame = Math.min(dustAnim.frames - 1, Math.floor((1 - mote.life / mote.max) * dustAnim.frames));
      ctx.globalAlpha = Math.max(0, mote.life / mote.max);
      ctx.drawImage(dustSheet, frame * dustAnim.frame, 0, dustAnim.frame, dustAnim.height, Math.round(mote.x - dustAnim.frame), Math.round(mote.y - dustAnim.height), dustAnim.frame * 2, dustAnim.height * 2);
    }
    ctx.globalAlpha = 1;
  }
  function drawFishingLine() {
    const fish = state.fishing;
    if (!fish?.active || fish.spotX == null) return;
    const p = state.player;
    const bobX = fish.spotX + 18;
    const bite = fish.biteWindow > 0;
    const bobY = fish.spotY + 8 + Math.sin(state.elapsed * (bite ? 18 : 3.2)) * (bite ? 3 : 1.4);
    ctx.strokeStyle = '#f3ead0'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(p.x + p.faceX * 10, p.y - 20);
    ctx.quadraticCurveTo((p.x + bobX) / 2, Math.min(p.y, bobY) - 26, bobX, bobY);
    ctx.stroke();
    ctx.fillStyle = bite ? '#ffd2d2' : '#f2d48a';
    ctx.beginPath(); ctx.arc(bobX, bobY, bite ? 4 : 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = .45; ctx.fillStyle = '#b7e4f2';
    ctx.beginPath(); ctx.ellipse(bobX, bobY + 5, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function fxFrame(img) {
    if (!img?.complete || !img.naturalHeight) return null;
    const size = img.naturalHeight;
    if (!size || img.naturalWidth % size) return null;
    return { size, count: img.naturalWidth / size };
  }
  function drawFx(img, x, y, progress, scale) {
    const meta = fxFrame(img);
    if (!meta) return false;
    const frame = Math.min(meta.count - 1, Math.floor(Math.max(0, progress) * meta.count));
    const d = meta.size * (scale || 2);
    ctx.drawImage(img, frame * meta.size, 0, meta.size, meta.size, Math.round(x - d / 2), Math.round(y - d / 2), d, d);
    return true;
  }
  function drawEffects(){
    drawFishingLine();
    for(const effect of state.skillEffects){
      const progress=1-effect.life/effect.maxLife;
      const img=fxImg[effect.kind];
      if(img && drawFx(img, effect.x, effect.y, progress, effect.scale || 2)) continue;
      ctx.globalAlpha=Math.max(0,effect.life/effect.maxLife);ctx.strokeStyle=effect.color;ctx.lineWidth=4*(1-progress)+1;ctx.beginPath();ctx.arc(effect.x,effect.y,Math.max(8,effect.radius*progress),0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.08;ctx.fillStyle=effect.color;ctx.beginPath();ctx.arc(effect.x,effect.y,Math.max(8,effect.radius*progress),0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    }
    for(const f of floating){ctx.globalAlpha=Math.min(1,f.life*2);ctx.fillStyle=f.color;ctx.font='bold 12px DM Mono';ctx.textAlign='center';ctx.fillText(f.text,f.x,f.y);ctx.globalAlpha=1;}
  }
  function drawSkillProjectile(projectile){
    if (drawFx(fxImg[projectile.kind] || fxImg.haste, projectile.x, projectile.y, (state.elapsed * 14) % 1, 1.35)) return;
    const alpha=Math.min(1,projectile.life*3),radius=projectile.radius;
    ctx.save();ctx.globalAlpha=alpha;const glow=ctx.createRadialGradient(projectile.x,projectile.y,2,projectile.x,projectile.y,radius*2.4);glow.addColorStop(0,'#ffffff');glow.addColorStop(.24,projectile.color);glow.addColorStop(1,`${projectile.color}00`);ctx.fillStyle=glow;ctx.beginPath();ctx.arc(projectile.x,projectile.y,radius*2.4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff8e9';ctx.beginPath();ctx.arc(projectile.x,projectile.y,radius*.42,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawScreenHud(){
    if(state.phase!=='game')return;
    if(state.levelBanner){
      const banner=state.levelBanner, alpha=Math.min(1,banner.life*2);
      ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='#141624ee';ctx.fillRect(W/2-168,128,336,40);ctx.strokeStyle='#d7b56a';ctx.strokeRect(W/2-168,128,336,40);
      ctx.fillStyle='#ffe7b0';ctx.font='bold 13px Manrope';ctx.textAlign='center';ctx.fillText(`NIVEL ${banner.level}`,W/2,146);
      ctx.fillStyle='#ddd6c6';ctx.font='9px DM Mono';ctx.fillText('+18 VIDA    +8 MANÁ    +3 ATAQUE    +1 DEFENSA',W/2,162);ctx.restore();
    }
    const target=state.boss?.alive?state.boss:state.enemies.filter(e=>e.alive&&Math.hypot(e.x-state.player.x,e.y-state.player.y)<190).sort((a,b)=>Math.hypot(a.x-state.player.x,a.y-state.player.y)-Math.hypot(b.x-state.player.x,b.y-state.player.y))[0];
    if(target){const info=monsterInfo[target.type]||monsterInfo.slime;ctx.fillStyle='#11131ce8';ctx.fillRect(W/2-173,86,346,37);ctx.strokeStyle='#e7c98a';ctx.strokeRect(W/2-173,86,346,37);ctx.fillStyle='#fff6e4';ctx.font='9px DM Mono';ctx.textAlign='center';ctx.fillText(`${info.name.toUpperCase()} · NV. ${target.level}`,W/2,100);ctx.fillStyle='#382b3b';ctx.fillRect(W/2-150,108,300,5);ctx.fillStyle=target.type==='guardian'?'#d88ee1':info.color;ctx.fillRect(W/2-150,108,300*Math.max(0,target.hp/target.maxHp),5);}
  }

  async function inflateRaw(bytes) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  async function readZip(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(url);
    const buf = await res.arrayBuffer();
    const view = new DataView(buf), bytes = new Uint8Array(buf);
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 66000); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    const files = new Map();
    if (eocd < 0) return files;
    const count = view.getUint16(eocd + 10, true);
    let cd = view.getUint32(eocd + 16, true);
    for (let n = 0; n < count && files.size < 180; n++) {
      if (cd + 46 > bytes.length || view.getUint32(cd, true) !== 0x02014b50) break;
      const method = view.getUint16(cd + 10, true);
      const compSize = view.getUint32(cd + 20, true);
      const nameLen = view.getUint16(cd + 28, true);
      const extraLen = view.getUint16(cd + 30, true);
      const commentLen = view.getUint16(cd + 32, true);
      const localOff = view.getUint32(cd + 42, true);
      const name = new TextDecoder().decode(bytes.subarray(cd + 46, cd + 46 + nameLen)).replace(/\\/g, '/');
      cd += 46 + nameLen + extraLen + commentLen;
      if (!/\.png$/i.test(name) || /preview|thumb|credit/i.test(name) || compSize <= 0 || compSize > 12000000) continue;
      if (localOff + 30 > bytes.length) continue;
      const dataStart = localOff + 30 + view.getUint16(localOff + 26, true) + view.getUint16(localOff + 28, true);
      if (dataStart + compSize > bytes.length) continue;
      const comp = bytes.subarray(dataStart, dataStart + compSize);
      try {
        const data = method === 0 ? comp : method === 8 ? await inflateRaw(comp) : null;
        if (data) files.set(name, data);
      } catch { /* entrada ilegible */ }
    }
    return files;
  }
  function bytesToImage(bytes, name) {
    return new Promise((resolve) => {
      const img = new Image();
      img._name = name || '';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
    });
  }
  function spriteCanvas(part) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, part.sw); c.height = Math.max(1, part.sh);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(part.img, part.sx, part.sy, part.sw, part.sh, 0, 0, part.sw, part.sh);
    return c;
  }
  function sliceTiles(img) {
    const w = img.naturalWidth, h = img.naturalHeight;
    if (w <= 64 && h <= 64) return [img];
    const size = w % 32 === 0 && h % 32 === 0 ? 32 : w % 16 === 0 && h % 16 === 0 ? 16 : 0;
    if (!size || w / size > 20 || h / size > 20) return [];
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const g = off.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, w, h).data;
    const tiles = [];
    const step = Math.max(2, size >> 4);
    for (let r = 0; r < h / size && tiles.length < 20; r++) for (let c = 0; c < w / size && tiles.length < 20; c++) {
      let ink = 0;
      for (let y = 0; y < size; y += step) for (let x = 0; x < size; x += step) if (data[((r * size + y) * w + c * size + x) * 4 + 3] > 24) ink++;
      if (ink < 4) continue;
      const tile = document.createElement('canvas');
      tile.width = size; tile.height = size;
      tile.getContext('2d').drawImage(img, c * size, r * size, size, size, 0, 0, size, size);
      tiles.push(tile);
    }
    return tiles;
  }
  function takeParts(img, name) {
    if (img.naturalWidth < 96 && img.naturalHeight < 96) return [{ img, sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight, name }];
    const parts = sliceSprites(img, Math.max(16, Math.floor(img.naturalHeight * 0.2)));
    if (parts.length > 1) return parts.map(p => ({ ...p, name }));
    return [{ img, sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight, name }];
  }
  async function adoptEnvironment(files) {
    for (const [name, data] of files) {
      const img = await bytesToImage(data, name);
      if (!img?.naturalWidth) continue;
      const n = name.toLowerCase();
      const has = (...words) => words.some(word => n.includes(word));
      if (has('tree', 'oak', 'pine', 'cactus', 'palm', 'stump')) envAssets.trees.push(...takeParts(img, name));
      else if (has('house', 'cabin', 'cottage', 'building', 'tent', 'hut')) {
        const parts = img.naturalWidth > img.naturalHeight * 1.7 ? takeParts(img, name).slice(0, 4).map(spriteCanvas) : [img];
        envAssets.houses.push(...parts);
      } else if (has('rock', 'stone', 'boulder', 'pebble')) {
        const parts = takeParts(img, name);
        envAssets.rocks.push(...(parts.length > 1 ? parts.map(spriteCanvas) : [img]));
      } else if (has('bush', 'shrub', 'hedge')) envAssets.bushes.push(img);
      else if (has('flower', 'mushroom', 'plant', 'fern', 'weed')) envAssets.plants.push(img);
      else if (has('fence', 'sign', 'well', 'bridge', 'campfire')) envAssets.props.push(img);
      else if (has('water', 'ocean', 'river')) envAssets.water.push(...sliceTiles(img));
      else if (has('snow', 'ice') && !has('tree')) envAssets.snow.push(...sliceTiles(img));
      else if ((has('sand', 'desert') || (has('dirt') && !has('path'))) && !has('tree')) envAssets.sand.push(...sliceTiles(img));
      else if (has('path', 'road', 'cobble')) envAssets.path.push(...sliceTiles(img));
      else if (has('forest', 'moss', 'swamp') && has('grass', 'ground', 'tile')) envAssets.forest.push(...sliceTiles(img));
      else if (has('grass', 'ground', 'floor', 'terrain') && !has('tileset', 'atlas')) envAssets.grass.push(...sliceTiles(img));
      else if (img.naturalWidth <= 96 && img.naturalHeight <= 140) envAssets.plants.push(img);
    }
  }
  function analyzeSideSheet(img, scale) {
    const { w, h } = mediaSize(img);
    let frame = 0;
    for (const size of [100, 96, 80, 64, 48, 32]) {
      if (w % size === 0 && h % size === 0 && w / size <= 24 && h / size <= 12) { frame = size; break; }
    }
    if (!frame) return null;
    const cols = w / frame, rows = h / frame;
    const off = document.createElement('canvas');
    off.width = w; off.height = h;
    const g = off.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0);
    const data = g.getImageData(0, 0, w, h).data;
    const counts = [];
    let foot = 0;
    for (let r = 0; r < rows; r++) {
      let n = 0;
      for (let c = 0; c < cols; c++) {
        let opaque = 0, maxY = 0;
        for (let y = 0; y < frame; y += 4) for (let x = 0; x < frame; x += 4) {
          if (data[((r * frame + y) * w + c * frame + x) * 4 + 3] > 32) { opaque++; if (y > maxY) maxY = y; }
        }
        if (opaque > 5) { n++; foot = Math.max(foot, maxY); }
        else if (n) break;
      }
      counts.push(n);
    }
    const used = counts.map((n, i) => ({ n, i })).filter(row => row.n > 0);
    if (!used.length) return null;
    const idle = used[0], move = used[1] || used[0];
    const attack = used.length > 2 ? used[2] : used[0];
    const hurt = used.length > 4 ? used[used.length - 2] : null;
    const death = used.length > 3 ? used[used.length - 1] : null;
    const spec = {
      img, frame, foot: Math.min(.98, (foot + 2) / frame), scale,
      idle: { side: { row: idle.i, frames: idle.n } },
      move: { side: { row: move.i, frames: move.n } },
      attack: { side: { row: attack.i, frames: attack.n } }
    };
    if (hurt) spec.hurt = { side: { row: hurt.i, frames: hurt.n } };
    if (death) spec.death = { row: death.i, frames: death.n };
    return spec;
  }
  async function adoptMonsters(files) {
    async function bind(test, key, scale) {
      const matches = [...files.entries()].filter(([name]) => test(name.toLowerCase())).sort((a, b) => b[1].length - a[1].length);
      if (!matches.length) return;
      const img = await bytesToImage(matches[0][1], key);
      const spec = img && analyzeSideSheet(img, scale);
      if (spec) sideSheets[key] = spec;
    }
    await bind(n => n.endsWith('.png') && n.includes('demon') && !n.includes('demoness'), 'demon', .86);
    await bind(n => n.endsWith('.png') && n.includes('blood'), 'blood_monster', 1);
    if (!sideSheets.demon && !sideSheets.blood_monster) {
      const rest = [...files.entries()].filter(([name]) => name.toLowerCase().endsWith('.png') && !/preview|thumb/.test(name.toLowerCase())).sort((a, b) => b[1].length - a[1].length);
      if (rest[0]) {
        const img = await bytesToImage(rest[0][1], 'demon');
        const spec = img && analyzeSideSheet(img, .86);
        if (spec) sideSheets.demon = spec;
      }
      if (rest[1]) {
        const img = await bytesToImage(rest[1][1], 'blood_monster');
        const spec = img && analyzeSideSheet(img, 1);
        if (spec) sideSheets.blood_monster = spec;
      }
    }
    seedPackedMonsters();
  }
  function seedPackedMonsters() {
    if (!sideSheets.demon && !sideSheets.blood_monster) return;
    for (const key of state.generatedChunks) {
      const [gx, gy] = key.split(':').map(Number);
      const biome = zoneAt(gx * CHUNK + CHUNK / 2, gy * CHUNK + CHUNK / 2);
      if (biome.id !== 'gloam' && biome.id !== 'ash') continue;
      if (state.enemies.some(e => Math.floor(e.x / CHUNK) === gx && Math.floor(e.y / CHUNK) === gy && (e.type === 'demon' || e.type === 'blood_monster'))) continue;
      const type = biome.id === 'ash' || !sideSheets.blood_monster ? 'demon' : (hash(gx, gy) > .45 ? 'blood_monster' : 'demon');
      if (!sideSheets[type]) continue;
      const x = gx * CHUNK + 120 + hash(gx + 3, gy + 8) * (CHUNK - 240);
      const y = gy * CHUNK + 120 + hash(gx + 9, gy + 2) * (CHUNK - 240);
      if (inWater(x, y) || isPathTile(x, y) || inSanctuary(x, y)) continue;
      const [lo, hi] = biome.level;
      state.enemies.push(makeEnemy(type, x, y, lo + Math.floor(hash(gx, gy) * (hi - lo + 1)), biome.id));
    }
  }
  async function loadWorldPacks() {
    try { await adoptEnvironment(await readZip('assets/Free Enviroment.zip')); } catch { /* Cute Fantasy sigue de respaldo */ }
    try { await adoptMonsters(await readZip('assets/Tiny RPG Character Asset Pack 02 v1.01-Free Demon_A&Blood Monster_A.zip')); } catch { /* sin hojas nuevas */ }
    rebuildTrees();
    bumpWorld();
  }

  function frame(t){const dt=Math.min(.04,Math.max(0,(t-state.lastTime)/1000||0));state.lastTime=t;update(dt);draw();requestAnimationFrame(frame);}
  initWorld();
  const saved=loadGame();
  if(saved&&restoreSaved(saved)){state.phase='game';state.camera.x=Math.max(0,state.player.x-W/2);state.camera.y=Math.max(0,state.player.y-H/2);updateUI();modal.innerHTML='';if(saved.migrated)saveGame();if(!state.classId&&state.player.level>=5)openClassSelection();startMusic();}
  else showIntro();
  loadWorldPacks();
  requestAnimationFrame(frame);
})();
