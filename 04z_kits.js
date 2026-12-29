// ===== Beta v14.0 — Type Soul element roster (moves from the Type Soul wiki / guides). Every move is data run through specCast(). =====
// spec: { k: dash|tp|proj|nova|aoe|line|beam|buff|summon|blink|counter, ...params, stun, word, status, kb, posture, ub, launch, steal, at }
const TS_ROSTER = {
  // ---------- Shinigami Shikai ----------
  Snow: { race: 'shinigami', col: '#e3f2fd', st: 'slow', stack: 'Temperature', d: 'Sode no Shirayuki: every hit raises your Temperature (+3% damage per stack)', m: [
    ['Third Step', { k: 'aoe', n: 1, r: 120, dmg: 20, delay: 0.5, stun: 1.0, word: 'FROZEN' }, 'Tsugi no Mai: plant your blade and a pillar of ice erupts under the target, freezing it.'],
    ['Next Dance', { k: 'line', len: 420, n: 7, dmg: 7, stun: 0.6, word: 'FROZEN' }, 'Hakuren: a wave of frost races forward, freezing everything it touches.'],
    ['Choreography', [{ k: 'dash', sp: 900, r: 110, arc: 1.6, dmg: 9, hits: 2, gap: 0.15 }, { k: 'nova', r: 170, dmg: 14, at: 0.45, stun: 0.7, word: 'FROZEN' }], 'A spinning dance of slashes ending in a burst of snow.'],
    ['Hakka no Togame', { k: 'nova', r: 300, dmg: 34, delay: 0.6, stun: 2, word: 'FROZEN SOLID' }, 'Bankai: drop to absolute zero — everything around you freezes solid.']] },
  'Kyoka Suigetsu': { race: 'shinigami', col: '#9575cd', d: 'Complete hypnosis: hits can make foes lose track of you', m: [
    ['Shatter', { k: 'tp', behind: true, dmg: 16, stun: 0.6, word: 'SHATTERED', r: 600 }, 'Your image shatters like glass — the real you is already behind them.'],
    ['True Power', { k: 'nova', r: 220, dmg: 22, delay: 0.35, kb: 800, posture: 40 }, 'Drop the illusion and release your true reiatsu in a crushing wave.'],
    ['Kaizen Saimin', [{ k: 'buff', invis: 2.5, dodge: true }, { k: 'summon', n: 2, life: 6, col: '#9575cd', name: 'Illusion' }], 'Kanzen Saimin: vanish and leave illusions of yourself to fight.'],
    ['Hōgyoku Fusion', { k: 'beam', len: 600, w: 70, dmg: 5, ticks: 10 }, 'Bankai: a beam of transcendent reiatsu.']] },
  Duality: { race: 'shinigami', col: '#eeeeee', alt: '#212121', d: 'Yin & Yang: Shift swaps between Yin (control) and Yang (damage)', m: [
    ['Duplex', { k: 'proj', t: 'getsuga', n: 2, spread: 0.25, v: 950, dmg: 11, rad: 24, pierce: 3 }, 'Two crescents — one white, one black.'],
    ['Phase', { k: 'blink', d: 260, r: 110, dmg: 14, stun: 0.5 }, 'Phase through space and strike where you reappear.'],
    ['Shift', { k: 'buff', yinyang: true, heal: 0.06 }, 'Swap between Yin and Yang. Yin: +20% defense, hits slow. Yang: +20% damage.'],
    ['Taiji', { k: 'nova', r: 260, dmg: 16, hits: 2, gap: 0.3, pull: true }, 'Bankai: the two halves spiral together and collapse.']] },
  Benihime: { race: 'shinigami', col: '#e91e63', d: 'Urahara\'s Benihime: crimson blasts and shields', m: [
    ['Nake', { k: 'proj', t: 'cero', n: 1, v: 1000, dmg: 18, rad: 20, pierce: 4 }, 'Nake, Benihime: a crimson blast of reiatsu.'],
    ['Portal Gigai', { k: 'blink', d: 320, r: 90, dmg: 10, decoy: true }, 'Leave a gigai behind and step through a portal.'],
    ['Chikasume', { k: 'aoe', n: 1, r: 110, dmg: 12, delay: 0.3, stun: 1.2, word: 'NETTED' }, 'Chikasumi no Tate / Kirisaki: a crimson net that binds the target.'],
    ['Kannonbiraki Benihime Aratame', { k: 'nova', r: 320, dmg: 30, delay: 0.5, posture: 60 }, 'Bankai: rebuild the battlefield — everything nearby is torn apart.']] },
  Assimilation: { race: 'shinigami', col: '#00bfa5', stack: 'Absorption', d: 'Gain stacks of Damage Absorption that empower Absorb', m: [
    ['Absorb', { k: 'dash', sp: 700, r: 100, arc: 1.4, dmg: 14, steal: 0.3 }, 'Absorb (M1/M2): rip energy from the target and add it to your stacks.'],
    ['Accel Strike', { k: 'dash', sp: 1500, r: 95, arc: 1.0, dmg: 16, kb: 600 }, 'Accelerate into a single brutal strike.'],
    ['Axe Kick', { k: 'aoe', n: 1, r: 90, dmg: 20, delay: 0.25, launch: true, stun: 0.8, near: true }, 'Leap and bring your heel down like an axe.'],
    ['Total Assimilation', { k: 'nova', r: 240, dmg: 10, hits: 3, gap: 0.25, steal: 0.25 }, 'Bankai: absorb everything around you.']] },
  Suzumebachi: { race: 'shinigami', col: '#ffd600', d: 'Nigeki Kessatsu: two stings in the same spot are lethal', m: [
    ['Two Steps', { k: 'tp', behind: true, dmg: 10, hits: 2, gap: 0.15, r: 500, homon: true }, 'Nigeki Kessatsu: two strikes on the same Hōmonka — the second detonates.'],
    ['Needle Infliction', { k: 'dash', sp: 1600, r: 80, arc: 0.6, dmg: 18, status: 'bleed', ub: true }, 'A lightning-fast needle thrust that pierces guard.'],
    ['Silent Approach', [{ k: 'buff', invis: 1.5 }, { k: 'tp', behind: true, dmg: 14, at: 0.5, stun: 0.6, r: 700 }], 'Onmitsukidō: vanish and sting from behind.'],
    ['Jakuhō Raikōben', { k: 'aoe', n: 1, r: 160, dmg: 40, delay: 0.9 }, 'Bankai: a missile strike on the target.']] },
  Theatre: { race: 'shinigami', col: '#6a1b9a', d: 'Katen Kyōkotsu: the games of children become deadly', m: [
    ['Kageoni', { k: 'tp', behind: true, dmg: 18, r: 550, stun: 0.5, word: 'SHADOW TAG' }, 'Shadow tag: sink into a shadow and emerge from theirs.'],
    ['Wraith', { k: 'proj', t: 'bolt', n: 5, spread: 0.18, v: 850, dmg: 6, rad: 12, home: true }, 'Spectral blades that hunt the target.'],
    ['Iro Oni', { k: 'nova', r: 200, dmg: 16, delay: 0.3, status: 'bleed' }, 'Colour tag: call a colour — whoever bears it is cut.'],
    ['Katen Kyōkotsu: Karamatsu Shinjū', { k: 'beam', len: 500, w: 60, dmg: 6, ticks: 8 }, 'Bankai: a tragedy in which the audience bleeds.']] },
  Flower: { race: 'shinigami', col: '#f48fb1', d: 'Senbonzakura: a thousand cherry-blossom blades', m: [
    ['Blossom', { k: 'aoe', n: 3, spread: 90, r: 80, dmg: 9, delay: 0.3, status: 'bleed' }, 'Petal blades bloom around the target.'],
    ['Overflow', { k: 'line', len: 520, n: 8, dmg: 6, w: 70 }, 'A river of blades floods forward.'],
    ['Seamless Cuts', { k: 'nova', r: 160, dmg: 5, hits: 5, gap: 0.12 }, 'Blades surround you and cut without pause.'],
    ['Senbonzakura Kageyoshi', { k: 'nova', r: 340, dmg: 6, hits: 8, gap: 0.15, status: 'bleed' }, 'Bankai: a hundred million blades.']] },
  Ink: { race: 'shinigami', col: '#212121', st: 'slow', ink: true, d: 'Inked: slows enemies and weakens their attacks', m: [
    ['Wavefront', { k: 'line', len: 450, n: 7, dmg: 8, ink: true }, 'A wave of ink rolls forward and stains every foe.'],
    ['Nameless', { k: 'tp', behind: false, dmg: 18, r: 500, ink: true }, 'Strike from nowhere — the wound has no name.'],
    ['Droplet', { k: 'aoe', n: 4, spread: 110, r: 70, dmg: 8, delay: 0.5, ink: true }, 'Drops of ink fall and splash.'],
    ['Tenkaichi Ink Shrine', { k: 'nova', r: 300, dmg: 26, delay: 0.5, ink: true }, 'Bankai: everything is written over.']] },
  Ice: { race: 'shinigami', col: '#80deea', d: 'Ice: freezes foes' }, Blood: { race: 'shinigami', col: '#b71c1c', d: 'Blood meter heals you over time' },
  Shinso: { race: 'shinigami', col: '#cfd8dc', d: 'Hitting Hyapponzashi extends your M1 range', m: [
    ['Shoot to Kill', { k: 'beam', len: 700, w: 30, dmg: 26, ticks: 1 }, 'Ikorose, Shinsō: the blade extends in an instant.'],
    ['Flesh Piercer', { k: 'line', len: 380, n: 5, dmg: 7, status: 'bleed' }, 'A rapid extension that pierces through.'],
    ['Hyapponzashi', { k: 'proj', t: 'bolt', n: 9, spread: 0.08, v: 1300, dmg: 4, rad: 8, reach: true }, 'Butō Renjin: a hundred stabs. If it hits, your M1 range grows.'],
    ['Kamishini no Yari', { k: 'beam', len: 1000, w: 40, dmg: 40, ticks: 1, status: 'bleed' }, 'Bankai: a 13-km blade, then the poison inside dissolves the wound.']] },
  Judgement: { race: 'shinigami', col: '#8d6e63', d: 'Judgement: crushing posture damage', m: [
    ['Justice', { k: 'aoe', n: 1, r: 120, dmg: 22, delay: 0.55, posture: 50 }, 'The blade of justice falls on the target.'],
    ['Objection!', { k: 'counter', t: 1.2, dmg: 20 }, 'Object! Block and punish the next attack.'],
    ['Hold it!', { k: 'nova', r: 200, dmg: 10, delay: 0.2, stun: 1.2, word: 'HOLD IT!' }, 'Everyone nearby is frozen in place.'],
    ['Kokujō Tengen Myō\'ō', { k: 'line', len: 520, n: 6, dmg: 12, w: 90, posture: 30 }, 'Bankai: the giant armoured judge cuts down.']] },
  Confusion: { race: 'shinigami', col: '#b39ddb', d: 'Confusion: warp and stun your foes', m: [
    ['Individuality', { k: 'summon', n: 2, life: 5, col: '#b39ddb', name: 'Self' }, 'Split into copies of yourself (hold for a variant).'],
    ['Mindmelt', { k: 'aoe', n: 1, r: 140, dmg: 16, delay: 0.4, stun: 1.0, word: 'CONFUSED' }, 'Melt the target\'s mind.'],
    ['Inverted World', { k: 'nova', r: 260, dmg: 12, delay: 0.3, stun: 0.8, word: 'INVERTED', invert: true }, 'Sakashima Yokoshima: up is down — foes are thrown around.'],
    ['Total Confusion', { k: 'nova', r: 320, dmg: 22, delay: 0.5, stun: 1.6, word: 'CONFUSED' }, 'Bankai: nothing is what it seems.']] },
  Berserk: { race: 'shinigami', col: '#ff3d00', rage: true, d: 'Taking damage makes you stronger', m: [
    ['Rageful Leap', { k: 'aoe', n: 1, r: 140, dmg: 22, delay: 0.45, near: true, kb: 700 }, 'Leap and crash down in a rage.'],
    ['Onslaught', { k: 'dash', sp: 800, r: 120, arc: 1.8, dmg: 7, hits: 4, gap: 0.12 }, 'An unstoppable flurry of swings.'],
    ['Power Through', { k: 'buff', armor: 2.5, buff: 'berserk', dur: 8 }, 'Grit your teeth: hyper armor and more damage.'],
    ['Nozarashi', { k: 'line', len: 600, n: 6, dmg: 18, w: 100, kb: 900 }, 'Bankai: a cut that splits the ground.']] },
  Wind: { race: 'shinigami', col: '#a7ffeb', d: 'Wind: heavy knockback', m: [
    ['Wind Crown', { k: 'nova', r: 160, dmg: 10, hits: 2, gap: 0.2, kb: 900 }, 'A crown of wind blasts outward.'],
    ['Wind Prison', { k: 'aoe', n: 1, r: 120, dmg: 6, delay: 0.3, pull: true, stun: 1.2, word: 'TRAPPED' }, 'Trap the target in a cyclone.'],
    ['Boreas Sphere', { k: 'proj', t: 'cero', n: 1, v: 600, dmg: 20, rad: 30, pierce: 5 }, 'A sphere of the north wind.'],
    ['Tempest', { k: 'nova', r: 320, dmg: 8, hits: 4, gap: 0.2, pull: true }, 'Bankai: a tempest that drags everything in.']] },
  Poison: { race: 'shinigami', col: '#76ff03', st: 'bleed', d: 'Poison: lingering damage', m: [
    ['Deteriorate', { k: 'aoe', n: 1, r: 130, dmg: 10, delay: 0.3, status: 'bleed', hazard: true }, 'A cloud of rot at the target.'],
    ['Blink', { k: 'blink', d: 260, r: 80, dmg: 10, status: 'bleed' }, 'Vanish and reappear with a toxic cut.'],
    ['Slither', { k: 'line', len: 420, n: 7, dmg: 6, status: 'bleed' }, 'A serpent of poison slithers forward.'],
    ['Plague', { k: 'nova', r: 300, dmg: 12, hits: 3, gap: 0.3, status: 'bleed' }, 'Bankai: a plague spreads from you.']] },
  Shadow: { race: 'shinigami', col: '#4a148c', d: 'Shadow: pulls and delayed death', m: [
    ['Shadow Pull', { k: 'aoe', n: 1, r: 110, dmg: 8, delay: 0.2, yank: true, stun: 0.5 }, 'A shadow hand drags the target to you.'],
    ['Delayed Death', { k: 'aoe', n: 1, r: 100, dmg: 28, delay: 1.6, ub: true }, 'Mark the target; the cut arrives late.'],
    ['Shadow Tendril', { k: 'line', len: 400, n: 6, dmg: 7, stun: 0.4 }, 'Tendrils burst from the ground in a line.'],
    ['Abyss', { k: 'nova', r: 280, dmg: 18, delay: 0.5, pull: true }, 'Bankai: the shadows swallow everything.']] },
  // ---------- Arrancar Resurrección (Z X C + V for Segunda) ----------
  Slash: { race: 'hollow', col: '#e53935', st: 'bleed', d: 'Slash: deep cuts', m: [
    ['Sword Sweep', { k: 'dash', sp: 700, r: 130, arc: 2.0, dmg: 16, status: 'bleed' }, 'A wide sweeping slash.'],
    ['Cross Slash', { k: 'proj', t: 'getsuga', n: 2, spread: 0.35, v: 950, dmg: 10, rad: 22, pierce: 3 }, 'Two crossing slashes fly forward.'],
    ['Blade Dance', { k: 'nova', r: 150, dmg: 6, hits: 4, gap: 0.12, status: 'bleed' }, 'Spin, cutting everything around you.'],
    ['Thousand Cuts', { k: 'aoe', n: 6, spread: 120, r: 70, dmg: 8, delay: 0.3, status: 'bleed' }, 'Segunda: a storm of cuts.']] },
  Storm: { race: 'hollow', col: '#69f0ae', d: 'Storm: lightning and gale', m: [
    ['Lanza del Relámpago', { k: 'proj', t: 'cero', n: 1, v: 1400, dmg: 24, rad: 18, pierce: 6, explode: 120 }, 'Throw a javelin of green lightning that explodes on impact.'],
    ['Relámpago Dash', { k: 'dash', sp: 1600, r: 90, arc: 1.2, dmg: 14, stun: 0.4 }, 'A lightning-quick charge.'],
    ['Tormenta', { k: 'aoe', n: 5, spread: 140, r: 70, dmg: 9, delay: 0.5, stun: 0.3 }, 'Lightning strikes rain down.'],
    ['Lanza Barrage', { k: 'proj', t: 'cero', n: 5, spread: 0.2, v: 1300, dmg: 12, rad: 14, pierce: 3 }, 'Segunda: a volley of javelins.']] },
  Shark: { race: 'hollow', col: '#0288d1', st: 'bleed', d: 'Tiburón: tidal shark', m: [
    ['Ola Azul', { k: 'proj', t: 'getsuga', n: 1, v: 1000, dmg: 18, rad: 30, pierce: 4 }, 'A blue wave fired from your blade.'],
    ['La Gota', { k: 'proj', t: 'bolt', n: 4, spread: 0.12, v: 1100, dmg: 6, rad: 10 }, 'Water-drop bullets.'],
    ['Cascada', { k: 'nova', r: 240, dmg: 18, delay: 0.5, kb: 900 }, 'A waterfall crashes around you.'],
    ['Trident', { k: 'line', len: 520, n: 6, dmg: 12, w: 80 }, 'Segunda: a trident of pressurised water.']] },
  Spirit: { race: 'hollow', col: '#90caf9', d: 'Los Lobos: a pack of spirit wolves', m: [
    ['Wolf Pack', { k: 'summon', n: 3, life: 8, col: '#90caf9', name: 'Spirit Wolf', kind: 'h_crawler' }, 'Summon spirit wolves that hunt for you.'],
    ['Spirit Bite', { k: 'tp', behind: false, dmg: 15, r: 500, steal: 0.15 }, 'Lunge and bite, draining spirit.'],
    ['Howl', { k: 'nova', r: 220, dmg: 8, delay: 0.2, stun: 0.9, word: 'TERRIFIED' }, 'A howl that freezes foes.'],
    ['Spirit Stampede', { k: 'line', len: 600, n: 8, dmg: 10, w: 90 }, 'Segunda: the whole pack charges.']] },
  Vampire: { race: 'hollow', col: '#880e4f', d: 'Lifesteal and crowd control', steal: 0.08, m: [
    ['Payday', { k: 'proj', t: 'cero', n: 1, v: 900, dmg: 16, rad: 18, explode: 100, stun: 0.5 }, 'A projectile that explodes on impact and stuns nearby enemies.'],
    ['Phage', { k: 'tp', behind: false, dmg: 14, r: 500, steal: 0.5 }, 'Bite the target and heal yourself.'],
    ['Echo', { k: 'nova', r: 220, dmg: 10, delay: 0.25, stun: 1.0, word: 'SCREAM' }, 'A scream that stuns everyone around you.'],
    ['Weapon Swap: Spear', { k: 'line', len: 560, n: 6, dmg: 14, w: 70, steal: 0.1 }, 'Segunda: swap to your spear and skewer a line.']] },
  Starrk: { race: 'hollow', col: '#90a4ae', d: 'Los Lobos: dual cero pistols and wolves', m: [
    ['Sonido Cleave', { k: 'dash', sp: 1300, r: 110, arc: 1.4, dmg: 16 }, 'Summon spirit pistols and cleave through with Sonído.'],
    ['Cero Metralleta', { k: 'proj', t: 'cero', n: 9, spread: 0.12, v: 1200, dmg: 6, rad: 14, stagger: 0.06 }, 'Cero Corazón / Metralleta: a barrage of ceros.'],
    ['Buster', { k: 'summon', n: 4, life: 6, col: '#90a4ae', name: 'Wolf', kind: 'h_crawler', boom: true }, 'Wolves that track enemies and explode.'],
    ['Devastar', { k: 'beam', len: 900, w: 90, dmg: 7, ticks: 10 }, 'Segunda: an extremely large, long-lasting cero.']] },
  Volcanica: { race: 'hollow', col: '#ff6d00', st: 'burn', d: 'Volcanica: raw damage', m: [
    ['Volcanic Trail', { k: 'line', len: 460, n: 7, dmg: 8, status: 'burn', hazard: true }, 'Leave a trail of lava.'],
    ['Great Eruption', { k: 'nova', r: 230, dmg: 24, delay: 0.5, status: 'burn', kb: 800 }, 'The ground erupts around you.'],
    ['Magma Plumes', { k: 'aoe', n: 4, spread: 130, r: 80, dmg: 12, delay: 0.6, status: 'burn' }, 'Plumes of magma burst under foes.'],
    ['Caldera', { k: 'nova', r: 340, dmg: 14, hits: 3, gap: 0.3, status: 'burn' }, 'Segunda: the whole area becomes a volcano.']] },
  Arrogante: { race: 'hollow', col: '#7cb342', st: 'bleed', d: 'Axe Empowerment: poison axe; M2 Miasma Shockwave', m: [
    ['Ascension', { k: 'dash', sp: 900, r: 120, arc: 1.6, dmg: 16, status: 'bleed' }, 'Rush in swinging your great axe.'],
    ['Decompose', { k: 'dash', sp: 1300, r: 100, arc: 1.0, dmg: 12, status: 'bleed', armor: 0.4 }, 'A fast armoured strike that applies decay.'],
    ['Funeral', { k: 'tp', behind: false, dmg: 14, r: 300, yank: true, kb: 900 }, 'A grab that throws the enemy back.'],
    ['Destino', { k: 'line', len: 560, n: 7, dmg: 10, w: 80, status: 'bleed' }, 'Segunda: summon poison pillars in a line.']] },
  Horse: { race: 'hollow', col: '#a5d6a7', d: 'Gamuza: Nelliel\'s lance', m: [
    ['Lanzador Verde', { k: 'proj', t: 'cero', n: 1, v: 1500, dmg: 26, rad: 20, pierce: 8 }, 'Hurl your lance — it spirals through everything.'],
    ['Haz De Cabra', { k: 'dash', sp: 1700, r: 100, arc: 1.0, dmg: 20, kb: 900 }, 'A charging lance strike.'],
    ['Lanzador De Aire', { k: 'aoe', n: 1, r: 130, dmg: 18, delay: 0.4, launch: true }, 'Launch the target into the air with your lance.'],
    ['Cero Doble', { k: 'counter', t: 1.4, dmg: 30 }, 'Segunda: swallow an attack and fire it back doubled.']] },
  Bio: { race: 'hollow', col: '#7b1fa2', d: 'Bio: voracious mutation', m: [
    ['Voracious Strike', { k: 'tp', behind: true, dmg: 16, r: 550, steal: 0.15 }, 'Teleport right behind the target and strike.'],
    ['Negative Power', { k: 'buff', buff: 'edge', dur: 6, heal: 0.05 }, 'Mutate: more damage for a short time.'],
    ['Destruction Wave', { k: 'beam', len: 700, w: 60, dmg: 22, ticks: 1 }, 'Shoot a powerful purple beam.'],
    ['Apex Mutation', { k: 'nova', r: 280, dmg: 20, delay: 0.4, steal: 0.1 }, 'Segunda: devour everything around you.']] },
  Light: { race: 'hollow', col: '#fff59d', d: 'Empress of Light', m: [
    ['Prismatic Bolt', { k: 'proj', t: 'bolt', n: 4, spread: 0.2, v: 900, dmg: 7, rad: 12, home: true, stun: 0.3 }, 'Homing light projectiles that stun.'],
    ['Starlight Surge', { k: 'tp', behind: false, dmg: 18, r: 600, charge: 0.4 }, 'A charging attack that teleports you to the target.'],
    ['Luminant Beacon', { k: 'aoe', n: 1, r: 110, dmg: 10, hits: 3, gap: 0.15, delay: 0.1, launch: true, near: true }, 'Strike upward in a combo of light.'],
    ['Sun Dance', { k: 'nova', r: 320, dmg: 26, delay: 0.7, stun: 1 }, 'Segunda: become a star, rise, and crash down.']] },
  Snake: { race: 'hollow', col: '#33691e', st: 'bleed', d: 'Snake: close-quarters fangs', m: [
    ['Snake Fang', { k: 'aoe', n: 3, spread: 70, r: 60, dmg: 9, delay: 0.25, status: 'bleed' }, 'Snake heads strike around the target.'],
    ['Rising Fang', [{ k: 'dash', sp: 900, r: 100, arc: 1.2, dmg: 10, launch: true }, { k: 'aoe', n: 1, r: 90, dmg: 14, at: 0.5, near: true }], 'A three-part combo: launch them up, then slam.'],
    ['Carving Slash', { k: 'tp', behind: true, dmg: 16, r: 500, status: 'bleed' }, 'Teleport behind the target and carve.'],
    ['Serpentine Erasure', { k: 'nova', r: 320, dmg: 9, hits: 4, gap: 0.2, status: 'bleed' }, 'Segunda: the Black Serpent erases everything.']] },
  Brilliance: { race: 'hollow', col: '#ffe082', d: 'Brilliance: shining blades', m: [
    ['Brilliant Bone Blade', { k: 'dash', sp: 1000, r: 110, arc: 1.4, dmg: 17 }, 'A short dash into a slash.'],
    ['Light Slip Blade', [{ k: 'dash', sp: 600, r: 100, arc: 1.4, dmg: 8, hits: 3, gap: 0.12 }, { k: 'blink', d: -220, at: 0.45 }], 'Walk forward slicing, then dash back.'],
    ['Shining Sabres', { k: 'proj', t: 'getsuga', n: 2, spread: 0.2, v: 1100, dmg: 12, rad: 24, pierce: 3 }, 'Fire two slashes toward your aim.'],
    ['Counter', { k: 'counter', t: 1.2, dmg: 24 }, 'Segunda: a parry that answers with light.']] },
  // ---------- Quincy Schrift (T, G) + Vollständig (Z, X) ----------
  Balance: { race: 'quincy', col: '#cfd8dc', stack: 'Order', volt: ['Vollständig: Equilibrium', '#eceff1'], d: 'Order stacks: each one strengthens your abilities', m: [
    ['Precedence Slice', { k: 'dash', sp: 1100, r: 110, arc: 1.4, dmg: 16 }, 'A slice that always comes first.'],
    ['Inbalance', { k: 'aoe', n: 1, r: 130, dmg: 18, delay: 0.4, posture: 50 }, 'Tip the scales against the target.'],
    ['Scales of Fate', { k: 'nova', r: 240, dmg: 16, delay: 0.4, steal: 0.15 }, 'Vollständig: misfortune is redistributed to your foes.'],
    ['Equilibrium', { k: 'beam', len: 700, w: 60, dmg: 6, ticks: 8 }, 'Vollständig: a beam of perfect balance.']] },
  'Death-Dealing': { race: 'quincy', col: '#1b5e20', dose: true, volt: ['Vollständig: Lethal Dose', '#00c853'], d: 'Dosage: at 100, foes take damage scaling with their max HP', m: [
    ['Gift Ball', { k: 'proj', t: 'cero', n: 1, v: 800, dmg: 12, rad: 22, explode: 90, dose: 30 }, 'Throw a ball of lethal dose.'],
    ['Gift Bad', { k: 'nova', r: 200, dmg: 8, delay: 0.3, dose: 25, hazard: true }, 'A poison bath around you.'],
    ['Lethal Dosage', { k: 'aoe', n: 3, spread: 100, r: 70, dmg: 8, delay: 0.4, dose: 30 }, 'Vollständig: dose rains from above.'],
    ['Tödliche Dosis', { k: 'nova', r: 320, dmg: 12, hits: 3, gap: 0.3, dose: 25 }, 'Vollständig: everything around you reaches its limit.']] },
  Visionary: { race: 'quincy', col: '#ff80ab', stack: 'Imagination', volt: ['Vollständig: Imagination', '#ff80ab'], d: 'Hits build Imagination (+3% damage per stack)', m: [
    ['Firing Squadron', { k: 'proj', t: 'arrow', n: 9, spread: 0.06, v: 1100, dmg: 5, stagger: 0.05 }, 'An imagined firing squad opens fire.'],
    ['Debris Pillars', { k: 'aoe', n: 4, spread: 120, r: 70, dmg: 11, delay: 0.5, launch: true }, 'Imagined pillars burst from the ground.'],
    ['The Visionary', { k: 'buff', armor: 3, heal: 0.15 }, 'Vollständig: imagine yourself invincible — hyper armour and a heal.'],
    ['Imagined Hero', { k: 'summon', n: 3, life: 8, col: '#ff80ab', name: 'Imagined Hero' }, 'Vollständig: your imagined heroes join the fight.']] },
  'X-Axis': { race: 'quincy', col: '#4fc3f7', volt: ['Vollständig: Sniper', '#4fc3f7'], d: 'X-Axis: a Reishi-infused sniper', m: [
    ['Diagram', { k: 'beam', len: 1100, w: 24, dmg: 24, ticks: 1, ub: true }, 'A sniper shot that pierces everything on its axis.'],
    ['Fissure', { k: 'line', len: 520, n: 7, dmg: 9 }, 'The axis splits the ground.'],
    ['Crosshair', { k: 'aoe', n: 1, r: 90, dmg: 30, delay: 0.9, ub: true }, 'Vollständig: mark and snipe.'],
    ['Axis Barrage', { k: 'proj', t: 'arrow', n: 7, spread: 0.1, v: 1500, dmg: 9, pierce: 5 }, 'Vollständig: piercing volley.']] },
  Miracle: { race: 'quincy', col: '#ffd54f', volt: ['Vollständig: Heilig', '#fff59d'], d: 'The Miracle: holy judgement and recovery', m: [
    ['Low Ruler', { k: 'aoe', n: 1, r: 140, dmg: 20, delay: 0.45, stun: 0.6 }, 'Judge from above.'],
    ['God\'s Direction', { k: 'beam', len: 700, w: 70, dmg: 8, ticks: 5 }, 'Point the way of god.'],
    ['Heilig Pfeil', { k: 'proj', t: 'arrow', n: 5, spread: 0.12, v: 1200, dmg: 9, pierce: 3 }, 'Vollständig: holy arrows.'],
    ['Miracle', { k: 'buff', heal: 0.35, armor: 2 }, 'Vollständig: a miracle — you recover.']] },
  Zombie: { race: 'quincy', col: '#8bc34a', volt: ['Vollständig: Undead Queen', '#9ccc65'], d: 'Enemies killed while infected rise as zombies that fight for you', m: [
    ['Blood Splatter', { k: 'proj', t: 'bolt', n: 5, spread: 0.2, v: 900, dmg: 6, status: 'bleed', zombie: true }, 'Splash infected blood — kills rise as your zombies.'],
    ['Self-infliction', { k: 'buff', buff: 'edge', dur: 8, selfDmg: 0.08 }, 'Cut yourself for power (+damage for 8s).'],
    ['Horde', { k: 'summon', n: 4, life: 10, col: '#8bc34a', name: 'Zombie', kind: 'hollow' }, 'Vollständig: raise a horde.'],
    ['Infection Wave', { k: 'nova', r: 280, dmg: 16, delay: 0.4, status: 'bleed', zombie: true }, 'Vollständig: everything nearby is infected.']] },
  Superstar: { race: 'quincy', col: '#ffeb3b', volt: ['Vollständig: Superstar', '#ffd600'], d: 'The Superstar: heroic showmanship', m: [
    ['Star Eagle Kick', { k: 'dash', sp: 1500, r: 100, arc: 1.0, dmg: 20, kb: 900 }, 'A flying star-powered kick.'],
    ['Star Flash', { k: 'nova', r: 200, dmg: 12, delay: 0.2, stun: 0.8, word: 'DAZZLED' }, 'A flash that dazzles everyone around you.'],
    ['Superstar Beam', { k: 'beam', len: 700, w: 80, dmg: 7, ticks: 8 }, 'Vollständig: a beam of starlight.'],
    ['Encore', { k: 'aoe', n: 5, spread: 140, r: 70, dmg: 12, delay: 0.5 }, 'Vollständig: stars fall for the crowd.']] },
  Explode: { race: 'quincy', col: '#ff6d00', st: 'burn', volt: ['Vollständig: Explosion', '#ff3d00'], d: 'The Explode: everything you touch becomes a bomb', m: [
    ['Bomb Kick', { k: 'dash', sp: 1100, r: 100, arc: 1.2, dmg: 14, explode: 110 }, 'A kick that detonates on impact.'],
    ['Firing Fist', { k: 'proj', t: 'cero', n: 3, spread: 0.2, v: 1000, dmg: 10, rad: 16, explode: 90 }, 'Explosive fists fly forward.'],
    ['Detonation', { k: 'aoe', n: 4, spread: 140, r: 90, dmg: 14, delay: 0.7, status: 'burn' }, 'Vollständig: everything around the target explodes.'],
    ['Big Bang', { k: 'nova', r: 340, dmg: 34, delay: 0.8, kb: 1200 }, 'Vollständig: one enormous explosion.']] },
  Butterfly: { race: 'quincy', col: '#ce93d8', volt: ['Vollständig: Schmetterling', '#e1bee7'], d: 'The Butterfly: graceful aerial strikes', m: [
    ['Flutterfall', { k: 'aoe', n: 5, spread: 120, r: 60, dmg: 8, delay: 0.5 }, 'Butterflies drift down and burst.'],
    ['Aerial Grace', [{ k: 'blink', d: 260 }, { k: 'nova', r: 140, dmg: 14, at: 0.25, launch: true }], 'Glide through the air and strike as you land.'],
    ['Wing Gust', { k: 'nova', r: 240, dmg: 10, delay: 0.2, kb: 1100 }, 'Vollständig: a beat of your wings.'],
    ['Metamorphosis', { k: 'buff', heal: 0.2, buff: 'edge', dur: 8 }, 'Vollständig: emerge stronger.']] },
  Royal: { race: 'quincy', col: '#7e57c2', volt: ['Vollständig: Crown', '#b388ff'], stack: 'Crest', d: 'Crests: each T/G use adds a Crest (+10% damage on every hit, up to 3, 15s each)', m: [
    ['Enhancement', { k: 'buff', buff: 'edge', dur: 8, crest: true }, 'Enhance yourself and gain a Crest.'],
    ['Resilience', { k: 'buff', armor: 2.5, heal: 0.1, crest: true }, 'Royal resilience: armour and a Crest.'],
    ['Royal Decree', { k: 'nova', r: 260, dmg: 18, delay: 0.4, stun: 0.8, word: 'KNEEL' }, 'Vollständig: everyone kneels.'],
    ['Crown Lances', { k: 'proj', t: 'arrow', n: 7, spread: 0.1, v: 1300, dmg: 9, pierce: 3 }, 'Vollständig: royal lances.']] },
  Fear: { race: 'quincy', col: '#6a1b9a', volt: ['Vollständig: Terror', '#7b1fa2'], d: 'The Fear: foes freeze in terror', m: [
    ['Fear Extension', { k: 'nova', r: 240, dmg: 8, delay: 0.3, stun: 1.0, word: 'TERRIFIED' }, 'Extend your fear to everyone near you.'],
    ['Impale', { k: 'line', len: 420, n: 6, dmg: 10, stun: 0.3 }, 'Spikes of dread impale a line.'],
    ['Nightmare', { k: 'aoe', n: 1, r: 140, dmg: 20, delay: 0.5, stun: 1.4, word: 'NIGHTMARE' }, 'Vollständig: the target lives its nightmare.'],
    ['Phobia', { k: 'nova', r: 320, dmg: 16, delay: 0.5, stun: 1.2, word: 'TERRIFIED' }, 'Vollständig: mass terror.']] },
  Power: { race: 'quincy', col: '#ff6f00', volt: ['Vollständig: Mighty', '#ff9100'], d: 'The Power: overwhelming strength', m: [
    ['Diamond Kick', { k: 'dash', sp: 850, r: 100, arc: 1.0, dmg: 20, kb: 1100, posture: 40 }, 'A kick as hard as diamond.'],
    ['Power Punch', { k: 'aoe', n: 1, r: 110, dmg: 24, delay: 0.35, near: true, kb: 1300 }, 'A punch that sends them flying.'],
    ['Mighty Slam', { k: 'nova', r: 240, dmg: 24, delay: 0.5, kb: 1000 }, 'Vollständig: slam the ground.'],
    ['Titan Rush', { k: 'dash', sp: 900, r: 130, arc: 1.8, dmg: 10, hits: 4, gap: 0.14 }, 'Vollständig: an unstoppable rush.']] },
  Glutton: { race: 'quincy', col: '#c62828', steal: 0.12, volt: ['Vollständig: Gluttony', '#d32f2f'], d: 'The Glutton: devours life (lifesteal on every hit)', m: [
    ['Maw', { k: 'aoe', n: 1, r: 120, dmg: 16, delay: 0.3, steal: 0.4, near: true }, 'A great maw snaps shut in front of you.'],
    ['Devour', { k: 'tp', behind: false, dmg: 18, r: 500, steal: 0.5 }, 'Lunge and devour.'],
    ['Feast', { k: 'nova', r: 220, dmg: 12, hits: 2, gap: 0.3, steal: 0.3 }, 'Vollständig: eat everything around you.'],
    ['Bottomless', { k: 'buff', heal: 0.3 }, 'Vollständig: digest and heal.']] },
  Love: { race: 'quincy', col: '#ff80ab', steal: 0.06, volt: ['Vollständig: Love', '#f48fb1'], d: 'The Love: charms and heals', m: [
    ['Love Arrow', { k: 'proj', t: 'arrow', n: 3, spread: 0.1, v: 1100, dmg: 9, stun: 0.5, word: 'CHARMED' }, 'Arrows of love charm whoever they hit.'],
    ['Heartbreak', { k: 'aoe', n: 1, r: 130, dmg: 20, delay: 0.5 }, 'Break their heart.'],
    ['Love Rain', { k: 'aoe', n: 5, spread: 140, r: 70, dmg: 9, delay: 0.5, stun: 0.4, word: 'CHARMED' }, 'Vollständig: hearts fall from the sky.'],
    ['Devotion', { k: 'buff', heal: 0.3, armor: 1.5 }, 'Vollständig: love heals you.']] },
  Overkill: { race: 'quincy', col: '#d50000', volt: ['Vollständig: Overkill', '#ff1744'], overkill: true, d: 'The Overkill: pour your power into Damage, Defence, Speed or Posture', m: [
    ['Overkill: Damage', { k: 'buff', buff: 'edge', dur: 10 }, 'Pour your Overkill into Damage.'],
    ['Overkill: Defence', { k: 'buff', armor: 3, heal: 0.08 }, 'Pour your Overkill into Defence.'],
    ['Overkill: Speed', { k: 'buff', haste: 8 }, 'Vollständig: pour it into Speed.'],
    ['Overkill: Posture', { k: 'buff', posture: 1, heal: 0.05 }, 'Vollständig: refill your Posture.']] },
};
// Schrift → Vollständig theme for the existing kits too
const VOLT_THEME = { Iron: ['Vollständig: Iron Maiden', '#90a4ae'], Wind: ['Vollständig: Gale', '#a7ffeb'], Heat: ['Vollständig: Inferno', '#ff5722'], Thunderbolt: ['Vollständig: Thunder', '#ffff00'], Nimble: ['Vollständig: Swift', '#b2ff59'], Compulsory: ['Vollständig: Command', '#ffd740'] };
for (const [E, R] of Object.entries(TS_ROSTER)) if (R.volt) VOLT_THEME[E] = R.volt;

