// Случайная внешность. Результат — простой JSON: одинаковое зерно даёт одинакового человека.
const SKINS = ['#f3cdb0', '#eebf9d', '#e6b08a', '#d99f77', '#c68a60', '#a96c46', '#8a5535', '#6b3f28'];
const HAIR = ['#2a1b14', '#3a2417', '#573320', '#7a4a28', '#a8682f', '#c9954a', '#dfb976', '#8f3b1e', '#b5532a'];
const GREY = ['#b9b4ac', '#d8d4cb', '#97928b'];
const EYES = ['#5b3a1e', '#3c2716', '#6f7f3a', '#3f7a5a', '#3f72a8', '#5f8fb0', '#7a6a4a'];
export const ARCHETYPES = ['ordinary', 'veteran', 'student', 'romantic', 'bureaucrat', 'chef', 'artist', 'scientist', 'athlete', 'granny', 'spy', 'mascot', 'nerd', 'foreman', 'sleepy', 'magician'];
const F_HAIR = ['bob', 'long', 'wavy', 'ponytail', 'bun', 'braids', 'pixie', 'curly', 'sweep', 'twinbuns'];
const M_HAIR = ['part', 'crew', 'quiff', 'slick', 'messy', 'curls', 'bowl', 'balding', 'bald', 'manbun'];
const NOSES = ['button', 'long', 'potato', 'hook', 'snub', 'wide', 'small'];

const PAL = { suit: ['#4a4f63', '#5b4636', '#3f5a52', '#6d6a64', '#7a3b34', '#8a7350'], knit: ['#c5452f', '#d9902f', '#5f927f', '#e9d6ac', '#7d5a86', '#476a8f'], shirt: ['#f3ead6', '#dfe8e6', '#e8c9bd', '#c9dbe6', '#efe0a8'], pants: ['#3d3a44', '#4d3b30', '#54616b', '#6b5a41', '#2f3b46'], bright: ['#c5281f', '#e08a2c', '#3f8f7a', '#c9577a', '#4f77b5', '#e2b23c'], dress: ['#b8432f', '#3f7d6c', '#d98a3a', '#7b4a7c', '#37608a', '#c9607a'] };

