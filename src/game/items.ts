import type { StatusId, Stats } from './data';

// Things to carry: bought at the shop in town or dropped by wild monsters.

export type ItemEffect =
  | { kind: 'heal'; amount: number } // HP; amount 9999 = all
  | { kind: 'mp'; amount: number }
  | { kind: 'cure'; status: StatusId | 'all' }
  | { kind: 'revive'; ratio: number }
  | { kind: 'return' } // back to town from an area
  | { kind: 'road'; does: 'call' | 'lure' | 'hush' | 'haste' | 'sand'; steps: number } // on the field: see Outing.ts
  | { kind: 'escape' } // leave a battle for sure
  | { kind: 'lure'; rate: number; color: string } // scouting goes this many times better for the rest of the battle (color: of the thing thrown)
  | { kind: 'fruit'; stat: keyof Stats; amount: number };

export interface Item {
  id: string;
  name: string;
  price: number; // 0: not sold
  desc: string;
  field: boolean; // usable on the field
  battle: boolean; // usable in a battle
  target: 'ally' | 'none';
  effect: ItemEffect;
}

export const ITEMS: Record<string, Item> = {
  herb: { id: 'herb', name: 'やくそう', price: 10, desc: 'HPを 40ほど かいふくする', field: true, battle: true, target: 'ally', effect: { kind: 'heal', amount: 40 } },
  bigherb: { id: 'bigherb', name: 'じょうやくそう', price: 45, desc: 'HPを 130ほど かいふくする', field: true, battle: true, target: 'ally', effect: { kind: 'heal', amount: 130 } },
  lifewater: { id: 'lifewater', name: 'せいめいのみず', price: 260, desc: 'HPを ぜんぶ かいふくする', field: true, battle: true, target: 'ally', effect: { kind: 'heal', amount: 9999 } },
  ether: { id: 'ether', name: 'まりょくのしずく', price: 90, desc: 'MPを 30ほど かいふくする', field: true, battle: true, target: 'ally', effect: { kind: 'mp', amount: 30 } },
  antidote: { id: 'antidote', name: 'どくけしそう', price: 8, desc: '毒を なおす', field: false, battle: true, target: 'ally', effect: { kind: 'cure', status: 'poison' } },
  bell: { id: 'bell', name: 'めざめのすず', price: 15, desc: 'ねむりから さます', field: false, battle: true, target: 'ally', effect: { kind: 'cure', status: 'sleep' } },
  panacea: { id: 'panacea', name: 'まんのうぐすり', price: 40, desc: '毒・眠り・まひ・こんらん・ふうじを ぜんぶ なおす', field: false, battle: true, target: 'ally', effect: { kind: 'cure', status: 'all' } },
  shard: { id: 'shard', name: 'いのちのかけら', price: 160, desc: '力つきた なかまを HP半分で 生きかえらせる', field: true, battle: true, target: 'ally', effect: { kind: 'revive', ratio: 0.5 } },
  feather: { id: 'feather', name: 'かえりのはね', price: 25, desc: 'フィールドから 町へ もどる', field: true, battle: false, target: 'none', effect: { kind: 'return' } },
  whistle: { id: 'whistle', name: 'よびこのふえ', price: 40, desc: 'その場に まものを よびよせて すぐに たたかう', field: true, battle: false, target: 'none', effect: { kind: 'road', does: 'call', steps: 0 } },
  lurebag: { id: 'lurebag', name: 'においぶくろ', price: 60, desc: '100歩の あいだ まものに 3倍 出会いやすくなる', field: true, battle: false, target: 'none', effect: { kind: 'road', does: 'lure', steps: 100 } },
  hushbag: { id: 'hushbag', name: 'けはいけしの粉', price: 60, desc: '100歩の あいだ まものに 出会わなくなる', field: true, battle: false, target: 'none', effect: { kind: 'road', does: 'hush', steps: 100 } },
  hastedust: { id: 'hastedust', name: 'はやあしの粉', price: 80, desc: '150歩の あいだ 歩く 速さが 1.6倍になる', field: true, battle: false, target: 'none', effect: { kind: 'road', does: 'haste', steps: 150 } },
  timesand: { id: 'timesand', name: '時の砂', price: 800, desc: 'かぎの ダンジョンの 砂時計に 砂を 120 たす（1回の たんさくで 1度だけ）', field: true, battle: false, target: 'none', effect: { kind: 'road', does: 'sand', steps: 0 } },
  smoke: { id: 'smoke', name: 'けむりだま', price: 30, desc: 'たたかいから かならず にげる（ぬしには きかない）', field: false, battle: true, target: 'none', effect: { kind: 'escape' } },
  treat: { id: 'treat', name: 'まねきのおかし', price: 60, desc: 'この たたかいの あいだ スカウトが せいこうしやすい（2.2倍）', field: false, battle: true, target: 'none', effect: { kind: 'lure', rate: 2.2, color: '#ff7aa8' } },
  feast: { id: 'feast', name: 'とっておきのごちそう', price: 200, desc: 'この たたかいの あいだ スカウトが とても せいこうしやすい（3.5倍）', field: false, battle: true, target: 'none', effect: { kind: 'lure', rate: 3.5, color: '#e07830' } },
  nectar: { id: 'nectar', name: 'まぼろしのみつ', price: 600, desc: 'この たたかいの あいだ スカウトが すごく せいこうしやすい（5倍）', field: false, battle: true, target: 'none', effect: { kind: 'lure', rate: 5, color: '#b080ff' } },
  fruitHp: { id: 'fruitHp', name: 'いのちのきのみ', price: 0, desc: 'さいだいHPが ずっと 6 あがる', field: true, battle: false, target: 'ally', effect: { kind: 'fruit', stat: 'hp', amount: 6 } },
  fruitMp: { id: 'fruitMp', name: 'ふしぎなきのみ', price: 0, desc: 'さいだいMPが ずっと 4 あがる', field: true, battle: false, target: 'ally', effect: { kind: 'fruit', stat: 'mp', amount: 4 } },
  fruitAtk: { id: 'fruitAtk', name: 'ちからのきのみ', price: 0, desc: 'こうげきが ずっと 3 あがる', field: true, battle: false, target: 'ally', effect: { kind: 'fruit', stat: 'atk', amount: 3 } },
  fruitDef: { id: 'fruitDef', name: 'まもりのきのみ', price: 0, desc: 'しゅびが ずっと 3 あがる', field: true, battle: false, target: 'ally', effect: { kind: 'fruit', stat: 'def', amount: 3 } },
  fruitAgi: { id: 'fruitAgi', name: 'すばやさのきのみ', price: 0, desc: 'すばやさが ずっと 3 あがる', field: true, battle: false, target: 'ally', effect: { kind: 'fruit', stat: 'agi', amount: 3 } },
  fruitWis: { id: 'fruitWis', name: 'かしこさのきのみ', price: 0, desc: 'かしこさが ずっと 3 あがる', field: true, battle: false, target: 'ally', effect: { kind: 'fruit', stat: 'wis', amount: 3 } },
};