// new rarity tables (Type Soul): Common / Rare / Legendary / Mythic. Stored under the game's 4 roll tiers (Epic = Legendary, Legendary = Mythic).
Object.assign(RACE_ELEMENTS, {
  shinigami: { Common: ['Weight', 'Poison', 'Wind', 'Creation', 'Lightning', 'Shadow'], Rare: ['Ash', 'Confusion', 'Shinso', 'Zangetsu', 'Judgement', 'Fire', 'Water', 'Berserk'], Epic: ['Assimilation', 'Suzumebachi', 'Theatre', 'Flower', 'Ice', 'Blood', 'Ink'], Legendary: ['Snow', 'Kyoka Suigetsu', 'Duality', 'Benihime'] },
  hollow: { Common: ['Slash', 'Storm', 'Acid', 'Bone'], Rare: ['Shark', 'Phoenix', 'Pantera', 'Spirit', 'Devil'], Epic: ['Vampire', 'Starrk', 'Volcanica', 'Arrogante', 'Horse', 'Bio'], Legendary: ['Light', 'Snake', 'Brilliance'] },
  quincy: { Common: ['Iron', 'Wind', 'Heat', 'Overkill'], Rare: ['Fear', 'Power', 'Compulsory', 'Thunderbolt', 'Nimble', 'Glutton', 'Love'], Epic: ['Visionary', 'X-Axis', 'Miracle', 'Zombie', 'Superstar', 'Explode', 'Butterfly', 'Royal'], Legendary: ['Balance', 'Death-Dealing'] },
});
const ELEM_TIER_NAME = { Common: 'Common', Rare: 'Rare', Epic: 'Legendary', Legendary: 'Mythic' };
function elemTier(E, race) { const T = RACE_ELEMENTS[race]; if (T) for (const r of Object.keys(T)) if (T[r].includes(E)) return ELEM_TIER_NAME[r]; return '—'; }
const SHAPE_OF = { dash: 'line', tp: 'chain', proj: 'wave', nova: 'ring', aoe: 'cloud', line: 'line', beam: 'line', buff: 'ring', summon: 'ring', blink: 'chain', counter: 'ring' };
for (const [E, R] of Object.entries(TS_ROSTER)) {
  const old = ELEMENTS[E]; ELEMENTS[E] = { ...(old || {}), color: R.col, desc: R.d, ...(R.st && !(old && old.status) ? { status: R.st } : {}), ...(R.steal ? { steal: R.steal } : {}) };
  if (!R.m) continue; TS_KIT[E] = R.m.map((q) => q[0]); for (const q of R.m) TS_DESC[q[0]] = q[2];
  const sh = (q) => SHAPE_OF[(Array.isArray(q[1]) ? q[1][0] : q[1]).k] || 'ring'; const prev = EKIT[E];
  EKIT[E] = { fx: (prev && prev.fx) || (R.st === 'burn' ? { status: 'burn' } : R.st === 'bleed' ? { status: 'bleed' } : {}), m: [...R.m.map((q) => [sh(q), q[0]]), (prev && prev.m[4]) || ['ring', R.m[3][0]]] };
  if (!ELEM_BASE[E]) ELEM_BASE[E] = { burn: 'Fire', bleed: 'Poison', slow: 'Ice' }[R.st] || 'Reishi';
}