/** Наряд, шапка, аксессуары и манера ходьбы по типажу. rand — makeRng. */
const TYPES = {
  ordinary: (r, f) => ({ outfit: r.pick(f ? ['dress', 'sweater', 'blouse', 'cardigan', 'suit', 'shirt'] : ['suit', 'sweater', 'shirt', 'plaid', 'cardigan', 'hoodie']), extras: r.chance(0.35) ? ['bag'] : [], glasses: r.chance(0.25) ? r.pick(['round', 'square', 'cat']) : null }),
  veteran: (r, f) => ({ outfit: 'suit', age: [58, 74], hair: f ? 'granny' : r.pick(['balding', 'slick', 'part']), beard: r.pick(['walrus', 'full', 'walrus']), extras: ['medals'], hat: r.chance(0.35) ? 'cap' : null, walk: 'stiff', c: { main: r.pick(['#4b5147', '#554638', '#4a4f5c']) } }),
  student: (r, f) => ({ outfit: 'hoodie', age: [18, 23], hair: f ? r.pick(['ponytail', 'twinbuns', 'bob']) : r.pick(['messy', 'curls', 'bowl']), extras: ['backpack', ...(r.chance(0.5) ? ['headphones'] : [])], walk: 'bouncy', beard: null, c: { main: r.pick(PAL.bright) } }),
  romantic: (r, f) => ({ outfit: f ? 'dress' : 'sweater', hair: f ? 'wavy' : r.pick(['quiff', 'curls', 'part']), extras: ['scarf', ...(f ? ['flower'] : [])], walk: 'dreamy', beard: null, c: { scarf: '#c9405a' } }),
  bureaucrat: (r, f) => ({ outfit: 'suit', age: [38, 60], hair: f ? 'bun' : r.pick(['part', 'balding', 'slick']), glasses: 'square', extras: ['badge', 'folder'], walk: 'stiff', c: { main: r.pick(['#6d6a64', '#55524e', '#6b5e4c']) } }),
  chef: (r, f) => ({ outfit: 'chef', hat: 'chef', hair: f ? 'bun' : r.pick(['crew', 'part']), beard: r.pick(['handlebar', 'thin', null]), build: { belly: 0.6 }, walk: 'heavy' }),
  artist: (r, f) => ({ outfit: 'smock', hat: 'beret', hair: f ? r.pick(['bob', 'wavy']) : r.pick(['messy', 'curls']), beard: r.pick(['goatee', 'thin', null]), extras: ['scarf'], walk: 'dreamy' }),
  scientist: (r, f) => ({ outfit: 'labcoat', hair: f ? r.pick(['bun', 'curly', 'sweep']) : r.pick(['einstein', 'einstein', 'balding']), glasses: 'thick', age: [40, 68], extras: ['pens'], walk: 'hurried' }),
  athlete: (r, f) => ({ outfit: 'track', hair: f ? 'ponytail' : r.pick(['crew', 'crew', 'quiff']), hat: 'sweatband', extras: ['whistle'], age: [22, 40], build: { shoulder: 0.024, belly: -0.2 }, walk: 'bouncy', beard: null }),
  granny: (r, f) => ({ outfit: f ? 'cardigan' : 'sweater', age: [68, 82], height: 1.53, hair: f ? 'granny' : 'balding', hat: f && r.chance(0.5) ? 'kerchief' : null, glasses: 'round', extras: ['bag', ...(r.chance(0.5) ? ['thermos'] : [])], walk: 'shuffle', c: { skirt: '#6d4f45' }, long: true }),
  spy: (r, f) => ({ outfit: 'trench', hat: 'fedora', glasses: 'dark', beard: 'fake', hair: f ? 'bob' : 'part', walk: 'sneaky' }),
  mascot: (r) => ({ outfit: 'bar', hat: 'barhood', hair: 'none', walk: 'waddle', beard: r.chance(0.3) ? 'thin' : null }),
  nerd: (r, f) => ({ outfit: 'vest', hair: f ? 'braids' : 'bowl', glasses: 'thick', extras: ['pens', 'bowtie'], age: [20, 35], walk: 'hurried', build: { shoulder: -0.022, belly: -0.3 }, beard: null }),
  foreman: (r, f) => ({ outfit: 'overalls', hat: 'helmet', hair: f ? 'ponytail' : r.pick(['crew', 'part']), beard: r.pick(['walrus', 'stubble', 'full']), extras: ['tools'], build: { shoulder: 0.02, belly: 0.35 }, walk: 'heavy' }),
  sleepy: (r, f) => ({ outfit: 'pajama', hair: f ? 'messylong' : 'messy', hat: 'nightcap', beard: r.pick(['stubble', null]), extras: ['mugless'], walk: 'shuffle', sleepy: 1 }),
  magician: (r, f) => ({ outfit: 'tailcoat', hat: 'tophat', hair: f ? 'long' : 'slick', beard: r.pick(['handlebar', 'goatee']), extras: ['bowtie', 'cape'], walk: 'theatric' }),
};