export const ITEM_ORDER = Object.keys(ITEMS);
export const ITEM_MAX = 99;

// What the shop has, by how many area bosses are down.
export function shopStock(cleared: number): string[] {
  const list = ['herb', 'antidote', 'bell', 'feather'];
  if (cleared >= 1) list.push('smoke', 'treat', 'bigherb', 'panacea', 'whistle', 'lurebag', 'hushbag', 'hastedust');
  if (cleared >= 2) list.push('ether');
  if (cleared >= 3) list.push('shard', 'feast', 'timesand');
  if (cleared >= 5) list.push('lifewater');
  if (cleared >= 6) list.push('nectar');
  return list;
}

// A wild monster of this rank may leave one of these behind.
export function rollDrop(rank: number, boss: boolean, rate = 1): string | null {
  const fruits = ['fruitHp', 'fruitMp', 'fruitAtk', 'fruitDef', 'fruitAgi', 'fruitWis'];
  if (boss) return fruits[Math.floor(Math.random() * fruits.length)];
  const r = Math.random();
  if (r < 0.006 * rank * rate) return fruits[Math.floor(Math.random() * fruits.length)];
  if (r < (0.1 + 0.02 * rank) * rate) {
    const table: Array<[string, number]> = [['herb', 6], ['antidote', 3], ['bell', 2], ['panacea', rank >= 2 ? 1 : 0], ['bigherb', rank >= 3 ? 3 : 1], ['ether', rank >= 3 ? 2 : 0.5], ['shard', rank >= 4 ? 1 : 0.2], ['feather', 1]];
    const total = table.reduce((n, [, w]) => n + w, 0);
    let x = Math.random() * total;
    for (const [id, w] of table) if ((x -= w) <= 0) return id;
  }
  return null;
}