// Alpha v18.0: element-themed impact VFX so every move looks like its Type Soul counterpart
function themeFx(W, x, y, th, col, size = 60) { if (size < 45) { const now = W.time; if ((W._tfxT || 0) > now) return; W._tfxT = now + 0.07; } const n = SETTINGS.perf ? 3 : 6; // v26: rate-limited small hit effects
  switch (th) {
    case 'heat': for (let i = 0; i < n; i++) W.particles.push({ x: x + rand(-size, size) * 0.6, y: y + rand(-size, size) * 0.4, vx: rand(-30, 30), vy: -rand(120, 260), life: rand(0.4, 0.8), max: 0.8, size: rand(3, 6), color: i % 3 ? '#ff6d00' : '#ffd180', type: 'spark' }); FX.ring(W, x, y, '#ff3d00', size, 0.35, 5); break;
    case 'frost': FX.shards(W, x, y, '#e1f5fe', size, 0.9, 8); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; W.particles.push({ x, y, x2: x + Math.cos(a) * size, y2: y + Math.sin(a) * size, vx: 0, vy: 0, life: 0.4, max: 0.4, size: 2, color: '#b3e5fc', type: 'line' }); } break;
    case 'storm': for (let i = 0; i < 3; i++) { const ox = x + rand(-size, size) * 0.5, oy = y + rand(-size, size) * 0.5; W.particles.push({ x: ox + rand(-30, 30), y: oy - 380, x2: ox, y2: oy, vx: 0, vy: 0, life: 0.15, max: 0.15, size: 3, color: '#e1f5fe', type: 'line' }); } FX.burst(W, x, y, col, n, 300, 2, 0.25, 'spark'); break;
    case 'dark': case 'miasma': for (let i = 0; i < n; i++) W.particles.push({ x: x + rand(-size, size) * 0.6, y: y + rand(-size, size) * 0.5, vx: rand(-20, 20), vy: -rand(10, 50), life: 0.9, max: 0.9, size: rand(8, 16), color: th === 'dark' ? '#1a0b2e' : '#76ff03', type: 'ghost' }); break;
    case 'tide': for (let i = 0; i < 3; i++) FX.ring(W, x, y, i % 2 ? '#ffffff' : '#4fc3f7', size * (0.6 + i * 0.3), 0.4 + i * 0.1, 4); FX.burst(W, x, y, '#4fc3f7', n, 260, 4, 0.5); break;
    case 'gale': for (let i = 0; i < 3; i++) FX.ring(W, x, y, '#e0f7fa', size * (0.5 + i * 0.25), 0.3 + i * 0.08, 2); break;
    case 'light': FX.pillar(W, x, y, col, Math.max(20, size * 0.4), 0.6, 220); break;
    case 'blood': FX.burst(W, x, y, '#b71c1c', n, 240, 4, 0.6); break;
    case 'petals': for (let i = 0; i < n; i++) W.particles.push({ x, y, vx: rand(-220, 220), vy: rand(-220, 220), life: 0.8, max: 0.8, size: 4, color: i % 2 ? '#f8bbd0' : '#f48fb1', type: 'circle' }); break;
    default: FX.burst(W, x, y, col, n, 280, 3, 0.4, 'spark'); } }