export function randomLook(rng, { sex, age, archetype } = {}) {
  const r = rng.fork(); sex ??= r.chance(0.5) ? 'f' : 'm'; const f = sex === 'f', type = TYPES[archetype] ? archetype : 'ordinary', t = TYPES[type](r, f);
  if (t.age) age = age == null ? r.int(...t.age) : Math.max(age, type === 'granny' || type === 'veteran' ? 56 : 0); age ??= r.int(20, 66);
  const old = Math.max(0, Math.min(1, (age - 42) / 30)), kind = r.weighted([['slim', 3], ['sturdy', 2], ['round', 2], ['lanky', 1.5], ['normal', 3]]);
  const B = { slim: [-0.014, -0.25, 0.92], sturdy: [0.022, 0.1, 1.12], round: [0.004, 0.95, 1.1], lanky: [-0.01, -0.35, 0.88], normal: [0, 0.05, 1] }[kind], tb = t.build ?? {};
  const height = t.height ? t.height + r.float(-0.02, 0.04) : Math.min(1.99, Math.max(1.52, (f ? 1.65 : 1.77) + r.float(-0.08, 0.08) + (kind === 'lanky' ? 0.13 : kind === 'round' ? -0.05 : 0)));
  const skinI = r.weighted(SKINS.map((s, i) => [i, [3, 4, 4, 3, 2, 1.5, 1, 1][i]])), dark = skinI >= 4;
  const natural = dark ? HAIR[r.int(0, 2)] : r.pick(HAIR), greyK = type === 'granny' || type === 'veteran' ? 1 : r.chance(old * 0.9) ? 1 : 0;
  const color = greyK ? r.pick(GREY) : type === 'student' && r.chance(0.4) ? r.pick(['#3f9c8f', '#c2527e', '#6b5ab0']) : natural;
  const hairStyle = t.hair ?? (f ? r.pick(age > 62 ? ['granny', 'bob', 'pixie', 'bun'] : F_HAIR) : r.pick(age > 50 ? ['balding', 'part', 'slick', 'bald', 'crew'] : M_HAIR));
  let beard = f && type !== 'spy' ? null : 'beard' in t ? t.beard : r.weighted([[null, 4], ['stubble', 1.6], ['full', 1.3], ['walrus', 1], ['handlebar', 0.6], ['goatee', 1], ['thin', 0.5]]);
  const main = t.c?.main ?? r.pick({ suit: PAL.suit, sweater: PAL.knit, cardigan: PAL.knit, vest: PAL.knit, hoodie: PAL.bright, track: PAL.bright, dress: PAL.dress, blouse: PAL.shirt, shirt: PAL.shirt, plaid: ['#b5402e', '#3f7a6a', '#c98330', '#4b6a94'], smock: ['#7f9fb0', '#c8b48a', '#8fa88a'], overalls: ['#39618a', '#c4762c', '#4d7a68'], pajama: ['#8fb0c4', '#d9a7a0', '#b7c99a'], trench: ['#b59a6a', '#8d8168'] }[t.outfit] ?? PAL.suit);
  return {
    v: 1, seed: r.int(1, 1e9), sex, age, archetype: type, height: +height.toFixed(3), kind,
    build: { shoulder: B[0] + (tb.shoulder ?? 0) + (f ? -0.02 : 0) + r.float(-0.006, 0.006), belly: Math.max(B[1], -0.35) * (tb.belly != null ? 0.4 : 1) + (tb.belly ?? 0) + old * 0.12, limb: B[2] * (f ? 0.92 : 1), hip: f ? 0.012 : 0, bust: f ? r.float(0.6, 1.1) : 0 },
    skin: SKINS[skinI], dark,
    face: {
      w: r.float(0.94, 1.07) * (kind === 'round' ? 1.06 : kind === 'lanky' ? 0.94 : 1), h: r.float(0.94, 1.06) * (kind === 'lanky' ? 1.06 : 1), jaw: r.float(0.8, 1.1) * (f ? 0.9 : 1.06), chin: r.float(0.5, 1.3) * (f ? 0.8 : 1.1), cheek: r.float(0.6, 1.2) * (kind === 'round' ? 1.3 : 1),
      nose: type === 'spy' ? 'long' : r.pick(NOSES), noseSize: r.float(0.85, 1.2) * (f ? 0.88 : 1.08), eye: r.float(0.92, 1.1) * (f ? 1.06 : 0.97), gap: r.float(0.95, 1.08), tilt: r.float(-0.08, 0.14), eyeColor: dark ? r.pick(EYES.slice(0, 2)) : r.pick(EYES),
      lip: f ? r.float(0.8, 1.25) : r.float(0.35, 0.7), lipstick: f && r.chance(0.6) ? r.pick(['#b5333a', '#c4544f', '#a63a5a', '#c96a5c']) : null, brow: f ? r.float(0.55, 0.85) : r.float(0.9, 1.6) * (1 + old * 0.4), browArch: r.float(-0.4, 1), ears: r.float(0.85, 1.25) * (f ? 0.88 : 1.02),
      freckles: !dark && r.chance(0.22) ? 1 : 0, blush: r.float(0.3, 1) * (f ? 1.1 : 0.8), old, stubble: beard === 'stubble' ? 1 : f ? 0 : r.float(0, 0.35), shadow: f && r.chance(0.5) ? r.pick(['#8a6f9c', '#7fa39a', '#a8705a']) : null, sleepy: t.sleepy ?? 0, mole: r.chance(0.18) ? 1 : 0,
    },
    hair: { style: hairStyle, color, tie: r.pick(PAL.bright) }, beard: beard === 'stubble' ? null : beard,
    outfit: { type: t.outfit, main, second: r.pick(PAL.knit), shirt: r.pick(PAL.shirt), pants: r.pick(PAL.pants), skirt: t.c?.skirt ?? r.pick(PAL.pants.concat(PAL.dress)), tie: r.pick(PAL.bright), scarf: t.c?.scarf ?? r.pick(PAL.bright), shoes: r.pick(['#3a2418', '#1f1a1a', '#6e3a22', '#7a2a26']), pattern: r.pick(['isle', 'stripes', 'diamonds', 'plain', 'sticks']), legs: f && (t.long || ['cardigan', 'blouse', 'suit'].includes(t.outfit) && r.chance(0.6)) ? 'skirt' : 'pants', long: !!t.long },
    hat: t.hat ?? null, glasses: t.glasses ?? null, extras: t.extras ?? [], walk: t.walk ?? r.pick(['normal', 'normal', 'bouncy', 'heavy', 'hurried', 'dreamy']),
  };
}