// What lies on the ground in the area numbered `tier` (0 the first): mostly things to heal with, now and then a fruit.
export function rollLoot(tier: number, gold = true): { item?: string; gold?: number } {
  const r = Math.random();
  if (gold && r < 0.2) return { gold: Math.round((12 + tier * 22) * (0.7 + Math.random() * 0.8)) };
  if (r < 0.26) {
    const fruits = ['fruitHp', 'fruitMp', 'fruitAtk', 'fruitDef', 'fruitAgi', 'fruitWis'];
    return { item: fruits[Math.floor(Math.random() * fruits.length)] };
  }
  const table: Array<[string, number]> = [
    ['herb', Math.max(1, 8 - tier * 1.5)], ['bigherb', 1 + Math.min(6, tier * 1.5)], ['antidote', 2], ['bell', 1.5], ['panacea', tier >= 1 ? 2 : 0.5],
    ['ether', Math.min(4, 0.7 + tier)], ['shard', Math.min(3, 0.5 + tier * 0.5)], ['feather', 1], ['smoke', 1], ['treat', 2], ['lifewater', tier >= 4 ? 1.5 : 0],
    ['feast', tier >= 2 ? 1 : 0], ['nectar', tier >= 4 ? 0.6 : 0],
  ];
  let x = Math.random() * table.reduce((n, [, w]) => n + w, 0);
  for (const [id, w] of table) if ((x -= w) <= 0) return { item: id };
  return { item: 'herb' };
}

const FRUITS = ['fruitHp', 'fruitMp', 'fruitAtk', 'fruitDef', 'fruitAgi', 'fruitWis'];
// What a tamer gives whoever beats them: better than what lies about.
export function rollPrize(tier: number): string {
  if (Math.random() < 0.45) return FRUITS[Math.floor(Math.random() * FRUITS.length)];
  const list = tier < 2 ? ['bigherb', 'ether', 'shard', 'treat'] : tier < 4 ? ['shard', 'ether', 'lifewater', 'feast'] : ['shard', 'lifewater', 'feast', 'nectar'];
  return list[Math.floor(Math.random() * list.length)];
}

export interface Ware {
  id: string;
  price: number;
  rare?: boolean; // only the one
}
// What a seller met in the area numbered `tier` has: things for the way, a little dearer than in town, and one rare fruit.
export function peddlerStock(tier: number, look: number, sold: boolean): Ware[] {
  const ids = ['herb', 'antidote', 'feather', 'treat', 'bigherb'];
  if (tier >= 1) ids.push('panacea', 'ether');
  if (tier >= 2) ids.push('shard', 'feast');
  if (tier >= 4) ids.push('lifewater');
  if (tier >= 5) ids.push('nectar');
  const list: Ware[] = ids.map((id) => ({ id, price: Math.ceil(ITEMS[id].price * 1.2) }));
  if (!sold) list.push({ id: FRUITS[look % FRUITS.length], price: 250 + tier * 150, rare: true });
  return list;
}