function specCast(f, W, E, slot) {
  const R = TS_ROSTER[E]; if (!R || !R.m || !R.m[slot]) return false; if (R.race !== f.race && !(R.race === 'shinigami' && f.race === 'lost')) return false;
  const col0 = R.col, yang = R.alt && f._yang, col = yang ? R.alt : col0, specs0 = Array.isArray(R.m[slot][1]) ? R.m[slot][1] : [R.m[slot][1]], specs = slot >= 3 ? specs0.map((q) => ({ ...q, r: q.r && q.r * 1.4, len: q.len && q.len * 1.35, w: q.w && q.w * 1.4, spread: q.spread && q.spread * 1.3, rad: q.rad && q.rad * 1.5 })) : specs0; // ultimates (4th moves) are bigger
  const stackK = R.stack ? 1 + Math.min(10, f.elStacks || 0) * 0.03 : 1, D = (typeof TIER_MUL !== 'undefined' ? TIER_MUL[elemTierTS(E)][0] : 1) * f.dmgMul * f.formMul('dmg') * (slot >= 3 ? 1.6 : 1) * stackK * (yang ? 1.2 : 1) * (R.rage ? 1 + Math.min(0.4, (1 - f.hp / f.maxHp) * 0.6) : 1);
  const foes = () => W.fighters.filter((t) => t !== f && f.hostile(t) && t.alive && !t.dead);
  const tgt = (r = 520) => { let b = null, bd = r; for (const t of foes()) { const d = dist(t.x, t.y, f.x, f.y), off = Math.abs(angDiff(Math.atan2(t.y - f.y, t.x - f.x), f.aim)); if (off < 1.3 && d < bd) { bd = d; b = t; } } return b || W.nearestHostile(f, r * 0.7); };
  const TH = sceneTheme(E); const onHit = (t, s) => { themeFx(W, t.x, t.y, TH, col, 36); if (R.stack) { f.elStacks = Math.min(10, (f.elStacks || 0) + 1); f.elStackT = W.time + 8; }
    const down = t.state === 'downed' || t.dead;
    if (s.stun && !t.isBoss && !down) { t.state = 'stun'; t.stateT = Math.max(t.stateT || 0, s.stun); t.atk = null; if (s.word) FX.text(W, t.x, t.y - 40, s.word, col, 13); }
    if (s.launch && !t.isBoss && !down) { t.airT = 0.8; t.state = 'stun'; t.stateT = Math.max(t.stateT || 0, 0.8); }
    if (s.ink || R.ink) { t.status.slow = Math.max(t.status.slow || 0, 3); t.inkedT = W.time + 4; }
    if (yang === false && R.alt) t.status.slow = Math.max(t.status.slow || 0, 2);
    if (s.steal) f.hp = Math.min(f.maxHp, f.hp + (s.dmg || 10) * D * s.steal * 2);
    if (s.dose || R.dose && s.dose) { t.dose = (t.dose || 0) + s.dose; if (t.dose >= 100) { t.dose = 0; FX.text(W, t.x, t.y - 50, 'LETHAL DOSE', '#00c853', 15); FX.pillar(W, t.x, t.y + t.r, '#00c853', 40, 0.8, 200); W.applyHit(f, t, { dmg: t.maxHp * (t.isBoss ? 0.05 : 0.15), kb: 0, ang: 0, unblockable: true }); } }
    if (s.zombie) t._zombieBy = f; if (s.yank) { const a = Math.atan2(f.y - t.y, f.x - t.x); t.body.vx += Math.cos(a) * 900; t.body.vy += Math.sin(a) * 900; t.body.kbT = 0.25; }
    if (s.homon) { if (t._homonBy === f && t._homonT > W.time) { t._homonBy = null; FX.text(W, t.x, t.y - 50, 'NIGEKI KESSATSU', '#ffd600', 15); FX.pillar(W, t.x, t.y + t.r, '#ffd600', 36, 0.7, 180); W.applyHit(f, t, { dmg: (t.isBoss ? 25 : 60) * D, kb: 300, ang: 0, unblockable: true }); } else { t._homonBy = f; t._homonT = W.time + 12; FX.text(W, t.x, t.y - 40, 'HŌMONKA', '#ffd600', 12); } }
    if (s.chill) { f.elStacks = Math.min(10, (f.elStacks || 0) + s.chill); f.elStackT = W.time + 10; }
    if (s.nameless) { if (t._namelessT > W.time && t._namelessBy === f) { t.confiscatedT = W.time + 4; t._namelessT = 0; FX.text(W, t.x, t.y - 54, 'X SEALED', '#212121', 15); } else { t._namelessT = W.time + 3; t._namelessBy = f; } }
    if (s.sideKb && !t.isBoss) { const sa = f.aim + Math.PI / 2; t.body.vx += Math.cos(sa) * 1100; t.body.vy += Math.sin(sa) * 1100; t.body.kbT = 0.3; }
    if (s.reach) f.reachT = W.time + 8; if (s.explode) { FX.burst(W, t.x, t.y, col, 18, 300, 6, 0.5); circle(t.x, t.y, s.explode, (s.dmg || 10) * 0.5, { ...s, explode: 0 }); } };
  const AUTO = slot >= 3 || ['Shatter', 'Two Steps', 'Kageoni', 'Phage', 'Devour', 'Carving Slash', 'Voracious Strike', 'Funeral', 'Delayed Death', 'Justice', 'Nameless'].includes(R.m[slot][0]);
  const autoGrip = (t) => { if (!AUTO || t.dead || t.state !== 'downed' || t.dummy || t.gripBy) return; W.delayed(0.25, () => { if (t.dead || t.state !== 'downed') return; FX.text(W, t.x, t.y - 64, 'AUTO-GRIP', col, 15); FX.pillar(W, t.x, t.y + t.r, col, 36, 0.8, 220); W.kill(t, f); }); };
  const hit = (t, s, o = {}) => { const bonus = s.useAbsorb ? (f.absorbPts || 0) * s.useAbsorb : 0; const r = W.applyHit(f, t, { dmg: (s.dmg || 10) * D + bonus * D, kb: s.kb || 300, ang: Math.atan2(t.y - f.y, t.x - f.x), element: f.element, status: s.status, unblockable: s.ub, posture: s.posture, heavy: (s.dmg || 0) >= 20, ...o }); onHit(t, s); autoGrip(t); return r; };
  const circle = (x, y, r, dmg, s, o = {}) => { W.hitNpcs(f, x, y, r, dmg * D); for (const t of foes()) if (dist(t.x, t.y, x, y) < r + t.r) hit(t, { ...s, dmg }, { ang: Math.atan2(t.y - y, t.x - x), ...o }); };
  const cone = (r, arc, s) => { W.hitNpcs(f, f.x + Math.cos(f.aim) * r * 0.5, f.y + Math.sin(f.aim) * r * 0.5, r * 0.5, (s.dmg || 10) * D); for (const t of foes()) { const d = dist(t.x, t.y, f.x, f.y), off = Math.abs(angDiff(Math.atan2(t.y - f.y, t.x - f.x), f.aim)); if (d < r + t.r && off < arc / 2) hit(t, s); } FX.ring(W, f.x + Math.cos(f.aim) * r * 0.5, f.y + Math.sin(f.aim) * r * 0.5, col, r * 0.6, 0.25, 6); FX.burst(W, f.x + Math.cos(f.aim) * r * 0.6, f.y + Math.sin(f.aim) * r * 0.6, col, 10, 260, 4, 0.35); };
  const run = (s) => { if (s.yangOnly && f._yang) return; if (s.chillReq && (f.elStacks || 0) < s.chillReq) return; if (s.useAbsorb) W.delayed(0.6, () => { f.absorbPts = 0; });
    switch (s.k) {
      case 'dash': f.cast(0.3 + (s.hits || 1) * (s.gap || 0.1)); if (s.armor) f.hyperT = W.time + s.armor; f.body.vx = Math.cos(f.aim) * s.sp; f.body.vy = Math.sin(f.aim) * s.sp; f.body.kbT = 0.16; f.iframes = Math.max(f.iframes, 0.12); for (let i = 0; i < (s.hits || 1); i++) W.delayed(0.16 + i * (s.gap || 0.1), () => cone(s.r, s.arc, s)); W.particles.push({ x: f.x, y: f.y, vx: 0, vy: 0, life: 0.3, max: 0.3, size: f.r, color: col, type: 'ghost' }); for (let q = 1; q <= 4; q++) W.delayed(q * 0.04, () => themeFx(W, f.x, f.y, TH, col, 22)); break;
      case 'tp': { const t = tgt(s.r || 550); f.cast(0.35 + (s.charge || 0)); if (!t) { FX.text(W, f.x, f.y - 40, 'No target', '#aaa', 12); break; } W.delayed(s.charge || 0, () => { if (!t.alive) return; const a = Math.atan2(t.y - f.y, t.x - f.x), sgn = s.behind ? -1 : 1, x = t.x - Math.cos(a) * (t.r + f.r + 6) * sgn, y = t.y - Math.sin(a) * (t.r + f.r + 6) * sgn; W.particles.push({ x: f.x, y: f.y, x2: x, y2: y, vx: 0, vy: 0, life: 0.2, max: 0.2, size: 4, color: col, type: 'line' }); FX.burst(W, f.x, f.y, col, 10, 200, 4, 0.3); f.body.x = f.body.px = x; f.body.y = f.body.py = y; f.aim = Math.atan2(t.y - y, t.x - x); for (let i = 0; i < (s.hits || 1); i++) W.delayed(0.06 + i * (s.gap || 0.12), () => { if (t.alive) { hit(t, s); FX.shards(W, t.x, t.y, col, 30, 0.4, 6); } }); }); break; }
      case 'proj': { f.cast(0.3 + (s.stagger || 0) * (s.n || 1)); if (f.race === 'quincy') f.bowT = 0.6; const t = s.home ? tgt(800) : null; for (let i = 0; i < (s.n || 1); i++) W.delayed(i * (s.stagger || 0), () => { const base = t && t.alive ? Math.atan2(t.y - f.y, t.x - f.x) : f.aim, a = base + (i - ((s.n || 1) - 1) / 2) * (s.spread || 0) + (s.stagger ? rand(-0.06, 0.06) : 0); const pr = W.spawnProj(f, s.t || 'bolt', a, s.v || 1000, (s.dmg || 8) * D, 300, { r: s.rad || 10, pierce: s.pierce || 0, color: col, status: s.status, life: 0.9 }); if (pr) pr.onHit = (q) => onHit(q, s); }); SFX.play(s.t === 'arrow' ? 'arrow' : 'cero', f.x, f.y); break; }
      case 'nova': { f.cast(0.35 + (s.delay || 0)); const R2 = s.r; if (s.delay) FX.ring(W, f.x, f.y, col, R2, s.delay, 2); for (let i = 0; i < (s.hits || 1); i++) W.delayed((s.delay || 0.1) + i * (s.gap || 0.2), () => { if (s.pull) for (const t of foes()) { const d = dist(t.x, t.y, f.x, f.y); if (d < R2 * 1.5 && d > 20 && !t.isBoss) { t.body.vx += (f.x - t.x) / d * 500; t.body.vy += (f.y - t.y) / d * 500; } } circle(f.x, f.y, R2, s.dmg, s, { kb: s.pull ? 0 : s.kb || 600 }); FX.ring(W, f.x, f.y, col, R2, 0.45, 10); themeFx(W, f.x, f.y, TH, col, R2 * 0.7); if (s.invert) for (const t of foes()) if (dist(t.x, t.y, f.x, f.y) < R2) t.aim += Math.PI; if (i === 0 && R2 > 250) { FX.pillar(W, f.x, f.y + f.r, col, R2 * 0.3, 1, 260); FX.shake(9); } }); if (s.hazard && W.addHazard) W.addHazard(f.x, f.y, R2 * 0.8, f.element, 3, f); break; }
      case 'aoe': { f.cast(0.35); const t = s.near ? null : tgt(800), [cx, cy] = s.near ? [f.x + Math.cos(f.aim) * 70, f.y + Math.sin(f.aim) * 70] : t ? [t.x, t.y] : aimPoint(f, 320); if (s.near && s.launch) f.airT = 0.4;
        for (let i = 0; i < (s.n || 1); i++) { const x = cx + (i ? rand(-s.spread, s.spread) : 0), y = cy + (i ? rand(-s.spread, s.spread) : 0); FX.ring(W, x, y, col, s.r, s.delay || 0.3, 2); if (s.missile || s.meteor) W.particles.push({ x: x - 160, y: y - 420, x2: x, y2: y, vx: 0, vy: 0, life: s.delay || 1, max: s.delay || 1, size: 4, color: s.meteor ? '#ff6d00' : '#ffd600', type: 'line' }); if (s.coffin) for (let q = 0; q < 4; q++) W.particles.push({ x: x + Math.cos(q * Math.PI / 2) * s.r, y: y + Math.sin(q * Math.PI / 2) * s.r, vx: 0, vy: 0, life: s.delay || 1, max: s.delay || 1, size: 18, color: '#1a0b2e', type: 'ghost' }); for (let h = 0; h < (s.hits || 1); h++) W.delayed((s.delay || 0.3) + i * 0.08 + h * (s.gap || 0.15), () => { if (s.yank && t && t.alive) { hit(t, s); return; } circle(x, y, s.r, s.dmg, s); FX.pillar(W, x, y, col, s.r * 0.5, 0.6, 200); themeFx(W, x, y, TH, col, s.r); if (s.coffin) { FX.ring(W, x, y, '#000000', s.r, 0.8, 18); FX.shards(W, x, y, '#4a148c', s.r, 1, 14); FX.shake(12); } if (s.missile || s.meteor) { FX.burst(W, x, y, '#ff9100', 30, 420, 7, 0.8); FX.ring(W, x, y, '#ffffff', s.r * 1.2, 0.5, 12); FX.shake(14); } if (s.hand) { FX.ring(W, x, y, '#fff59d', s.r, 0.6, 16); FX.shake(12); } if (s.hazard && W.addHazard) W.addHazard(x, y, s.r, f.element, 3, f); }); } break; }
      case 'line': { f.cast(0.4); const a = f.aim, n = s.n || 6, x0 = f.x, y0 = f.y; for (let i = 1; i <= n; i++) W.delayed(i * 0.06, () => { const x = x0 + Math.cos(a) * i * s.len / n, y = y0 + Math.sin(a) * i * s.len / n; if (W.phys.pointBlocked(x, y, 6)) return; circle(x, y, (s.w || 60) * 0.6, s.dmg, s, { ang: a }); FX.shards(W, x, y, col, (s.w || 60) * 0.6, 0.6, 7); if (s.hazard && W.addHazard) W.addHazard(x, y, 40, f.element, 2.5, f); }); FX.shake(5); break; }
      case 'beam': { f.cast(0.4 + (s.ticks || 1) * 0.1); f.hyperT = W.time + 0.4 + (s.ticks || 1) * 0.1; const a = f.aim; for (let k = 0; k < (s.ticks || 1); k++) W.delayed(0.2 + k * 0.1, () => { const ex = f.x + Math.cos(a) * s.len, ey = f.y + Math.sin(a) * s.len; W.particles.push({ x: f.x, y: f.y, x2: ex, y2: ey, vx: 0, vy: 0, life: 0.14, max: 0.14, size: s.w * 0.5, color: col, type: 'line' }); W.particles.push({ x: f.x, y: f.y, x2: ex, y2: ey, vx: 0, vy: 0, life: 0.14, max: 0.14, size: s.w * 0.18, color: '#ffffff', type: 'line' });
          for (const t of foes()) { const px = t.x - f.x, py = t.y - f.y, along = px * Math.cos(a) + py * Math.sin(a), off = Math.abs(-px * Math.sin(a) + py * Math.cos(a)); if (along > 0 && along < s.len && off < s.w / 2 + t.r) hit(t, s, { ang: a, kb: 120 }); } }); FX.shake(6); SFX.play('cero', f.x, f.y); break; }
      case 'buff': { f.cast(0.3); if (s.air) f.airT = s.air; if (s.absorbGain) f.absorbPts = Math.min(100, (f.absorbPts || 0) + s.absorbGain); if (s.chill) { f.elStacks = Math.min(10, (f.elStacks || 0) + s.chill); f.elStackT = W.time + 10; f.reiatsu = Math.min(f.maxReiatsu, f.reiatsu + 10); } if (s.resetCd && !f._yang) { f.cds.ek_0 = 0; f.cds.ek_1 = 0; } if (s.heal) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * s.heal); if (s.selfDmg) f.hp = Math.max(1, f.hp - f.maxHp * s.selfDmg); if (s.armor) f.hyperT = W.time + s.armor; if (s.buff) f.buffs[s.buff] = Math.max(f.buffs[s.buff] || 0, s.dur || 6); if (s.invis) { f.invis = s.invis; f.iframes = Math.max(f.iframes, 0.4); }
        if (s.haste) f.buffs.haste = Math.max(f.buffs.haste || 0, s.haste); if (s.posture) f.posture = f.maxPosture; if (s.crest) { f.crests = Math.min(3, (f.crests || 0) + 1); W.delayed(15, () => { f.crests = Math.max(0, (f.crests || 0) - 1); }); FX.text(W, f.x, f.y - 56, 'CREST ×' + f.crests, col, 13); }
        if (s.yinyang) { f._yang = !f._yang; FX.text(W, f.x, f.y - 56, f._yang ? 'YANG' : 'YIN', f._yang ? '#212121' : '#ffffff', 16); }
        FX.pillar(W, f.x, f.y + f.r, col, f.r * 1.8, 0.9, 220); FX.ring(W, f.x, f.y, col, 80, 0.5, 6); SFX.play('transform', f.x, f.y); break; }
      case 'summon': { f.cast(0.4); const rt = s.ring ? tgt(600) : null; for (let i = 0; i < (s.n || 2); i++) { const a = rt ? i / (s.n || 2) * TAU : f.aim + (i - ((s.n || 2) - 1) / 2) * 0.7, x = rt ? rt.x + Math.cos(a) * 90 : f.x + Math.cos(a) * 80, y = rt ? rt.y + Math.sin(a) * 90 : f.y + Math.sin(a) * 80; if (W.phys.pointBlocked(x, y, 16)) continue; const c = W.addFighter({ kind: s.kind || 'rival', x, y, team: f.team, lvl: Math.max(1, (f.lvl || G.profile.level || 5)), name: s.name || 'Summon', color: s.col, outfit: s.col, hp: 80 }); c.ally = true; c.lifeT = s.life || 8; c.dmgMul *= 0.6; c.summonBy = f; if (s.boom) c.boomOnDeath = true; FX.shards(W, x, y, s.col || col, 30, 0.5, 6); } break; }
      case 'blink': { f.cast(0.25); const d = s.d || 250, a = f.aim; let ex = f.x, ey = f.y; for (let k = 20; k <= Math.abs(d); k += 20) { const x = f.x + Math.cos(a) * k * Math.sign(d), y = f.y + Math.sin(a) * k * Math.sign(d); if (W.phys.pointBlocked(x, y, f.r)) break; ex = x; ey = y; } if (s.decoy) W.particles.push({ x: f.x, y: f.y, vx: 0, vy: 0, life: 2, max: 2, size: f.r, color: col, type: 'ghost' }); FX.burst(W, f.x, f.y, col, 12, 220, 4, 0.3); f.body.x = f.body.px = ex; f.body.y = f.body.py = ey; f.iframes = Math.max(f.iframes, 0.25); if (s.dmg) W.delayed(0.05, () => { circle(f.x, f.y, s.r || 90, s.dmg, s); FX.ring(W, f.x, f.y, col, s.r || 90, 0.35, 6); }); break; }
      case 'store': { f.cast(0.3); f.shatterT = W.time + (s.t || 6); f.shatterMul = s.mul || 1.3; f.shatterAcc = new Map(); FX.text(W, f.x, f.y - 56, 'SHATTER — storing…', col, 13); FX.ring(W, f.x, f.y, col, 70, s.t || 6, 2);
        W.delayed(s.t || 6, () => { const acc = f.shatterAcc; f.shatterT = 0; f.shatterAcc = null; if (!acc) return; for (const [t, d] of acc) { if (!t.alive || t.dead) continue; FX.shards(W, t.x, t.y, '#e1bee7', 50, 0.8, 12); FX.ring(W, t.x, t.y, '#ffffff', 80, 0.4, 8); FX.text(W, t.x, t.y - 56, 'SHATTERED ' + Math.round(d * f.shatterMul), '#ce93d8', 15); W.applyHit(f, t, { dmg: d * f.shatterMul, kb: 700, ang: Math.atan2(t.y - f.y, t.x - f.x), unblockable: true, heavy: true, _shatRel: true }); } FX.shake(10); }); break; }
      case 'absorb': { f.cast(0.2); f.absorbT = W.time + (s.t || 2.5); f.absorbPts = f.absorbPts || 0; FX.ring(W, f.x, f.y, col, f.r + 18, s.t || 2.5, 4); FX.text(W, f.x, f.y - 56, 'ABSORBING', col, 13); break; }
      case 'counter': { f.cast(0.2); f.counterT = W.time + (s.t || 1.2); f.counterDmg = (s.dmg || 20) * D; f.counterCol = col; f.iframes = Math.max(f.iframes, 0.1); FX.ring(W, f.x, f.y, col, f.r + 20, s.t || 1.2, 4); FX.text(W, f.x, f.y - 50, 'COUNTER STANCE', col, 13); break; }
    } };
  FX.shards(W, f.x, f.y + f.r * 0.8, col, f.r * 2.2, 0.5, 8); if (slot >= 3) { FX.pillar(W, f.x, f.y + f.r, col, f.r * 4, 1.5, 420); FX.ring(W, f.x, f.y, '#ffffff', 160, 0.5, 8); FX.ring(W, f.x, f.y, col, 240, 0.8, 6); FX.shake(10); }
  for (const s of specs) { if (s.at) W.delayed(s.at, () => { if (!f.dead && f.state !== 'downed') run(s); }); else run(s); }
  if (R.stack && f.isPlayer) FX.text(W, f.x, f.y - 66, R.stack + ' ' + Math.min(10, f.elStacks || 0) + '/10', col, 11);
  return true; }

// ===== Alpha v16.0 — Final Arts (formerly 'domains'): every element's 5th move (V) opens its own domain with a unique rule =====
// rule: trial | freeze | burn | poison | drain | pull | illusion | blades | storm | empower | heal | fear | quake | water | sound | light | dark | bind | haste | dose | crush | mirror | swarm
const SEALED_ARTS_LIST = ['Judgement', 'Kyoka Suigetsu', 'Snow', 'Flower', 'Theatre', 'Benihime', 'Confusion', 'Zangetsu', 'Balance', 'Death-Dealing', 'Visionary', 'Starrk', 'Devil', 'Snake', 'Light', 'Duality'];
const DOMAINS = {
  Judgement: ['Judgement Hall: Deadly Sentencing', 'trial'], Fire: ['Ryūjin Jakka: Ember Court', 'burn'], Ice: ['Hyōten Hyakkasō', 'freeze'], Snow: ['Hakka no Togame', 'freeze'], Lightning: ['Raijin Arena', 'storm'], Wind: ['Tempest Eye', 'pull'],
  Poison: ['Konjiki Ashisogi Jizō', 'poison'], Water: ['Abyssal Tide', 'water'], Earth: ['Tectonic Pit', 'quake'], Sound: ['Resonance Hall', 'sound'], Blood: ['Minazuki: Crimson Garden', 'drain'], Shadow: ['Kuroi Hitsugi Realm', 'dark'],
  Magma: ['Caldera Court', 'burn'], Gravity: ['Event Horizon', 'pull'], Reishi: ['Reishi Cathedral', 'light'], Ash: ['Haineko Ash Sea', 'blades'], Confusion: ['Sakashima Yokoshima: Inverted Realm', 'illusion'], Shinso: ['Kamishini no Yari: Dust Field', 'poison'],
  Zangetsu: ['Tensa Zangetsu: Inner World', 'blades'], Berserk: ['Zaraki Battlefield', 'empower'], Weight: ['Wabisuke: Doubled World', 'crush'], Creation: ['Konjiki: Golden Paralysis', 'bind'], Pantera: ['Pantera Hunting Ground', 'haste'], Shark: ['Tiburón: Tidal Arena', 'water'],
  Devil: ['Murciélago: Lanza Darkness', 'dark'], Spirit: ['Los Lobos Den', 'swarm'], Phoenix: ['Phoenix Rebirth Pyre', 'heal'], Acid: ['Corrosion Swamp', 'poison'], Bone: ['Ossuary', 'crush'], Slash: ['Thousand Edge Arena', 'blades'], Storm: ['Lanza del Relámpago Storm', 'storm'],
  Fear: ['The Fear: Nightmare Prison', 'fear'], Power: ['The Power: Colosseum', 'empower'], Compulsory: ['The Compulsory: Absolute Order', 'bind'], Thunderbolt: ['The Thunderbolt: Galvano Field', 'storm'], Nimble: ['The Nimble: Afterimage Ring', 'haste'], Glutton: ['The Glutton: Feast Hall', 'drain'],
  Love: ['The Love: Heart Garden', 'heal'], Iron: ['The Iron: Fortress', 'empower'], Heat: ['The Heat: Furnace', 'burn'], Overkill: ['The Overkill: Execution Ground', 'empower'], 'Kyoka Suigetsu': ['Kanzen Saimin: Perfect Hypnosis', 'illusion'], Duality: ['Taiji: Yin-Yang Realm', 'mirror'],
  Benihime: ['Kannonbiraki: Restructured Ground', 'bind'], Assimilation: ['Total Assimilation Field', 'drain'], Suzumebachi: ['Jakuhō Raikōben: Hōmonka Field', 'dose'], Theatre: ['Katen Kyōkotsu: Tragic Stage', 'fear'], Flower: ['Senbonzakura Kageyoshi: Senkei', 'blades'], Ink: ['Inkwash Scroll', 'dark'],
  Vampire: ['Vampire Night Court', 'drain'], Starrk: ['Los Lobos: Pack Night', 'swarm'], Volcanica: ['Volcanica Caldera', 'burn'], Arrogante: ['Arrogante: Throne of Decay', 'poison'], Horse: ['Gamuza Plains', 'haste'], Bio: ['Apex Biome', 'swarm'],
  Light: ['Empress of Light: Sun Hall', 'light'], Snake: ['Serpent Coil Nest', 'poison'], Brilliance: ['Brilliance Mirror Hall', 'mirror'], Balance: ['The Balance: Scales of Fate', 'mirror'], 'Death-Dealing': ['The Death-Dealing: Lethal Dose Chamber', 'dose'], Visionary: ['The Visionary: Imagined World', 'swarm'],
  'X-Axis': ['The X-Axis: Coordinate Grid', 'storm'], Miracle: ['The Miracle: Heilig Sanctum', 'heal'], Zombie: ['The Zombie: Undead Ward', 'swarm'], Superstar: ['The Superstar: Stage of Heroes', 'empower'], Explode: ['The Explode: Minefield', 'quake'], Butterfly: ['The Butterfly: Schmetterling Garden', 'heal'], Royal: ['The Royal: Throne Room', 'empower'],
};
const DOMAIN_TEXT = { trial: 'A courtroom: the Judgeman tries the nearest foe. GUILTY — Confiscation seals their abilities, or the Death Penalty hands you the Executioner\'s Sword (+200% damage to them).', freeze: 'Foes inside are slowed and freeze solid every 2s.', burn: 'Everything inside burns each second.', poison: 'A toxic domain: heavy poison ticks.', drain: 'Steals life from every foe inside and heals you.', pull: 'Drags everything to the centre and crushes it.', illusion: 'Foes inside lose track of you and swing at nothing; you turn invisible.', blades: 'Endless blades cut every foe inside.', storm: 'Lightning strikes foes inside again and again.', empower: 'You fight empowered inside: +35% damage and hyper armour.', heal: 'You heal steadily while foes inside are burned by the light.', fear: 'Foes inside are terrified — stunned in waves.', quake: 'Eruptions burst under foes again and again.', water: 'A crushing tide slows and batters foes.', sound: 'Shockwaves pulse outward, breaking guard.', light: 'Pillars of light rain on foes inside.', dark: 'Darkness blinds and slows foes inside.', bind: 'Foes inside are bound in place.', haste: 'You move and attack much faster inside.', dose: 'Foes inside build lethal dosage that bursts at 100.', crush: 'Foes inside grow heavier — slowed and posture-broken.', mirror: 'Damage you take is reflected back on foes inside.', swarm: 'Your allies pour out of the domain to fight.' };
for (const [E, d] of Object.entries(DOMAINS)) if (EKIT[E]) { EKIT[E].m[4] = ['ring', d[0]]; TS_DESC[d[0]] = SEALED_ARTS_LIST.includes(E) ? 'SEALED ART — a barrier foes cannot leave. ' + DOMAIN_TEXT[d[1]] : 'FINAL ART — a massive burst around you, then 3s of: ' + DOMAIN_TEXT[d[1]].replace(/ inside/g, ' nearby'); }
// Only signature Final Arts seal the area; the rest are open bursts that hit hard and fast (Alpha v18.0)
const SEALED_ARTS = new Set(SEALED_ARTS_LIST);
function castDomain(f, W, E) { const D = DOMAINS[E]; if (!D) return false; const open = !SEALED_ARTS.has(E), col = elemCol(f, E), R = open ? 240 : 330, dur = D[1] === 'trial' ? 10 : open ? 3 : 8; W.domains = W.domains || [];
  W.domains = W.domains.filter((d) => d.owner !== f); const dm = { owner: f, E, name: D[0], rule: D[1], x: f.x, y: f.y, r: R, t: dur, max: dur, col, tick: 0, phase: 0, foes: [], open }; W.domains.push(dm); if (open) { W.delayed(0.25, () => { for (const t of W.fighters) if (t !== f && f.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, dm.x, dm.y) < R) W.applyHit(f, t, { dmg: 26 * f.dmgMul * f.formMul('dmg'), kb: 700, ang: Math.atan2(t.y - dm.y, t.x - dm.x), heavy: true, element: f.element }); FX.ring(W, dm.x, dm.y, '#ffffff', R, 0.5, 12); themeFx(W, dm.x, dm.y, sceneTheme(E), col, R * 0.6); }); }
  f.cast(0.6); f.iframes = Math.max(f.iframes, 1); FX.pillar(W, f.x, f.y + f.r, col, R * 0.4, 1.4, 420); FX.ring(W, f.x, f.y, col, R, 0.8, 14); FX.ring(W, f.x, f.y, '#ffffff', R * 0.7, 0.6, 6); FX.shake(14); SFX.play('transform', f.x, f.y);
  if (f.isPlayer) { G.startCine('move', D[0], col, 1.6, [open ? 'FINAL ART' : 'SEALED ART', D[0].toUpperCase()]); G.screenFlash = 0.4; G.flashColor = col; } return true; }
function updateDomains(W, dt) { if (!W.domains || !W.domains.length) return; const foesIn = (d) => W.fighters.filter((t) => t !== d.owner && d.owner.hostile(t) && t.alive && !t.dead && dist(t.x, t.y, d.x, d.y) < d.r);
  for (let i = W.domains.length - 1; i >= 0; i--) { const d = W.domains[i], o = d.owner; d.t -= dt; d.tick -= dt; if (d.t <= 0 || o.dead || o.state === 'downed') { FX.ring(W, d.x, d.y, d.col, d.r, 0.5, 6); if (d.rule === 'empower' || d.rule === 'haste') o.domainBuff = null; W.domains.splice(i, 1); continue; }
    const F = foesIn(d), D = o.dmgMul * o.formMul('dmg'), hit = (t, dmg, x = {}) => W.applyHit(o, t, { dmg: dmg * D, kb: x.kb || 120, ang: Math.atan2(t.y - d.y, t.x - d.x), element: o.element, unblockable: true, ...x });
    // the barrier: foes caught inside cannot leave (sure-hit)
    if (!d.open) for (const t of W.fighters) { if (t === o || !o.hostile(t) || !t.alive) continue; const dd = dist(t.x, t.y, d.x, d.y); if (d.foes.includes(t) || dd < d.r) { if (!d.foes.includes(t)) d.foes.push(t); if (dd > d.r - t.r - 4) { const k = (d.r - t.r - 4) / dd; t.body.x = d.x + (t.x - d.x) * k; t.body.y = d.y + (t.y - d.y) * k; t.body.vx *= -0.3; t.body.vy *= -0.3; } } }
    const inOwn = dist(o.x, o.y, d.x, d.y) < d.r; o.domainBuff = inOwn && (d.rule === 'empower' || d.rule === 'haste') ? d.rule : null; if (inOwn && d.rule === 'empower') o.hyperT = W.time + 0.2;
    if (d.rule === 'trial') { d.phase += dt; if (!d.verdict && d.phase > 1.8) { const t = F.sort((a, b) => dist(a.x, a.y, o.x, o.y) - dist(b.x, b.y, o.x, o.y))[0]; if (!t) { d.verdict = 'none'; FX.text(W, d.x, d.y - 60, 'NO DEFENDANT', '#ffd54f', 18); continue; } d.def = t;
        const guilty = (t.lastHitBy === o) || (t.ai && t.ai.target === o) || Math.random() < 0.7; d.verdict = !guilty ? 'innocent' : Math.random() < 0.5 ? 'confiscation' : 'death';
        if (d.verdict === 'innocent') { FX.text(W, t.x, t.y - 60, 'NOT GUILTY', '#9e9e9e', 18); }
        else if (d.verdict === 'confiscation') { t.confiscatedT = W.time + 15; t.cds = t.cds || {}; for (const k of Object.keys(t.cds)) t.cds[k] = Math.max(t.cds[k], 15); if (t.form && t.endForm) t.endForm(); t.state = 'stun'; t.stateT = 1.2; FX.text(W, t.x, t.y - 64, 'GUILTY — CONFISCATION', '#ffd54f', 18); FX.pillar(W, t.x, t.y + t.r, '#ffd54f', 40, 1, 220); }
        else { o.executionerT = W.time + 15; o.executionerOf = t; FX.text(W, t.x, t.y - 64, 'GUILTY — DEATH PENALTY', '#ff1744', 20); FX.text(W, o.x, o.y - 70, "EXECUTIONER'S SWORD", '#ffd54f', 15); t.state = 'stun'; t.stateT = 1.5; FX.pillar(W, o.x, o.y + o.r, '#ffd54f', 50, 1.2, 280); }
        FX.shake(10); SFX.play('heavy', d.x, d.y); } continue; }
    if (d.tick > 0) continue; d.tick = (d.open ? 0.5 : 1) * ({ freeze: 2, fear: 2.2, bind: 2.5, swarm: 3, quake: 0.7, storm: 0.45, blades: 0.25, light: 0.6, sound: 1, dose: 0.5 }[d.rule] || 1);
    switch (d.rule) {
      case 'freeze': for (const t of F) { t.status.slow = 2.5; hit(t, 6); if (!t.isBoss) { t.state = 'stun'; t.stateT = Math.max(t.stateT || 0, 0.9); } FX.shards(W, t.x, t.y + t.r, '#e1f5fe', t.r * 1.4, 0.8, 7); } break;
      case 'burn': case 'heal': for (const t of F) { hit(t, d.rule === 'heal' ? 3 : 5, { status: 'burn' }); FX.burst(W, t.x, t.y, d.col, 8, 160, 4, 0.4); } if (d.rule === 'heal' && inOwn) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.03); FX.text(W, o.x, o.y - 40, '+HP', '#69f0ae', 11); } break;
      case 'poison': case 'dark': for (const t of F) { hit(t, 4, { status: 'bleed' }); t.status.slow = Math.max(t.status.slow || 0, 1.2); if (d.rule === 'dark' && t.ai) t.ai.target = null; } break;
      case 'drain': for (const t of F) { hit(t, 5); o.hp = Math.min(o.maxHp, o.hp + 5 * D * 0.8); W.particles.push({ x: t.x, y: t.y, x2: o.x, y2: o.y, vx: 0, vy: 0, life: 0.3, max: 0.3, size: 3, color: d.col, type: 'line' }); } break;
      case 'pull': case 'water': for (const t of F) { const dd = dist(t.x, t.y, d.x, d.y) || 1; if (!t.isBoss) { t.body.vx += (d.x - t.x) / dd * (d.rule === 'pull' ? 420 : 160); t.body.vy += (d.y - t.y) / dd * (d.rule === 'pull' ? 420 : 160); } hit(t, 4, { kb: 0 }); if (d.rule === 'water') t.status.slow = 1.5; } FX.ring(W, d.x, d.y, d.col, d.r * 0.5, 0.4, 4); break;
      case 'illusion': o.invis = Math.max(o.invis || 0, 1.1); for (const t of F) { if (t.ai) { t.ai.target = null; t.aim += rand(-2, 2); } FX.text(W, t.x, t.y - 40, '?', d.col, 14); } break;
      case 'blades': { const t = pick(F); if (t) { const a = Math.random() * TAU; W.particles.push({ x: t.x + Math.cos(a) * 50, y: t.y + Math.sin(a) * 50, x2: t.x - Math.cos(a) * 50, y2: t.y - Math.sin(a) * 50, vx: 0, vy: 0, life: 0.15, max: 0.15, size: 3, color: d.col, type: 'line' }); hit(t, 4, { status: d.E === 'Flower' || d.E === 'Slash' ? 'bleed' : undefined }); } break; }
      case 'storm': case 'light': { const t = pick(F); if (t) { FX.pillar(W, t.x, t.y + t.r, d.col, 30, 0.5, 260); hit(t, d.rule === 'storm' ? 7 : 8, { kb: 200 }); if (d.rule === 'storm' && !t.isBoss) { t.state = 'stun'; t.stateT = Math.max(t.stateT || 0, 0.25); } } break; }
      case 'fear': case 'bind': for (const t of F) { if (!t.isBoss) { t.state = 'stun'; t.stateT = Math.max(t.stateT || 0, d.rule === 'bind' ? 1.6 : 1.1); t.body.vx = t.body.vy = 0; } hit(t, 5); FX.text(W, t.x, t.y - 40, d.rule === 'bind' ? 'BOUND' : 'TERRIFIED', d.col, 12); } break;
      case 'quake': { const t = pick(F); if (t) { FX.burst(W, t.x, t.y, d.col, 18, 300, 6, 0.6); FX.ring(W, t.x, t.y, d.col, 70, 0.4, 6); for (const q of F) if (dist(q.x, q.y, t.x, t.y) < 80) hit(q, 9, { kb: 500 }); FX.shake(4); } break; }
      case 'sound': FX.ring(W, d.x, d.y, d.col, d.r, 0.6, 5); for (const t of F) hit(t, 5, { posture: 30, kb: 400 }); break;
      case 'dose': for (const t of F) { hit(t, 2, { status: 'bleed', kb: 0 }); t.dose = (t.dose || 0) + 12; if (t.dose >= 100) { t.dose = 0; FX.text(W, t.x, t.y - 50, 'LETHAL DOSE', d.col, 15); FX.pillar(W, t.x, t.y + t.r, d.col, 40, 0.8, 200); W.applyHit(o, t, { dmg: t.maxHp * (t.isBoss ? 0.05 : 0.15), kb: 0, ang: 0, unblockable: true }); } } break;
      case 'crush': for (const t of F) { t.status.slow = 1.5; hit(t, 4, { posture: 25, kb: 0 }); } break;
      case 'mirror': o.mirrorDomain = W.time + 1.1; break;
      case 'swarm': { const n = W.fighters.filter((q) => q.summonBy === o && !q.dead).length; if (n < 4) { const a = Math.random() * TAU, c = W.addFighter({ kind: d.E === 'Zombie' ? 'hollow' : 'h_crawler', x: d.x + Math.cos(a) * 120, y: d.y + Math.sin(a) * 120, team: o.team, lvl: Math.max(1, o.lvl || (G.profile && G.profile.level) || 5), name: 'Spirit Spawn', color: d.col, hp: 70 }); c.ally = true; c.lifeT = 8; c.summonBy = o; c.dmgMul *= 0.6; FX.shards(W, c.x, c.y, d.col, 30, 0.5, 6); } break; }
    } } }

// ===== Alpha v17.0 — Full-mode release scenes (Bankai / Segunda Etapa / Vollständig / Hollow King), visible to everyone =====
// theme by element: fire pulls all the heat in (Yamamoto), ice spreads frost, lightning calls bolts, dark swallows the light, etc.
function sceneTheme(E) { const b = eBase(E || ''); if (/Fire|Magma|Heat|Phoenix|Volcanica|Explode|Berserk/.test(E) || b === 'Fire') return 'heat'; if (/Ice|Snow|Verglas/.test(E) || b === 'Ice') return 'frost'; if (/Lightning|Storm|Thunderbolt|X-Axis/.test(E)) return 'storm';
  if (/Shadow|Devil|Ink|Theatre|Fear|Death|Kyoka|Confusion|Zombie|Vampire|Bio/.test(E)) return 'dark'; if (/Water|Shark/.test(E)) return 'tide'; if (/Wind|Pantera|Nimble|Butterfly|Horse/.test(E)) return 'gale'; if (/Poison|Acid|Snake|Arrogante|Suzumebachi/.test(E)) return 'miasma';
  if (/Light|Brilliance|Miracle|Superstar|Royal|Judgement|Balance/.test(E)) return 'light'; if (/Blood|Slash|Glutton|Love/.test(E)) return 'blood'; if (/Flower|Ash/.test(E)) return 'petals'; return 'reiatsu'; }
const SCENE_TEXT = { heat: 'All the heat around is drawn in…', frost: 'The air freezes over…', storm: 'The sky splits with lightning…', dark: 'The light is swallowed…', tide: 'The tide rushes in…', gale: 'The wind howls inward…', miasma: 'A toxic miasma spreads…', light: 'Blinding light pours down…', blood: 'The air turns crimson…', petals: 'A storm of blades rises…', reiatsu: 'Spiritual pressure erupts…' };
function startReleaseScene(W, owner, E, col, name, remote) { W.scenes = W.scenes || []; if (W.scenes.some((s) => s.owner === owner)) return; const th = sceneTheme(E);
  const s = { owner, x: owner.x, y: owner.y, E, col: col || '#b388ff', name, th, t: 0, dur: 2.8, R: 720 }; W.scenes.push(s);
  if (!remote) for (const f of W.fighters) if (f !== owner && f.alive && !f.dead && dist(f.x, f.y, s.x, s.y) < 520) { if (f.isPlayer || f.isRemote) continue; if (!f.isBoss) { f.state = 'stun'; f.stateT = Math.max(f.stateT || 0, 2.4); f.atk = null; } }
  if (!remote && owner.isPlayer && typeof Net !== 'undefined' && Net.on && Net.on()) Net.send({ t: 'scene', x: owner.x, y: owner.y, E, col: s.col, name });
  if (G.player && owner !== G.player && dist(G.player.x, G.player.y, s.x, s.y) < 1400) G.toastMsg((owner.name || 'Someone') + ': ' + name.toUpperCase(), s.col); }
function updateScenes(W, dt) { if (!W.scenes || !W.scenes.length) return; for (let i = W.scenes.length - 1; i >= 0; i--) { const s = W.scenes[i]; s.t += dt; if (s.owner && !s.owner.dead && s.owner.alive) { s.x = s.owner.x; s.y = s.owner.y; } const k = s.t / s.dur;
    // gathering phase: particles converge on the caster (or spread out for frost / tide)
    if (k < 0.75) { const n = SETTINGS.perf ? 2 : 6; for (let j = 0; j < n; j++) { const a = Math.random() * TAU, d = rand(280, 620), inward = !(s.th === 'frost'), x = s.x + Math.cos(a) * (inward ? d : 30), y = s.y + Math.sin(a) * (inward ? d : 30) * 0.7, sp = inward ? -rand(300, 520) : rand(220, 420);
        const pc = s.th === 'heat' ? (Math.random() < 0.5 ? '#ff6d00' : '#ffd180') : s.th === 'frost' ? '#e1f5fe' : s.th === 'dark' ? '#1a0b2e' : s.th === 'blood' ? '#b71c1c' : s.th === 'petals' ? '#f48fb1' : s.th === 'miasma' ? '#76ff03' : s.th === 'tide' ? '#4fc3f7' : s.th === 'light' ? '#fff59d' : s.col;
        W.particles.push({ x, y, vx: Math.cos(a) * sp * (s.th === 'gale' ? 0.6 : 1) + (s.th === 'gale' || s.th === 'tide' ? -Math.sin(a) * 300 : 0), vy: Math.sin(a) * sp * 0.7 + (s.th === 'gale' || s.th === 'tide' ? Math.cos(a) * 210 : 0), life: 0.9, max: 0.9, size: s.th === 'dark' ? 10 : rand(2.5, 5), color: pc, type: s.th === 'dark' || s.th === 'miasma' ? 'ghost' : s.th === 'petals' ? 'circle' : 'spark' }); }
      if (s.th === 'storm' && Math.random() < dt * 9) { const a = Math.random() * TAU, d = rand(60, 400); W.particles.push({ x: s.x + Math.cos(a) * d + rand(-40, 40), y: s.y + Math.sin(a) * d - 520, x2: s.x + Math.cos(a) * d, y2: s.y + Math.sin(a) * d, vx: 0, vy: 0, life: 0.15, max: 0.15, size: 3, color: '#e1f5fe', type: 'line' }); }
      if (s.th === 'frost' && Math.random() < dt * 8) FX.shards(W, s.x + rand(-260, 260), s.y + rand(-180, 180), '#e1f5fe', 26, 0.9, 6); }
    if (!s.burst && k >= 0.78) { s.burst = true; FX.pillar(W, s.x, s.y + 20, s.col, 160, 1.8, 560); FX.ring(W, s.x, s.y, '#ffffff', 520, 0.8, 16); FX.ring(W, s.x, s.y, s.col, 700, 1.1, 10); FX.burst(W, s.x, s.y, s.col, 60, 700, 7, 1); if (s.owner === G.player) { FX.shake(16); G.screenFlash = 0.5; G.flashColor = s.th === 'dark' ? '#000000' : '#ffffff'; } SFX.play('explode', s.x, s.y); }
    if (s.t >= s.dur) W.scenes.splice(i, 1); } }

// Alpha v25.0 element rework: power follows the Type Soul element tier list (Hell update) — S hits hardest, weak picks get a lower cooldown instead
const ELEM_TIER_TS = { Snow: 'S', 'Kyoka Suigetsu': 'S', Duality: 'S', Benihime: 'S', Assimilation: 'A', Suzumebachi: 'A', Flower: 'A', Blood: 'A', Ink: 'A', Confusion: 'A', Judgement: 'A', Theatre: 'B', Ice: 'B', Ash: 'B', Shinso: 'B', Zangetsu: 'B', Fire: 'B', Water: 'B', Berserk: 'B', Poison: 'C', Wind: 'C', Lightning: 'C', Shadow: 'C', Weight: 'D', Creation: 'D',
  Starrk: 'S', Vampire: 'S', Light: 'S', Snake: 'S', Arrogante: 'S', Bone: 'A', Storm: 'A', Volcanica: 'A', Phoenix: 'A', Devil: 'A', Acid: 'B', Pantera: 'B', Horse: 'B', Shark: 'B', Spirit: 'B', Brilliance: 'A', Bio: 'B', Slash: 'C',
  Balance: 'S', 'Death-Dealing': 'S', Visionary: 'A', 'X-Axis': 'A', Miracle: 'A', Zombie: 'A', Superstar: 'A', Explode: 'A', Butterfly: 'B', Royal: 'A', Fear: 'B', Power: 'B', Compulsory: 'B', Thunderbolt: 'B', Nimble: 'B', Glutton: 'B', Love: 'C', Iron: 'C', Wind: 'C', Heat: 'C', Overkill: 'C' };
const TIER_MUL = { S: [1.12, 1], A: [1.06, 1], B: [1, 0.95], C: [0.95, 0.85], D: [0.9, 0.78] }; // [damage, cooldown]
function elemTierTS(E) { return ELEM_TIER_TS[E] || 'B'; }
for (const id of EK_IDS) { const A = ABIL[id]; if (!A) continue; const cd0 = A.cd; Object.defineProperty(A, 'cd', { configurable: true, get() { const E = typeof G !== 'undefined' && G.profile ? G.profile.element : null; return cd0 * (E ? TIER_MUL[elemTierTS(E)][1] : 1); } }); }

// ===== Alpha v27: element moves remade to match how they look and work in Type Soul (move descriptions from the Type Soul wiki) =====
const TS_REMAKE = {
  Snow: [['Third Step', [{ k: 'nova', r: 175, dmg: 13, delay: 0.25, kb: 350, chill: 1 }, { k: 'aoe', n: 1, r: 175, dmg: 0, delay: 0.3, near: true, stun: 0.5, word: 'FROZEN', chillReq: 3 }], 'Plant your blade — a shockwave of biting snow radiates out. At low Temperature it briefly freezes everyone it hits.'],
    ['Next Dance', [{ k: 'dash', sp: 700, r: 120, arc: 0.7, dmg: 10, chill: 1 }, { k: 'line', len: 320, n: 6, dmg: 5, at: 0.15, chill: 1 }], 'Coat your blade in snow and thrust forward, piercing everything in the line. At low Temperature it becomes a rapid Snow Barrage.'],
    ['Choreography', { k: 'buff', heal: 0.1, chill: 3, armor: 0.8 }, 'A focused stance that partly freezes you: Temperature drops sharply (+3 stacks), restores HP and Reiatsu.'],
    ['Absolute Zero', [{ k: 'line', len: 480, n: 8, dmg: 8, w: 70, stun: 1.0, word: 'FROZEN' }, { k: 'blink', d: 360, r: 120, dmg: 26, at: 0.5 }], 'Bankai: spikes of dense snow race outward trapping everyone in your sight, then you teleport through them in one cut.']],
  'Kyoka Suigetsu': [['Shatter', { k: 'store', t: 6, mul: 1.35 }, 'For 6s your hits deal (almost) nothing — they are stored as invisible power, then all of it shatters onto your victims at once (+35%).'],
    ['True Power', [{ k: 'summon', n: 4, life: 2.5, col: '#9575cd', name: 'Illusion', ring: true }, { k: 'buff', invis: 1.2 }, { k: 'tp', behind: true, dmg: 22, at: 0.9, r: 600, stun: 0.6, word: 'HYPNOTISED' }], 'Four perfect clones encircle the enemy while the real you vanishes — then strikes from behind.'],
    ['Kanzen Saimin', [{ k: 'counter', t: 2, dmg: 20 }, { k: 'summon', n: 1, life: 4, col: '#9575cd', name: 'Mirage', at: 0.05 }], 'A reactive state for 2s: when struck you counter, and a spectral clone appears to fight beside you.'],
    ['Full Incantation', { k: 'aoe', n: 1, r: 160, dmg: 44, delay: 1.0, ub: true, coffin: true }, 'Bankai: a massive black coffin (Kurohitsugi) materialises at the target and crushes everything inside.']],
  Duality: [['Duplex', [{ k: 'buff', air: 0.5 }, { k: 'aoe', n: 1, r: 130, dmg: 18, delay: 0.45, near: true, ub: true, kb: 500 }], 'Yin: propel yourself high and crash down on everyone below — guard break. Yang: kick them back and impale them with black swords.'],
    ['Phase', { k: 'dash', sp: 1300, r: 110, arc: 1.0, dmg: 15, launch: true, armor: 0.3 }, 'Flash forward into a swift slash that sends the opponent skyward (Yang: hyper armour, guard break).'],
    ['Shift', [{ k: 'buff', yinyang: true, resetCd: true }, { k: 'nova', r: 140, dmg: 10, delay: 0.2, ub: true, yangOnly: true }], 'Flip into the other style. Switching to Yang resets Duplex and Phase; switching to Yin stomps up piercing crosses.'],
    ['Equinox', { k: 'nova', r: 300, dmg: 36, delay: 0.6, ub: true }, 'Bankai: one colossal circular slash that cuts everything around you in half.']],
  Assimilation: [['Absorb', { k: 'absorb', t: 2.5 }, 'Absorb incoming hits for 2.5s (half damage), storing 15 points per hit (cap 50). Absorbed points empower Accel Strike, Axe Kick and the Absorb beam.'],
    ['Accel Strike', { k: 'dash', sp: 1600, r: 95, arc: 0.8, dmg: 14, pierce: true, useAbsorb: 0.3 }, 'Lunge forward, piercing through enemies.'],
    ['Axe Kick', [{ k: 'aoe', n: 1, r: 100, dmg: 14, delay: 0.2, near: true, launch: true, useAbsorb: 0.8 }, { k: 'buff', absorbGain: 30, at: 0.3 }], 'Knock the enemy up, then slam them down using all your points (and gain 30 points back).'],
    ['Released Absorption', { k: 'beam', len: 650, w: 70, dmg: 20, ticks: 1, useAbsorb: 1.2 }, 'Bankai: release every absorbed point as a beam — it grows with what you stored.']],
  Flower: [['Blossom', [{ k: 'proj', t: 'getsuga', n: 1, v: 1000, dmg: 10, rad: 22, pierce: 2 }, { k: 'aoe', n: 3, spread: 50, r: 55, dmg: 7, delay: 0.45, petals: true }], 'Send out a slash, then three petal pillars burst under the enemy.'],
    ['Overflow', { k: 'nova', r: 190, dmg: 12, delay: 0.15, kb: 900, petals: true }, 'A blast of petals around you knocks every enemy away.'],
    ['Seamless Cuts', { k: 'nova', r: 130, dmg: 4, hits: 6, gap: 0.12, petals: true }, 'A vortex of petal blades spins around your body, cutting anyone close.'],
    ['Gōkei', [{ k: 'tp', behind: false, dmg: 8, r: 600, launch: true }, { k: 'aoe', n: 1, r: 120, dmg: 6, hits: 5, gap: 0.12, delay: 0.3, petals: true }], 'Bankai: lift the opponent into the air inside a sphere of blades, then drop them.']],
  Ink: [['Wavefront', { k: 'dash', sp: 900, r: 110, arc: 1.2, dmg: 12, ink: true }, 'Move forward and strike with the paintbrush, covering the enemy in Ink (slowed, weaker attacks).'],
    ['Nameless', [{ k: 'tp', behind: false, dmg: 9, r: 450, ink: true, nameless: true }, { k: 'tp', behind: true, dmg: 9, at: 0.35, r: 450, ink: true, nameless: true }], 'A two-part strike — land both and the X mark disables their skills for a few seconds.'],
    ['Droplet', [{ k: 'blink', d: 300 }, { k: 'nova', r: 120, dmg: 12, at: 0.2, ink: true }], 'Become a drop of ink, fly forward and splash Ink over everyone nearby.'],
    ['Inkwash', { k: 'line', len: 560, n: 8, dmg: 10, w: 100, ink: true }, 'Bankai: a sweeping wave of ink washes over a long line.']],
  Suzumebachi: [['Two Steps', { k: 'dash', sp: 1200, r: 100, arc: 0.6, dmg: 9, homon: true }, 'Thrust forward and mark the enemy (Hōmonka). Land it again on the mark and Nigeki Kessatsu detonates.'],
    ['Needle Infliction', { k: 'tp', behind: false, dmg: 11, r: 260, launch: true, status: 'bleed', yank: true }, 'Grab and toss your enemy, poisoning them over time.'],
    ['Silent Approach', { k: 'tp', behind: false, dmg: 18, r: 650, charge: 0.45, launch: true, kb: 900 }, 'Wind up, then teleport forward and punch the target in the gut, ragdolling them.'],
    ['Launch', { k: 'aoe', n: 1, r: 170, dmg: 42, delay: 1.0, missile: true }, 'Bankai (Jakuhō Raikōben): fire a missile at your cursor for huge area damage.']],
  Theatre: [['Kageoni', { k: 'tp', behind: true, dmg: 18, r: 600, stun: 0.4, word: 'SHADOW TAG' }, 'Shadow tag: seize their shadow, teleport behind them and strike.'],
    ['Wraith', { k: 'tp', behind: false, dmg: 20, r: 600, charge: 0.6, ub: true }, 'Flash twice — on the second flash you appear above the opponent and slash. Cannot be blocked or parried.'],
    ['Iro Oni', { k: 'counter', t: 1.5, dmg: 26 }, 'Colour tag: if you are hit during the stance — "What\'s that behind you?" — you vanish into black and punish them.'],
    ['Plague', { k: 'nova', r: 240, dmg: 8, hits: 3, gap: 0.35, status: 'bleed', stun: 0.5, word: 'PLAGUE' }, 'Bankai: a plague spreads around you — stuns and bleeds everyone caught.']],
  Miracle: [['Low Ruler', { k: 'proj', t: 'arrow', n: 3, spread: 0.12, v: 1200, dmg: 8, stun: 0.5, stagger: 0.08 }, 'A three-shot projectile that stuns.'],
    ['God\'s Direction', { k: 'dash', sp: 600, r: 100, arc: 1.2, dmg: 14, sideKb: true }, 'A sideways punch that always knocks people to your right.'],
    ['Divine Presence', { k: 'nova', r: 190, dmg: 7, hits: 3, gap: 0.25, kb: 600 }, 'A repeated-hit aura that knocks back and ragdolls anyone near you.'],
    ['God\'s Authority', { k: 'aoe', n: 1, r: 170, dmg: 40, delay: 0.9, hand: true }, 'Vollständig: a giant hand slams down at your cursor and crushes everyone under it.']],
  Visionary: [['Firing Squadron', { k: 'proj', t: 'bolt', n: 8, spread: 0.05, v: 1300, dmg: 4, rad: 7, home: true, stagger: 0.07 }, 'Imagined assault rifles appear and auto-track the nearest enemy.'],
    ['Debris Pillars', { k: 'aoe', n: 3, spread: 70, r: 65, dmg: 10, delay: 0.4, launch: true }, 'Launch stone pillars at the enemy.'],
    ['Water Prison', { k: 'aoe', n: 1, r: 110, dmg: 10, delay: 0.35, stun: 1.8, word: 'WATER PRISON' }, 'A square of water traps the enemy, leaving them floating helplessly.'],
    ['Greatest Power', { k: 'aoe', n: 1, r: 180, dmg: 46, delay: 1.3, meteor: true }, 'Vollständig: multiply yourself and call down a meteor onto your enemy.']],
};
for (const [E, L] of Object.entries(TS_REMAKE)) { const R = TS_ROSTER[E]; if (!R) continue; R.m = L; TS_KIT[E] = L.map((q) => q[0]); for (const q of L) TS_DESC[q[0]] = q[2]; if (EKIT[E]) L.forEach((q, i) => { EKIT[E].m[i] = [EKIT[E].m[i] ? EKIT[E].m[i][0] : 'ring', q[0]]; }); }
