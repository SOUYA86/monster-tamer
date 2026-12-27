import { AREA_DEFS } from './areas';
// All the game's fixed data: families, skills, species, areas and breeding recipes.

export type Family = 'slime' | 'beast' | 'flyer' | 'plant' | 'bug' | 'water' | 'spirit' | 'material' | 'fiend' | 'dragon';

export const FAMILY_NAME: Record<Family, string> = {
  slime: '粘体系',
  beast: '獣系',
  flyer: '飛翔系',
  plant: '植物系',
  bug: '虫系',
  water: '水棲系',
  spirit: '霊系',
  material: '物質系',
  fiend: '魔人系',
  dragon: '竜系',
};

export type Element = 'none' | 'fire' | 'ice' | 'bolt' | 'wind' | 'earth' | 'dark' | 'heal';
export const ELEMENTS: Element[] = ['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'];
export const ELEMENT_NAME: Record<Element, string> = { none: '', fire: '炎', ice: '氷', bolt: '雷', wind: '風', earth: '土', dark: '闇', heal: '光' };
export type SkillTarget = 'enemy' | 'enemies' | 'ally' | 'allies' | 'self';
export type StatusId = 'sleep' | 'poison' | 'paralyze' | 'confuse' | 'seal';
export const STATUSES: StatusId[] = ['poison', 'sleep', 'paralyze', 'confuse', 'seal'];
export const STATUS_NAME: Record<StatusId, string> = { sleep: '眠り', poison: '毒', paralyze: 'まひ', confuse: 'こんらん', seal: 'ふうじ' };

export interface Skill {
  id: string;
  name: string;
  mp: number;
  target: SkillTarget;
  kind: 'physical' | 'magic' | 'heal' | 'buff' | 'debuff' | 'status' | 'cure' | 'revive' | 'mpdrain' | 'field';
  power: number; // physical: multiplier of a normal blow; magic/heal: base amount; status: the chance
  element?: Element;
  status?: StatusId;
  buff?: 'atk' | 'def' | 'mdef' | 'agi' | 'regen'; // buff: what it raises; debuff: what it lowers ('atk', 'def' or 'agi')
  drain?: boolean; // the user gets back half the damage dealt
  hits?: number; // physical: strikes this many times at random foes
  pierce?: boolean; // physical: ignores the target's defense
  first?: boolean; // always acts first in the turn
  useDef?: boolean; // physical: hits with the user's defense instead of its attack
  crit?: boolean; // physical: always a critical blow
  inflict?: { status: StatusId; chance: number }; // a chance to add a status on a hit
  lower?: 'atk' | 'def' | 'agi'; // also lowers this of the one hit
  breath?: boolean; // magic: a breath, as strong as the user's attack (not its wisdom)
  recoil?: number; // the user takes this share of the damage dealt
  selfDestruct?: boolean; // the user falls, and hits every foe with its remaining HP
  elements?: Element[]; // of several elements at once: it hits with the one that does the most (`element` is the first)
  sure?: StatusId[]; // always puts these on (but for one immune)
  buffs?: Array<'atk' | 'def' | 'agi'>; // buff/debuff: all of these at once
  cures?: boolean; // heal: cures every status too
  cover?: 'one' | 'all'; // buff: this turn it takes what is meant for its friends (all: what hits everyone too)
  secret?: true; // 秘伝: see SECRETS
  field?: 'call' | 'lure' | 'hush' | 'haste'; // field: what it does outside a battle (Outing.ts), for `power` steps
  signature?: string; // learned only by this kind of variant (its label)
  desc: string;
}

export const SKILLS: Record<string, Skill> = {
  // 探索の 特技（たたかいの 外で つかう）
  yobiyose: { id: 'yobiyose', name: 'よびよせ', mp: 4, target: 'self', kind: 'field', power: 0, field: 'call', desc: '【探索】その場に まものを よびよせて すぐに たたかう' },
  zawameki: { id: 'zawameki', name: 'ざわめき', mp: 5, target: 'self', kind: 'field', power: 80, field: 'lure', desc: '【探索】80歩の あいだ まものに 3倍 出会いやすくなる' },
  shinobi: { id: 'shinobi', name: 'しのびあし', mp: 6, target: 'self', kind: 'field', power: 80, field: 'hush', desc: '【探索】80歩の あいだ まものに 出会わなくなる' },
  oikaze: { id: 'oikaze', name: 'おいかぜ', mp: 6, target: 'self', kind: 'field', power: 120, field: 'haste', desc: '【探索】120歩の あいだ 歩く 速さが 1.6倍になる' },
  // 身代わり: 盾役の 技
  kabau: { id: 'kabau', name: 'かばう', mp: 3, target: 'self', kind: 'buff', power: 0, cover: 'one', first: true, desc: '先手を とって 身がまえ このターン 味方を ねらう 攻撃を かわりに うける。うける ダメージは 2割 へる' },
  oodate: { id: 'oodate', name: '大盾のかまえ', mp: 6, target: 'self', kind: 'buff', power: 0, cover: 'all', first: true, desc: 'このターン 味方への 攻撃を すべて かわりに うける。全体攻撃も 味方の ぶんを 半分にして うけとめる。うける ダメージは 2割 へる' },
  bite: { id: 'bite', name: 'かみくだき', mp: 2, target: 'enemy', kind: 'physical', power: 1.4, desc: '強くかみつく' },
  rush: { id: 'rush', name: 'すてみの突進', mp: 4, target: 'enemy', kind: 'physical', power: 2.1, recoil: 0.2, desc: '大ダメージ。反動を受ける' },
  sweep: { id: 'sweep', name: 'なぎはらい', mp: 5, target: 'enemies', kind: 'physical', power: 0.75, desc: '敵全体を攻撃' },
  ember: { id: 'ember', name: 'ひのこ', mp: 2, target: 'enemy', kind: 'magic', power: 14, element: 'fire', desc: '敵ひとりに炎' },
  blaze: { id: 'blaze', name: 'ごうか', mp: 6, target: 'enemies', kind: 'magic', power: 24, element: 'fire', desc: '敵全体に炎' },
  icicle: { id: 'icicle', name: 'つららうち', mp: 3, target: 'enemy', kind: 'magic', power: 18, element: 'ice', desc: '敵ひとりに氷' },
  blizzard: { id: 'blizzard', name: 'こおりあらし', mp: 8, target: 'enemies', kind: 'magic', power: 30, element: 'ice', desc: '敵全体に氷' },
  spark: { id: 'spark', name: 'でんげき', mp: 3, target: 'enemy', kind: 'magic', power: 20, element: 'bolt', desc: '敵ひとりに雷' },
  thunder: { id: 'thunder', name: 'らいめい', mp: 9, target: 'enemies', kind: 'magic', power: 36, element: 'bolt', desc: '敵全体に雷' },
  mend: { id: 'mend', name: 'いやしの光', mp: 3, target: 'ally', kind: 'heal', power: 30, element: 'heal', desc: '味方ひとりを回復' },
  mendall: { id: 'mendall', name: 'いやしの雨', mp: 8, target: 'allies', kind: 'heal', power: 35, element: 'heal', desc: '味方全員を回復' },
  guard: { id: 'guard', name: 'まもりの歌', mp: 4, target: 'allies', kind: 'buff', power: 0, buff: 'def', desc: '味方全員の守りを上げる' },
  rouse: { id: 'rouse', name: 'ふるいたつ', mp: 3, target: 'self', kind: 'buff', power: 0, buff: 'atk', desc: '自分の攻撃を上げる' },
  spores: { id: 'spores', name: 'ねむりの胞子', mp: 3, target: 'enemy', kind: 'status', power: 0.55, status: 'sleep', desc: '敵ひとりを眠らせる' },
  drain: { id: 'drain', name: 'きゅうけつ', mp: 3, target: 'enemy', kind: 'physical', power: 1.1, drain: true, desc: '攻撃して その半分 回復する' },
  quake: { id: 'quake', name: 'じわれ', mp: 7, target: 'enemies', kind: 'physical', power: 1.0, element: 'earth', desc: '大地を割り 敵全体を攻撃' },
  holy: { id: 'holy', name: 'せいなるひかり', mp: 5, target: 'enemy', kind: 'magic', power: 26, element: 'heal', desc: '敵ひとりを聖なる光で撃つ。霊系に よくきく' },
  tide: { id: 'tide', name: 'うずしお', mp: 7, target: 'enemies', kind: 'magic', power: 28, element: 'ice', desc: '渦潮で 敵全体を のみこむ' },
  inferno: { id: 'inferno', name: 'じごくのほのお', mp: 14, target: 'enemies', kind: 'magic', power: 52, element: 'fire', desc: '敵全体を 地獄の炎で焼く' },
  harden: { id: 'harden', name: 'てっぺき', mp: 3, target: 'self', kind: 'buff', power: 0, buff: 'def', desc: '自分の守りを 大きく上げる' },
  warcry: { id: 'warcry', name: 'たけりのさけび', mp: 6, target: 'allies', kind: 'buff', power: 0, buff: 'atk', desc: '味方全員の 攻撃を上げる' },
  lullaby: { id: 'lullaby', name: 'ねむりのうた', mp: 6, target: 'enemies', kind: 'status', power: 0.4, status: 'sleep', desc: '敵全体を 眠らせる' },
  tackle: { id: 'tackle', name: 'たいあたり', mp: 1, target: 'enemy', kind: 'physical', power: 1.25, desc: '体ごと ぶつかる' },
  kamaitachi: { id: 'kamaitachi', name: 'かまいたち', mp: 5, target: 'enemies', kind: 'physical', power: 0.65, hits: 3, element: 'wind', desc: '風の刃で ランダムな敵を3回 きりさく' },
  // --- 変種だけが おぼえる技 ---
  homura: { id: 'homura', name: 'ほむらぎり', mp: 5, target: 'enemy', kind: 'physical', power: 1.7, element: 'fire', signature: '炎', desc: '炎をまとった 一撃。炎に よわい敵には さらに よくきく' },
  hyouketsu: { id: 'hyouketsu', name: 'ひょうけつのいき', mp: 7, target: 'enemy', kind: 'magic', power: 34, element: 'ice', inflict: { status: 'sleep', chance: 0.35 }, signature: '雪', desc: '凍てつく息。ときどき 敵を こおりづけにする' },
  raijin: { id: 'raijin', name: 'らいじんれんげき', mp: 6, target: 'enemies', kind: 'physical', power: 0.7, element: 'bolt', hits: 4, signature: '雷', desc: '稲妻の速さで 敵を4回 たたく' },
  dokugiri: { id: 'dokugiri', name: 'どくのきり', mp: 6, target: 'enemies', kind: 'status', power: 0.6, status: 'poison', signature: '毒', desc: '毒の霧で 敵全体を 毒にする' },
  tamakui: { id: 'tamakui', name: 'たましいくらい', mp: 6, target: 'enemy', kind: 'magic', power: 32, element: 'dark', drain: true, signature: '闇', desc: '魂を すいとり その半分 回復する' },
  yomigaeri: { id: 'yomigaeri', name: 'よみがえりの光', mp: 12, target: 'ally', kind: 'revive', power: 0.5, element: 'heal', signature: '光', desc: '力つきた 味方を 生きかえらせる' },
  kouhekida: { id: 'kouhekida', name: 'てっこうだん', mp: 5, target: 'enemy', kind: 'physical', power: 1.3, pierce: true, signature: '鋼', desc: '守りを つらぬく 鋼の一撃' },
  fumitsubu: { id: 'fumitsubu', name: 'ふみつぶし', mp: 8, target: 'enemies', kind: 'physical', power: 1.2, signature: '巨', desc: '巨体で 敵全体を ふみつぶす' },
  shippuu: { id: 'shippuu', name: 'しっぷうづき', mp: 4, target: 'enemy', kind: 'physical', power: 1.3, first: true, signature: '風', desc: 'かならず 先手をとる 鋭い突き。かわされない' },
  venom: { id: 'venom', name: 'どくのきば', mp: 2, target: 'enemy', kind: 'status', power: 0.7, status: 'poison', desc: '敵ひとりを毒にする' },
  // --- レベルが上がると 進化して 手に入る 上位の技 ---
  butikamashi: { id: 'butikamashi', name: 'ぶちかまし', mp: 2, target: 'enemy', kind: 'physical', power: 1.7, desc: '全身の 重みを のせて ぶつかる' },
  honekudaki: { id: 'honekudaki', name: 'ほねくだき', mp: 3, target: 'enemy', kind: 'physical', power: 1.9, desc: '骨まで くだく 強烈な かみつき' },
  kaendan: { id: 'kaendan', name: 'かえんだん', mp: 3, target: 'enemy', kind: 'magic', power: 30, element: 'fire', desc: '大きな 火の玉を ぶつける' },
  tsuraranoyari: { id: 'tsuraranoyari', name: 'つららのやり', mp: 4, target: 'enemy', kind: 'magic', power: 36, element: 'ice', desc: '巨大な つららで つらぬく' },
  zettaireido: { id: 'zettaireido', name: 'ぜったいれいど', mp: 13, target: 'enemies', kind: 'magic', power: 54, element: 'ice', desc: 'すべてを こおらせる 極寒で 敵全体を 攻撃' },
  ikazuchinoya: { id: 'ikazuchinoya', name: 'いかずちのや', mp: 4, target: 'enemy', kind: 'magic', power: 38, element: 'bolt', desc: '矢のような 稲妻を はなつ' },
  tenrai: { id: 'tenrai', name: 'てんらい', mp: 14, target: 'enemies', kind: 'magic', power: 58, element: 'bolt', desc: '天から 落ちる 大いかずちで 敵全体を 撃つ' },
  iyashinoizumi: { id: 'iyashinoizumi', name: 'いやしの泉', mp: 5, target: 'ally', kind: 'heal', power: 75, element: 'heal', desc: '味方ひとりを 大きく 回復' },
  megumi: { id: 'megumi', name: 'めぐみの雨', mp: 14, target: 'allies', kind: 'heal', power: 70, element: 'heal', desc: '味方全員を 大きく 回復' },
  oonagi: { id: 'oonagi', name: 'おおなぎ', mp: 7, target: 'enemies', kind: 'physical', power: 1.05, desc: '大きく ふりまわし 敵全体を なぎたおす' },
  moudoku: { id: 'moudoku', name: 'もうどくのきば', mp: 3, target: 'enemy', kind: 'status', power: 0.95, status: 'poison', desc: 'ほぼ かならず 敵を 毒にする きば' },
  fukanemuri: { id: 'fukanemuri', name: 'ふかねむりの胞子', mp: 4, target: 'enemy', kind: 'status', power: 0.8, status: 'sleep', desc: '深い 眠りに さそう 胞子' },
  chinoutage: { id: 'chinoutage', name: 'ちのうたげ', mp: 5, target: 'enemy', kind: 'physical', power: 1.6, drain: true, desc: '深く 食らいつき その半分 回復する' },
  seinarusabaki: { id: 'seinarusabaki', name: 'せいなるさばき', mp: 8, target: 'enemy', kind: 'magic', power: 46, element: 'heal', desc: '聖なる光の 柱で 敵ひとりを さばく' },
  daikaishou: { id: 'daikaishou', name: 'だいかいしょう', mp: 11, target: 'enemies', kind: 'magic', power: 48, element: 'ice', desc: '大海の うねりで 敵全体を のみこむ' },
  daichinoikari: { id: 'daichinoikari', name: 'だいちのいかり', mp: 10, target: 'enemies', kind: 'physical', power: 1.35, element: 'earth', desc: '大地を ゆるがし 敵全体を 攻撃' },
  shinkuu: { id: 'shinkuu', name: 'しんくうのやいば', mp: 8, target: 'enemies', kind: 'physical', power: 0.8, hits: 4, element: 'wind', desc: '真空の刃で ランダムな敵を 4回 きりさく' },
  // --- 増えた技 ---
  gust: { id: 'gust', name: 'つむじかぜ', mp: 2, target: 'enemy', kind: 'magic', power: 15, element: 'wind', desc: '敵ひとりを つむじ風で きりさく' },
  storm: { id: 'storm', name: 'あらしのうず', mp: 8, target: 'enemies', kind: 'magic', power: 30, element: 'wind', desc: '嵐で 敵全体を まきこむ' },
  stone: { id: 'stone', name: 'いしつぶて', mp: 2, target: 'enemy', kind: 'magic', power: 16, element: 'earth', desc: '石を 飛ばして 敵ひとりを うつ' },
  landslide: { id: 'landslide', name: 'つちなだれ', mp: 9, target: 'enemies', kind: 'magic', power: 34, element: 'earth', desc: '土砂を なだれ落とし 敵全体を うめる' },
  shadow: { id: 'shadow', name: 'やみのつぶて', mp: 3, target: 'enemy', kind: 'magic', power: 18, element: 'dark', desc: '闇の かたまりを 敵ひとりに ぶつける' },
  darkwave: { id: 'darkwave', name: 'やみのはどう', mp: 10, target: 'enemies', kind: 'magic', power: 38, element: 'dark', desc: '闇の 波で 敵全体を のみこむ' },
  hikarinoame: { id: 'hikarinoame', name: 'ひかりのあめ', mp: 10, target: 'enemies', kind: 'magic', power: 36, element: 'heal', desc: '光の 雨を 敵全体に ふらせる。霊系に よくきく' },
  mizudeppou: { id: 'mizudeppou', name: 'みずでっぽう', mp: 2, target: 'enemy', kind: 'magic', power: 15, element: 'ice', desc: 'つめたい 水を いきおいよく ふきかける' },
  bakuen: { id: 'bakuen', name: 'ばくえん', mp: 10, target: 'enemy', kind: 'magic', power: 50, element: 'fire', desc: '大爆発で 敵ひとりを ふきとばす' },
  hyouga: { id: 'hyouga', name: 'ひょうがのつち', mp: 10, target: 'enemy', kind: 'magic', power: 50, element: 'ice', desc: '氷河の かたまりを 敵ひとりに 落とす' },
  raikou: { id: 'raikou', name: 'らいこうだん', mp: 10, target: 'enemy', kind: 'magic', power: 52, element: 'bolt', desc: '雷の 大玉で 敵ひとりを 撃ちぬく' },
  renda: { id: 'renda', name: 'れんだ', mp: 2, target: 'enemies', kind: 'physical', power: 0.8, hits: 2, desc: 'ランダムな敵を 2回 たたく' },
  dokubari: { id: 'dokubari', name: 'どくばり', mp: 2, target: 'enemy', kind: 'physical', power: 1.0, inflict: { status: 'poison', chance: 0.4 }, desc: '毒の 針で さす。ときどき 毒にする' },
  hayategiri: { id: 'hayategiri', name: 'はやてぎり', mp: 2, target: 'enemy', kind: 'physical', power: 0.95, first: true, desc: '先手を とって すばやく きりつける' },
  shibirezuki: { id: 'shibirezuki', name: 'しびれづき', mp: 3, target: 'enemy', kind: 'physical', power: 1.15, inflict: { status: 'paralyze', chance: 0.3 }, desc: 'ときどき 敵を まひさせる 突き' },
  nokkakari: { id: 'nokkakari', name: 'のしかかり', mp: 3, target: 'enemy', kind: 'physical', power: 1.4, useDef: true, desc: '自分の 守りの 力で のしかかる' },
  kabutowari: { id: 'kabutowari', name: 'かぶとわり', mp: 4, target: 'enemy', kind: 'physical', power: 1.2, lower: 'def', desc: '攻撃して 敵の 守りを さげる' },
  kyuusho: { id: 'kyuusho', name: 'きゅうしょづき', mp: 6, target: 'enemy', kind: 'physical', power: 1.0, crit: true, desc: 'かならず かいしんの いちげきに なる' },
  zantetsu: { id: 'zantetsu', name: 'ざんてつけん', mp: 9, target: 'enemy', kind: 'physical', power: 2.6, desc: '鉄をも 断つ 必殺の 一太刀' },
  mahi: { id: 'mahi', name: 'まひのこな', mp: 3, target: 'enemy', kind: 'status', power: 0.5, status: 'paralyze', desc: '敵ひとりを まひさせる' },
  mahigiri: { id: 'mahigiri', name: 'しびれのきり', mp: 8, target: 'enemies', kind: 'status', power: 0.38, status: 'paralyze', desc: '敵全体を まひさせる' },
  ayashii: { id: 'ayashii', name: 'あやしいひかり', mp: 3, target: 'enemy', kind: 'status', power: 0.55, status: 'confuse', desc: '敵ひとりを こんらんさせる' },
  madoi: { id: 'madoi', name: 'まどいのおどり', mp: 8, target: 'enemies', kind: 'status', power: 0.4, status: 'confuse', desc: '敵全体を こんらんさせる' },
  mafuuji: { id: 'mafuuji', name: 'まふうじ', mp: 5, target: 'enemies', kind: 'status', power: 0.5, status: 'seal', desc: '敵全体の とくぎを ふうじる' },
  yowarase: { id: 'yowarase', name: 'よわらせのこえ', mp: 4, target: 'enemies', kind: 'debuff', power: 0, buff: 'atk', desc: '敵全体の 攻撃を さげる' },
  kuzushi: { id: 'kuzushi', name: 'まもりくずし', mp: 3, target: 'enemy', kind: 'debuff', power: 0, buff: 'def', desc: '敵ひとりの 守りを さげる' },
  kiyome: { id: 'kiyome', name: 'きよめの光', mp: 2, target: 'ally', kind: 'cure', power: 0, element: 'heal', desc: '味方ひとりの 状態異常を なおす' },
  makabe: { id: 'makabe', name: 'まほうのかべ', mp: 5, target: 'allies', kind: 'buff', power: 0, buff: 'mdef', desc: '味方全員が うける 呪文を へらす' },
  meisou: { id: 'meisou', name: 'めいそう', mp: 4, target: 'self', kind: 'heal', power: 45, element: 'heal', desc: '心を しずめ 自分を 回復し 状態異常を なおす' },
  hikkaki: { id: 'hikkaki', name: 'ひっかき', mp: 1, target: 'enemy', kind: 'physical', power: 1.2, desc: 'するどい つめで ひっかく' },
  niramitsuke: { id: 'niramitsuke', name: 'にらみつけ', mp: 2, target: 'enemy', kind: 'debuff', power: 0, buff: 'atk', desc: '敵ひとりの 攻撃を さげる' },
  hinoame: { id: 'hinoame', name: 'ひのあめ', mp: 5, target: 'enemies', kind: 'magic', power: 19, element: 'fire', desc: '火の粉の 雨で 敵全体を やく' },
  arare: { id: 'arare', name: 'あられ', mp: 5, target: 'enemies', kind: 'magic', power: 19, element: 'ice', desc: 'あられを ふらせ 敵全体を うつ' },
  houden: { id: 'houden', name: 'ほうでん', mp: 5, target: 'enemies', kind: 'magic', power: 20, element: 'bolt', desc: '体から 電気を はなち 敵全体を しびれさせる' },
  kazeokoshi: { id: 'kazeokoshi', name: 'かぜおこし', mp: 5, target: 'enemies', kind: 'magic', power: 19, element: 'wind', desc: '強い 風で 敵全体を きりさく' },
  sunaarashi: { id: 'sunaarashi', name: 'すなあらし', mp: 5, target: 'enemies', kind: 'magic', power: 19, element: 'earth', desc: '砂を まきあげ 敵全体を うつ' },
  yamigiri: { id: 'yamigiri', name: 'やみのきり', mp: 5, target: 'enemies', kind: 'magic', power: 20, element: 'dark', desc: '闇の 霧で 敵全体を つつむ' },
  soyokaze: { id: 'soyokaze', name: 'いやしのかぜ', mp: 6, target: 'allies', kind: 'heal', power: 20, element: 'heal', desc: '味方全員を すこし 回復' },
  tsuranuki: { id: 'tsuranuki', name: 'つらぬき', mp: 4, target: 'enemy', kind: 'physical', power: 1.05, pierce: true, desc: '守りを つらぬく 突き' },
  nemurigiri: { id: 'nemurigiri', name: 'ねむりうち', mp: 4, target: 'enemy', kind: 'physical', power: 1.1, inflict: { status: 'sleep', chance: 0.3 }, desc: 'ときどき 敵を 眠らせる 一撃' },
  inazumagiri: { id: 'inazumagiri', name: 'いなずまぎり', mp: 6, target: 'enemy', kind: 'physical', power: 1.85, element: 'bolt', desc: '稲妻を まとった 一撃' },
  hyoujin: { id: 'hyoujin', name: 'ひょうじんけん', mp: 6, target: 'enemy', kind: 'physical', power: 1.85, element: 'ice', desc: '氷の 刃で きりつける' },
  yamiuchi: { id: 'yamiuchi', name: 'やみうち', mp: 6, target: 'enemy', kind: 'physical', power: 1.85, element: 'dark', desc: '闇に まぎれて おそいかかる' },
  hametsu: { id: 'hametsu', name: 'はめつのひかり', mp: 20, target: 'enemies', kind: 'magic', power: 64, desc: 'すべてを くだく 光で 敵全体を 攻撃' },
  ryuusei: { id: 'ryuusei', name: 'りゅうせいらんぶ', mp: 14, target: 'enemies', kind: 'physical', power: 0.95, hits: 5, desc: '流星のように ランダムな敵を 5回 うつ' },
  // --- さらに増えた技 ---
  kaennoiki: { id: 'kaennoiki', name: 'かえんのいき', mp: 6, target: 'enemies', kind: 'magic', power: 24, element: 'fire', breath: true, desc: '炎の 息を はく。こうげきの 力で 威力が きまる' },
  fubuki: { id: 'fubuki', name: 'こごえるふぶき', mp: 6, target: 'enemies', kind: 'magic', power: 24, element: 'ice', breath: true, desc: '吹雪の 息を はく。こうげきの 力で 威力が きまる' },
  raiunnoiki: { id: 'raiunnoiki', name: 'らいうんのいき', mp: 6, target: 'enemies', kind: 'magic', power: 25, element: 'bolt', breath: true, desc: '雷雲の 息を はく。こうげきの 力で 威力が きまる' },
  toppuu: { id: 'toppuu', name: 'とっぷう', mp: 6, target: 'enemies', kind: 'magic', power: 24, element: 'wind', breath: true, desc: '大きく 息を ふきつけ 突風を おこす' },
  yaminoiki: { id: 'yaminoiki', name: 'やみのいき', mp: 7, target: 'enemies', kind: 'magic', power: 26, element: 'dark', breath: true, desc: '闇の 息を はく。こうげきの 力で 威力が きまる' },
  dokunoiki: { id: 'dokunoiki', name: 'どくのいき', mp: 6, target: 'enemies', kind: 'magic', power: 14, breath: true, inflict: { status: 'poison', chance: 0.4 }, desc: '毒の 息を はく。ときどき 毒にする' },
  shakunetsu: { id: 'shakunetsu', name: 'しゃくねつのいき', mp: 13, target: 'enemies', kind: 'magic', power: 50, element: 'fire', breath: true, desc: '灼熱の 息で 敵全体を やきつくす' },
  itetsuku: { id: 'itetsuku', name: 'いてつくいき', mp: 13, target: 'enemies', kind: 'magic', power: 50, element: 'ice', breath: true, desc: 'すべてを こおらせる 息を はく' },
  honoonokiba: { id: 'honoonokiba', name: 'ほのおのきば', mp: 2, target: 'enemy', kind: 'physical', power: 1.2, element: 'fire', desc: '炎を まとった きばで かみつく' },
  koorinokiba: { id: 'koorinokiba', name: 'こおりのきば', mp: 2, target: 'enemy', kind: 'physical', power: 1.15, element: 'ice', inflict: { status: 'sleep', chance: 0.1 }, desc: '氷の きば。まれに 敵を こおらせて 眠らせる' },
  kaminarinokiba: { id: 'kaminarinokiba', name: 'かみなりのきば', mp: 2, target: 'enemy', kind: 'physical', power: 1.15, element: 'bolt', inflict: { status: 'paralyze', chance: 0.15 }, desc: '雷の きば。ときどき 敵を まひさせる' },
  senpuugiri: { id: 'senpuugiri', name: 'せんぷうぎり', mp: 7, target: 'enemies', kind: 'physical', power: 0.95, element: 'wind', desc: '旋風を まとって 敵全体を きりつける' },
  kamikaze: { id: 'kamikaze', name: 'かみかぜ', mp: 10, target: 'enemy', kind: 'magic', power: 50, element: 'wind', desc: '神の 風で 敵ひとりを ふきとばす' },
  dorokake: { id: 'dorokake', name: 'どろかけ', mp: 2, target: 'enemy', kind: 'magic', power: 11, element: 'earth', lower: 'atk', desc: 'どろを かけて 攻撃を さげる' },
  daichikudaki: { id: 'daichikudaki', name: 'だいちくだき', mp: 9, target: 'enemy', kind: 'physical', power: 2.5, element: 'earth', desc: '大地ごと 敵を たたきわる' },
  kagenui: { id: 'kagenui', name: 'かげぬい', mp: 4, target: 'enemy', kind: 'physical', power: 1.0, element: 'dark', inflict: { status: 'seal', chance: 0.35 }, desc: '影を ぬいとめ ときどき とくぎを ふうじる' },
  shinigami: { id: 'shinigami', name: 'しにがみのかま', mp: 10, target: 'enemy', kind: 'physical', power: 1.5, element: 'dark', crit: true, desc: '死神の かまで かならず 急所を とらえる' },
  kirameki: { id: 'kirameki', name: 'きらめき', mp: 2, target: 'enemy', kind: 'magic', power: 15, element: 'heal', desc: '光の つぶで 敵ひとりを うつ' },
  shinpan: { id: 'shinpan', name: 'しんぱんのひかり', mp: 11, target: 'enemy', kind: 'magic', power: 54, element: 'heal', desc: '審判の 光で 敵ひとりを うちくだく' },
  seiken: { id: 'seiken', name: 'せいけん', mp: 5, target: 'enemy', kind: 'physical', power: 1.6, element: 'heal', desc: '聖なる 光を やどした 一撃' },
  mahoudan: { id: 'mahoudan', name: 'まほうだん', mp: 2, target: 'enemy', kind: 'magic', power: 15, desc: '魔力の かたまりを ぶつける' },
  hadou: { id: 'hadou', name: 'まりょくのはどう', mp: 9, target: 'enemies', kind: 'magic', power: 34, desc: '魔力の 波で 敵全体を うつ' },
  zutsuki: { id: 'zutsuki', name: 'ずつき', mp: 1, target: 'enemy', kind: 'physical', power: 1.3, desc: '頭から つっこむ' },
  mawashigeri: { id: 'mawashigeri', name: 'まわしげり', mp: 3, target: 'enemies', kind: 'physical', power: 0.6, desc: 'まわりの 敵全体を けりとばす' },
  midaregiri: { id: 'midaregiri', name: 'みだれぎり', mp: 4, target: 'enemies', kind: 'physical', power: 0.7, hits: 3, desc: 'ランダムな敵を 3回 きりつける' },
  tobihiza: { id: 'tobihiza', name: 'とびひざげり', mp: 4, target: 'enemy', kind: 'physical', power: 2.0, recoil: 0.15, desc: '大ダメージの ひざげり。反動を うける' },
  nagetobashi: { id: 'nagetobashi', name: 'なげとばし', mp: 4, target: 'enemy', kind: 'physical', power: 1.4, lower: 'agi', desc: '投げとばして 素早さを さげる' },
  kousoku: { id: 'kousoku', name: 'こうそくのまい', mp: 4, target: 'allies', kind: 'buff', power: 0, buff: 'agi', desc: '味方全員の 素早さを 上げる' },
  noroi: { id: 'noroi', name: 'のろいのうた', mp: 4, target: 'enemies', kind: 'debuff', power: 0, buff: 'agi', desc: '敵全体の 素早さを さげる' },
  moroku: { id: 'moroku', name: 'くだけのうた', mp: 7, target: 'enemies', kind: 'debuff', power: 0, buff: 'def', desc: '敵全体の 守りを さげる' },
  mpdrain: { id: 'mpdrain', name: 'まりょくすい', mp: 0, target: 'enemy', kind: 'mpdrain', power: 8, desc: '敵ひとりの MPを すいとる' },
  saisei: { id: 'saisei', name: 'さいせいのいのり', mp: 4, target: 'ally', kind: 'buff', power: 0, buff: 'regen', element: 'heal', desc: '味方ひとりの HPが 5ターン すこしずつ 回復する' },
  inori: { id: 'inori', name: 'いのり', mp: 4, target: 'ally', kind: 'heal', power: 50, element: 'heal', desc: '祈りで 味方ひとりを 回復' },
  kanzen: { id: 'kanzen', name: 'かんぜんかいふく', mp: 20, target: 'ally', kind: 'heal', power: 9999, element: 'heal', desc: '味方ひとりの HPを ぜんぶ 回復' },
  inochinouta: { id: 'inochinouta', name: 'いのちのうた', mp: 10, target: 'ally', kind: 'revive', power: 0.25, element: 'heal', desc: '力つきた 味方を HP 1/4で 生きかえらせる' },
  jibaku: { id: 'jibaku', name: 'じばく', mp: 0, target: 'enemies', kind: 'physical', power: 1, selfDestruct: true, desc: '自分は たおれるが のこりHPで 敵全体を 攻撃' },
  // 増えた技の 上位
  kazenoyaiba: { id: 'kazenoyaiba', name: 'かぜのやいば', mp: 4, target: 'enemy', kind: 'magic', power: 34, element: 'wind', desc: '鋭い 風の刃で 敵ひとりを きりさく' },
  tatsumaki: { id: 'tatsumaki', name: 'だいたつまき', mp: 14, target: 'enemies', kind: 'magic', power: 56, element: 'wind', desc: '巨大な 竜巻で 敵全体を ふきとばす' },
  ganseki: { id: 'ganseki', name: 'がんせきおとし', mp: 4, target: 'enemy', kind: 'magic', power: 36, element: 'earth', desc: '大岩を 敵ひとりに 落とす' },
  tenpen: { id: 'tenpen', name: 'てんぺんちい', mp: 15, target: 'enemies', kind: 'magic', power: 58, element: 'earth', desc: '天地を ゆるがし 敵全体を うちのめす' },
  ankoku: { id: 'ankoku', name: 'あんこくのやいば', mp: 5, target: 'enemy', kind: 'magic', power: 40, element: 'dark', desc: '闇の 刃で 敵ひとりを きりさく' },
  meikai: { id: 'meikai', name: 'めいかいのうず', mp: 16, target: 'enemies', kind: 'magic', power: 62, element: 'dark', desc: '冥界の うずに 敵全体を ひきこむ' },
  suiryuu: { id: 'suiryuu', name: 'すいりゅうだん', mp: 4, target: 'enemy', kind: 'magic', power: 34, element: 'ice', desc: '竜のような 水流を ぶつける' },
  tetsuzan: { id: 'tetsuzan', name: 'てつざんこう', mp: 5, target: 'enemy', kind: 'physical', power: 2.0, useDef: true, desc: '鉄の 山のような 体当たり。守りの 力で うつ' },
  kiyomenoame: { id: 'kiyomenoame', name: 'きよめの雨', mp: 6, target: 'allies', kind: 'cure', power: 0, element: 'heal', desc: '味方全員の 状態異常を なおす' },
  shibirenomai: { id: 'shibirenomai', name: 'いかずちのまい', mp: 11, target: 'enemies', kind: 'status', power: 0.55, status: 'paralyze', desc: '敵全体を 強く まひさせる' },
  // --- 秘伝: ほかの 技が そろうと ひらめく 技（SECRETS） ---
  hyouen: { id: 'hyouen', name: 'ひょうえんのうず', mp: 16, target: 'enemy', kind: 'magic', power: 100, element: 'fire', elements: ['fire', 'ice'], secret: true, desc: '炎と氷を ひとつにした うず。炎と氷の きくほうで ダメージ' },
  raifuu: { id: 'raifuu', name: 'らいふうじん', mp: 22, target: 'enemies', kind: 'magic', power: 84, element: 'bolt', elements: ['bolt', 'wind'], secret: true, desc: '雷と風の 陣で 敵全体を うつ。雷と風の きくほうで ダメージ' },
  yougan: { id: 'yougan', name: 'ようがんのたいが', mp: 22, target: 'enemies', kind: 'magic', power: 84, element: 'fire', elements: ['fire', 'earth'], secret: true, desc: '溶岩の 大河が 敵全体を のみこむ。炎と土の きくほうで ダメージ' },
  meian: { id: 'meian', name: 'めいあんのさばき', mp: 18, target: 'enemy', kind: 'magic', power: 110, element: 'heal', elements: ['heal', 'dark'], secret: true, desc: '光と闇で 敵ひとりを さばく。光と闇の きくほうで ダメージ' },
  banshou: { id: 'banshou', name: 'ばんしょうのかがやき', mp: 32, target: 'enemies', kind: 'magic', power: 105, element: 'heal', elements: ['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'], secret: true, desc: 'すべての 属性を たばねた 光。敵ごとに いちばん きく 属性で ダメージ' },
  ryuuou: { id: 'ryuuou', name: 'さんらいのいき', mp: 22, target: 'enemies', kind: 'magic', power: 82, element: 'fire', elements: ['fire', 'ice', 'bolt'], breath: true, secret: true, desc: '炎と氷と雷の 息を いちどに はく。きく 属性で ダメージ。こうげきの 力で 威力が きまる' },
  hyourai: { id: 'hyourai', name: 'ひょうらいけん', mp: 12, target: 'enemy', kind: 'physical', power: 4, element: 'ice', elements: ['ice', 'bolt'], secret: true, desc: '氷と雷を まとった 必殺の 一太刀。氷と雷の きくほうで ダメージ' },
  tenchi: { id: 'tenchi', name: 'てんちざん', mp: 16, target: 'enemies', kind: 'physical', power: 2.8, element: 'wind', elements: ['wind', 'earth'], secret: true, desc: '天と地を きりさき 敵全体を 攻撃。風と土の きくほうで ダメージ' },
  rengeki: { id: 'rengeki', name: 'きゅうしょれんげき', mp: 14, target: 'enemies', kind: 'physical', power: 0.9, hits: 3, crit: true, secret: true, desc: 'ランダムな敵を 3回 うつ。すべて かならず かいしんの いちげき' },
  setsuna: { id: 'setsuna', name: 'せつなのいっせん', mp: 12, target: 'enemy', kind: 'physical', power: 1.9, first: true, crit: true, secret: true, desc: 'かならず 先手をとる 一閃。かわされず かならず かいしんの いちげき' },
  ginga: { id: 'ginga', name: 'ぎんがらんぶ', mp: 20, target: 'enemies', kind: 'physical', power: 0.85, hits: 8, secret: true, desc: '銀河の ように ランダムな敵を 8回 うつ' },
  fudou: { id: 'fudou', name: 'ふどうのてっつい', mp: 12, target: 'enemy', kind: 'physical', power: 2.8, useDef: true, pierce: true, secret: true, desc: '自分の 守りの 力で うつ。相手の 守りは つらぬく' },
  inochigui: { id: 'inochigui', name: 'いのちぐらい', mp: 11, target: 'enemy', kind: 'physical', power: 3, element: 'dark', drain: true, secret: true, desc: '闇の きばで いのちを くらい あたえた ダメージの 半分 回復する' },
  raibaku: { id: 'raibaku', name: 'らいばくしょう', mp: 10, target: 'enemy', kind: 'physical', power: 1.8, element: 'bolt', sure: ['paralyze'], secret: true, desc: '雷の 一撃。あたれば かならず まひさせる（無効の 相手は のぞく）' },
  eimin: { id: 'eimin', name: 'えいみんのうた', mp: 14, target: 'enemies', kind: 'status', power: 1, status: 'sleep', sure: ['sleep'], secret: true, desc: '敵全体を かならず 眠らせる（無効の 相手は のぞく）' },
  saiyaku: { id: 'saiyaku', name: 'さいやくのかぜ', mp: 18, target: 'enemies', kind: 'status', power: 1, status: 'poison', sure: ['poison', 'confuse', 'seal'], secret: true, desc: '敵全体を かならず 毒・こんらん・ふうじに する（無効の 相手は のぞく）' },
  shukufuku: { id: 'shukufuku', name: 'せいめいのしゅくふく', mp: 28, target: 'allies', kind: 'heal', power: 9999, element: 'heal', cures: true, secret: true, desc: '味方全員の HPを ぜんぶ 回復し 状態異常も なおす' },
  fushichou: { id: 'fushichou', name: 'ふしちょうのうた', mp: 18, target: 'ally', kind: 'revive', power: 1, element: 'heal', secret: true, desc: '力つきた 味方を HP満タンで 生きかえらせる' },
  senjin: { id: 'senjin', name: 'せんじんのうた', mp: 12, target: 'allies', kind: 'buff', power: 0, buff: 'atk', buffs: ['atk', 'def', 'agi'], secret: true, desc: '味方全員の 攻撃・守り・素早さを いちどに 上げる' },
  horobi: { id: 'horobi', name: 'ほろびのうた', mp: 12, target: 'enemies', kind: 'debuff', power: 0, buff: 'atk', buffs: ['atk', 'def', 'agi'], secret: true, desc: '敵全体の 攻撃・守り・素早さを いちどに さげる' },
  // ★5だけが ひらめく 秘伝
  kyomu: { id: 'kyomu', name: 'きょむのやみ', mp: 26, target: 'enemies', kind: 'magic', power: 112, element: 'dark', sure: ['seal'], secret: true, desc: '虚無の 闇で 敵全体を のみこみ かならず とくぎを ふうじる（無効の 相手は のぞく）' },
  shikkoku: { id: 'shikkoku', name: 'しっこくのさばき', mp: 14, target: 'enemy', kind: 'physical', power: 2.3, element: 'dark', crit: true, drain: true, secret: true, desc: '漆黒の 一太刀。かならず かいしんの いちげきになり あたえた ダメージの 半分 回復する' },
  maraiu: { id: 'maraiu', name: 'まおうのらいう', mp: 26, target: 'enemies', kind: 'magic', power: 112, element: 'bolt', elements: ['bolt', 'dark'], inflict: { status: 'paralyze', chance: 0.35 }, secret: true, desc: '闇の 雷雨を よぶ。雷と闇の きくほうで ダメージ。ときどき まひさせる' },
  daihyoukai: { id: 'daihyoukai', name: 'だいひょうかい', mp: 22, target: 'enemies', kind: 'magic', power: 98, element: 'ice', breath: true, inflict: { status: 'sleep', chance: 0.35 }, secret: true, desc: 'すべてを とざす 氷の 息。ときどき 敵を こおりづけにする。こうげきの 力で 威力が きまる' },
  taiko: { id: 'taiko', name: 'たいこのごうか', mp: 24, target: 'enemies', kind: 'magic', power: 115, element: 'fire', breath: true, secret: true, desc: '古の 時代の 炎を よびさます 息。こうげきの 力で 威力が きまる' },
  agito: { id: 'agito', name: 'ぼうくんのあぎと', mp: 14, target: 'enemy', kind: 'physical', power: 5, pierce: true, secret: true, desc: '暴君の あごで かみくだく。相手の 守りを つらぬく' },
  daifunka: { id: 'daifunka', name: 'だいふんか', mp: 22, target: 'enemies', kind: 'physical', power: 3.6, element: 'fire', elements: ['fire', 'earth'], secret: true, desc: '背中の 火山が 噴火し 敵全体を 攻撃。炎と土の きくほうで ダメージ' },
  hoshifuru: { id: 'hoshifuru', name: 'ほしふるよる', mp: 30, target: 'enemies', kind: 'magic', power: 115, element: 'heal', elements: ['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'], first: true, secret: true, desc: '夜空の 星を ふらせる。かならず 先手をとり 敵ごとに いちばん きく 属性で ダメージ' },
  tenrouga: { id: 'tenrouga', name: 'てんろうのきば', mp: 18, target: 'enemy', kind: 'physical', power: 3, element: 'ice', elements: ['ice', 'wind'], crit: true, first: true, secret: true, desc: '流れ星より はやい きば。かならず 先手をとり かいしんの いちげきになる。氷と風の きくほうで ダメージ' },
  taijunone: { id: 'taijunone', name: 'たいじゅのね', mp: 26, target: 'enemies', kind: 'magic', power: 100, element: 'earth', drain: true, lower: 'agi', secret: true, desc: '千年の 根で 敵全体を からめとり ダメージの 半分 回復する。敵の 素早さも さげる' },
  nichirin: { id: 'nichirin', name: 'にちりんのつの', mp: 18, target: 'enemies', kind: 'physical', power: 3.4, element: 'fire', elements: ['fire', 'heal'], lower: 'def', secret: true, desc: '太陽を いただいた つので 敵全体を つく。炎と光の きくほうで ダメージ。守りも さげる' },
  ootsunami: { id: 'ootsunami', name: 'わだつみのおおなみ', mp: 26, target: 'enemies', kind: 'magic', power: 112, element: 'ice', lower: 'atk', secret: true, desc: '海 そのものを たたきつけ 敵全体に 大ダメージ。攻撃も さげる' },
  tenkuuhou: { id: 'tenkuuhou', name: 'てんくうほう', mp: 22, target: 'enemies', kind: 'physical', power: 3.7, element: 'bolt', elements: ['bolt', 'heal'], useDef: true, secret: true, desc: '城の 主砲が 敵全体を うつ。守りの 力で 威力が きまり 雷と光の きくほうで ダメージ' },
  onigunzei: { id: 'onigunzei', name: 'こおにのぐんぜい', mp: 20, target: 'enemies', kind: 'physical', power: 0.8, hits: 10, secret: true, desc: '皇帝の ひと声で 小鬼の 大軍が おしよせ ランダムな敵を 10回 うつ' },
  hajimarinohikari: { id: 'hajimarinohikari', name: 'はじまりのひかり', mp: 32, target: 'enemies', kind: 'magic', power: 112, element: 'heal', elements: ['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'], drain: true, secret: true, desc: '世界を うんだ 光。敵ごとに いちばん きく 属性で ダメージを あたえ その 半分 回復する' },
};

// --- 特技の進化 ----------------------------------------------------------------------------
// A skill turns into its upper form once the monster that knows it reaches the level here.
export const SKILL_EVOLVE: Record<string, [level: number, upper: string]> = {
  kabau: [32, 'oodate'],
  tackle: [18, 'butikamashi'],
  bite: [22, 'honekudaki'],
  ember: [18, 'kaendan'],
  blaze: [34, 'inferno'],
  icicle: [20, 'tsuraranoyari'],
  blizzard: [38, 'zettaireido'],
  spark: [20, 'ikazuchinoya'],
  thunder: [40, 'tenrai'],
  mend: [24, 'iyashinoizumi'],
  mendall: [38, 'megumi'],
  sweep: [28, 'oonagi'],
  venom: [20, 'moudoku'],
  spores: [22, 'fukanemuri'],
  drain: [28, 'chinoutage'],
  holy: [34, 'seinarusabaki'],
  tide: [36, 'daikaishou'],
  quake: [38, 'daichinoikari'],
  kamaitachi: [34, 'shinkuu'],
  gust: [24, 'kazenoyaiba'],
  storm: [44, 'tatsumaki'],
  stone: [24, 'ganseki'],
  landslide: [46, 'tenpen'],
  shadow: [26, 'ankoku'],
  darkwave: [48, 'meikai'],
  mizudeppou: [24, 'suiryuu'],
  nokkakari: [32, 'tetsuzan'],
  kiyome: [30, 'kiyomenoame'],
  mahigiri: [44, 'shibirenomai'],
  kaennoiki: [40, 'shakunetsu'],
  fubuki: [40, 'itetsuku'],
};
// The skill an upper one comes from.
export const SKILL_LOWER: Record<string, string> = Object.fromEntries(Object.entries(SKILL_EVOLVE).map(([lo, [, up]]) => [up, lo]));
export function evolveSkill(id: string, level: number): string {
  let s = id;
  while (SKILL_EVOLVE[s] && level >= SKILL_EVOLVE[s][0]) s = SKILL_EVOLVE[s][1];
  return s;
}
export function rootSkill(id: string): string {
  let s = id;
  while (SKILL_LOWER[s]) s = SKILL_LOWER[s];
  return s;
}

// --- 体質 ------------------------------------------------------------------------------------
// Ways of fighting, learned like skills and passed on by breeding. A monster carries eight things at most,
// skills and traits together (KIT_MAX). Besides what a species resists from birth (resistOf), there are traits
// that resist an element or a status.
export interface Trait {
  id: string;
  name: string;
  desc: string;
  res?: { el?: Element; status?: StatusId; level: 'res' | 'null' }; // 耐性の体質
  master?: Element; // その属性の 技が つよくなる
  absorb?: Element; // その属性の ダメージを HPに かえる
  cost?: true; // デメリットも ある 体質（一覧で 分けて 見せるだけ）
  pierce?: { el: Element; pct: 50 | 100 }; // 相手の その属性の 耐性を つらぬく（Battle.elementFactor）
  fang?: { status: StatusId; chance: number }; // 打撃で 相手を 状態異常に
  body?: { status: StatusId; chance: number }; // 打撃してきた 相手を 状態異常に
  fangs?: Array<{ status: StatusId; chance: number }>; // several fangs in one
  grants?: string[]; // in battle it counts as having these traits too
  secret?: true; // 秘伝: see SECRETS
}
export const TRAITS: Record<string, Trait> = {
  regen: { id: 'regen', name: '自然回復', desc: 'ターンの おわりに HPが 1/16 回復する' },
  regen2: { id: 'regen2', name: '超回復', desc: 'ターンの おわりに HPが 1/8 回復する' },
  manaflow: { id: 'manaflow', name: '魔力のわき水', desc: 'ターンの おわりに MPが 1/20 回復する' },
  manaflow2: { id: 'manaflow2', name: '魔力の泉', desc: 'ターンの おわりに MPが 1/10 回復する' },
  counter: { id: 'counter', name: '反撃', desc: '打撃を うけると 3回に1回 やりかえす' },
  counter2: { id: 'counter2', name: '必殺反撃', desc: '打撃を うけると 6割で やりかえす' },
  critUp: { id: 'critUp', name: '会心の心得', desc: 'かいしんの いちげきが 出やすい（1/8）' },
  critUp2: { id: 'critUp2', name: '会心の極意', desc: 'かいしんの いちげきが とても 出やすい（1/4）' },
  quick: { id: 'quick', name: '先手', desc: '先に 動きやすい' },
  quick2: { id: 'quick2', name: '神速', desc: 'ほとんど いつも 先に 動ける' },
  double: { id: 'double', name: 'れんぞく行動', desc: '5回に1回 1ターンに 2回 動く' },
  double2: { id: 'double2', name: '二回行動', desc: '4割で 1ターンに 2回 動く' },
  powerUp: { id: 'powerUp', name: '怪力', desc: '打撃の ダメージが 2割 ふえる' },
  powerUp2: { id: 'powerUp2', name: '剛力', desc: '打撃の ダメージが 4割 ふえる' },
  magicUp: { id: 'magicUp', name: '魔力増幅', desc: '呪文の ダメージが 2割5分 ふえる' },
  magicUp2: { id: 'magicUp2', name: '大魔力', desc: '呪文の ダメージが 5割 ふえる' },
  evade: { id: 'evade', name: 'みかわし', desc: '打撃を よけやすい' },
  evade2: { id: 'evade2', name: '見切り', desc: '打撃を とても よけやすい' },
  tough: { id: 'tough', name: 'くいしばり', desc: 'たおれる ダメージを うけても 1度だけ HP1で ふみとどまる' },
  thorns: { id: 'thorns', name: 'とげの体', desc: '打撃してきた 相手に うけた ダメージの 1/5を かえす' },
  vampire: { id: 'vampire', name: '吸血', desc: '打撃で あたえた ダメージの 1/4 HPを すいとる' },
  healUp: { id: 'healUp', name: '癒し手', desc: '回復の 量が 3割 ふえる' },
  mpSave: { id: 'mpSave', name: '魔力節約', desc: 'とくぎの 消費MPが 半分になる' },
  adversity: { id: 'adversity', name: '逆境', desc: 'HPが 1/3 以下だと あたえる ダメージが 1.5倍' },
  poisonBody: { id: 'poisonBody', name: '毒の体', desc: '打撃してきた 相手を 3割で 毒にする' },
  tough2: { id: 'tough2', name: '不屈', desc: 'たおれる ダメージを うけても 2度まで HP1で ふみとどまる' },
  sturdy: { id: 'sturdy', name: '頑丈', desc: 'うける 打撃の ダメージが 15%へる' },
  sturdy2: { id: 'sturdy2', name: '金剛', desc: 'うける 打撃の ダメージが 30%へる' },
  mguard: { id: 'mguard', name: '魔法の守り', desc: 'うける 呪文の ダメージが 15%へる' },
  mguard2: { id: 'mguard2', name: '魔法の盾', desc: 'うける 呪文の ダメージが 30%へる' },
  statusUp: { id: 'statusUp', name: '状態異常の名手', desc: '眠り・毒・まひ・こんらん・ふうじが 1.5倍 きまりやすい' },
  armorBreak: { id: 'armorBreak', name: '鎧くだき', desc: '打撃が 相手の 守りを 半分 むしする' },
  fervor: { id: 'fervor', name: '闘志', desc: '戦いの はじめに 攻撃が あがっている' },
  bulwark: { id: 'bulwark', name: '守護の構え', desc: '戦いの はじめに 守りが あがっている' },
  cleanse: { id: 'cleanse', name: '自浄', desc: 'ターンの おわりに 3割で 状態異常が なおる' },
  venomFang: { id: 'venomFang', name: '毒の牙', desc: '打撃で 2割 相手を 毒にする', fang: { status: 'poison', chance: 0.2 } },
  paraFang: { id: 'paraFang', name: 'しびれの牙', desc: '打撃で 1割5分 相手を まひさせる', fang: { status: 'paralyze', chance: 0.15 } },
  sleepFang: { id: 'sleepFang', name: '眠りの爪', desc: '打撃で 1割5分 相手を 眠らせる', fang: { status: 'sleep', chance: 0.15 } },
  sealFang: { id: 'sealFang', name: '封じの爪', desc: '打撃で 1割5分 相手の とくぎを ふうじる', fang: { status: 'seal', chance: 0.15 } },
  paraBody: { id: 'paraBody', name: 'しびれの体', desc: '打撃してきた 相手を 2割で まひさせる', body: { status: 'paralyze', chance: 0.2 } },
  sleepBody: { id: 'sleepBody', name: '眠りの香り', desc: '打撃してきた 相手を 2割で 眠らせる', body: { status: 'sleep', chance: 0.2 } },
  confBody: { id: 'confBody', name: 'まどわしの体', desc: '打撃してきた 相手を 2割で こんらんさせる', body: { status: 'confuse', chance: 0.2 } },
  swift: { id: 'swift', name: '俊足', desc: '戦いの 中の 素早さが 2割 あがる' },
  swift2: { id: 'swift2', name: '疾風', desc: '戦いの 中の 素早さが 4割 あがる' },
  sage: { id: 'sage', name: '賢者の心得', desc: '戦いの 中の かしこさが 2割 あがる' },
  sage2: { id: 'sage2', name: '大賢者', desc: '戦いの 中の かしこさが 4割 あがる' },
  victory: { id: 'victory', name: '勝利の雄たけび', desc: '敵を たおすと HPが 1/4 回復する' },
  soulEater: { id: 'soulEater', name: '魂喰らい', desc: '敵を たおすと MPが 1/4 回復する' },
  lastWill: { id: 'lastWill', name: '道連れ', desc: 'たおされた とき たおした 相手に 最大HPの 1/3の ダメージ' },
  foresight: { id: 'foresight', name: '先読み', desc: '最初の ターンは うける ダメージが 半分' },
  mreturn: { id: 'mreturn', name: '魔法返し', desc: '呪文を うけると うけた ダメージの 1/4を かえす' },
  healAura: { id: 'healAura', name: 'いやしのオーラ', desc: 'ターンの おわりに 味方全員の HPが 1/32 回復する' },
  healAura2: { id: 'healAura2', name: '大いやしのオーラ', desc: 'ターンの おわりに 味方全員の HPが 1/16 回復する' },
  guardAura: { id: 'guardAura', name: '守りのオーラ', desc: '味方全員が うける ダメージが 1割 へる（重ならない）' },
  intimidate: { id: 'intimidate', name: '威圧', desc: '戦いの はじめに 敵全員の 攻撃を さげる' },
  charisma: { id: 'charisma', name: 'カリスマ', desc: 'スカウトが せいこうしやすい（仲間に いると 1.3倍）' },
  greed: { id: 'greed', name: 'がめつさ', desc: '勝ったとき もらえる ゴールドが 2割 ふえる' },
  critGuard: { id: 'critGuard', name: '急所はずし', desc: 'かいしんの いちげきを うけない' },
  berserk: { id: 'berserk', name: '狂戦士', desc: '打撃の ダメージが 3割 ふえるが うける 打撃も 2割 ふえる' },
  giantKiller: { id: 'giantKiller', name: '大物食い', desc: '自分より ★の 多い 相手への ダメージが ★1つにつき 15% ふえる' },
  allRes: { id: 'allRes', name: '鋼の心', desc: 'すべての 状態異常に かかりにくい（3/4）' },
  elemGuard: { id: 'elemGuard', name: '属性の守り', desc: '属性の ある 技の ダメージが 15% へる' },
  // デメリットも ある 体質
  overcast: { id: 'overcast', name: '魔力過剰', desc: '【代償】とくぎの 消費MPが 1.5倍 → とくぎの 威力（ダメージ・回復）が 1.35倍', cost: true },
  reckless: { id: 'reckless', name: '捨て身', desc: '【代償】うける ダメージが 1.35倍 → あたえる ダメージが 1.35倍', cost: true },
  rearguard: { id: 'rearguard', name: 'しんがり', desc: '【代償】素早さ 3割 ダウン → かならず 最後に 動き（同じ体質どうしは 素早さ順）、動く ときに ようすを 見て 行動を きめなおす', cost: true },
  chaos: { id: 'chaos', name: '混沌の力', desc: '【代償】すべての 属性に 弱くなる → 自分の 技は すべての 属性の 耐性を つらぬく', cost: true },
  saint: { id: 'saint', name: '慈悲の心', desc: '【代償】あたえる ダメージが 半分 → 回復の とくぎが 1.6倍', cost: true },
  heavy: { id: 'heavy', name: '重装甲', desc: '【代償】素早さ 3割 ダウン → 守りが 4割 アップ', cost: true },
  hasty: { id: 'hasty', name: '早業', desc: '【代償】守りが 1/4 ダウン → 素早さ 3.5割 アップ', cost: true },
  focus: { id: 'focus', name: '魔道一筋', desc: '【代償】攻撃が 3割 ダウン → かしこさが 3割 アップ', cost: true },
  brute: { id: 'brute', name: '力自慢', desc: '【代償】かしこさが 3割 ダウン → 攻撃が 3割 アップ', cost: true },
  lifeBurn: { id: 'lifeBurn', name: '命の炎', desc: '【代償】ターンの おわりに 最大HPの 1/16を うしなう → あたえる ダメージが 1.5倍', cost: true },
  coward: { id: 'coward', name: '臆病', desc: '【代償】あたえる ダメージが 2割 ダウン → 攻撃を 2割 よけやすくなる', cost: true },
  // 戦いの あとに 役立つ 体質（仲間の だれかが もっていれば 効く。重ならない）
  scholar: { id: 'scholar', name: '物覚え', desc: '勝ったとき もらえる 経験値が 2割 ふえる' },
  scholar2: { id: 'scholar2', name: '博識', desc: '勝ったとき もらえる 経験値が 5割 ふえる' },
  greed2: { id: 'greed2', name: '大がめつさ', desc: '勝ったとき もらえる ゴールドが 5割 ふえる' },
  treasure: { id: 'treasure', name: '宝さがし', desc: 'まものが アイテムを おとす 確率が 1.5倍' },
  treasure2: { id: 'treasure2', name: '宝の目', desc: 'まものが アイテムを おとす 確率が 2倍' },
  // 探索で 役立つ 体質（仲間の だれかが もっていれば 効く。同じものは 重ならない）
  noisy: { id: 'noisy', name: 'にぎやか', desc: '【探索】まものに 1.5倍 出会いやすくなる' },
  noisy2: { id: 'noisy2', name: '挑発の気配', desc: '【探索】まものに 2倍 出会いやすくなる' },
  stealth: { id: 'stealth', name: 'ひそやか', desc: '【探索】まものに 出会う 確率が 半分になる' },
  stealth2: { id: 'stealth2', name: '気配断ち', desc: '【探索】まものに 出会う 確率が 1/4になる' },
  strider: { id: 'strider', name: '健脚', desc: '【探索】歩く 速さが 1.25倍になる' },
  strider2: { id: 'strider2', name: '韋駄天', desc: '【探索】歩く 速さが 1.5倍になる' },
  sandkeep: { id: 'sandkeep', name: '砂時計の友', desc: '【探索】かぎの ダンジョンの 砂の へりが 2割 おそくなる' },
  // 秘伝の 体質（SECRETS）
  enpyou: { id: 'enpyou', name: '炎氷の加護', desc: '炎と 氷の 両方が 無効になる', secret: true, grants: ['null_fire', 'null_ice'] },
  fuurai: { id: 'fuurai', name: '風雷の加護', desc: '風と 雷の 両方が 無効になる', secret: true, grants: ['null_wind', 'null_bolt'] },
  kouan: { id: 'kouan', name: '光闇の加護', desc: '光と 闇の 両方が 無効になる', secret: true, grants: ['null_heal', 'null_dark'] },
  nanairo: { id: 'nanairo', name: '七色の衣', desc: '7つの 属性 すべての 耐性を もつ', secret: true, grants: ['res_fire', 'res_ice', 'res_bolt', 'res_wind', 'res_earth', 'res_dark', 'res_heal'] },
  tensai: { id: 'tensai', name: '天災を食む者', desc: '炎・氷・雷・風の 4つの 属性を 吸収する', secret: true, grants: ['absorb_fire', 'absorb_ice', 'absorb_bolt', 'absorb_wind'] },
  meikyou: { id: 'meikyou', name: '明鏡止水', desc: 'すべての 状態異常に かからない', secret: true, grants: ['null_poison', 'null_sleep', 'null_paralyze', 'null_confuse', 'null_seal'] },
  hasha: { id: 'hasha', name: '属性の覇者', desc: 'すべての 属性の 使い手になり 相手の 耐性も つらぬく', secret: true, grants: ['master_fire', 'master_ice', 'master_bolt', 'master_wind', 'master_earth', 'master_dark', 'master_heal', 'pierce_fire', 'pierce_ice', 'pierce_bolt', 'pierce_wind', 'pierce_earth', 'pierce_dark', 'pierce_heal'] },
  kanpa: { id: 'kanpa', name: '急所看破', desc: 'かいしんの いちげきが 2回に1回 出る', secret: true },
  bushin: { id: 'bushin', name: '武神', desc: '打撃の ダメージが 7割 ふえる', secret: true },
  madou: { id: 'madou', name: '大魔導', desc: '呪文の ダメージが 8割 ふえ とくぎの 消費MPが 半分になる', secret: true, grants: ['mpSave'] },
  gensou: { id: 'gensou', name: '幻影の歩み', desc: '攻撃を とても よけやすく（35%）ほとんど いつも 先に 動ける', secret: true, grants: ['quick2'] },
  kageboushi: { id: 'kageboushi', name: '分身', desc: '7割で 1ターンに 2回 動く', secret: true },
  fujimi: { id: 'fujimi', name: '不死身', desc: 'たおれる ダメージを うけても 3度まで ふみとどまり ターンの おわりに HPが 1/6 回復する', secret: true },
  ketsumei: { id: 'ketsumei', name: '血の盟約', desc: '打撃で あたえた ダメージの 半分 HPを すいとる', secret: true, grants: ['vampire'] },
  jousai: { id: 'jousai', name: '難攻不落', desc: 'うける 打撃と 呪文の ダメージが 4割 へる', secret: true },
  kagami: { id: 'kagami', name: '鏡の体', desc: '打撃を うけると 8割で やりかえし 呪文は うけた ダメージの 半分を かえす', secret: true, grants: ['mreturn'] },
  wazawai: { id: 'wazawai', name: '災いの爪', desc: '打撃で 相手を 毒・まひ・眠り・ふうじに（それぞれ 1/4）', secret: true, fangs: [{ status: 'poison', chance: 0.25 }, { status: 'paralyze', chance: 0.25 }, { status: 'sleep', chance: 0.25 }, { status: 'seal', chance: 0.25 }] },
  jibo: { id: 'jibo', name: '慈母の祈り', desc: '回復の 量が 8割 ふえ ターンの おわりに 味方全員の HPが 1/8 回復する', secret: true },
  ikou: { id: 'ikou', name: '王の威光', desc: '戦いの はじめに 敵全員の 攻撃と 守りを さげ 味方全員が うける ダメージが 1/4 へる', secret: true },
  houjou: { id: 'houjou', name: '豊穣の申し子', desc: '勝ったとき もらえる 経験値と ゴールドが 2倍 アイテムは 2.5倍 おちやすい', secret: true },
  // ★5だけが めざめる 秘伝の 体質
  ougon: { id: 'ougon', name: '黄金の体', desc: 'うける すべての ダメージが 半分になり 状態異常にも かからない', secret: true, grants: ['null_poison', 'null_sleep', 'null_paralyze', 'null_confuse', 'null_seal'] },
  raisoku: { id: 'raisoku', name: '雷速の翼', desc: '毎ターン かならず 2回 動く', secret: true },
  fushi: { id: 'fushi', name: '不死鳥の魂', desc: 'たおれる ダメージを うけても 2度まで 炎の中から HP半分で よみがえる', secret: true },
  kishin: { id: 'kishin', name: '機神の装甲', desc: '守りの 力の 1/3が 攻撃にも くわわり うける 打撃の ダメージが 30%へる', secret: true, grants: ['sturdy2'] },
  haou: { id: 'haou', name: '覇王の証', desc: 'あたえる すべての ダメージが 2倍になる', secret: true },
  ryuuouKago: { id: 'ryuuouKago', name: '竜王の加護', desc: '戦いの はじめに 味方全員の 守りと 素早さを 上げ ターンの おわりに 味方全員の HPが 1/32 回復する', secret: true, grants: ['healAura'] },
  houju: { id: 'houju', name: '天の宝玉', desc: 'ターンの おわりに 味方全員の MPが 1/10 回復し 味方全員が うける 呪文の ダメージが 3割 へる', secret: true },
  tsukinuinochi: { id: 'tsukinuinochi', name: '尽きぬ命', desc: 'とくぎで MPを 使わない。ターンの おわりに HPが 1/8 回復する', secret: true },
  ...elementTraits(),
};

// 耐性の体質 (an element or a status: 耐性 halves it, 無効 stops it) and 使い手 (an element's skills hit harder).
function elementTraits(): Record<string, Trait> {
  const out: Record<string, Trait> = {};
  for (const el of ['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'] as Element[]) {
    const n = ELEMENT_NAME[el];
    out[`res_${el}`] = { id: `res_${el}`, name: `${n}耐性`, desc: `${n}の ダメージを へらす`, res: { el, level: 'res' } };
    out[`null_${el}`] = { id: `null_${el}`, name: `${n}無効`, desc: `${n}の ダメージを うけない（${n}に 弱い 種族は 大きく へらす）`, res: { el, level: 'null' } };
    out[`master_${el}`] = { id: `master_${el}`, name: `${n}の使い手`, desc: `${n}の 技の ダメージが 3割 ふえる`, master: el };
    out[`absorb_${el}`] = { id: `absorb_${el}`, name: `${n}吸収`, desc: `${n}の ダメージを うけず HPが 回復する（${n}に 弱い 種族は 回復しない）`, absorb: el };
    out[`pierce_${el}`] = { id: `pierce_${el}`, name: `${n}貫通`, desc: `${n}の 技が 相手の 耐性を つらぬく。耐性が ない 相手には もっと きく`, pierce: { el, pct: 50 } };
    out[`pierce2_${el}`] = { id: `pierce2_${el}`, name: `${n}完全貫通`, desc: `${n}の 技が 相手の 無効も つらぬく。耐性が ない 相手には とても よく きく`, pierce: { el, pct: 100 } };
  }
  for (const st of ['poison', 'sleep', 'paralyze', 'confuse', 'seal'] as StatusId[]) {
    const n = STATUS_NAME[st];
    out[`res_${st}`] = { id: `res_${st}`, name: `${n}耐性`, desc: `${n}に かかりにくい（半分）`, res: { status: st, level: 'res' } };
    out[`null_${st}`] = { id: `null_${st}`, name: `${n}無効`, desc: `${n}に かからない`, res: { status: st, level: 'null' } };
  }
  return out;
}
export const TRAIT_EVOLVE: Record<string, [level: number, upper: string]> = {
  regen: [35, 'regen2'],
  manaflow: [32, 'manaflow2'],
  counter: [36, 'counter2'],
  critUp: [34, 'critUp2'],
  quick: [30, 'quick2'],
  double: [40, 'double2'],
  powerUp: [34, 'powerUp2'],
  magicUp: [34, 'magicUp2'],
  evade: [32, 'evade2'],
  tough: [38, 'tough2'],
  sturdy: [38, 'sturdy2'],
  mguard: [38, 'mguard2'],
  swift: [36, 'swift2'],
  sage: [36, 'sage2'],
  healAura: [40, 'healAura2'],
  ...Object.fromEntries(['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'].map((el) => [`res_${el}`, [42, `null_${el}`]])),
  ...Object.fromEntries(['poison', 'sleep', 'paralyze', 'confuse', 'seal'].map((st) => [`res_${st}`, [34, `null_${st}`]])),
  ...Object.fromEntries(['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'].map((el) => [`pierce_${el}`, [46, `pierce2_${el}`]])),
  scholar: [36, 'scholar2'],
  noisy: [30, 'noisy2'],
  stealth: [30, 'stealth2'],
  strider: [30, 'strider2'],
  greed: [36, 'greed2'],
  treasure: [36, 'treasure2'],
};
export const TRAIT_LOWER: Record<string, string> = Object.fromEntries(Object.entries(TRAIT_EVOLVE).map(([lo, [, up]]) => [up, lo]));
export function evolveTrait(id: string, level: number): string {
  let t = id;
  while (TRAIT_EVOLVE[t] && level >= TRAIT_EVOLVE[t][0]) t = TRAIT_EVOLVE[t][1];
  return t;
}
export function rootTrait(id: string): string {
  let t = id;
  while (TRAIT_LOWER[t]) t = TRAIT_LOWER[t];
  return t;
}

export interface Stats {
  hp: number;
  mp: number;
  atk: number;
  def: number;
  agi: number;
  wis: number;
}

export interface Species {
  id: string;
  name: string;
  family: Family;
  rank: number; // 1 (common) .. 5 (rare)
  model: string; // a key of Models.MODELS
  color: string; // the base color the model is painted in
  tints?: Record<string, string>; // other colors for some materials (`s` is skin: no monster has a human's)
  base: Stats; // at level 1
  skills: Array<[level: number, skill: string]>; // what it learns (the levels are not used: see LEARN)
  weak?: Element;
  resist?: Element;
  desc: string;
  stem?: string; // the short form of the name that variants are named from
  size?: number; // 1 ordinary (unless said), 2 大, 3 特大: how many of the party's three places it takes (sizeOf)
  parent?: string; // for a variant: the species it is a form of
  variant?: VariantId;
  // The rare ones: born only of the one recipe there is for them, never met, never the plain outcome of a breeding.
  rare?: 'pair' | 'double' | 'line';
  need?: number; // the +value a child must reach to be born as this (otherwise by rank: needOf)
  set?: string; // what it learns, given outright (otherwise dealt: dealSets)
}

const s = (hp: number, mp: number, atk: number, def: number, agi: number, wis: number): Stats => ({ hp, mp, atk, def, agi, wis });

const BASE_SPECIES: Species[] = [
  // --- 粘体系 ---
  { id: 'purun', name: 'プルン', family: 'slime', rank: 1, model: 'blob', color: '#4f9be8', base: s(16, 4, 9, 8, 10, 8), skills: [[1, 'bite'], [6, 'mend'], [14, 'icicle']], desc: 'ぷるぷるした小さな粘体。人なつこい。' },
  { id: 'futago', name: 'フタゴゼリー', stem: 'フタゴ', family: 'slime', rank: 2, model: 'splitter', color: '#9a6ad8', base: s(20, 6, 10, 10, 9, 10), skills: [[1, 'bite'], [8, 'venom'], [16, 'sweep']], desc: 'ふたつの体がくっついた粘体。' },
  { id: 'iyashizuku', name: 'イヤシズク', family: 'slime', rank: 3, model: 'droplet', color: '#56c98a', tints: { q: '#f0a0b0' }, base: s(22, 12, 8, 11, 10, 15), skills: [[1, 'mend'], [10, 'guard'], [18, 'mendall']], desc: '体の中に癒しのしずくを宿す。' },
  { id: 'kinpurun', name: 'キンプルン', family: 'slime', rank: 5, model: 'goldorb', color: '#e8c040', base: s(30, 14, 16, 22, 18, 16), skills: [[1, 'bite'], [5, 'guard'], [15, 'thunder']], resist: 'bolt', desc: '黄金に輝く伝説の粘体。' },
  // --- 獣系 ---
  { id: 'chutaro', name: 'チュータロ', family: 'beast', rank: 1, model: 'thief', color: '#a8865a', tints: { p: '#e8a0b0' }, base: s(15, 2, 11, 7, 14, 6), skills: [[1, 'bite'], [7, 'venom'], [15, 'rush']], desc: 'すばしこいネズミ。光るものが好き。' },
  { id: 'hanetobi', name: 'ハネトビ', family: 'beast', rank: 2, model: 'leaper', color: '#c27a4a', base: s(18, 3, 13, 8, 16, 6), skills: [[1, 'bite'], [9, 'rouse'], [17, 'rush']], desc: '大きく跳ねて飛びかかる獣。' },
  { id: 'gamaguchi', name: 'ガマグチ', family: 'beast', rank: 2, model: 'toad', color: '#6a9a4a', base: s(24, 4, 12, 12, 7, 7), skills: [[1, 'bite'], [8, 'venom'], [16, 'sweep']], weak: 'ice', desc: '大口のカエル。なんでも飲みこむ。' },
  { id: 'bakudan', name: 'バクネズミ', family: 'beast', rank: 3, model: 'bombrat', color: '#d0563c', tints: { p: '#f0a890' }, base: s(20, 6, 16, 9, 15, 9), skills: [[1, 'ember'], [10, 'rush'], [18, 'blaze']], weak: 'ice', resist: 'fire', desc: '背中に火薬を背負った危ないネズミ。' },
  // --- 飛翔系 ---
  { id: 'kobatto', name: 'コバット', family: 'flyer', rank: 1, model: 'bat', color: '#6e5a9a', tints: { p: '#e08aa0' }, base: s(14, 4, 10, 6, 17, 8), skills: [[1, 'bite'], [6, 'venom'], [14, 'spark']], weak: 'bolt', desc: '夜の空を舞う小さなこうもり。' },
  { id: 'yoruga', name: 'ヨルガ', family: 'flyer', rank: 2, model: 'moth', color: '#b8a070', base: s(16, 8, 8, 7, 15, 13), skills: [[1, 'spores'], [9, 'spark'], [17, 'thunder']], weak: 'fire', desc: '鱗粉で眠りをさそう夜の蛾。' },
  { id: 'raichou', name: 'イカヅチドリ', stem: 'イカヅチ', family: 'flyer', rank: 4, model: 'thunderroc', color: '#e0d040', base: s(30, 14, 18, 13, 22, 16), skills: [[1, 'spark'], [8, 'sweep'], [16, 'thunder']], resist: 'bolt', desc: '雷雲とともに現れる巨鳥。' },
  // --- 植物系 ---
  { id: 'kinokko', name: 'キノッコ', family: 'plant', rank: 1, model: 'mushroom', color: '#d06048', base: s(17, 5, 9, 9, 8, 10), skills: [[1, 'spores'], [7, 'mend'], [15, 'venom']], weak: 'fire', desc: 'かさの大きなキノコの子。' },
  { id: 'shimotake', name: 'シモタケ', family: 'plant', rank: 2, model: 'frostcap', color: '#70b8e0', base: s(19, 8, 9, 10, 9, 13), skills: [[1, 'icicle'], [10, 'spores'], [18, 'blizzard']], weak: 'fire', resist: 'ice', desc: '霜をまとった冷たいキノコ。' },
  { id: 'tsutanomi', name: 'ツタノミ', family: 'plant', rank: 2, model: 'plant', color: '#5aa040', base: s(22, 6, 12, 10, 6, 11), skills: [[1, 'bite'], [8, 'mend'], [16, 'sweep']], weak: 'fire', desc: 'ツタを伸ばして獲物をとらえる草。' },
  { id: 'madoidake', name: 'マドイダケ', family: 'plant', rank: 3, model: 'mushcluster', color: '#c070c8', tints: { p: '#f0e060' }, base: s(21, 12, 10, 11, 11, 16), skills: [[1, 'spores'], [9, 'venom'], [17, 'mendall']], weak: 'fire', desc: '見る者をまどわす妖しいキノコ。' },
  // --- 虫系 ---
  { id: 'kaburi', name: 'カブリムシ', family: 'bug', rank: 1, model: 'bug', color: '#5a7a3a', base: s(15, 2, 12, 11, 9, 5), skills: [[1, 'bite'], [8, 'rouse'], [16, 'rush']], weak: 'fire', desc: '固い殻にこもる甲虫。' },
  // --- 霊系 ---
  { id: 'yurari', name: 'ユラリ', family: 'spirit', rank: 1, model: 'ghost', color: '#c8d0e8', base: s(14, 8, 8, 7, 12, 13), skills: [[1, 'icicle'], [7, 'spores'], [15, 'blizzard']], weak: 'heal', desc: 'ゆらゆら漂う気弱な霊。' },
  { id: 'kagebo', name: 'カゲボウ', family: 'spirit', rank: 2, model: 'shadowpool', color: '#4a4a68', base: s(17, 10, 11, 8, 14, 14), skills: [[1, 'venom'], [9, 'spark'], [17, 'thunder']], weak: 'heal', desc: '影に潜むいたずらな霊。' },
  { id: 'kagami', name: 'ウツシミ', family: 'spirit', rank: 3, model: 'mirrorspirit', color: '#a0d8e8', base: s(20, 14, 10, 10, 14, 18), skills: [[1, 'icicle'], [10, 'guard'], [18, 'blizzard']], weak: 'heal', desc: '鏡の中から現れる霊。' },
  // --- 物質系 ---
  { id: 'iwao', name: 'イワオ', family: 'material', rank: 2, model: 'golem', color: '#8a8070', base: s(28, 0, 14, 18, 4, 4), skills: [[1, 'bite'], [10, 'rouse'], [18, 'sweep']], resist: 'bolt', desc: '岩でできた力持ち。動きはおそい。' },
  { id: 'takarabako', name: 'ハコマネ', family: 'material', rank: 3, model: 'mimic', color: '#a0662e', base: s(24, 6, 17, 14, 10, 8), skills: [[1, 'bite'], [8, 'venom'], [16, 'rush']], desc: '宝箱のふりをして待ちかまえる。' },
  { id: 'youganjin', name: 'ヨウガンジン', stem: 'ヨウガン', family: 'material', rank: 4, model: 'lavagolem', color: '#c84a20', base: s(36, 8, 20, 20, 6, 10), skills: [[1, 'ember'], [8, 'sweep'], [16, 'blaze']], weak: 'ice', resist: 'fire', desc: '溶岩の体を持つ巨人。' },
  { id: 'karakuri', name: 'カラクリヘイ', stem: 'カラクリ', family: 'material', rank: 4, model: 'machina', color: '#7a8aa0', base: s(30, 10, 19, 21, 12, 12), skills: [[1, 'spark'], [9, 'guard'], [17, 'thunder']], resist: 'ice', desc: 'いにしえの機械兵。' },
  // --- 魔人系 ---
  { id: 'gobuta', name: 'ゴブタ', family: 'fiend', rank: 1, model: 'goblin', color: '#6aa050', base: s(16, 3, 12, 8, 11, 7), skills: [[1, 'bite'], [7, 'rouse'], [15, 'sweep']], desc: 'いたずら好きの小鬼。' },
  { id: 'onigumo', name: 'オニボス', family: 'fiend', rank: 2, model: 'brute', color: '#8a5a8a', base: s(26, 2, 16, 11, 7, 5), skills: [[1, 'bite'], [10, 'rush'], [18, 'sweep']], desc: '大きな体のあばれ者。' },
  { id: 'majutsushi', name: 'マジュツシ', family: 'fiend', rank: 3, model: 'beamer', color: '#4a5ab0', tints: { s: '#b088d8' }, base: s(18, 16, 8, 9, 12, 19), skills: [[1, 'ember'], [8, 'icicle'], [12, 'spark'], [20, 'blaze']], desc: '怪しい術を使う魔人。' },
  // --- 竜系 ---
  { id: 'umihebi', name: 'ウミオロチ', family: 'dragon', rank: 4, model: 'greatserpent', color: '#3a8aa0', tints: { l: '#d8e8d0', p: '#2f6ab8', q: '#58c8c0' }, base: s(34, 12, 19, 16, 13, 14), skills: [[1, 'icicle'], [8, 'bite'], [16, 'blizzard']], resist: 'ice', weak: 'bolt', desc: '深い海に棲む大蛇。' },
  { id: 'kodairyu', name: 'コダイリュウ', family: 'dragon', rank: 5, model: 'elderdragon', color: '#b04030', tints: { l: '#ecca92', p: '#7a2424' }, base: s(40, 16, 24, 20, 14, 16), skills: [[1, 'ember'], [6, 'bite'], [12, 'blaze'], [20, 'sweep']], resist: 'fire', weak: 'ice', desc: '古の時代から生きる竜。' },
  // --- 追加: 粘体系 ---
  { id: 'honoojelly', name: 'ホノオゼリー', stem: 'ゼリー', family: 'slime', rank: 3, model: 'flamejelly', color: '#e8602c', base: s(22, 10, 13, 11, 12, 13), skills: [[1, 'ember'], [9, 'harden'], [17, 'blaze']], weak: 'ice', resist: 'fire', desc: '体の中で 小さな炎が ゆれている粘体。' },
  { id: 'dokunuma', name: 'ドクヌマ', family: 'slime', rank: 2, model: 'swamp', color: '#6f8a3a', base: s(21, 6, 11, 10, 9, 11), skills: [[1, 'venom'], [8, 'bite'], [15, 'lullaby']], desc: '沼の毒を 吸って育った ふたご粘体。' },
  // --- 追加: 獣系 ---
  { id: 'yaminezumi', name: 'ヤミネズミ', stem: 'ネズミ', family: 'beast', rank: 2, model: 'nightrat', color: '#4c4c60', tints: { p: '#e8a0a8' }, base: s(17, 4, 13, 8, 18, 7), skills: [[1, 'venom'], [8, 'drain'], [16, 'rush']], desc: '夜の闇にまぎれて 獲物を ねらう。' },
  { id: 'gamaou', name: 'ガマオウ', family: 'beast', rank: 4, model: 'sumotoad', color: '#c8a838', base: s(36, 10, 18, 17, 9, 12), skills: [[1, 'bite'], [8, 'tide'], [16, 'warcry']], weak: 'bolt', desc: '沼の王を名乗る 黄金のカエル。' },
  // --- 追加: 飛翔系 ---
  { id: 'chikomori', name: 'チスイコウモリ', stem: 'チスイ', family: 'flyer', rank: 3, model: 'vampbat', color: '#a83040', base: s(20, 8, 14, 9, 19, 11), skills: [[1, 'drain'], [9, 'lullaby'], [17, 'sweep']], weak: 'heal', desc: '血を吸って 力をたくわえる こうもり。' },
  { id: 'dokuga', name: 'ドクガ', family: 'flyer', rank: 2, model: 'butterfly', color: '#86b040', tints: { p: '#e04060' }, base: s(17, 8, 9, 8, 16, 12), skills: [[1, 'venom'], [8, 'spores'], [16, 'lullaby']], weak: 'fire', desc: '毒の鱗粉を まきちらす蛾。' },
  // --- 追加: 植物系 ---
  { id: 'kemuridake', name: 'ケムリダケ', family: 'plant', rank: 3, model: 'miasma', color: '#8a6aa0', base: s(23, 12, 11, 12, 9, 15), skills: [[1, 'venom'], [9, 'lullaby'], [17, 'mendall']], weak: 'fire', desc: 'もうもうと 毒の煙を はくキノコ。' },
  { id: 'ibaratsuta', name: 'イバラヅタ', family: 'plant', rank: 4, model: 'thornknot', color: '#a84068', tints: { p: '#e04060' }, base: s(32, 12, 18, 15, 10, 15), skills: [[1, 'drain'], [8, 'quake'], [16, 'mendall']], weak: 'fire', desc: 'トゲだらけの ツタで 獲物を しめあげる。' },
  // --- 追加: 虫系 ---
  { id: 'yoroimushi', name: 'ヨロイムシ', family: 'bug', rank: 2, model: 'pillbug', color: '#3f62a8', base: s(19, 3, 13, 16, 8, 6), skills: [[1, 'harden'], [8, 'bite'], [16, 'quake']], weak: 'bolt', desc: '青い よろいのような 殻を持つ甲虫。' },
  { id: 'kaenmushi', name: 'カエンムシ', family: 'bug', rank: 3, model: 'firefly', color: '#d05a1c', tints: { p: '#f0c030' }, base: s(21, 8, 15, 14, 11, 10), skills: [[1, 'ember'], [9, 'rush'], [17, 'blaze']], weak: 'ice', resist: 'fire', desc: '背中から 炎を ふきだす甲虫。' },
  // --- 水棲系 ---
  { id: 'hagamiuo', name: 'ハガミウオ', family: 'water', rank: 1, model: 'piranha', color: '#d06050', base: s(15, 3, 13, 7, 15, 6), skills: [[1, 'bite'], [7, 'drain'], [15, 'rush']], weak: 'bolt', desc: 'するどい歯で なんでも かじる魚。' },
  { id: 'shibireunagi', name: 'シビレウナギ', stem: 'シビレ', family: 'water', rank: 2, model: 'eel', color: '#4a8a9a', base: s(20, 9, 11, 10, 13, 13), skills: [[1, 'spark'], [9, 'tide'], [17, 'thunder']], resist: 'bolt', desc: '体から 電気を はなつ ウナギ。' },
  { id: 'kinuo', name: 'キンギョオウ', stem: 'キンギョ', family: 'water', rank: 4, model: 'goldfish', color: '#f0a830', tints: { p: '#e04030' }, base: s(30, 14, 17, 15, 18, 16), skills: [[1, 'tide'], [8, 'mend'], [16, 'blizzard']], weak: 'bolt', desc: '水の都を おさめていた 黄金の魚。' },
  // --- 追加: 霊系 ---
  { id: 'bourei', name: 'ボウレイキシ', stem: 'ボウレイ', family: 'spirit', rank: 3, model: 'wraith', color: '#7a80a0', base: s(24, 10, 16, 13, 12, 14), skills: [[1, 'drain'], [9, 'sweep'], [17, 'blizzard']], weak: 'heal', desc: '主を うしなった 騎士の亡霊。' },
  { id: 'yaminokage', name: 'ヤミノカゲ', family: 'spirit', rank: 5, model: 'voidshade', color: '#3a2a58', base: s(34, 20, 20, 16, 20, 24), skills: [[1, 'drain'], [6, 'lullaby'], [12, 'thunder'], [20, 'inferno']], weak: 'heal', desc: '虚無から 生まれた 影の王。' },
  // --- 追加: 物質系 ---
  { id: 'kokeiwao', name: 'コケイワオ', family: 'material', rank: 3, model: 'boulder', color: '#6a9060', tints: { p: '#f070a0' }, base: s(32, 6, 16, 20, 5, 8), skills: [[1, 'harden'], [9, 'mend'], [17, 'quake']], resist: 'bolt', desc: 'コケに おおわれた 古い岩の巨人。' },
  { id: 'sunadokei', name: 'スナドケイ', family: 'material', rank: 4, model: 'hourglass', color: '#c0a060', base: s(28, 18, 14, 18, 16, 20), skills: [[1, 'lullaby'], [8, 'guard'], [16, 'thunder']], desc: '時をあやつる ふしぎな砂時計。' },
  // --- 追加: 魔人系 ---
  { id: 'yumigobu', name: 'ユミゴブ', family: 'fiend', rank: 2, model: 'archer', color: '#5a8a48', base: s(17, 4, 14, 8, 14, 8), skills: [[1, 'bite'], [8, 'sweep'], [16, 'rouse']], desc: '弓の名手を 自称する 小鬼。' },
  { id: 'yobigobu', name: 'ヨビゴブ', family: 'fiend', rank: 3, model: 'summoner', color: '#7a5aa0', base: s(19, 14, 10, 9, 12, 17), skills: [[1, 'ember'], [9, 'warcry'], [17, 'mendall']], desc: 'なかまを 呼び集める 小鬼のまじない師。' },
  { id: 'midareoni', name: 'ミダレオニ', family: 'fiend', rank: 3, model: 'berserker', color: '#b04838', base: s(28, 2, 20, 9, 11, 4), skills: [[1, 'rush'], [9, 'warcry'], [17, 'sweep']], desc: '怒りに まかせて あばれる鬼。' },
  { id: 'yoroioni', name: 'ヨロイオニ', family: 'fiend', rank: 4, model: 'sunderer', color: '#6a6a80', base: s(34, 4, 21, 19, 9, 6), skills: [[1, 'harden'], [8, 'rush'], [16, 'quake']], desc: '重いよろいを まとった 鬼の戦士。' },
  { id: 'yamihaku', name: 'ヤミハクシャク', stem: 'ハクシャク', family: 'fiend', rank: 4, model: 'vampire', color: '#702848', tints: { s: '#a8b0e0' }, base: s(30, 16, 17, 14, 17, 18), skills: [[1, 'drain'], [8, 'lullaby'], [16, 'blizzard']], weak: 'heal', desc: '夜の館に住む 闇の貴族。' },
  { id: 'maboroshi', name: 'マボロシシ', family: 'fiend', rank: 3, model: 'illusionist', color: '#4a8ab0', tints: { s: '#e890c8' }, base: s(20, 16, 9, 10, 15, 19), skills: [[1, 'spores'], [9, 'icicle'], [17, 'lullaby']], desc: 'まぼろしで 敵を まどわす術者。' },
  { id: 'daichi', name: 'ダイチノジュツシ', stem: 'ダイチ', family: 'fiend', rank: 4, model: 'earthshaper', color: '#8a6a40', base: s(28, 18, 14, 16, 10, 20), skills: [[1, 'quake'], [8, 'guard'], [16, 'mendall']], desc: '大地の力を あやつる 術者。' },
  { id: 'kurokishi', name: 'クロキシ', family: 'fiend', rank: 5, model: 'blackknight', color: '#30303c', base: s(40, 10, 26, 24, 14, 10), skills: [[1, 'sweep'], [6, 'harden'], [12, 'quake'], [20, 'warcry']], desc: '首なき 黒鎧の騎士。' },
  { id: 'maou', name: 'マオウ', family: 'fiend', rank: 5, model: 'dungeonlord', color: '#5a2070', base: s(44, 24, 24, 20, 16, 24), skills: [[1, 'blaze'], [6, 'drain'], [12, 'thunder'], [20, 'inferno']], desc: '配合の果てに 生まれるという 魔の王。' },
  // --- 追加: 竜系 ---
  { id: 'hyouryu', name: 'ヒョウリュウ', stem: 'ヒョウリュウ', family: 'dragon', rank: 4, model: 'icedragon', color: '#5a90d0', tints: { l: '#dceefa', p: '#40e0ff', q: '#bfe9fb' }, base: s(36, 14, 20, 18, 14, 16), skills: [[1, 'icicle'], [8, 'bite'], [16, 'blizzard']], resist: 'ice', weak: 'fire', desc: '氷河に ねむる 青き竜。' },
  { id: 'ouryu', name: 'オウリュウ', family: 'dragon', rank: 5, model: 'kingdragon', color: '#e0b030', tints: { l: '#fff0c0', p: '#c03020' }, base: s(46, 20, 26, 22, 18, 20), skills: [[1, 'thunder'], [6, 'warcry'], [12, 'inferno'], [20, 'mendall']], resist: 'bolt', desc: '黄金に かがやく 竜の王。' },
  // --- 第三弾: 新しい原種 ---
  { id: 'mizukurage', name: 'ミズクラゲ', family: 'water', rank: 1, model: 'jellyfish', color: '#a0d8f0', base: s(14, 6, 8, 7, 11, 11), skills: [[1, 'icicle'], [6, 'spores'], [14, 'mend']], weak: 'bolt', desc: 'すきとおった 体の クラゲ。' },
  { id: 'yadorigi', name: 'ヤドリギ', family: 'plant', rank: 1, model: 'sapling', color: '#7ab040', base: s(16, 5, 9, 9, 7, 10), skills: [[1, 'drain'], [7, 'spores'], [15, 'mend']], weak: 'fire', desc: 'ほかの いきものに からみつく 小さな草。' },
  { id: 'watabou', name: 'ワタボウシ', family: 'flyer', rank: 1, model: 'puffball', color: '#f2f0e6', tints: { p: '#f4a0b0' }, base: s(13, 6, 8, 6, 15, 11), skills: [[1, 'spores'], [6, 'mend'], [14, 'guard']], weak: 'fire', desc: 'わたげのように ふわふわ 飛ぶ虫。' },
  { id: 'hikarigoke', name: 'ヒカリゴケ', family: 'plant', rank: 2, model: 'mossrock', color: '#80e070', base: s(18, 10, 8, 10, 9, 14), skills: [[1, 'mend'], [8, 'spores'], [16, 'holy']], weak: 'fire', desc: '暗がりで ぼんやり 光る コケ。' },
  { id: 'mayoibito', name: 'マヨイビト', family: 'spirit', rank: 2, model: 'lostone', color: '#8aa0b8', tints: { s: '#88cc98' }, base: s(19, 8, 12, 10, 11, 11), skills: [[1, 'bite'], [8, 'icicle'], [16, 'sweep']], weak: 'heal', desc: '森で 道に まよった 旅人の まぼろし。' },
  { id: 'ueoni', name: 'ウエオニ', family: 'spirit', rank: 2, model: 'famished', color: '#9a7a4a', base: s(22, 4, 13, 8, 10, 7), skills: [[1, 'drain'], [8, 'bite'], [16, 'rush']], weak: 'heal', desc: 'いつも 腹を すかせている 小鬼の霊。' },
  { id: 'zenibako', name: 'ゼニバコ', family: 'material', rank: 2, model: 'piggybank', color: '#c09a30', tints: { q: '#f08090' }, base: s(22, 4, 13, 15, 8, 8), skills: [[1, 'bite'], [8, 'harden'], [16, 'rush']], desc: 'お金を ためこむ くいしんぼうの箱。' },
  { id: 'shinobi', name: 'シノビカゲ', family: 'fiend', rank: 2, model: 'stalker', color: '#505868', tints: { s: '#a880d0' }, base: s(17, 6, 13, 8, 19, 9), skills: [[1, 'bite'], [8, 'venom'], [16, 'sweep']], desc: '音もなく 忍びよる 影の者。' },
  { id: 'ryuunoko', name: 'リュウノコ', family: 'dragon', rank: 2, model: 'wyrmling', color: '#6aa050', tints: { l: '#f0e0a0', p: '#e08a50' }, base: s(22, 6, 13, 12, 10, 9), skills: [[1, 'bite'], [8, 'ember'], [16, 'rush']], weak: 'ice', desc: 'まだ 小さな 竜の子ども。' },
  { id: 'tsuchinoko', name: 'ツチノコ', family: 'beast', rank: 3, model: 'snake', color: '#8a6a40', base: s(24, 6, 15, 12, 13, 9), skills: [[1, 'bite'], [9, 'venom'], [17, 'rush']], desc: 'めったに 見られない まぼろしの蛇。' },
  { id: 'mizuchi', name: 'ミズチ', family: 'dragon', rank: 3, model: 'seaserpent', color: '#40a8a0', tints: { l: '#e0f0d8', p: '#7ae0e8' }, base: s(26, 10, 15, 13, 13, 13), skills: [[1, 'icicle'], [9, 'bite'], [17, 'tide']], resist: 'ice', weak: 'bolt', desc: '川に すむ 竜の なかま。' },
  { id: 'hitorikabuto', name: 'ヒトリカブト', stem: 'カブト', family: 'spirit', rank: 3, model: 'knighthead', color: '#5a6070', base: s(22, 10, 15, 17, 11, 12), skills: [[1, 'bite'], [9, 'harden'], [17, 'blizzard']], weak: 'heal', desc: '主を さがして さまよう 兜の霊。' },
  { id: 'hibashira', name: 'ヒバシラ', family: 'material', rank: 3, model: 'throneward', color: '#8a8a90', base: s(30, 12, 10, 20, 5, 15), skills: [[1, 'ember'], [9, 'guard'], [17, 'blaze']], resist: 'fire', desc: '冷たい炎を やどす 石の柱。' },
  { id: 'kagefutaba', name: 'カゲフタバ', family: 'fiend', rank: 3, model: 'shadowblade', color: '#3a3a5a', tints: { s: '#68b8a8' }, base: s(21, 6, 16, 10, 18, 9), skills: [[1, 'venom'], [9, 'sweep'], [17, 'drain']], desc: '二本の短剣を あやつる 影の剣士。' },
  { id: 'hatenoou', name: 'ハテノオウ', family: 'fiend', rank: 5, model: 'endking', color: '#2a2a34', base: s(48, 22, 28, 24, 16, 22), skills: [[1, 'sweep'], [6, 'warcry'], [12, 'inferno'], [20, 'quake']], desc: '世界の はてに 君臨する 黒き王。' },
  // --- 新しい原種 ---
  { id: 'mochimochi', name: 'モチモチ', family: 'slime', rank: 1, model: 'mochi', color: '#f4eee6', tints: { p: '#f08c30', q: '#f4a0b0' }, base: s(17, 4, 8, 10, 8, 8), skills: [[1, 'tackle'], [7, 'guard'], [15, 'harden']], desc: 'おもちのように よくのびる 粘体。' },
  { id: 'fuwakumo', name: 'フワクモ', family: 'slime', rank: 2, model: 'cloud', color: '#eef2fa', tints: { p: '#68b0f0', q: '#f4a0b0' }, base: s(18, 10, 8, 9, 12, 13), skills: [[1, 'icicle'], [8, 'spores'], [16, 'tide']], resist: 'ice', desc: '空から おりてきた 雨雲の子。' },
  { id: 'mofuusa', name: 'モフウサ', family: 'beast', rank: 1, model: 'rabbit', color: '#f2e6dc', tints: { p: '#f4a0b0' }, base: s(14, 4, 9, 6, 14, 7), skills: [[1, 'tackle'], [6, 'bite'], [14, 'sweep']], desc: 'ふかふかの毛の うさぎ。とても すばしこい。' },
  { id: 'tsunoinoshi', name: 'ツノイノシ', family: 'beast', rank: 2, model: 'boar', color: '#7a5a3a', tints: { p: '#4a3630' }, base: s(22, 2, 14, 10, 10, 5), skills: [[1, 'tackle'], [8, 'rush'], [16, 'quake']], desc: 'まっすぐにしか 走れない 猪。' },
  { id: 'yoroiarma', name: 'ヨロイアルマ', stem: 'アルマ', family: 'beast', rank: 3, model: 'armadillo', color: '#a8906e', tints: { p: '#d88a98' }, base: s(24, 4, 13, 20, 8, 6), skills: [[1, 'tackle'], [9, 'harden'], [17, 'rush']], weak: 'bolt', desc: '丸まって 転がり 体当たりする。' },
  { id: 'kokonobi', name: 'ココノビ', family: 'beast', rank: 4, model: 'fox', color: '#e8a040', tints: { p: '#6ac8ff' }, base: s(28, 16, 17, 13, 19, 18), skills: [[1, 'ember'], [8, 'spores'], [16, 'blaze'], [22, 'kamaitachi']], resist: 'fire', desc: '九本の尾に 狐火を ともす 妖狐。' },
  { id: 'piyoko', name: 'ピヨコ', family: 'flyer', rank: 1, model: 'chick', color: '#ffe060', tints: { p: '#f08c30' }, base: s(13, 4, 8, 6, 12, 6), skills: [[1, 'tackle'], [6, 'bite'], [14, 'guard']], desc: 'からを かぶったままの ひよこ。' },
  { id: 'hoohoo', name: 'ホウホウ', family: 'flyer', rank: 2, model: 'owl', color: '#8a6a4a', base: s(18, 10, 10, 9, 11, 14), skills: [[1, 'bite'], [8, 'lullaby'], [16, 'holy']], desc: '夜の森を 見守る ものしりの ふくろう。' },
  { id: 'kazakiri', name: 'カザキリ', family: 'flyer', rank: 3, model: 'hawk', color: '#6a7a9a', base: s(20, 6, 15, 9, 20, 8), skills: [[1, 'bite'], [9, 'kamaitachi'], [17, 'sweep']], desc: '風を 切りさいて とぶ 鷹。' },
  { id: 'fushichou', name: 'フシチョウ', family: 'flyer', rank: 5, model: 'phoenix', color: '#ff6a30', base: s(40, 22, 22, 18, 22, 22), skills: [[1, 'ember'], [6, 'mendall'], [12, 'inferno'], [20, 'blaze']], resist: 'fire', weak: 'ice', desc: '炎の中から なんども よみがえる 伝説の鳥。' },
  { id: 'sabote', name: 'サボテ', family: 'plant', rank: 2, model: 'cactus', color: '#50a050', tints: { p: '#f070a0' }, base: s(22, 4, 12, 14, 6, 8), skills: [[1, 'bite'], [8, 'harden'], [16, 'sweep']], weak: 'ice', desc: 'とげだらけ。だきつくのが すき。' },
  { id: 'pakurisou', name: 'パクリソウ', family: 'plant', rank: 3, model: 'flytrap', color: '#5aa040', tints: { p: '#d03040' }, base: s(24, 6, 16, 11, 9, 9), skills: [[1, 'bite'], [9, 'drain'], [17, 'rush']], weak: 'fire', desc: 'なんでも パクリと 食べてしまう 草。' },
  { id: 'morinonushi', name: 'モリノヌシ', family: 'plant', rank: 4, model: 'treant', color: '#4a8a30', base: s(36, 12, 18, 18, 7, 14), skills: [[1, 'sweep'], [8, 'mend'], [16, 'quake'], [22, 'mendall']], weak: 'fire', desc: '千年 生きて 歩きだした 大樹。' },
  { id: 'mozomozo', name: 'モゾモゾ', family: 'bug', rank: 1, model: 'caterpillar', color: '#90c040', base: s(14, 4, 7, 8, 6, 6), skills: [[1, 'tackle'], [6, 'spores'], [14, 'venom']], weak: 'fire', desc: 'いつか 空を とぶのを ゆめみる いもむし。' },
  { id: 'haribachi', name: 'ハリバチ', family: 'bug', rank: 2, model: 'bee', color: '#f0c030', base: s(15, 4, 12, 7, 16, 6), skills: [[1, 'venom'], [8, 'bite'], [16, 'kamaitachi']], weak: 'fire', desc: 'おしりの 針で ひと刺し。' },
  { id: 'kamakirio', name: 'カマキリオ', family: 'bug', rank: 3, model: 'mantis', color: '#70b050', base: s(20, 4, 17, 9, 16, 7), skills: [[1, 'bite'], [9, 'kamaitachi'], [17, 'rouse']], desc: '二本の かまを かまえる 草むらの 剣士。' },
  { id: 'hasamisasori', name: 'ハサミサソリ', stem: 'サソリ', family: 'bug', rank: 3, model: 'scorpion', color: '#a04a30', base: s(22, 4, 15, 15, 10, 6), skills: [[1, 'venom'], [9, 'bite'], [17, 'rush']], resist: 'fire', desc: '砂の中に ひそむ 毒の尾の 虫。' },
  { id: 'takosumi', name: 'タコスミ', family: 'water', rank: 2, model: 'octopus', color: '#d05070', base: s(20, 8, 11, 9, 10, 11), skills: [[1, 'bite'], [8, 'lullaby'], [16, 'tide']], weak: 'bolt', desc: '八本の 足で なんでも つかむ。' },
  { id: 'yoroigani', name: 'ヨロイガニ', family: 'water', rank: 2, model: 'crab', color: '#d04a30', base: s(20, 2, 13, 16, 6, 5), skills: [[1, 'bite'], [8, 'harden'], [16, 'rush']], weak: 'bolt', desc: 'かたい こうらと 大きな はさみ。' },
  { id: 'kouragame', name: 'コウラガメ', family: 'water', rank: 3, model: 'turtle', color: '#5a8a50', base: s(28, 8, 11, 22, 4, 10), skills: [[1, 'tackle'], [9, 'guard'], [17, 'tide']], resist: 'ice', weak: 'bolt', desc: '百年かけて こうらを 育てた 亀。' },
  { id: 'ookujira', name: 'オオクジラ', family: 'water', rank: 4, model: 'whale', color: '#3a5a90', tints: { p: '#c8ecff' }, base: s(42, 14, 17, 15, 7, 14), skills: [[1, 'tackle'], [8, 'tide'], [16, 'mendall'], [22, 'rush']], resist: 'ice', weak: 'bolt', desc: '海を ゆったり わたる 大きな くじら。' },
  { id: 'onibi', name: 'オニビ', family: 'spirit', rank: 1, model: 'wisp', color: '#70c8ff', base: s(12, 8, 7, 5, 12, 11), skills: [[1, 'ember'], [7, 'drain'], [14, 'blaze']], weak: 'heal', desc: '夜道に ゆらめく 青い火の玉。' },
  { id: 'chouchinbi', name: 'チョウチンビ', stem: 'チョウチン', family: 'spirit', rank: 2, model: 'lantern', color: '#f0a040', base: s(18, 8, 11, 8, 9, 11), skills: [[1, 'ember'], [8, 'lullaby'], [16, 'blaze']], weak: 'heal', desc: 'お祭りの 夜に 目を さました ちょうちん。' },
  { id: 'noroibina', name: 'ノロイビナ', family: 'spirit', rank: 3, model: 'doll', color: '#c03040', tints: { q: '#e8c070' }, base: s(20, 14, 10, 10, 12, 17), skills: [[1, 'lullaby'], [9, 'drain'], [17, 'blizzard']], weak: 'heal', desc: '夜ごとに 髪が のびる ひな人形。' },
  { id: 'karakasa', name: 'カラカサ', family: 'material', rank: 1, model: 'umbrella', color: '#c04050', tints: { s: '#a070c8' }, base: s(14, 4, 9, 7, 13, 6), skills: [[1, 'tackle'], [6, 'bite'], [14, 'sweep']], weak: 'fire', desc: 'すてられて 一本足で はねだした かさ。' },
  { id: 'tsubomajin', name: 'ツボマジン', family: 'material', rank: 2, model: 'pot', color: '#a06a40', base: s(20, 8, 10, 14, 6, 12), skills: [[1, 'bite'], [8, 'spores'], [16, 'harden']], desc: 'つぼの 中の 暗がりに 住む なにか。' },
  { id: 'daruman', name: 'ダルマン', family: 'material', rank: 2, model: 'snowman', color: '#f4f8ff', tints: { p: '#f08c30' }, base: s(22, 8, 10, 12, 6, 11), skills: [[1, 'icicle'], [8, 'guard'], [16, 'blizzard']], resist: 'ice', weak: 'fire', desc: '雪の夜に 動きだした 雪だるま。' },
  { id: 'madousho', name: 'マドウショ', family: 'material', rank: 3, model: 'book', color: '#6a3a8a', base: s(18, 18, 7, 9, 11, 19), skills: [[1, 'spark'], [9, 'icicle'], [17, 'thunder']], desc: '呪文を おぼえすぎて 宙に うかんだ 本。' },
  { id: 'koakuma', name: 'コアクマ', family: 'fiend', rank: 1, model: 'imp', color: '#c04040', base: s(13, 6, 10, 6, 12, 8), skills: [[1, 'bite'], [6, 'ember'], [14, 'venom']], weak: 'heal', desc: 'いたずらが だいすきな 小さな あくま。' },
  { id: 'gyuuma', name: 'ギュウマ', family: 'fiend', rank: 4, model: 'minotaur', color: '#6a3a2a', base: s(36, 4, 22, 16, 9, 6), skills: [[1, 'sweep'], [8, 'rouse'], [16, 'rush'], [22, 'quake']], desc: '大斧を ふるう 牛頭の 戦士。' },
  { id: 'ootokage', name: 'オオトカゲ', family: 'dragon', rank: 1, model: 'lizard', color: '#6a9a3a', tints: { l: '#dcd890' }, base: s(16, 2, 10, 9, 8, 5), skills: [[1, 'bite'], [7, 'tackle'], [15, 'ember']], weak: 'ice', desc: '竜の 遠い しんせき。日なたが すき。' },
  { id: 'mitsukubi', name: 'ミツクビ', family: 'dragon', rank: 4, model: 'hydra', color: '#4a8a50', tints: { l: '#d8d89a' }, base: s(34, 12, 19, 15, 10, 12), skills: [[1, 'bite'], [8, 'venom'], [16, 'blaze'], [22, 'sweep']], desc: '三つの首が かわるがわる かみつく 竜。' },
  // --- さらに新しい原種 ---
  // 粘体系
  { id: 'shabon', name: 'シャボン', family: 'slime', rank: 1, model: 'bubble', color: '#a8dcf8', base: s(13, 6, 7, 6, 13, 10), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'tide']], weak: 'bolt', desc: 'ふれると ぱちんと はじける あわの 粘体。' },
  { id: 'dorodoro', name: 'ドロドロ', family: 'slime', rank: 2, model: 'mudslime', color: '#7a5a3a', base: s(24, 6, 11, 12, 5, 8), skills: [[1, 'tackle'], [8, 'venom'], [16, 'quake']], resist: 'bolt', desc: '沼の どろが あつまって 動きだした。' },
  { id: 'tsuraran', name: 'ツララン', family: 'slime', rank: 2, model: 'icicle', color: '#90d8f0', base: s(19, 8, 11, 11, 9, 11), skills: [[1, 'icicle'], [8, 'harden'], [16, 'blizzard']], resist: 'ice', weak: 'fire', desc: '頭の つららは 毎朝 のびる。' },
  { id: 'magumaru', name: 'マグマル', family: 'slime', rank: 3, model: 'magma', color: '#e05020', base: s(24, 10, 15, 14, 8, 12), skills: [[1, 'ember'], [9, 'harden'], [17, 'blaze']], resist: 'fire', weak: 'ice', desc: '冷えた からの 下で 溶岩が うずまく。' },
  { id: 'kaigaran', name: 'カイガラン', family: 'slime', rank: 3, model: 'shellslime', color: '#7ac0e0', tints: { p: '#f0d8c0', q: '#d08870' }, base: s(24, 10, 11, 20, 7, 12), skills: [[1, 'tackle'], [9, 'guard'], [17, 'tide']], weak: 'bolt', desc: '気に入った 貝がらを 一生 せおって くらす。' },
  { id: 'nijiiron', name: 'ニジイロン', family: 'slime', rank: 4, model: 'rainbow', color: '#f0f0f0', tints: { p: '#f09040', q: '#a070e0' }, base: s(32, 20, 15, 16, 16, 20), skills: [[1, 'holy'], [8, 'mendall'], [16, 'thunder'], [22, 'blizzard']], desc: '雨あがりの 空から おちてきた 七色の 粘体。' },
  // 獣系
  { id: 'harinezu', name: 'ハリネズ', family: 'beast', rank: 1, model: 'hedgehog', color: '#c8a880', base: s(14, 2, 9, 11, 9, 5), skills: [[1, 'tackle'], [6, 'harden'], [14, 'rush']], desc: 'おこると 針を 立てて まるくなる。' },
  { id: 'tanukichi', name: 'タヌキチ', family: 'beast', rank: 2, model: 'tanuki', color: '#9a7a54', base: s(22, 8, 10, 10, 9, 11), skills: [[1, 'tackle'], [8, 'lullaby'], [16, 'rouse']], desc: '頭の はっぱで 化けるのが とくい。でも しっぽが 出る。' },
  { id: 'yumebaku', name: 'ユメバク', family: 'beast', rank: 2, model: 'tapir', color: '#3a3a4a', tints: { p: '#f0b0e0' }, base: s(22, 10, 9, 10, 7, 13), skills: [[1, 'spores'], [8, 'drain'], [16, 'lullaby']], desc: '夜な夜な わるい夢を 食べに くる。' },
  { id: 'kumagoro', name: 'クマゴロ', family: 'beast', rank: 3, model: 'bear', color: '#6a4a30', base: s(30, 4, 17, 13, 8, 6), skills: [[1, 'bite'], [9, 'rouse'], [17, 'rush']], desc: '森で いちばんの 力もち。はちみつに 目がない。' },
  { id: 'kibatora', name: 'キバトラ', family: 'beast', rank: 3, model: 'sabertiger', color: '#e09040', tints: { p: '#d07068' }, base: s(24, 4, 18, 10, 17, 6), skills: [[1, 'bite'], [9, 'rouse'], [17, 'kamaitachi']], desc: '長い キバで えものを しとめる 古代の 虎。' },
  { id: 'yukizaru', name: 'ユキザル', family: 'beast', rank: 3, model: 'snowape', color: '#eef2f8', tints: { p: '#7a9ad0' }, base: s(28, 6, 16, 12, 10, 8), skills: [[1, 'bite'], [9, 'icicle'], [17, 'quake']], resist: 'ice', weak: 'fire', desc: '雪山の おくに すむ 大ざる。足あとしか 見つからない。' },
  { id: 'tsukigarou', name: 'ツキガロウ', family: 'beast', rank: 4, model: 'moonwolf', color: '#6a7aa0', base: s(32, 12, 20, 13, 20, 14), skills: [[1, 'bite'], [8, 'warcry'], [16, 'kamaitachi'], [22, 'holy']], desc: '満月の 夜に だけ すがたを 見せる 狼。' },
  // 飛翔系
  { id: 'pentan', name: 'ペンタン', family: 'flyer', rank: 1, model: 'penguin', color: '#2a3448', tints: { p: '#f0a030', q: '#f0a0b0' }, base: s(16, 4, 9, 9, 7, 7), skills: [[1, 'tackle'], [6, 'icicle'], [14, 'tide']], resist: 'ice', weak: 'bolt', desc: '空は とべないが 氷の上を すべるのは はやい。' },
  { id: 'kotsukotsu', name: 'コツコツ', family: 'flyer', rank: 1, model: 'woodpecker', color: '#3a3a3a', base: s(13, 2, 11, 6, 13, 5), skills: [[1, 'bite'], [6, 'rouse'], [14, 'rush']], desc: '一日中 木を つついている。' },
  { id: 'kataashi', name: 'カタアシ', family: 'flyer', rank: 2, model: 'flamingo', color: '#f08aa0', base: s(18, 8, 11, 8, 13, 11), skills: [[1, 'bite'], [8, 'guard'], [16, 'kamaitachi']], desc: '一本足で 一日中 立って いられる。' },
  { id: 'oobukuro', name: 'オオブクロ', family: 'flyer', rank: 2, model: 'pelican', color: '#f2f0e8', tints: { p: '#f0b040' }, base: s(22, 6, 12, 10, 9, 9), skills: [[1, 'bite'], [8, 'tide'], [16, 'drain']], weak: 'bolt', desc: 'くちばしの ふくろに なんでも しまっておく。' },
  { id: 'washijishi', name: 'ワシジシ', family: 'flyer', rank: 4, model: 'griffin', color: '#d0a050', base: s(34, 8, 21, 15, 18, 10), skills: [[1, 'bite'], [8, 'kamaitachi'], [16, 'warcry'], [22, 'rush']], desc: '鷲の 頭と 獅子の 体を もつ 空の 王者。' },
  // 植物系
  { id: 'donguri', name: 'ドングリン', family: 'plant', rank: 1, model: 'acorn', color: '#b07a40', base: s(14, 2, 9, 10, 8, 5), skills: [[1, 'tackle'], [6, 'harden'], [14, 'bite']], weak: 'fire', desc: 'ぼうしが じまんの どんぐり。' },
  { id: 'takenokon', name: 'タケノコン', family: 'plant', rank: 1, model: 'bamboo', color: '#a08850', tints: { q: '#f0a0b0' }, base: s(14, 4, 10, 9, 7, 6), skills: [[1, 'tackle'], [6, 'rouse'], [14, 'rush']], weak: 'fire', desc: '土から 顔を 出したら 一晩で ぐんぐん のびる。' },
  { id: 'hikkonuki', name: 'ヒッコヌキ', family: 'plant', rank: 2, model: 'mandrake', color: '#d8b080', base: s(18, 10, 9, 9, 9, 13), skills: [[1, 'spores'], [8, 'lullaby'], [16, 'drain']], weak: 'fire', desc: 'ひきぬくと ものすごい 声で なきさけぶ 根っこ。' },
  { id: 'hasunoko', name: 'ハスノコ', family: 'plant', rank: 2, model: 'lotus', color: '#70b060', tints: { p: '#f8b0c8', q: '#fff0f4' }, base: s(20, 10, 8, 10, 9, 13), skills: [[1, 'mend'], [8, 'tide'], [16, 'mendall']], weak: 'fire', desc: '池の はすの上で ねむる 小さな 精。' },
  { id: 'himawarin', name: 'ヒマワリン', family: 'plant', rank: 2, model: 'sunflower', color: '#5a9a40', base: s(20, 8, 11, 9, 8, 11), skills: [[1, 'bite'], [8, 'holy'], [16, 'mendall']], weak: 'ice', desc: 'いつも おひさまの ほうを 向いている。' },
  { id: 'kabochan', name: 'カボチャン', family: 'plant', rank: 3, model: 'pumpkin', color: '#f08a20', base: s(26, 10, 14, 13, 8, 12), skills: [[1, 'ember'], [9, 'tackle'], [17, 'blaze']], resist: 'fire', weak: 'ice', desc: '顔の 穴の 中で 鬼火が もえている かぼちゃ。' },
  { id: 'barahime', name: 'バラヒメ', family: 'plant', rank: 4, model: 'rose', color: '#d02a48', base: s(30, 18, 17, 13, 15, 19), skills: [[1, 'venom'], [8, 'spores'], [16, 'drain'], [22, 'mendall']], weak: 'fire', desc: 'うつくしい 花には トゲが ある。' },
  // 虫系
  { id: 'tentoumu', name: 'テントム', family: 'bug', rank: 1, model: 'ladybug', color: '#e03030', base: s(13, 4, 8, 10, 11, 7), skills: [[1, 'tackle'], [6, 'guard'], [14, 'spark']], desc: 'てんとう虫。てっぺんまで のぼると とびたつ。' },
  { id: 'dendenmaru', name: 'デンデンマル', family: 'bug', rank: 1, model: 'snail', color: '#b0a890', tints: { p: '#b0603a', q: '#f0d8a8' }, base: s(16, 4, 7, 13, 3, 8), skills: [[1, 'tackle'], [6, 'harden'], [14, 'tide']], weak: 'fire', desc: '雨の日に だけ 遠くまで 出かける。' },
  { id: 'arihei', name: 'アリヘイ', family: 'bug', rank: 2, model: 'ant', color: '#8a3a2a', base: s(18, 2, 13, 11, 11, 5), skills: [[1, 'bite'], [8, 'warcry'], [16, 'rush']], desc: '女王を 守る 小さな 兵隊。自分より 重い ものを 運ぶ。' },
  { id: 'yanmaru', name: 'ヤンマル', family: 'bug', rank: 2, model: 'dragonfly', color: '#3a8ac0', base: s(15, 6, 12, 7, 19, 7), skills: [[1, 'bite'], [8, 'spark'], [16, 'kamaitachi']], desc: '大きな 目で 前も うしろも 見わたせる。' },
  { id: 'kuwagatan', name: 'クワガタン', family: 'bug', rank: 3, model: 'stagbeetle', color: '#5a3a20', base: s(24, 2, 18, 17, 9, 5), skills: [[1, 'bite'], [9, 'harden'], [17, 'rush']], desc: '大あごで はさんだら ぜったい はなさない。' },
  { id: 'oomukade', name: 'オオムカデ', family: 'bug', rank: 4, model: 'centipede', color: '#5a2a40', base: s(34, 8, 20, 16, 14, 8), skills: [[1, 'venom'], [8, 'bite'], [16, 'quake'], [22, 'sweep']], desc: '百本の 足で 地の底を はいまわる。' },
  // 水棲系
  { id: 'fugupuku', name: 'フグプク', family: 'water', rank: 1, model: 'puffer', color: '#e0c070', tints: { p: '#f0f0a0' }, base: s(15, 4, 8, 10, 7, 7), skills: [[1, 'tackle'], [6, 'venom'], [14, 'harden']], weak: 'bolt', desc: 'おどろくと ふくらんで トゲトゲに なる。' },
  { id: 'haneebi', name: 'ハネエビ', family: 'water', rank: 1, model: 'shrimp', color: '#f07a50', base: s(13, 2, 10, 8, 14, 5), skills: [[1, 'bite'], [6, 'rush'], [14, 'tide']], weak: 'bolt', desc: 'しっぽを ぴんと はねて にげる。' },
  { id: 'yariikan', name: 'ヤリイカン', family: 'water', rank: 2, model: 'squid', color: '#f0e0e8', base: s(18, 8, 12, 8, 14, 10), skills: [[1, 'bite'], [8, 'lullaby'], [16, 'sweep']], weak: 'bolt', desc: '長い うでで 遠くの えものも つかまえる。' },
  { id: 'kappappa', name: 'カッパッパ', family: 'water', rank: 2, model: 'kappa', color: '#5aa070', tints: { p: '#90d0f0' }, base: s(20, 8, 12, 11, 11, 9), skills: [[1, 'bite'], [8, 'tide'], [16, 'rouse']], weak: 'bolt', desc: '頭の お皿が かわくと 元気が なくなる。' },
  { id: 'samehada', name: 'サメハダ', family: 'water', rank: 3, model: 'shark', color: '#5a7a9a', base: s(26, 4, 18, 12, 15, 6), skills: [[1, 'bite'], [9, 'drain'], [17, 'rush']], weak: 'bolt', desc: 'ざらざらの 肌と 何列もの 歯を もつ。' },
  { id: 'hikarianko', name: 'ヒカリアンコ', family: 'water', rank: 3, model: 'angler', color: '#4a3a5a', base: s(28, 12, 14, 12, 6, 14), skills: [[1, 'bite'], [9, 'lullaby'], [17, 'spark']], resist: 'ice', desc: '深い 海の 底で 光で えものを さそう。' },
  { id: 'umibouzu', name: 'ウミボウズ', family: 'water', rank: 4, model: 'seamonk', color: '#2a2a3a', tints: { p: '#3a7ac0' }, base: s(44, 14, 19, 14, 6, 14), skills: [[1, 'tide'], [8, 'drain'], [16, 'quake'], [22, 'blizzard']], resist: 'ice', desc: 'あらしの 夜の 海から ぬうっと あらわれる。' },
  // 霊系
  { id: 'hitotsume', name: 'ヒトツメ', family: 'spirit', rank: 1, model: 'oneeye', color: '#c8b0e8', tints: { p: '#f06080' }, base: s(13, 6, 8, 6, 11, 10), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'drain']], weak: 'heal', desc: '大きな 目玉で じーっと 見つめてくる。' },
  { id: 'noppera', name: 'ノッペラ', family: 'spirit', rank: 2, model: 'faceless', color: '#5a6a8a', tints: { p: '#c03040', s: '#e88cc0' }, base: s(18, 10, 10, 9, 12, 13), skills: [[1, 'lullaby'], [8, 'drain'], [16, 'blizzard']], weak: 'heal', desc: 'ふりむくと 顔が ない。' },
  { id: 'honehone', name: 'ホネホネ', family: 'spirit', rank: 2, model: 'skeleton', color: '#ece4d0', base: s(18, 4, 13, 10, 10, 5), skills: [[1, 'bite'], [8, 'rouse'], [16, 'sweep']], weak: 'heal', desc: 'ばらばらに なっても すぐ 組みあがる。' },
  { id: 'yukiwarashi', name: 'ユキワラシ', family: 'spirit', rank: 2, model: 'snowchild', color: '#f4f0f0', tints: { q: '#f0a0a0' }, base: s(17, 10, 9, 9, 12, 13), skills: [[1, 'icicle'], [8, 'lullaby'], [16, 'blizzard']], resist: 'ice', weak: 'fire', desc: '雪の夜に あらわれ 家に 福を はこぶ。' },
  { id: 'tenguri', name: 'テングリ', family: 'spirit', rank: 3, model: 'tengu', color: '#4a7a4a', base: s(24, 12, 15, 11, 17, 13), skills: [[1, 'kamaitachi'], [9, 'rouse'], [17, 'sweep']], weak: 'heal', desc: '山の 上から 羽うちわで つむじ風を おこす。' },
  { id: 'miiran', name: 'ミイラン', family: 'spirit', rank: 3, model: 'mummy', color: '#e0d4b0', base: s(28, 8, 15, 15, 5, 10), skills: [[1, 'bite'], [9, 'venom'], [17, 'drain']], weak: 'fire', desc: '古い 神殿で 何千年も ねむっていた。' },
  { id: 'shinigami', name: 'シニガミ', family: 'spirit', rank: 4, model: 'reaper', color: '#2a2a40', base: s(30, 18, 21, 12, 16, 18), skills: [[1, 'drain'], [8, 'lullaby'], [16, 'kamaitachi'], [22, 'blizzard']], weak: 'heal', desc: '大がまを かつぎ 魂を かりに くる。' },
  // 物質系
  { id: 'orizuru', name: 'オリヅル', family: 'material', rank: 1, model: 'crane', color: '#f0f0f8', tints: { p: '#e04060' }, base: s(12, 6, 8, 5, 15, 10), skills: [[1, 'tackle'], [6, 'mend'], [14, 'kamaitachi']], weak: 'fire', desc: 'ねがいを こめて おられた 紙の 鶴。' },
  { id: 'rousokun', name: 'ロウソクン', family: 'material', rank: 1, model: 'candle', color: '#f4ecd8', base: s(13, 8, 8, 6, 8, 11), skills: [[1, 'ember'], [6, 'lullaby'], [14, 'blaze']], resist: 'fire', weak: 'ice', desc: '頭の 火が 消えると ねむってしまう。' },
  { id: 'haguruma', name: 'ハグルマ', family: 'material', rank: 2, model: 'gears', color: '#b08a40', base: s(20, 6, 12, 15, 10, 8), skills: [[1, 'tackle'], [8, 'spark'], [16, 'harden']], weak: 'bolt', desc: 'こわれた 時計から にげだした 歯車。' },
  { id: 'fukumaneki', name: 'フクマネキ', family: 'material', rank: 2, model: 'luckycat', color: '#f4f0ea', tints: { p: '#c03030', q: '#f0a0b0' }, base: s(22, 10, 9, 13, 8, 12), skills: [[1, 'tackle'], [8, 'guard'], [16, 'holy']], desc: '手を ふって お金と 仲間を まねく。' },
  { id: 'burikin', name: 'ブリキン', family: 'material', rank: 3, model: 'tinrobot', color: '#a0b0c0', base: s(24, 8, 15, 18, 9, 9), skills: [[1, 'tackle'], [9, 'spark'], [17, 'rush']], weak: 'bolt', desc: '背中の ねじが 止まるまで 歩きつづける。' },
  { id: 'tsumiking', name: 'ツミキング', family: 'material', rank: 4, model: 'blockgolem', color: '#40a0e0', tints: { p: '#e04040', q: '#40c070' }, base: s(40, 8, 19, 22, 6, 9), skills: [[1, 'tackle'], [8, 'harden'], [16, 'quake'], [22, 'warcry']], weak: 'bolt', desc: '子どもの 積み木が 王さまに なった。' },
  // 魔人系
  { id: 'ketaketa', name: 'ケタケタ', family: 'fiend', rank: 2, model: 'clown', color: '#f0f0f0', tints: { p: '#6040c0', q: '#f04080' }, base: s(18, 10, 11, 8, 14, 11), skills: [[1, 'tackle'], [8, 'lullaby'], [16, 'kamaitachi']], weak: 'heal', desc: 'いつも わらっている。なにが おかしいのかは だれも しらない。' },
  { id: 'nekomata', name: 'ネコマタ', family: 'fiend', rank: 2, model: 'nekomata', color: '#f0e8e0', tints: { p: '#80b0ff', q: '#f0a0b0' }, base: s(18, 8, 13, 8, 16, 10), skills: [[1, 'bite'], [8, 'ember'], [16, 'kamaitachi']], weak: 'heal', desc: '長生きして しっぽが ふたつに わかれた ねこ。' },
  { id: 'tsunoboo', name: 'ツノボウ', family: 'fiend', rank: 3, model: 'ogre', color: '#d04030', base: s(30, 4, 19, 13, 8, 5), skills: [[1, 'sweep'], [9, 'rouse'], [17, 'rush']], desc: 'トゲの こん棒を ふりまわす 一本角の 鬼。' },
  { id: 'majorin', name: 'マジョリン', family: 'fiend', rank: 3, model: 'witch', color: '#3a2a5a', tints: { p: '#f08a30', s: '#88c060' }, base: s(20, 18, 8, 9, 14, 19), skills: [[1, 'ember'], [9, 'lullaby'], [17, 'thunder']], desc: 'ほうきに のって 夜空を かける 魔女。' },
  { id: 'ishibane', name: 'イシバネ', family: 'fiend', rank: 3, model: 'gargoyle', color: '#8a8a90', base: s(26, 6, 15, 20, 9, 8), skills: [[1, 'bite'], [9, 'harden'], [17, 'quake']], weak: 'bolt', desc: '昼は 石像の ふりを している。' },
  { id: 'hitotsuoni', name: 'ヒトツオニ', family: 'fiend', rank: 4, model: 'cyclops', color: '#7a8a50', base: s(42, 4, 23, 16, 7, 5), skills: [[1, 'sweep'], [8, 'rouse'], [16, 'quake'], [22, 'rush']], desc: '山ほども ある 一つ目の 大鬼。' },
  // 竜系
  { id: 'tamagoryu', name: 'タマゴリュウ', family: 'dragon', rank: 1, model: 'eggdragon', color: '#e07060', tints: { l: '#f8d8b0', p: '#a0c8f0' }, base: s(15, 4, 9, 11, 7, 7), skills: [[1, 'tackle'], [7, 'ember'], [15, 'harden']], desc: 'まだ からを ぬぎたくない 竜の あかちゃん。' },
  { id: 'mitsunoryu', name: 'ミツノリュウ', family: 'dragon', rank: 2, model: 'tricera', color: '#8a9a5a', tints: { l: '#d8cc98', p: '#d07040' }, base: s(24, 2, 13, 15, 6, 5), skills: [[1, 'tackle'], [8, 'rush'], [16, 'quake']], desc: '三本の 角で なんでも おしかえす 竜。' },
  { id: 'tsubasaryu', name: 'ツバサリュウ', family: 'dragon', rank: 3, model: 'wyvern', color: '#5a6aa0', tints: { l: '#c8c4d8', p: '#8a4a66' }, base: s(26, 8, 17, 12, 16, 9), skills: [[1, 'bite'], [9, 'kamaitachi'], [17, 'blaze']], weak: 'ice', desc: '大きな つばさで 谷から 谷へ とびうつる。' },
  { id: 'yoroiryu', name: 'ヨロイリュウ', family: 'dragon', rank: 3, model: 'ankylo', color: '#8a7050', tints: { l: '#d8c090' }, base: s(30, 4, 14, 22, 5, 6), skills: [[1, 'tackle'], [9, 'harden'], [17, 'quake']], weak: 'bolt', desc: 'こぶの ついた しっぽで なぎたおす。' },
  { id: 'honeryu', name: 'ホネリュウ', family: 'dragon', rank: 4, model: 'bonedragon', color: '#e8e0cc', tints: { p: '#70e0ff', q: '#5a5068' }, base: s(34, 16, 20, 14, 12, 16), skills: [[1, 'bite'], [8, 'drain'], [16, 'blizzard'], [22, 'inferno']], weak: 'heal', desc: '死んでも 戦いを やめなかった 竜の なれのはて。' },
  { id: 'tenryu', name: 'テンリュウ', family: 'dragon', rank: 5, model: 'skydragon', color: '#3aa070', tints: { l: '#f0e0a0', p: '#e8b040', q: '#f4f0d8', j: '#60c8f8' }, base: s(44, 22, 23, 19, 20, 22), skills: [[1, 'thunder'], [6, 'mendall'], [12, 'tide'], [20, 'sweep']], resist: 'bolt', desc: '雲の上を すみかとする 伝説の 天の竜。宝玉を いつも だいている。' },
  // --- もっと新しい原種 ---
  { id: 'tsubutsubu', name: 'ツブツブ', family: 'slime', rank: 1, model: 'spawn', color: '#b0e4f0', base: s(13, 6, 7, 8, 8, 7), skills: [[1, 'tackle'], [6, 'mend'], [14, 'spores']], desc: '小さな つぶが よりあつまって できた 粘体。' },
  { id: 'banesura', name: 'バネスラ', family: 'slime', rank: 2, model: 'spring', color: '#f080a0', base: s(20, 6, 12, 9, 14, 6), skills: [[1, 'tackle'], [8, 'rush'], [16, 'rouse']], desc: 'ばねの 上で はねまわる。とまると しぬと 思っている。' },
  { id: 'toromitsu', name: 'トロミツ', family: 'slime', rank: 2, model: 'honey', color: '#f0b030', base: s(22, 10, 9, 10, 7, 12), skills: [[1, 'tackle'], [8, 'mend'], [16, 'lullaby']], desc: 'はちの巣から あふれた みつが 生きものに なった。' },
  { id: 'medamazeri', name: 'メダマゼリ', family: 'slime', rank: 3, model: 'manyeyes', color: '#9070c0', base: s(26, 14, 10, 12, 10, 16), skills: [[1, 'drain'], [9, 'lullaby'], [17, 'thunder']], desc: '体じゅうの 目で 四方を いっぺんに 見る。' },
  { id: 'hoshikuzu', name: 'ホシクズ', family: 'slime', rank: 3, model: 'starslime', color: '#f0e070', base: s(24, 16, 12, 11, 15, 15), skills: [[1, 'spark'], [9, 'holy'], [17, 'mendall']], desc: '流れ星の かけらから 生まれた 粘体。' },
  { id: 'moguran', name: 'モグラン', family: 'beast', rank: 1, model: 'mole', color: '#6a5a6a', tints: { p: '#f0a0b0' }, base: s(15, 3, 10, 10, 6, 5), skills: [[1, 'tackle'], [6, 'harden'], [14, 'quake']], desc: '畑を ほりかえして おこられるのが 日課。' },
  { id: 'namake', name: 'ナマケ', family: 'beast', rank: 1, model: 'sloth', color: '#a08a6a', base: s(17, 6, 8, 9, 3, 7), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'mend']], desc: '一日の ほとんどを 枝に ぶらさがって すごす。' },
  { id: 'kirinbo', name: 'キリンボ', family: 'beast', rank: 2, model: 'giraffe', color: '#e0b050', base: s(22, 6, 11, 9, 12, 8), skills: [[1, 'tackle'], [8, 'rush'], [16, 'kamaitachi']], desc: '高い 首で 遠くの てきを 見つける。' },
  { id: 'rakudan', name: 'ラクダン', family: 'beast', rank: 2, model: 'camel', color: '#c8a070', tints: { p: '#c04040' }, base: s(26, 6, 11, 11, 8, 8), skills: [[1, 'bite'], [8, 'harden'], [16, 'ember']], resist: 'fire', desc: 'こぶに 水を ためて 砂漠を こえる。' },
  { id: 'zoumaru', name: 'ゾウマル', family: 'beast', rank: 3, model: 'elephant', color: '#8a9ab0', base: s(34, 6, 15, 15, 5, 8), skills: [[1, 'tackle'], [9, 'tide'], [17, 'quake']], desc: '長い 鼻で 水を ふきかける。やさしいが おこると こわい。' },
  { id: 'shishiou', name: 'シシオウ', family: 'beast', rank: 4, model: 'lion', color: '#e0b060', tints: { p: '#a05a20' }, base: s(34, 12, 21, 14, 17, 12), skills: [[1, 'bite'], [8, 'warcry'], [16, 'rush'], [22, 'blaze']], desc: 'たてがみを なびかせる 獣たちの 王。' },
  { id: 'karasuke', name: 'カラスケ', family: 'flyer', rank: 1, model: 'crow', color: '#3a3a48', base: s(14, 4, 10, 7, 12, 6), skills: [[1, 'tackle'], [6, 'drain'], [14, 'kamaitachi']], desc: '光るものを 見ると つい もちさってしまう。' },
  { id: 'hachidorin', name: 'ハチドリン', family: 'flyer', rank: 1, model: 'hummingbird', color: '#40b0a0', tints: { p: '#f070b0' }, base: s(12, 6, 8, 6, 16, 8), skills: [[1, 'tackle'], [6, 'mend'], [14, 'kamaitachi']], desc: '目に もとまらぬ はやさで はばたく 小鳥。' },
  { id: 'oumun', name: 'オウムン', family: 'flyer', rank: 2, model: 'parrot', color: '#50c060', tints: { p: '#e04040', q: '#4070e0' }, base: s(20, 10, 10, 8, 13, 11), skills: [[1, 'tackle'], [8, 'lullaby'], [16, 'kamaitachi']], desc: '聞いた ことばを なんでも まねする。' },
  { id: 'dachoon', name: 'ダチョーン', family: 'flyer', rank: 2, model: 'ostrich', color: '#3a3438', tints: { p: '#e0b0a0' }, base: s(24, 4, 14, 9, 15, 5), skills: [[1, 'tackle'], [8, 'rush'], [16, 'rouse']], desc: 'とべない かわりに だれよりも はやく 走る。' },
  { id: 'kujakun', name: 'クジャクン', family: 'flyer', rank: 3, model: 'peacock', color: '#3070c0', tints: { p: '#40c0b0' }, base: s(26, 14, 13, 12, 14, 15), skills: [[1, 'tackle'], [9, 'lullaby'], [17, 'holy']], desc: '羽を ひろげて 目玉もようで てきを まどわす。' },
  { id: 'tenba', name: 'テンバ', family: 'flyer', rank: 4, model: 'pegasus', color: '#f4f4fa', tints: { p: '#a0c0f0' }, base: s(32, 18, 17, 14, 20, 18), skills: [[1, 'tackle'], [8, 'kamaitachi'], [16, 'holy'], [22, 'mendall']], desc: 'つばさを もつ 白馬。雲の上を かけぬける。' },
  { id: 'kuroba', name: 'クローバ', family: 'plant', rank: 1, model: 'clover', color: '#50b050', tints: { q: '#f0a0b0' }, base: s(13, 8, 7, 8, 9, 9), skills: [[1, 'tackle'], [6, 'mend'], [14, 'spores']], desc: '見つけた ものに 小さな 幸運を はこぶ。' },
  { id: 'matsubokkuri', name: 'マツボックリ', family: 'plant', rank: 1, model: 'pinecone', color: '#a06a38', base: s(15, 3, 9, 12, 6, 5), skills: [[1, 'tackle'], [6, 'harden'], [14, 'rush']], desc: '森で ころころ ころがって あそぶ。' },
  { id: 'yashinomi', name: 'ヤシノミ', family: 'plant', rank: 2, model: 'palm', color: '#a07040', base: s(22, 6, 13, 10, 8, 8), skills: [[1, 'tackle'], [8, 'rush'], [16, 'tide']], desc: '頭の 実を なげつけて たたかう。' },
  { id: 'utsubo', name: 'ウツボカズラ', family: 'plant', rank: 3, model: 'pitcher', color: '#70b050', tints: { p: '#c04060' }, base: s(28, 10, 12, 13, 7, 13), skills: [[1, 'venom'], [9, 'drain'], [17, 'spores']], desc: 'あまい においで 虫を さそいこむ。' },
  { id: 'nenrinboku', name: 'ネンリンボク', family: 'plant', rank: 3, model: 'stump', color: '#9a7048', base: s(32, 6, 15, 17, 4, 8), skills: [[1, 'tackle'], [9, 'harden'], [17, 'quake']], desc: '切られた 恨みを 年輪に きざむ 切り株。' },
  { id: 'sakurabito', name: 'サクラビト', family: 'plant', rank: 4, model: 'sakura', color: '#f4b0c8', tints: { s: '#a8d890' }, base: s(30, 20, 13, 14, 15, 20), skills: [[1, 'mend'], [8, 'lullaby'], [16, 'holy'], [22, 'mendall']], desc: '春に だけ 目をさます 桜の 精。' },
  { id: 'minomushi', name: 'ミノムシ', family: 'bug', rank: 1, model: 'bagworm', color: '#7a9040', base: s(15, 4, 7, 13, 4, 6), skills: [[1, 'tackle'], [6, 'harden'], [14, 'spores']], desc: 'みのに くるまって 冬を こす。' },
  { id: 'battan', name: 'バッタン', family: 'bug', rank: 1, model: 'grasshopper', color: '#70b040', base: s(13, 3, 11, 7, 14, 4), skills: [[1, 'tackle'], [6, 'rush'], [14, 'kamaitachi']], desc: 'ひと跳びで 草原を わたる。' },
  { id: 'kumosuke', name: 'クモスケ', family: 'bug', rank: 2, model: 'spider', color: '#4a4050', tints: { p: '#e0c030' }, base: s(20, 8, 12, 9, 12, 9), skills: [[1, 'bite'], [8, 'venom'], [16, 'drain']], desc: '巣に かかった ものは なんでも たべる。' },
  { id: 'semimaru', name: 'セミマル', family: 'bug', rank: 2, model: 'cicada', color: '#6a7a50', tints: { p: '#d04040' }, base: s(20, 8, 10, 10, 10, 9), skills: [[1, 'tackle'], [8, 'lullaby'], [16, 'spark']], desc: '夏の あいだ 一日じゅう なきつづける。' },
  { id: 'sanagin', name: 'サナギン', family: 'bug', rank: 3, model: 'chrysalis', color: '#8ab050', base: s(28, 12, 9, 19, 4, 14), skills: [[1, 'harden'], [9, 'mend'], [17, 'holy']], desc: 'なにに なるのか 自分でも まだ 知らない。' },
  { id: 'koganeou', name: 'コガネオウ', family: 'bug', rank: 4, model: 'scarab', color: '#e0b040', base: s(36, 12, 19, 20, 10, 12), skills: [[1, 'bite'], [8, 'harden'], [16, 'quake'], [22, 'holy']], desc: '太陽の 玉を ころがす 黄金の 虫。' },
  { id: 'unitoge', name: 'ウニトゲ', family: 'water', rank: 1, model: 'urchin', color: '#4a3a5a', base: s(14, 4, 9, 12, 5, 6), skills: [[1, 'tackle'], [6, 'harden'], [14, 'venom']], desc: 'さわると 痛い。中身は とても あまい。' },
  { id: 'hitoden', name: 'ヒトデン', family: 'water', rank: 1, model: 'starfish', color: '#f08050', base: s(14, 6, 9, 8, 10, 8), skills: [[1, 'tackle'], [6, 'mend'], [14, 'tide']], desc: 'うでが ちぎれても すぐに 生えてくる。' },
  { id: 'tatsunoko', name: 'タツノコ', family: 'water', rank: 2, model: 'seahorse', color: '#f0c050', tints: { p: '#f08080' }, base: s(20, 10, 10, 9, 12, 12), skills: [[1, 'tackle'], [8, 'tide'], [16, 'mend']], desc: 'いつか 竜に なると しんじている。' },
  { id: 'namazun', name: 'ナマズン', family: 'water', rank: 2, model: 'catfish', color: '#6a6a4a', base: s(28, 6, 11, 11, 6, 8), skills: [[1, 'bite'], [8, 'quake'], [16, 'tide']], resist: 'bolt', desc: 'ひげで 地震を 感じとる。あばれると 地面が ゆれる。' },
  { id: 'azarashin', name: 'アザラシン', family: 'water', rank: 2, model: 'seal', color: '#d8d8e0', base: s(24, 6, 10, 10, 9, 9), skills: [[1, 'tackle'], [8, 'icicle'], [16, 'lullaby']], resist: 'ice', weak: 'bolt', desc: '流氷の上で ねころがっている。' },
  { id: 'manbou', name: 'マンボウ', family: 'water', rank: 3, model: 'sunfish', color: '#a0b0c8', base: s(36, 10, 11, 12, 5, 12), skills: [[1, 'tackle'], [9, 'mend'], [17, 'tide']], desc: 'ぷかぷか うかんで 日なたぼっこ。おどろくと しぬ。' },
  { id: 'shachiou', name: 'シャチオウ', family: 'water', rank: 4, model: 'orca', color: '#2a2a38', tints: { p: '#5a90c0' }, base: s(38, 14, 21, 15, 18, 13), skills: [[1, 'bite'], [8, 'tide'], [16, 'blizzard'], [22, 'sweep']], desc: '海の 王者。むれで かりを する。' },
  { id: 'fuurin', name: 'フウリン', family: 'spirit', rank: 1, model: 'windchime', color: '#c0e8f8', tints: { p: '#4090e0' }, base: s(12, 10, 6, 7, 10, 11), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'kamaitachi']], desc: 'すずしい 音で 暑さを わすれさせる。' },
  { id: 'teruteru', name: 'テルテル', family: 'spirit', rank: 1, model: 'teruteru', color: '#f4f4f4', tints: { p: '#e04050' }, base: s(12, 10, 6, 8, 9, 11), skills: [[1, 'tackle'], [6, 'mend'], [14, 'holy']], desc: 'あしたの 晴れを ねがって つるされた 人形。' },
  { id: 'nurikabe', name: 'ヌリカベ', family: 'spirit', rank: 2, model: 'wall', color: '#b0a890', base: s(30, 4, 9, 17, 3, 6), skills: [[1, 'tackle'], [8, 'harden'], [16, 'guard']], desc: '夜道に とつぜん あらわれて 行く手を ふさぐ。' },
  { id: 'rokurokubi', name: 'ロクロクビ', family: 'spirit', rank: 3, model: 'longneck', color: '#c06070', tints: { p: '#e0c040', s: '#88b8e8' }, base: s(24, 16, 12, 11, 13, 17), skills: [[1, 'bite'], [9, 'lullaby'], [17, 'drain']], desc: '夜に なると 首が するすると のびる。' },
  { id: 'gashadokuro', name: 'ガシャドクロ', family: 'spirit', rank: 4, model: 'giantskull', color: '#e8e0cc', tints: { p: '#ff5040' }, base: s(40, 14, 20, 16, 8, 14), skills: [[1, 'bite'], [8, 'drain'], [16, 'quake'], [22, 'inferno']], weak: 'heal', desc: '地の底から はいだしてくる 大きな どくろ。' },
  { id: 'yuureisen', name: 'ユウレイセン', family: 'spirit', rank: 4, model: 'ghostship', color: '#5a6a70', tints: { p: '#70f0c0' }, base: s(36, 18, 16, 15, 13, 18), skills: [[1, 'drain'], [8, 'tide'], [16, 'blizzard'], [22, 'sweep']], desc: '霧の 夜に だけ あらわれる 船。のった者は もどらない。' },
  { id: 'yakanbo', name: 'ヤカンボ', family: 'material', rank: 1, model: 'kettle', color: '#b0b8c0', base: s(15, 6, 9, 11, 6, 8), skills: [[1, 'tackle'], [6, 'ember'], [14, 'harden']], resist: 'fire', desc: 'おこると ふたが カタカタ なりだす。' },
  { id: 'daisun', name: 'ダイスン', family: 'material', rank: 1, model: 'dice', color: '#f4f4f4', base: s(14, 6, 9, 10, 9, 7), skills: [[1, 'tackle'], [6, 'spark'], [14, 'rush']], desc: 'ころがって 出た目で その日の 気分が きまる。' },
  { id: 'hasamin', name: 'ハサミン', family: 'material', rank: 2, model: 'scissors', color: '#c8d0d8', tints: { p: '#e04040' }, base: s(20, 4, 15, 9, 13, 5), skills: [[1, 'tackle'], [8, 'kamaitachi'], [16, 'rush']], desc: 'なんでも 切りたがる。紙には かてない。' },
  { id: 'taikon', name: 'タイコン', family: 'material', rank: 2, model: 'drum', color: '#c04030', tints: { p: '#f0d040' }, base: s(24, 8, 11, 11, 8, 9), skills: [[1, 'tackle'], [8, 'warcry'], [16, 'rouse']], desc: '祭りの 夜に 自分で 自分を たたく 太鼓。' },
  { id: 'tenbin', name: 'テンビン', family: 'material', rank: 3, model: 'scales', color: '#d0a040', tints: { p: '#a070e0' }, base: s(26, 16, 11, 14, 9, 16), skills: [[1, 'guard'], [9, 'holy'], [17, 'mendall']], desc: 'うその 重さを はかる 天秤。' },
  { id: 'orgel', name: 'オルゴール', family: 'material', rank: 3, model: 'musicbox', color: '#a06040', tints: { p: '#f0a0c0', s: '#b8a0f0' }, base: s(26, 16, 9, 13, 9, 17), skills: [[1, 'lullaby'], [9, 'mend'], [17, 'holy']], desc: 'ふたを あけると だれでも ねむくなる。' },
  { id: 'kyojinzou', name: 'キョジンゾウ', family: 'material', rank: 4, model: 'stonehead', color: '#8a8a80', base: s(42, 10, 18, 23, 4, 12), skills: [[1, 'tackle'], [8, 'harden'], [16, 'quake'], [22, 'guard']], weak: 'bolt', desc: '島の おかで 海を 見つめつづける 石の 顔。' },
  { id: 'kakashin', name: 'カカシン', family: 'fiend', rank: 1, model: 'scarecrow', color: '#b08a50', tints: { p: '#a04040' }, base: s(14, 6, 9, 8, 9, 8), skills: [[1, 'tackle'], [6, 'rouse'], [14, 'ember']], desc: 'カラスに なめられて 自分で 動きだした かかし。' },
  { id: 'tokagehei', name: 'トカゲヘイ', family: 'fiend', rank: 2, model: 'lizardman', color: '#6a9a50', tints: { p: '#e06040' }, base: s(22, 4, 14, 12, 10, 5), skills: [[1, 'tackle'], [8, 'rush'], [16, 'harden']], desc: 'たてと やりで 沼の 村を まもる 兵士。' },
  { id: 'hannya', name: 'ハンニャ', family: 'fiend', rank: 3, model: 'hannya', color: '#f0ece0', base: s(26, 14, 16, 10, 13, 15), skills: [[1, 'bite'], [9, 'blaze'], [17, 'drain']], desc: 'うらみの 面が ひとりでに うごきだした。' },
  { id: 'hebionna', name: 'ヘビオンナ', family: 'fiend', rank: 3, model: 'lamia', color: '#5a9a60', tints: { p: '#a050c0', s: '#78c8d8' }, base: s(26, 16, 13, 11, 13, 16), skills: [[1, 'venom'], [9, 'lullaby'], [17, 'drain']], desc: '下半身が へびの 魔女。歌で 旅人を まどわす。' },
  { id: 'lampmajin', name: 'ランプマジン', family: 'fiend', rank: 4, model: 'genie', color: '#5a80e0', tints: { p: '#e04080' }, base: s(32, 22, 16, 13, 14, 22), skills: [[1, 'blaze'], [8, 'thunder'], [16, 'mendall'], [22, 'inferno']], desc: 'ランプを こすった 者の ねがいを ひとつだけ きく。' },
  { id: 'kimera', name: 'キメラ', family: 'fiend', rank: 4, model: 'chimera', color: '#c09050', tints: { p: '#a06030' }, base: s(38, 14, 21, 14, 15, 13), skills: [[1, 'bite'], [8, 'venom'], [16, 'blaze'], [22, 'sweep']], desc: '獅子と 山羊と 蛇を つなぎあわせた 魔獣。' },
  { id: 'salamanda', name: 'サラマンダ', family: 'dragon', rank: 1, model: 'salamander', color: '#303038', tints: { l: '#a04028' }, base: s(15, 6, 9, 9, 8, 8), skills: [[1, 'tackle'], [6, 'ember'], [14, 'bite']], resist: 'fire', weak: 'ice', desc: 'しっぽの 火が きえると げんきが なくなる。' },
  { id: 'stegoryu', name: 'ステゴリュウ', family: 'dragon', rank: 2, model: 'stego', color: '#7a9a6a', tints: { l: '#d8d8a8', p: '#d06040', q: '#f0a050' }, base: s(26, 4, 13, 15, 6, 5), skills: [[1, 'tackle'], [8, 'harden'], [16, 'sweep']], desc: '背中の 板で 体の 熱を にがす。' },
  { id: 'rapton', name: 'ラプトン', family: 'dragon', rank: 2, model: 'raptor', color: '#7a8a50', tints: { l: '#e0d8a8', p: '#e06040' }, base: s(20, 4, 15, 8, 16, 5), skills: [[1, 'bite'], [8, 'rush'], [16, 'kamaitachi']], desc: 'むれで えものを おいつめる すばやい 竜。' },
  { id: 'kameryu', name: 'カメリュウ', family: 'dragon', rank: 3, model: 'dragonturtle', color: '#5a8a6a', tints: { l: '#e0d8a0' }, base: s(34, 8, 14, 20, 5, 10), skills: [[1, 'bite'], [9, 'harden'], [17, 'tide']], desc: 'こうらに 竜の 首を もつ 海の 守り神。' },
  { id: 'tsuchiryu', name: 'ツチリュウ', family: 'dragon', rank: 3, model: 'sandworm', color: '#c0a070', tints: { l: '#ecd8a8' }, base: s(32, 6, 17, 14, 8, 7), skills: [[1, 'bite'], [9, 'quake'], [17, 'rush']], desc: '砂の 下を およぎ 足もとから おそいかかる。' },
  { id: 'tirano', name: 'ティラノ', family: 'dragon', rank: 5, model: 'trex', color: '#6a7a40', tints: { l: '#d8d0a0' }, base: s(48, 12, 26, 20, 14, 12), skills: [[1, 'bite'], [6, 'rouse'], [12, 'quake'], [20, 'sweep']], desc: '大地を ふみならす 暴君の 竜。' },
  // --- さらにもっと新しい原種 ---
  { id: 'purinpuru', name: 'プリンプル', family: 'slime', rank: 1, model: 'pudding', color: '#f0d080', tints: { p: '#8a4a20' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'mend'], [14, 'lullaby']], desc: 'お皿ごと ぷるぷる ゆれる。カラメルが じまん。' },
  { id: 'fuusenzeri', name: 'フウセンゼリ', family: 'slime', rank: 1, model: 'balloon', color: '#f07090', base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'kamaitachi'], [14, 'spores']], weak: 'bolt', desc: 'ふくらみすぎて 空に うかんでしまった 粘体。' },
  { id: 'kakuzeri', name: 'カクゼリ', family: 'slime', rank: 2, model: 'cubejelly', color: '#90e0c0', base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'harden'], [16, 'venom']], desc: 'なんでも 飲みこんで 体の中に しまっておく。' },
  { id: 'dorotaaru', name: 'ドロタール', family: 'slime', rank: 3, model: 'tar', color: '#2a2a30', base: s(20, 6, 14, 24, 8, 9), skills: [[1, 'drain'], [9, 'venom'], [17, 'quake']], weak: 'fire', desc: '黒くて ねばねば。ふまれると はなさない。' },
  { id: 'kesshouzeri', name: 'ケッショウゼリ', family: 'slime', rank: 4, model: 'crystalslime', color: '#80c0f0', tints: { p: '#e0a0ff' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'spark'], [8, 'holy'], [16, 'blizzard'], [22, 'mendall']], resist: 'ice', desc: '長い 年月で 体に 結晶が 育った 粘体。' },
  { id: 'yuukarin', name: 'ユーカリン', family: 'beast', rank: 1, model: 'koala', color: '#9a9aa8', base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'mend']], desc: '一日 二十時間 ねている。だいじな 枝は はなさない。' },
  { id: 'kurumin', name: 'クルミン', family: 'beast', rank: 1, model: 'squirrel', color: '#c07030', base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'bite'], [6, 'rush'], [14, 'harden']], desc: 'ほっぺに 木の実を つめこんで 冬に そなえる。' },
  { id: 'makihitsuji', name: 'マキヒツジ', family: 'beast', rank: 2, model: 'ram', color: '#8a7058', base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'harden'], [16, 'rush']], desc: 'まいた 角で なんども 頭突きを くりかえす。' },
  { id: 'kusaitachi', name: 'クサイタチ', family: 'beast', rank: 2, model: 'skunk', color: '#2a2a34', tints: { p: '#e08aa0' }, base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'bite'], [8, 'venom'], [16, 'lullaby']], desc: 'しっぽを 上げたら にげたほうが いい。' },
  { id: 'kangarun', name: 'カンガルン', family: 'beast', rank: 3, model: 'kangaroo', color: '#c08a50', base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'tackle'], [9, 'rush'], [17, 'rouse']], desc: 'ふくろの 子どもを まもるため ボクシングを おぼえた。' },
  { id: 'kabadon', name: 'カバドン', family: 'beast', rank: 3, model: 'hippo', color: '#9a7a90', tints: { p: '#e08090' }, base: s(24, 9, 14, 16, 7, 12), skills: [[1, 'bite'], [9, 'tide'], [17, 'quake']], desc: '大きな 口で なんでも ひとのみ。' },
  { id: 'yoroisai', name: 'ヨロイサイ', family: 'beast', rank: 4, model: 'rhino', color: '#8a8a90', base: s(22, 8, 28, 20, 20, 10), skills: [[1, 'tackle'], [8, 'harden'], [16, 'rush'], [22, 'quake']], weak: 'ice', desc: 'よろいの 皮と 一本角で まっすぐ つっこむ。' },
  { id: 'kiwin', name: 'キウイン', family: 'flyer', rank: 1, model: 'kiwi', color: '#8a6a40', base: s(10, 7, 9, 9, 8, 8), skills: [[1, 'tackle'], [6, 'harden'], [14, 'spores']], desc: 'とべない 小鳥。長い くちばしで 土の 虫を さがす。' },
  { id: 'oohashi', name: 'オオハシ', family: 'flyer', rank: 2, model: 'toucan', color: '#2a2a30', tints: { p: '#f0a020' }, base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'tackle'], [8, 'kamaitachi'], [16, 'ember']], desc: '自分の 体より 目立つ くちばしが じまん。' },
  { id: 'tokinokoe', name: 'トキノコエ', family: 'flyer', rank: 2, model: 'rooster', color: '#c05a30', tints: { p: '#205a40' }, base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'tackle'], [8, 'warcry'], [16, 'rush']], desc: '朝いちばんに 鳴いて みんなを たたき起こす。' },
  { id: 'hakuchoun', name: 'ハクチョウン', family: 'flyer', rank: 3, model: 'swan', color: '#f4f4f8', tints: { p: '#f08020' }, base: s(13, 17, 10, 11, 13, 18), skills: [[1, 'tide'], [9, 'lullaby'], [17, 'holy']], resist: 'ice', desc: 'しずかな 湖に うかぶ。おこると とても こわい。' },
  { id: 'hagetakan', name: 'ハゲタカン', family: 'flyer', rank: 3, model: 'vulture', color: '#4a3a30', tints: { p: '#e09080' }, base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'bite'], [9, 'drain'], [17, 'kamaitachi']], desc: 'たおれた ものを ずっと 上空から 見はっている。' },
  { id: 'tanpopon', name: 'タンポポン', family: 'plant', rank: 1, model: 'dandelion', color: '#e8e8e0', base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'kamaitachi'], [14, 'spores']], weak: 'fire', desc: 'わた毛に のって どこまでも 旅をする。' },
  { id: 'chuurin', name: 'チューリン', family: 'plant', rank: 1, model: 'tulip', color: '#e04050', base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'tackle'], [6, 'mend'], [14, 'lullaby']], desc: '春の 花だんで いちばん 先に 目をさます。' },
  { id: 'kyabetsun', name: 'キャベツン', family: 'plant', rank: 1, model: 'cabbage', color: '#a0d080', base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'harden'], [14, 'mend']], desc: '何まいも 葉っぱを かさねて 身を まもる。' },
  { id: 'painappun', name: 'パイナップン', family: 'plant', rank: 2, model: 'pineapple', color: '#e0a030', base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'tackle'], [8, 'rush'], [16, 'venom']], desc: 'とげとげの 皮の 下は あまずっぱい。' },
  { id: 'tougarashin', name: 'トウガラシン', family: 'plant', rank: 2, model: 'chili', color: '#d02020', base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'ember'], [8, 'rouse'], [16, 'blaze']], resist: 'fire', weak: 'ice', desc: 'ふれただけで 口から 火が でる ほど からい。' },
  { id: 'bonsai', name: 'ボンサイ', family: 'plant', rank: 3, model: 'bonsai', color: '#3a7a40', tints: { p: '#4a6a90' }, base: s(20, 6, 14, 24, 8, 9), skills: [[1, 'harden'], [9, 'guard'], [17, 'quake']], desc: '百年 手入れされて ようやく しゃべりだした 松。' },
  { id: 'hotarubi', name: 'ホタルビ', family: 'bug', rank: 1, model: 'firefly', color: '#3a3a30', tints: { p: '#e04030' }, base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'spark'], [6, 'mend'], [14, 'lullaby']], desc: '夏の 夜 川べりで しっぽを 光らせる。' },
  { id: 'bunbuka', name: 'ブンブカ', family: 'bug', rank: 1, model: 'mosquito', color: '#4a4a50', tints: { p: '#c02030' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'drain'], [6, 'venom'], [14, 'kamaitachi']], desc: '耳もとで ぶんぶん。気づいた ときには もう おそい。' },
  { id: 'nanafushin', name: 'ナナフシン', family: 'bug', rank: 2, model: 'stickbug', color: '#8a9a50', base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'tackle'], [8, 'lullaby'], [16, 'kamaitachi']], desc: 'じっと していると 枝と みわけが つかない。' },
  { id: 'kaikomaru', name: 'カイコマル', family: 'bug', rank: 2, model: 'silkworm', color: '#f0ece0', base: s(19, 7, 11, 12, 6, 9), skills: [[1, 'tackle'], [8, 'harden'], [16, 'spores']], desc: 'はいた 糸で きれいな まゆを つくる。' },
  { id: 'arijigoku', name: 'アリジゴク', family: 'bug', rank: 3, model: 'antlion', color: '#6a5a40', base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'bite'], [9, 'quake'], [17, 'drain']], desc: 'すりばちの 底で えものが 落ちてくるのを まつ。' },
  { id: 'uparupa', name: 'ウパルパ', family: 'water', rank: 1, model: 'axolotl', color: '#f0b0c0', tints: { p: '#e05080' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'tide'], [14, 'mend']], desc: 'いつも にこにこ。けがを しても すぐ なおる。' },
  { id: 'shinjugai', name: 'シンジュガイ', family: 'water', rank: 2, model: 'clam', color: '#c0a0c8', tints: { p: '#f0a0a0' }, base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'harden'], [16, 'holy']], desc: '口の中で 大きな 真珠を 育てている。' },
  { id: 'oumugain', name: 'オウムガイン', family: 'water', rank: 2, model: 'nautilus', color: '#f0e8d8', tints: { p: '#a05030' }, base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'tide'], [16, 'harden']], desc: '大むかしから すがたを かえずに 生きてきた。' },
  { id: 'sangohime', name: 'サンゴヒメ', family: 'water', rank: 2, model: 'coral', color: '#f07060', base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'mend'], [8, 'tide'], [16, 'guard']], desc: 'あたたかい 海の 小さな 魚たちの すみか。' },
  { id: 'eimanto', name: 'エイマント', family: 'water', rank: 3, model: 'manta', color: '#3a4a6a', base: s(13, 9, 16, 10, 22, 10), skills: [[1, 'tackle'], [9, 'tide'], [17, 'kamaitachi']], desc: '大きな ひれで 海の中を とぶように およぐ。' },
  { id: 'seiuchin', name: 'セイウチン', family: 'water', rank: 3, model: 'walrus', color: '#a07a60', base: s(24, 9, 14, 16, 7, 12), skills: [[1, 'bite'], [9, 'icicle'], [17, 'quake']], resist: 'ice', weak: 'bolt', desc: '長い キバで 氷を わって すすむ。' },
  { id: 'ikkakun', name: 'イッカクン', family: 'water', rank: 4, model: 'narwhal', color: '#8a98a8', base: s(22, 8, 28, 20, 20, 10), skills: [[1, 'tackle'], [8, 'icicle'], [16, 'tide'], [22, 'blizzard']], resist: 'ice', desc: 'ねじれた 一本の キバで 氷の 海を つきすすむ。' },
  { id: 'bakezouri', name: 'バケゾウリ', family: 'spirit', rank: 1, model: 'sandal', color: '#d0b060', tints: { p: '#c03030' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'rush'], [14, 'lullaby']], desc: '百年 はかれた ぞうりに 目と 舌が はえた。' },
  { id: 'kodama', name: 'コダマ', family: 'spirit', rank: 1, model: 'kodama', color: '#f0f0e8', base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'mend'], [6, 'lullaby'], [14, 'holy']], desc: '古い 森で 首を かしげて カタカタ なる 小さな 精。' },
  { id: 'menoshouji', name: 'メノショウジ', family: 'spirit', rank: 2, model: 'shoji', color: '#f0ece0', base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'lullaby'], [8, 'drain'], [16, 'guard']], weak: 'fire', desc: 'あけはなした 部屋を ずっと 見つめている。' },
  { id: 'ittanmomen', name: 'ヒラモメン', family: 'spirit', rank: 3, model: 'cloth', color: '#f4f4f4', base: s(13, 9, 16, 10, 22, 10), skills: [[1, 'kamaitachi'], [9, 'drain'], [17, 'lullaby']], weak: 'fire', desc: '夜空を ひらひら とび 人の 顔に まきつく 布。' },
  { id: 'wanyuudou', name: 'ワニュウドウ', family: 'spirit', rank: 4, model: 'firewheel', color: '#8098e0', tints: { p: '#f0a020' }, base: s(22, 8, 28, 20, 20, 10), skills: [[1, 'ember'], [8, 'rush'], [16, 'blaze'], [22, 'inferno']], resist: 'fire', weak: 'ice', desc: '燃える 車輪に 鬼の 顔。夜の 坂道を ころがりおりる。' },
  { id: 'nuigurumi', name: 'ヌイグルミ', family: 'material', rank: 1, model: 'teddy', color: '#c09060', tints: { p: '#e04040', q: '#60a0e0' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'mend']], desc: 'すてられた ぬいぐるみが 持ち主を さがして 歩く。' },
  { id: 'jishakun', name: 'ジシャクン', family: 'material', rank: 1, model: 'magnet', color: '#d03030', tints: { p: '#3050d0' }, base: s(13, 4, 9, 15, 5, 6), skills: [[1, 'tackle'], [6, 'spark'], [14, 'harden']], desc: 'くぎや ねじを くっつけて あつめるのが しゅみ。' },
  { id: 'komawari', name: 'コマワリ', family: 'material', rank: 1, model: 'top', color: '#f0e0b0', tints: { p: '#d03030' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'kamaitachi'], [14, 'rush']], desc: '回っている あいだは だれにも まけない。' },
  { id: 'hatodokei', name: 'ハトドケイ', family: 'material', rank: 2, model: 'cuckoo', color: '#8a5a30', tints: { p: '#f0e060' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'lullaby'], [8, 'spark'], [16, 'mend']], desc: '時間に なると 小鳥が とびだして 歌う。' },
  { id: 'yukinotama', name: 'ユキノタマ', family: 'material', rank: 2, model: 'snowglobe', color: '#d0f0ff', tints: { p: '#8a5a30' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'icicle'], [8, 'mend'], [16, 'lullaby']], resist: 'ice', weak: 'fire', desc: 'ふると 中の 小さな 町に 雪が ふる。' },
  { id: 'takoage', name: 'タコアゲ', family: 'material', rank: 2, model: 'kite', color: '#f0e8d0', tints: { p: '#e04040', q: '#4070e0' }, base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'tackle'], [8, 'kamaitachi'], [16, 'spark']], weak: 'fire', desc: '糸が 切れて 自由に なった 凧。' },
  { id: 'kanatoko', name: 'カナトコ', family: 'material', rank: 3, model: 'anvil', color: '#5a5a64', base: s(20, 6, 14, 24, 8, 9), skills: [[1, 'tackle'], [9, 'harden'], [17, 'ember']], resist: 'fire', weak: 'bolt', desc: 'かじやで 何千回も たたかれて 心を もった。' },
  { id: 'tongaribou', name: 'トンガリボウ', family: 'fiend', rank: 1, model: 'gnome', color: '#4a70b0', tints: { p: '#d03030', s: '#b090e0' }, base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'tackle'], [6, 'spark'], [14, 'mend']], desc: '森の 地下で ランタンを さげて 宝を さがす 小人。' },
  { id: 'ayatsuri', name: 'アヤツリ', family: 'fiend', rank: 2, model: 'marionette', color: '#a0b4e0', tints: { p: '#a03050' }, base: s(12, 9, 11, 11, 10, 10), skills: [[1, 'tackle'], [8, 'lullaby'], [16, 'drain']], desc: 'だれかの 見えない 手に あやつられて おどる。' },
  { id: 'jinba', name: 'ジンバ', family: 'fiend', rank: 3, model: 'centaur', color: '#8a5a3a', tints: { p: '#a03030', s: '#7ca8d8' }, base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'tackle'], [9, 'kamaitachi'], [17, 'rush']], desc: '上半身は 人、下半身は 馬。弓の 名手。' },
  { id: 'haapia', name: 'ハーピア', family: 'fiend', rank: 3, model: 'harpy', color: '#7a6a9a', tints: { p: '#e0e0e0', s: '#ec98c4' }, base: s(13, 9, 16, 10, 22, 10), skills: [[1, 'kamaitachi'], [9, 'lullaby'], [17, 'drain']], desc: '歌で 旅人を まよわせる 鳥の 魔女。' },
  { id: 'kaizokuou', name: 'カイゾクオウ', family: 'fiend', rank: 4, model: 'pirate', color: '#4a3a6a', tints: { s: '#78c0a0' }, base: s(22, 8, 28, 20, 20, 10), skills: [[1, 'tackle'], [8, 'warcry'], [16, 'tide'], [22, 'sweep']], desc: '七つの 海を あらした 船長の なれのはて。' },
  { id: 'kaminarioni', name: 'カミナリオニ', family: 'fiend', rank: 4, model: 'thunderoni', color: '#4a90e0', tints: { p: '#d0a040' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'spark'], [8, 'warcry'], [16, 'thunder'], [22, 'sweep']], resist: 'bolt', desc: '背中の 太鼓を たたくと 空に 雷が なる。' },
  { id: 'kamereon', name: 'カメレオン', family: 'dragon', rank: 1, model: 'chameleon', color: '#60c060', tints: { l: '#c8f0a0', p: '#e0a020', q: '#e85060' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'bite'], [14, 'lullaby']], desc: 'まわりの 色に とけこむ 小さな 竜。' },
  { id: 'puteran', name: 'プテラン', family: 'dragon', rank: 2, model: 'ptera', color: '#9a7a5a', tints: { l: '#e8d4b0', p: '#c06040' }, base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'bite'], [8, 'kamaitachi'], [16, 'rush']], desc: '皮の つばさで 崖の 上から まいおりる。' },
  { id: 'kubinagaryu', name: 'ナガクビ', family: 'dragon', rank: 3, model: 'plesio', color: '#4a7a8a', tints: { l: '#d0e4dc', q: '#3a78b0' }, base: s(16, 12, 14, 14, 13, 13), skills: [[1, 'bite'], [9, 'tide'], [17, 'icicle']], desc: 'みずうみの 底に すむと うわさの 長い 首の 竜。' },
  { id: 'hokakeryu', name: 'ホカケリュウ', family: 'dragon', rank: 3, model: 'spino', color: '#6a7a5a', tints: { l: '#dcd8b0', p: '#c05030' }, base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'bite'], [9, 'tide'], [17, 'sweep']], desc: '背中の 帆で 風を うけて 川を くだる 竜。' },
  { id: 'haryuu', name: 'ハリュウ', family: 'dragon', rank: 4, model: 'crystaldragon', color: '#6a6a90', tints: { l: '#c8c8e8', p: '#a0e0ff', q: '#c8a0ff' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'bite'], [8, 'icicle'], [16, 'holy'], [22, 'blizzard']], resist: 'ice', desc: '背中の 結晶で 光を あつめる 竜。' },
  { id: 'kazanryu', name: 'カザンリュウ', family: 'dragon', rank: 5, model: 'volcanodragon', color: '#4a3a38', tints: { l: '#8a5a48' }, base: s(31, 11, 39, 28, 28, 14), skills: [[1, 'bite'], [6, 'blaze'], [12, 'quake'], [20, 'inferno']], resist: 'fire', weak: 'ice', desc: '背中に 火山を せおう 大地の 竜。ねむると 噴火する。' },
  // --- まだまだ新しい原種 ---
  { id: 'meruton', name: 'メルトン', family: 'slime', rank: 1, model: 'icecream', color: '#f4e8d8', tints: { p: '#ff70a0', q: '#c04060' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'mend'], [14, 'icicle']], weak: 'fire', desc: 'あつい 日は すぐに とけて 小さくなる。' },
  { id: 'tarezeri', name: 'タレゼリ', family: 'slime', rank: 2, model: 'drip', color: '#80c070', base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'drain'], [8, 'venom'], [16, 'lullaby']], desc: '洞窟の 天井から たれて 下を 通る ものを まつ。' },
  { id: 'onsen', name: 'オンセン', family: 'slime', rank: 1, model: 'onsen', color: '#f0c0a0', tints: { p: '#a0d8f0' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'mend'], [6, 'tide'], [14, 'lullaby']], desc: 'おけの お湯に つかって いつも ごきげん。' },
  { id: 'kasanezeri', name: 'カサネゼリ', family: 'slime', rank: 2, model: 'stackslime', color: '#60c0f0', tints: { p: '#f0a040', q: '#e070c0' }, base: s(12, 9, 11, 11, 10, 10), skills: [[1, 'tackle'], [8, 'harden'], [16, 'mend']], desc: '三びきで 一つ。いちばん 上が いばっている。' },
  { id: 'amedama', name: 'アメダマ', family: 'slime', rank: 1, model: 'candy', color: '#e05070', tints: { p: '#f0e070' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'rush'], [14, 'lullaby']], desc: 'つつみ紙を ひらひら させて ころがる。' },
  { id: 'rabaran', name: 'ラバラン', family: 'slime', rank: 3, model: 'lavalamp', color: '#ff7040', base: s(13, 17, 10, 11, 13, 18), skills: [[1, 'ember'], [9, 'blaze'], [17, 'lullaby']], resist: 'fire', weak: 'ice', desc: 'ガラスの 中で あかい 体が ゆっくり のぼりおり する。' },
  { id: 'shizukukan', name: 'シズクカン', family: 'slime', rank: 2, model: 'splash', color: '#f0f0f8', base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'tide'], [8, 'kamaitachi'], [16, 'mend']], desc: 'しずくが おちた 一瞬の かたちの まま 生きている。' },
  { id: 'naminoko', name: 'ナミノコ', family: 'slime', rank: 3, model: 'wave', color: '#3080d0', base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'tide'], [9, 'rush'], [17, 'icicle']], weak: 'bolt', desc: '浜辺に うちよせては 足を さらっていく。' },
  { id: 'awaawa', name: 'アワアワ', family: 'slime', rank: 1, model: 'foam', color: '#f4f8ff', tints: { p: '#c0e8ff', q: '#e07090' }, base: s(13, 4, 9, 15, 5, 6), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'mend']], desc: 'せっけんの あわ。さわると つるつる すべる。' },
  { id: 'hanjuku', name: 'ハンジュク', family: 'slime', rank: 1, model: 'eggslime', color: '#f0b020', tints: { p: '#e8e8f0', q: '#f0a0a0' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'mend'], [14, 'harden']], desc: '黄身が とろりと こぼれそうで こぼれない。' },
  { id: 'sasakui', name: 'ササクイ', family: 'beast', rank: 3, model: 'panda', color: '#f4f4f4', base: s(24, 9, 14, 16, 7, 12), skills: [[1, 'bite'], [9, 'mend'], [17, 'quake']], desc: '一日中 竹を かじって ほとんど 動かない。' },
  { id: 'araima', name: 'アライマ', family: 'beast', rank: 1, model: 'raccoon', color: '#8a8070', tints: { p: '#80b0e0' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'bite'], [6, 'tide'], [14, 'rush']], desc: 'なんでも 水で あらってから 食べる。' },
  { id: 'shikanoou', name: 'シカノオウ', family: 'beast', rank: 3, model: 'stag', color: '#b07a48', base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'tackle'], [9, 'rush'], [17, 'holy']], desc: '枝わかれした 角は 森の 王の しるし。' },
  { id: 'saruboo', name: 'サルボウ', family: 'beast', rank: 1, model: 'monkey', color: '#a07050', base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'rush'], [14, 'lullaby']], desc: 'しっぽで 枝に ぶらさがって 木の実を ねらう。' },
  { id: 'munetataki', name: 'ムネタタキ', family: 'beast', rank: 4, model: 'gorilla', color: '#3a3a40', base: s(22, 8, 28, 20, 20, 10), skills: [[1, 'tackle'], [8, 'warcry'], [16, 'rush'], [22, 'quake']], desc: '胸を たたく 音は 森の むこうまで ひびく。' },
  { id: 'ushimoo', name: 'ウシモー', family: 'beast', rank: 2, model: 'cow', color: '#f4f4f0', tints: { p: '#f0a0b0', q: '#f0a0b0' }, base: s(19, 7, 11, 12, 6, 9), skills: [[1, 'tackle'], [8, 'mend'], [16, 'rush']], desc: 'のんびり 草を はむ。首の 鈴が いつも なっている。' },
  { id: 'butamaru', name: 'ブタマル', family: 'beast', rank: 1, model: 'pig', color: '#f0a8b0', tints: { p: '#e07890' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'rush'], [14, 'harden']], desc: '鼻で 土を ほって おいしい きのこを さがす。' },
  { id: 'inumaru', name: 'イヌマル', family: 'beast', rank: 1, model: 'dog', color: '#d09050', base: s(10, 7, 9, 9, 8, 8), skills: [[1, 'bite'], [6, 'rush'], [14, 'warcry']], desc: 'しっぽを ぶんぶん ふって 主人に ついてくる。' },
  { id: 'arikui', name: 'アリクイ', family: 'beast', rank: 2, model: 'anteater', color: '#8a7a68', base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'tackle'], [8, 'drain'], [16, 'rush']], desc: '長い 舌で アリの 巣を まるごと たいらげる。' },
  { id: 'kapibaran', name: 'カピバラン', family: 'beast', rank: 2, model: 'capybara', color: '#9a7050', tints: { p: '#f0c040' }, base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'mend'], [16, 'tide']], desc: 'いつも おだやか。頭に 小鳥が すみついている。' },
  { id: 'waon', name: 'ワオン', family: 'beast', rank: 1, model: 'lemur', color: '#a0a0a8', base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'holy']], desc: 'しましまの しっぽを 立てて 朝日を あびる。' },
  { id: 'manmon', name: 'マンモン', family: 'beast', rank: 4, model: 'mammoth', color: '#8a5a3a', base: s(27, 8, 19, 31, 10, 12), skills: [[1, 'tackle'], [8, 'icicle'], [16, 'quake'], [22, 'blizzard']], resist: 'ice', weak: 'fire', desc: '氷の 時代から 生きのびた 毛むくじゃらの 巨獣。' },
  { id: 'gaagaa', name: 'ガアガア', family: 'flyer', rank: 1, model: 'duck', color: '#f0f0e8', tints: { p: '#208050' }, base: s(10, 7, 9, 9, 8, 8), skills: [[1, 'tackle'], [6, 'tide'], [14, 'kamaitachi']], desc: '池で ぷかぷか。歩くと おしりを ふる。' },
  { id: 'chunsuke', name: 'チュンスケ', family: 'flyer', rank: 1, model: 'sparrow', color: '#a07048', base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'kamaitachi'], [14, 'lullaby']], desc: '朝から 屋根の 上で チュンチュン さわがしい。' },
  { id: 'hatomame', name: 'ハトマメ', family: 'flyer', rank: 1, model: 'pigeon', color: '#8a90a0', tints: { p: '#40a080', q: '#b070c0' }, base: s(10, 7, 9, 9, 8, 8), skills: [[1, 'tackle'], [6, 'kamaitachi'], [14, 'mend']], desc: '首を ふりふり 豆を さがして 歩く。' },
  { id: 'kamomen', name: 'カモメン', family: 'flyer', rank: 2, model: 'gull', color: '#f4f4f8', base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'kamaitachi'], [8, 'tide'], [16, 'rush']], weak: 'bolt', desc: '港の 船に ついてきて 魚を ねだる。' },
  { id: 'saginomi', name: 'サギノミ', family: 'flyer', rank: 2, model: 'heron', color: '#e8ecf0', base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'tackle'], [8, 'kamaitachi'], [16, 'tide']], desc: '一本足で じっと 立ち 魚を ひと突きに する。' },
  { id: 'nijibashi', name: 'ニジバシ', family: 'flyer', rank: 2, model: 'puffin', color: '#2a2a30', tints: { p: '#f07020', q: '#404048' }, base: s(12, 9, 11, 11, 10, 10), skills: [[1, 'tackle'], [8, 'tide'], [16, 'icicle']], desc: '色あざやかな くちばしに 魚を 何びきも くわえる。' },
  { id: 'kawasemin', name: 'カワセミン', family: 'flyer', rank: 1, model: 'kingfisher', color: '#2090e0', tints: { p: '#f08030' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'tide'], [14, 'kamaitachi']], desc: '青い 弾丸のように 川へ とびこむ。' },
  { id: 'musasabin', name: 'ムササビン', family: 'flyer', rank: 2, model: 'flysquirrel', color: '#8a6a50', tints: { p: '#f0b0a8' }, base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'kamaitachi'], [8, 'rush'], [16, 'lullaby']], desc: '体の まくを ひろげて 木から 木へ すべる。' },
  { id: 'nodobukuro', name: 'ノドブクロ', family: 'flyer', rank: 3, model: 'frigate', color: '#2a2a38', tints: { p: '#e02030' }, base: s(24, 9, 14, 16, 7, 12), skills: [[1, 'warcry'], [9, 'kamaitachi'], [17, 'tide']], desc: 'のどの 赤い ふくろを ふくらませて いばる。' },
  { id: 'doodon', name: 'ドードン', family: 'flyer', rank: 2, model: 'dodo', color: '#8a8a98', tints: { p: '#d0c080' }, base: s(19, 7, 11, 12, 6, 9), skills: [[1, 'tackle'], [8, 'harden'], [16, 'mend']], desc: 'とべないし 走るのも おそいが 気に しない。' },
  { id: 'mitsuashi', name: 'ミツアシ', family: 'flyer', rank: 4, model: 'suncrow', color: '#1a1a22', tints: { p: '#ffb020', q: '#ff6020' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'ember'], [8, 'holy'], [16, 'blaze'], [22, 'inferno']], resist: 'fire', weak: 'ice', desc: '三本の 足で 太陽を はこぶと いわれる 鳥。' },
  { id: 'ninjan', name: 'ニンジャン', family: 'plant', rank: 1, model: 'carrot', color: '#f08020', tints: { p: '#e03030' }, base: s(11, 4, 13, 10, 10, 5), skills: [[1, 'tackle'], [6, 'rush'], [14, 'kamaitachi']], desc: 'はちまきを しめて 畑から とびだした。' },
  { id: 'nasubin', name: 'ナスビン', family: 'plant', rank: 1, model: 'eggplant', color: '#6a3080', base: s(13, 4, 9, 15, 5, 6), skills: [[1, 'tackle'], [6, 'harden'], [14, 'lullaby']], desc: 'いつも ねむそうな 顔で ごろごろ している。' },
  { id: 'tomaton', name: 'トマトン', family: 'plant', rank: 1, model: 'tomato', color: '#e03020', base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'mend'], [14, 'spores']], desc: 'ぶつかると はじけそうなほど みずみずしい。' },
  { id: 'toumoron', name: 'トウモロン', family: 'plant', rank: 2, model: 'corn', color: '#f0d040', tints: { p: '#e0c080' }, base: s(12, 9, 11, 11, 10, 10), skills: [[1, 'tackle'], [8, 'ember'], [16, 'harden']], desc: '火に あたると ポンと はじけて おどろく。' },
  { id: 'suikan', name: 'スイカン', family: 'plant', rank: 2, model: 'watermelon', color: '#308040', tints: { p: '#f04050' }, base: s(19, 7, 11, 12, 6, 9), skills: [[1, 'tackle'], [8, 'tide'], [16, 'rush']], desc: 'ころがって 体当たり。中は 甘くて 赤い。' },
  { id: 'ichigon', name: 'イチゴン', family: 'plant', rank: 1, model: 'strawberry', color: '#e02840', tints: { p: '#e02840', q: '#ffa0b0' }, base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'mend'], [6, 'lullaby'], [14, 'spores']], desc: 'つぶつぶの そばかすを 気に している。' },
  { id: 'daikon', name: 'ダイコン', family: 'plant', rank: 2, model: 'daikon', color: '#f4f4ec', base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'tackle'], [8, 'rush'], [16, 'icicle']], desc: '二本の 足で 畑から ぬけだし けりを くりだす。' },
  { id: 'asagaon', name: 'アサガオン', family: 'plant', rank: 2, model: 'asagao', color: '#5060e0', tints: { p: '#f0f0ff' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'lullaby'], [8, 'mend'], [16, 'holy']], desc: '朝だけ 花を ひらき 昼には ねむってしまう。' },
  { id: 'igaguri', name: 'イガグリ', family: 'plant', rank: 1, model: 'chestnut', color: '#7a8a40', tints: { p: '#8a4a20', q: '#c08050' }, base: s(13, 4, 9, 15, 5, 6), skills: [[1, 'tackle'], [6, 'harden'], [14, 'venom']], desc: 'とげとげの いがの 中で つやつやの 実が 光る。' },
  { id: 'sayamame', name: 'サヤマメ', family: 'plant', rank: 1, model: 'peapod', color: '#70b040', base: s(10, 7, 9, 9, 8, 8), skills: [[1, 'tackle'], [6, 'mend'], [14, 'harden']], desc: '三つ子の まめが いつも いっしょ。' },
  { id: 'yanagi', name: 'ヤナギ', family: 'plant', rank: 3, model: 'willow', color: '#80a060', tints: { p: '#f0e060' }, base: s(13, 17, 10, 11, 13, 18), skills: [[1, 'drain'], [9, 'lullaby'], [17, 'tide']], desc: '川べりで 枝を ゆらし 夜に 人を まねく。' },
  { id: 'oohanabira', name: 'オオハナビラ', family: 'plant', rank: 4, model: 'rafflesia', color: '#b03030', tints: { p: '#f0e0c0' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'venom'], [8, 'spores'], [16, 'drain'], [22, 'mendall']], weak: 'fire', desc: 'とても 大きな 花。においで えものを よぶ。' },
  { id: 'koorogin', name: 'コオロギン', family: 'bug', rank: 1, model: 'cricket', color: '#4a3a28', base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'lullaby'], [6, 'tackle'], [14, 'kamaitachi']], desc: '秋の 夜 はねを こすって 歌を かなでる。' },
  { id: 'amenbon', name: 'アメンボン', family: 'bug', rank: 1, model: 'strider', color: '#4a4a40', tints: { p: '#80b0e0' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tide'], [6, 'kamaitachi'], [14, 'rush']], desc: '長い 足で 水の 上を すいすい すべる。' },
  { id: 'mimizun', name: 'ミミズン', family: 'bug', rank: 1, model: 'earthworm', color: '#c07070', tints: { p: '#f0a0b0' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'mend'], [14, 'quake']], desc: '土を たがやす はたらきもの。' },
  { id: 'tamamushin', name: 'タマムシン', family: 'bug', rank: 2, model: 'jewelbeetle', color: '#30a060', tints: { p: '#e04070' }, base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'harden'], [16, 'holy']], desc: '見る 角度で 色が かわる 宝石の 背中。' },
  { id: 'zoumushin', name: 'ゾウムシン', family: 'bug', rank: 2, model: 'weevil', color: '#6a5040', base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'harden'], [16, 'drain']], desc: '長い 鼻で 木の実に 穴を あける。' },
  { id: 'gengorou', name: 'ゲンゴロウ', family: 'bug', rank: 2, model: 'diver', color: '#2a3a2a', tints: { p: '#e0c040' }, base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'tackle'], [8, 'tide'], [16, 'bite']], desc: 'うしろ足を オールに して 水の中を 泳ぐ。' },
  { id: 'sanyou', name: 'サンヨウ', family: 'bug', rank: 3, model: 'trilobite', color: '#7a6a58', tints: { p: '#e0c040' }, base: s(20, 6, 14, 24, 8, 9), skills: [[1, 'harden'], [9, 'tide'], [17, 'quake']], desc: '大むかしの 海の 底から よみがえった 虫。' },
  { id: 'hachinosu', name: 'ハチノス', family: 'bug', rank: 3, model: 'hive', color: '#c0a070', tints: { p: '#f0c020' }, base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'venom'], [9, 'kamaitachi'], [17, 'rush']], desc: '巣ごと 動きだした ハチの 群れ。たたくと 大さわぎ。' },
  { id: 'kareha', name: 'カレハ', family: 'bug', rank: 2, model: 'deadleaf', color: '#a07840', base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'lullaby'], [8, 'spores'], [16, 'kamaitachi']], weak: 'fire', desc: '落ち葉に そっくり。ふまれても 気づかれない。' },
  { id: 'arinohaha', name: 'アリノハハ', family: 'bug', rank: 4, model: 'termitequeen', color: '#f0e4c8', tints: { p: '#c08040' }, base: s(32, 11, 19, 21, 9, 15), skills: [[1, 'mend'], [8, 'venom'], [16, 'guard'], [22, 'mendall']], desc: '巨大な 体で 毎日 たまごを うみつづける 女王。' },
  { id: 'ootsuno', name: 'オオツノ', family: 'bug', rank: 4, model: 'hercules', color: '#2a2a2a', tints: { p: '#c0a060' }, base: s(22, 8, 28, 20, 20, 10), skills: [[1, 'tackle'], [8, 'harden'], [16, 'rush'], [22, 'quake']], desc: '上下の 大角で なんでも はさんで 投げとばす。' },
  { id: 'rakkon', name: 'ラッコン', family: 'water', rank: 1, model: 'seaotter', color: '#7a5a40', tints: { p: '#e0a0a0' }, base: s(10, 7, 9, 9, 8, 8), skills: [[1, 'tackle'], [6, 'tide'], [14, 'harden']], desc: 'おなかの 上で 石を つかって 貝を わる。' },
  { id: 'irukan', name: 'イルカン', family: 'water', rank: 2, model: 'dolphin', color: '#7090b0', base: s(10, 7, 13, 8, 17, 8), skills: [[1, 'tide'], [8, 'rush'], [16, 'mend']], desc: 'かしこくて 人なつこい。歌うように 鳴く。' },
  { id: 'umiushin', name: 'ウミウシン', family: 'water', rank: 1, model: 'seaslug', color: '#f0f0f8', tints: { p: '#f0a020', q: '#3050e0' }, base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'venom'], [6, 'tide'], [14, 'mend']], desc: 'ひらひらの 体に あざやかな もよう。' },
  { id: 'yadokarin', name: 'ヤドカリン', family: 'water', rank: 1, model: 'hermit', color: '#e07050', tints: { p: '#e0c0a0', q: '#a06040' }, base: s(13, 4, 9, 15, 5, 6), skills: [[1, 'tackle'], [6, 'harden'], [14, 'tide']], desc: '体が 大きくなると 新しい 貝を さがす。' },
  { id: 'higeebiou', name: 'ヒゲエビオウ', family: 'water', rank: 4, model: 'lobster', color: '#c03020', tints: { p: '#f0c080' }, base: s(27, 8, 19, 31, 10, 12), skills: [[1, 'tackle'], [8, 'harden'], [16, 'tide'], [22, 'sweep']], desc: '長い ひげと 重い よろい。海の 底の 王さま。' },
  { id: 'hiramen', name: 'ヒラメン', family: 'water', rank: 2, model: 'flatfish', color: '#a08a60', base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'tide'], [16, 'lullaby']], desc: '砂に かくれて 両目だけ 上に 出している。' },
  { id: 'kajikin', name: 'カジキン', family: 'water', rank: 3, model: 'swordfish', color: '#304a78', tints: { p: '#3050a0' }, base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'tide'], [9, 'rush'], [17, 'kamaitachi']], desc: '剣のような 口で 海を つらぬく はやわざ。' },
  { id: 'wanio', name: 'ワニオ', family: 'water', rank: 3, model: 'crocodile', color: '#4a6a40', base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'bite'], [9, 'tide'], [17, 'quake']], desc: '大きな 口で かみついたら はなさない。' },
  { id: 'isogin', name: 'イソギン', family: 'water', rank: 1, model: 'anemone', color: '#e05070', tints: { p: '#f06080', q: '#f08020' }, base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'venom'], [6, 'tide'], [14, 'lullaby']], desc: 'ゆらゆら ゆれる 手で 小魚を まもっている。' },
  { id: 'namakon', name: 'ナマコン', family: 'water', rank: 1, model: 'seacucumber', color: '#5a4a40', tints: { p: '#f0e0c0' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'mend'], [14, 'harden']], desc: '海の 底で ずっと ごろごろ。切っても また 生える。' },
  { id: 'shiirakan', name: 'シーラカン', family: 'water', rank: 3, model: 'coelacanth', color: '#3a4a7a', tints: { p: '#40c0e0' }, base: s(20, 6, 14, 24, 8, 9), skills: [[1, 'tide'], [9, 'harden'], [17, 'bite']], desc: '四億年 すがたを かえずに 生きてきた 魚。' },
  { id: 'ningyo', name: 'ニンギョ', family: 'water', rank: 3, model: 'mermaid', color: '#40a0a0', tints: { p: '#f0a0c0', q: '#e06040', s: '#b8a0f0' }, base: s(13, 17, 10, 11, 13, 18), skills: [[1, 'tide'], [9, 'lullaby'], [17, 'mend']], weak: 'bolt', desc: '岩の 上で 歌い 船を まよわせる。' },
  { id: 'sunekosuri', name: 'スネコスリ', family: 'spirit', rank: 1, model: 'sunekosuri', color: '#a0a0a8', tints: { p: '#f0a0b0' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'rush']], desc: '雨の 夜 足もとに すりよって 歩くのを じゃまする。' },
  { id: 'zashikiko', name: 'ザシキコ', family: 'spirit', rank: 1, model: 'zashikiko', color: '#d03040', tints: { p: '#e03030', q: '#3060c0', s: '#a0c4f0' }, base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'holy'], [6, 'mend'], [14, 'lullaby']], desc: 'この子が すむ 家は 栄えると いわれる。' },
  { id: 'kakinosei', name: 'カキノセイ', family: 'spirit', rank: 1, model: 'kakinosei', color: '#f07820', base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'mend'], [14, 'drain']], desc: 'とりのこされた 柿が 顔を もってしまった。' },
  { id: 'azukiarai', name: 'アズキアライ', family: 'spirit', rank: 2, model: 'azukiarai', color: '#8a8070', tints: { p: '#a02020', s: '#70c0b0' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'tide'], [8, 'lullaby'], [16, 'drain']], desc: '川で ショキショキ 豆を あらう 音だけが きこえる。' },
  { id: 'akaname', name: 'アカナメ', family: 'spirit', rank: 2, model: 'akaname', color: '#c04030', base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'drain'], [8, 'venom'], [16, 'bite']], desc: '夜中に よごれた ふろばを なめに くる。' },
  { id: 'tenome', name: 'テノメ', family: 'spirit', rank: 2, model: 'tenome', color: '#706070', tints: { p: '#e03030', s: '#90b860' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'drain'], [8, 'lullaby'], [16, 'holy']], desc: '手のひらの 目で じっと こちらを 見ている。' },
  { id: 'konaki', name: 'コナキ', family: 'spirit', rank: 2, model: 'konaki', color: '#b0a070', tints: { p: '#80c0f0', s: '#8898d0' }, base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'harden'], [8, 'lullaby'], [16, 'quake']], desc: 'だきあげると 石のように 重くなる。' },
  { id: 'gakubuchi', name: 'ガクブチ', family: 'spirit', rank: 2, model: 'gakubuchi', color: '#6a4a30', tints: { p: '#e0b040', q: '#a03050', s: '#90c890' }, base: s(12, 9, 11, 11, 10, 10), skills: [[1, 'drain'], [8, 'lullaby'], [16, 'guard']], desc: '絵の中の 女の人の 目が どこまでも ついてくる。' },
  { id: 'yukionna', name: 'ユキオンナ', family: 'spirit', rank: 3, model: 'yukionna', color: '#f0f4ff', tints: { p: '#80b0e0', q: '#80d0ff' }, base: s(13, 17, 10, 11, 13, 18), skills: [[1, 'icicle'], [9, 'blizzard'], [17, 'lullaby']], resist: 'ice', weak: 'fire', desc: 'ふぶきの 夜に あらわれ 旅人を こおらせる。' },
  { id: 'nurari', name: 'ヌラリ', family: 'spirit', rank: 3, model: 'nurari', color: '#6a5a80', tints: { p: '#d0a040', s: '#a8c878' }, base: s(13, 17, 10, 11, 13, 18), skills: [[1, 'lullaby'], [9, 'drain'], [17, 'guard']], desc: 'いつのまにか 家に あがりこみ お茶を のんでいる。' },
  { id: 'kubinashi', name: 'クビナシキシ', family: 'spirit', rank: 4, model: 'headless', color: '#3a3a48', tints: { p: '#80f0ff', q: '#ffffff' }, base: s(22, 8, 28, 20, 20, 10), skills: [[1, 'drain'], [8, 'rush'], [16, 'sweep'], [22, 'warcry']], weak: 'heal', desc: 'じぶんの 首を かかえて 夜の 道を さまよう 騎士。' },
  { id: 'kendaman', name: 'ケンダマン', family: 'material', rank: 1, model: 'kendama', color: '#d0a060', tints: { p: '#e03030' }, base: s(11, 4, 13, 10, 10, 5), skills: [[1, 'tackle'], [6, 'rush'], [14, 'harden']], desc: '玉を あたまに のせると 元気が でる。' },
  { id: 'toosutan', name: 'トースタン', family: 'material', rank: 1, model: 'toaster', color: '#c0c4cc', tints: { p: '#e0b060', q: '#8a5020' }, base: s(10, 7, 9, 9, 8, 8), skills: [[1, 'ember'], [6, 'tackle'], [14, 'harden']], resist: 'fire', desc: '朝に なると パンを とばして 起こしてくる。' },
  { id: 'kokeshin', name: 'コケシン', family: 'material', rank: 1, model: 'kokeshi', color: '#e8d0a0', tints: { p: '#e03040', q: '#3060c0' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'lullaby'], [14, 'mend']], desc: 'ゆらゆら ゆれて 子どもを ねかしつける。' },
  { id: 'posuton', name: 'ポストン', family: 'material', rank: 2, model: 'mailbox', color: '#d02020', tints: { p: '#f0e060' }, base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'harden'], [16, 'guard']], desc: '手紙を 食べると その 中身が わかるらしい。' },
  { id: 'denwan', name: 'デンワン', family: 'material', rank: 2, model: 'telephone', color: '#2a2a30', base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'spark'], [8, 'lullaby'], [16, 'thunder']], resist: 'bolt', desc: 'ジリリと 鳴っても 出ては いけない。' },
  { id: 'tourou', name: 'トウロウ', family: 'material', rank: 2, model: 'stonelantern', color: '#9a9a90', tints: { p: '#ffb020', q: '#ff6020' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'ember'], [8, 'guard'], [16, 'holy']], desc: '庭の 石灯籠に 火の 精が すみついた。' },
  { id: 'bikkuribako', name: 'ビックリバコ', family: 'material', rank: 2, model: 'jackbox', color: '#40a0e0', tints: { p: '#f0c040', q: '#e03030' }, base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'tackle'], [8, 'rush'], [16, 'warcry']], desc: 'ふたを あけると いきなり とびだす。' },
  { id: 'ireko', name: 'イレコ', family: 'material', rank: 2, model: 'matryoshka', color: '#d03030', tints: { p: '#f0c040', q: '#3070d0', s: '#98d8a0' }, base: s(19, 7, 11, 12, 6, 9), skills: [[1, 'mend'], [8, 'guard'], [16, 'harden']], desc: '中に 何びきも 自分が 入っている。' },
  { id: 'chikuon', name: 'チクオン', family: 'material', rank: 3, model: 'gramophone', color: '#8a5a30', tints: { p: '#e0b040', q: '#a07020' }, base: s(13, 17, 10, 11, 13, 18), skills: [[1, 'lullaby'], [9, 'spark'], [17, 'warcry']], desc: '古い 歌を 大音量で ながしつづける。' },
  { id: 'tsurigane', name: 'ツリガネ', family: 'material', rank: 3, model: 'templebell', color: '#6a5a40', tints: { p: '#c0a040' }, base: s(20, 6, 14, 24, 8, 9), skills: [[1, 'harden'], [9, 'holy'], [17, 'quake']], weak: 'bolt', desc: '一つ つくと 百の なやみが きえると いう。' },
  { id: 'maken', name: 'マケン', family: 'material', rank: 3, model: 'livingsword', color: '#c0c8d0', tints: { p: '#e0b040', q: '#a040e0' }, base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'kamaitachi'], [9, 'drain'], [17, 'sweep']], desc: '持ち主を さがして ひとりでに 宙を まう 剣。' },
  { id: 'toudai', name: 'トウダイ', family: 'material', rank: 4, model: 'lighthouse', color: '#d04040', tints: { p: '#fff0a0', q: '#ffe060' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'holy'], [8, 'spark'], [16, 'thunder'], [22, 'mendall']], weak: 'bolt', desc: '夜の 海を てらし 船を みちびく。' },
  { id: 'fuefuki', name: 'フエフキ', family: 'fiend', rank: 1, model: 'faun', color: '#8a6a48', tints: { s: '#88b868' }, base: s(8, 11, 6, 7, 8, 12), skills: [[1, 'lullaby'], [6, 'mend'], [14, 'tackle']], desc: 'ふえの 音で 動物たちを おどらせる。' },
  { id: 'noronoro', name: 'ノロノロ', family: 'fiend', rank: 1, model: 'shambler', color: '#80a070', tints: { p: '#6a5a40', q: '#4a3a30' }, base: s(16, 5, 9, 10, 5, 7), skills: [[1, 'tackle'], [6, 'drain'], [14, 'venom']], weak: 'heal', desc: 'のろのろ 歩くが どこまでも ついてくる。' },
  { id: 'uranai', name: 'ウラナイ', family: 'fiend', rank: 2, model: 'fortune', color: '#4a3a6a', tints: { p: '#c070ff', q: '#f0f060', s: '#88c890' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'lullaby'], [8, 'holy'], [16, 'spark']], desc: '水晶玉で あなたの 明日を うらなう。' },
  { id: 'renkin', name: 'レンキン', family: 'fiend', rank: 2, model: 'alchemist', color: '#5a6a7a', tints: { p: '#e08020', q: '#40e080', s: '#98d090' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'venom'], [8, 'ember'], [16, 'mend']], desc: '鉄を 金に かえる 研究を つづけている。' },
  { id: 'torimasuku', name: 'トリマスク', family: 'fiend', rank: 2, model: 'beakdoctor', color: '#2a2a34', tints: { p: '#e0d0b0', q: '#e03030' }, base: s(12, 9, 11, 11, 10, 10), skills: [[1, 'venom'], [8, 'mend'], [16, 'drain']], desc: '鳥の 仮面の 医者。病を はらうと いうが…' },
  { id: 'souhei', name: 'ソウヘイ', family: 'fiend', rank: 2, model: 'warmonk', color: '#3a3a48', tints: { p: '#c03030', s: '#80a8e0' }, base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'tackle'], [8, 'sweep'], [16, 'holy']], desc: '長い なぎなたで 寺を まもる 修行者。' },
  { id: 'kemonobito', name: 'ケモノビト', family: 'fiend', rank: 3, model: 'werebeast', color: '#6a5a4a', base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'bite'], [9, 'warcry'], [17, 'rush']], desc: '月を 見ると けものの すがたに かわる。' },
  { id: 'hebigami', name: 'ヘビガミ', family: 'fiend', rank: 3, model: 'snakehair', color: '#a0a070', tints: { p: '#40a040', q: '#f0e040', s: '#a888c8' }, base: s(13, 17, 10, 11, 13, 18), skills: [[1, 'venom'], [9, 'lullaby'], [17, 'drain']], desc: '目を あわせると 石に されて しまう。' },
  { id: 'hashinoshita', name: 'ハシノシタ', family: 'fiend', rank: 3, model: 'troll', color: '#6a8a60', base: s(24, 9, 14, 16, 7, 12), skills: [[1, 'tackle'], [9, 'quake'], [17, 'warcry']], desc: '橋の 下に すみ 通る ものから 通行料を とる。' },
  { id: 'samurai', name: 'サムライ', family: 'fiend', rank: 3, model: 'samurai', color: '#6a2a2a', tints: { p: '#e0b040', s: '#90a8e0' }, base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'tackle'], [9, 'warcry'], [17, 'sweep']], desc: '主を うしなっても 剣の 道を すてない。' },
  { id: 'sufin', name: 'スフィン', family: 'fiend', rank: 4, model: 'sphinx', color: '#d0a860', tints: { p: '#e0b040', q: '#3060c0', s: '#a070c8' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'holy'], [8, 'quake'], [16, 'lullaby'], [22, 'mendall']], desc: 'なぞなぞに 答えられない 者は 通さない。' },
  { id: 'mutsuude', name: 'ムツウデ', family: 'fiend', rank: 4, model: 'sixarm', color: '#c03030', tints: { p: '#e0b040' }, base: s(22, 8, 28, 20, 20, 10), skills: [[1, 'sweep'], [8, 'warcry'], [16, 'blaze'], [22, 'rush']], resist: 'fire', desc: '六本の 腕で 六つの 武器を ふるう 鬼神。' },
  { id: 'yamorin', name: 'ヤモリン', family: 'dragon', rank: 1, model: 'gecko', color: '#9a9a80', tints: { p: '#f0e060' }, base: s(9, 6, 10, 7, 14, 7), skills: [[1, 'tackle'], [6, 'bite'], [14, 'lullaby']], desc: 'かべに はりついて 家を まもる 小さな 竜。' },
  { id: 'erimaki', name: 'エリマキ', family: 'dragon', rank: 1, model: 'frilled', color: '#b08a50', tints: { l: '#f0dcb0', p: '#f08030', q: '#c04020' }, base: s(10, 7, 9, 9, 8, 8), skills: [[1, 'bite'], [6, 'warcry'], [14, 'rush']], desc: 'えりを ひろげて おどかすが じつは 臆病。' },
  { id: 'ishiatama', name: 'イシアタマ', family: 'dragon', rank: 2, model: 'domehead', color: '#7a8a6a', tints: { l: '#d8dcb8', p: '#d8c4a4' }, base: s(16, 5, 11, 18, 6, 7), skills: [[1, 'tackle'], [8, 'harden'], [16, 'rush']], desc: 'かたい 頭で なんでも 頭突き。少し 物わすれが ひどい。' },
  { id: 'rapparyu', name: 'ラッパリュウ', family: 'dragon', rank: 2, model: 'trumpeter', color: '#6a8a70', tints: { l: '#dce4c0', p: '#e06030' }, base: s(10, 13, 8, 9, 10, 14), skills: [[1, 'warcry'], [8, 'tide'], [16, 'mend']], desc: '頭の 管で ラッパのような 声を ひびかせる。' },
  { id: 'kokatori', name: 'コカトリ', family: 'dragon', rank: 2, model: 'cockatrice', color: '#e0d8c0', tints: { p: '#f0c040', q: '#a05068' }, base: s(13, 5, 17, 12, 12, 6), skills: [[1, 'bite'], [8, 'venom'], [16, 'kamaitachi']], desc: 'ニワトリの 頭に ヘビの 体を もつ 竜。' },
  { id: 'hanehebi', name: 'ハネヘビ', family: 'dragon', rank: 3, model: 'featherserpent', color: '#40a070', tints: { l: '#f0eab0', p: '#30b0c0', q: '#f0b030' }, base: s(13, 9, 16, 10, 22, 10), skills: [[1, 'kamaitachi'], [9, 'holy'], [17, 'tide']], desc: '羽毛の つばさで 空を およぐ 神の 使い。' },
  { id: 'umitokage', name: 'ウミトカゲ', family: 'dragon', rank: 3, model: 'mosasaur', color: '#3a5a70', tints: { l: '#c8d8dc', q: '#3a78b0' }, base: s(17, 6, 21, 15, 15, 8), skills: [[1, 'bite'], [9, 'tide'], [17, 'icicle']], weak: 'bolt', desc: '大むかしの 海を 支配していた 大トカゲ。' },
  { id: 'moriryu', name: 'モリリュウ', family: 'dragon', rank: 4, model: 'mossdragon', color: '#6a7a5a', tints: { l: '#c8c498', p: '#f0e060' }, base: s(32, 11, 19, 21, 9, 15), skills: [[1, 'quake'], [8, 'mend'], [16, 'spores'], [22, 'mendall']], weak: 'fire', desc: 'ねむりすぎて 背中に 森が できた 竜。' },
  { id: 'tsukiryu', name: 'ツキリュウ', family: 'dragon', rank: 4, model: 'moondragon', color: '#c0c8e0', tints: { p: '#fff0a0', q: '#7ab8f0' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'icicle'], [8, 'holy'], [16, 'lullaby'], [22, 'blizzard']], resist: 'ice', desc: '三日月に まきつき 夜空を わたる 竜。' },
  { id: 'hourin', name: 'ホウリン', family: 'dragon', rank: 4, model: 'qilin', color: '#e0c060', tints: { l: '#fff4d0', p: '#f07028' }, base: s(17, 22, 13, 15, 17, 24), skills: [[1, 'holy'], [8, 'ember'], [16, 'mendall'], [22, 'thunder']], desc: '平和な 世に だけ あらわれる 聖なる 獣。' },
  { id: 'hoshiryu', name: 'ホシリュウ', family: 'dragon', rank: 5, model: 'stardragon', color: '#20204a', tints: { l: '#8088d0', p: '#fff0a0', q: '#6aa0ff' }, base: s(23, 31, 18, 21, 23, 34), skills: [[1, 'holy'], [6, 'thunder'], [12, 'blizzard'], [20, 'inferno']], desc: '星座を 体に きざんだ 夜空の 竜。' },
  // --- 配合だけの レア: one pair of parents alone makes each (rare: 'pair'), two of those make another ('double'), or a
  // long line of one humble kind does ('line'). What they learn is set by hand (`set`), and nothing of it is dealt out.
  { id: 'opalun', name: 'オパルン', family: 'slime', rank: 4, model: 'opal', color: '#e4dcf0', tints: { p: '#f08ab8', q: '#60c8e0' }, base: s(34, 20, 14, 20, 14, 22), skills: [[1, 'kirameki'], [8, 'hikarinoame'], [16, 'soyokaze'], [22, 'blizzard']], weak: 'dark', resist: 'heal', need: 12, rare: 'pair', set: 'kirameki hikarinoame soyokaze blizzard res_dark allRes healAura', desc: '見る 角度で 色が かわる 宝石の 粘体。まわりを 小さな 石が まわる。' },
  { id: 'gekkoujika', name: 'ゲッコウジカ', family: 'beast', rank: 4, model: 'moondeer', color: '#b8c4e4', tints: { p: '#fff4b0', q: '#a0e8ff' }, base: s(30, 18, 18, 15, 24, 20), skills: [[1, 'koorinokiba'], [8, 'hayategiri'], [16, 'lullaby'], [22, 'hyoujin']], resist: 'ice', need: 12, rare: 'pair', set: 'koorinokiba hayategiri lullaby hyoujin swift foresight mreturn', desc: '水晶の つのに 満月を のせて 歩く 鹿。通った 道は しばらく 光っている。' },
  { id: 'gokuraku', name: 'ゴクラクドリ', family: 'flyer', rank: 4, model: 'paradise', color: '#2aa88a', tints: { p: '#ff7a50', q: '#5a7af0' }, base: s(28, 20, 17, 13, 28, 20), skills: [[1, 'gust'], [8, 'kousoku'], [16, 'kamaitachi'], [22, 'storm']], weak: 'ice', resist: 'wind', need: 12, rare: 'pair', set: 'gust kousoku kamaitachi storm evade healAura double', desc: '尾羽を ひとふりすると 極楽の かおりが するという 鳥。' },
  { id: 'suishoubana', name: 'スイショウバナ', family: 'plant', rank: 4, model: 'crystalflower', color: '#a8e0f0', tints: { p: '#f0a0e0', q: '#c0b0ff' }, base: s(32, 22, 12, 24, 12, 24), skills: [[1, 'icicle'], [8, 'inori'], [16, 'makabe'], [22, 'blizzard']], weak: 'bolt', resist: 'ice', need: 12, rare: 'pair', set: 'icicle inori makabe blizzard elemGuard mguard mreturn', desc: '水晶で できた 花。風が ふくと すんだ 音で うたう。' },
  { id: 'gingachou', name: 'ギンガチョウ', family: 'bug', rank: 4, model: 'galaxyfly', color: '#2c2c68', tints: { p: '#c080ff', q: '#60d0ff' }, base: s(27, 24, 14, 13, 26, 26), skills: [[1, 'mahoudan'], [8, 'ayashii'], [16, 'yamigiri'], [22, 'hadou']], weak: 'heal', resist: 'dark', need: 12, rare: 'pair', set: 'mahoudan ayashii yamigiri hadou foresight soulEater magicUp', desc: '羽の もように 銀河が うずまく ちょう。りん粉は 星くず。' },
  { id: 'hagoromo', name: 'ハゴロモウオ', family: 'water', rank: 4, model: 'veilfish', color: '#f0b0c8', tints: { p: '#b8d8ff' }, base: s(33, 22, 13, 17, 20, 24), skills: [[1, 'mizudeppou'], [8, 'saisei'], [16, 'soyokaze'], [22, 'tide']], weak: 'bolt', resist: 'ice', need: 12, rare: 'pair', set: 'mizudeppou saisei soyokaze tide regen allRes healAura', desc: '天女の 羽衣を まとった 魚。およぐ すがたを 見ると よい ことが ある。' },
  { id: 'kaguyabi', name: 'カグヤビ', family: 'spirit', rank: 4, model: 'kaguya', color: '#e8e0f8', tints: { p: '#c04a80', s: '#a0d0f8' }, base: s(28, 26, 12, 15, 20, 28), skills: [[1, 'kirameki'], [8, 'kiyome'], [16, 'hikarinoame'], [22, 'inochinouta']], weak: 'dark', resist: 'heal', need: 12, rare: 'pair', set: 'kirameki kiyome hikarinoame inochinouta charisma saint mreturn', desc: '竹の 中から 生まれた 月の 姫の たましい。いつか 月へ 帰るという。' },
  { id: 'tenkyuugi', name: 'テンキュウギ', family: 'material', rank: 4, model: 'orrery', color: '#c89a40', tints: { p: '#5090e0', q: '#d06848' }, base: s(33, 20, 15, 24, 10, 25), skills: [[1, 'spark'], [8, 'houden'], [16, 'yowarase'], [22, 'thunder']], weak: 'earth', resist: 'bolt', need: 12, rare: 'pair', set: 'spark houden yowarase thunder foresight elemGuard mpSave', desc: '星の 動きを 知りつくした いにしえの 機械。ときどき 未来も 言いあてる。' },
  { id: 'shirogane', name: 'シロガネキシ', family: 'fiend', rank: 4, model: 'silverknight', color: '#dce4f0', tints: { p: '#4060c0', q: '#60b0f0' }, base: s(34, 14, 26, 24, 16, 14), skills: [[1, 'hayategiri'], [8, 'seiken'], [16, 'nokkakari'], [22, 'kyuusho']], resist: 'heal', need: 12, rare: 'pair', set: 'hayategiri seiken nokkakari kyuusho critGuard sturdy guardAura', desc: 'けがれなき 銀の よろいの 騎士。主と みとめた 者を けっして うらぎらない。' },
  { id: 'hougyoku', name: 'ホウギョクリュウ', family: 'dragon', rank: 4, model: 'jeweldragon', color: '#40a890', tints: { l: '#d8f4e4', p: '#ff70a0', q: '#70b0ff' }, base: s(33, 18, 22, 24, 14, 18), skills: [[1, 'stone'], [8, 'kaennoiki'], [16, 'guard'], [22, 'landslide']], weak: 'bolt', resist: 'earth', need: 12, rare: 'pair', set: 'stone kaennoiki guard landslide treasure mguard absorb_fire', desc: '体から 宝石が 生える 小さな 竜。宝を あつめすぎて 体に くっついた。' },
  { id: 'tenrou', name: 'テンロウ', family: 'beast', rank: 5, model: 'skywolf', color: '#46568e', tints: { p: '#80d0ff', q: '#b090ff' }, base: s(44, 20, 32, 22, 32, 18), skills: [[1, 'koorinokiba'], [8, 'midaregiri'], [16, 'senpuugiri'], [22, 'zantetsu']], resist: 'ice', need: 22, rare: 'double', set: 'koorinokiba midaregiri senpuugiri zantetsu swift critUp powerUp', desc: 'たてがみに 星を もやす 天の おおかみ。一声で 夜空の 雲が はれる。' },
  { id: 'sennenju', name: 'センネンジュ', family: 'plant', rank: 5, model: 'eldertree', color: '#3c8a48', base: s(58, 28, 18, 30, 8, 30), skills: [[1, 'sunaarashi'], [8, 'saisei'], [16, 'landslide'], [22, 'kanzen']], weak: 'fire', resist: 'earth', need: 22, rare: 'double', set: 'sunaarashi saisei landslide kanzen elemGuard healAura absorb_earth', desc: '千年の 時を 生きた 大樹。森の すべてを おぼえている。' },
  { id: 'taiyou', name: 'タイヨウカブト', family: 'bug', rank: 5, model: 'sunbeetle', color: '#e8a020', tints: { p: '#ffb030' }, base: s(46, 14, 34, 32, 16, 14), skills: [[1, 'zutsuki'], [8, 'honoonokiba'], [16, 'kabutowari'], [22, 'zantetsu']], weak: 'ice', resist: 'fire', need: 22, rare: 'double', set: 'zutsuki honoonokiba kabutowari zantetsu sturdy counter armorBreak', desc: 'つのに 太陽を いただく 黄金の かぶとむし。昼を つれて やってくる。' },
  { id: 'wadatsumi', name: 'ワダツミ', family: 'water', rank: 5, model: 'sealord', color: '#2a7898', tints: { p: '#50d0c0', q: '#ffe070' }, base: s(50, 30, 22, 24, 18, 30), skills: [[1, 'mizudeppou'], [8, 'arare'], [16, 'tide'], [22, 'hyouga']], weak: 'bolt', resist: 'ice', need: 22, rare: 'double', set: 'mizudeppou arare tide hyouga elemGuard absorb_ice magicUp', desc: 'すべての 海を おさめる 王。ほこを ふれば 潮が みちる。' },
  { id: 'tenkuujou', name: 'テンクウジョウ', family: 'material', rank: 5, model: 'skycastle', color: '#d8d4cc', tints: { p: '#4a70c0', q: '#e05050' }, base: s(56, 18, 24, 40, 6, 20), skills: [[1, 'houden'], [8, 'nokkakari'], [16, 'makabe'], [22, 'raikou']], weak: 'dark', resist: 'bolt', need: 22, rare: 'double', set: 'houden nokkakari makabe raikou elemGuard guardAura counter', desc: '空に うかぶ 城。だれが 住んでいるのか だれも 知らない。じつは 城が 生きている。' },
  { id: 'yokozuna', name: 'ヨコヅナピヨ', family: 'flyer', rank: 4, model: 'sumochick', color: '#f8dc60', tints: { p: '#ff9a80', q: '#f08030' }, base: s(48, 8, 28, 26, 8, 8), skills: [[1, 'zutsuki'], [8, 'nagetobashi'], [16, 'rush'], [22, 'daichikudaki']], need: 15, rare: 'line', set: 'zutsuki nagetobashi rush daichikudaki heavy sturdy adversity', desc: '何代も かけて 大きくなった ピヨコの 横綱。どすこい ピヨ。' },
  { id: 'gobutei', name: 'ゴブテイオウ', family: 'fiend', rank: 5, model: 'gobemperor', color: '#6aa050', tints: { p: '#a02040', q: '#7a3a90' }, base: s(50, 18, 34, 26, 20, 18), skills: [[1, 'renda'], [8, 'sweep'], [16, 'senpuugiri'], [22, 'zantetsu']], resist: 'dark', need: 20, rare: 'line', set: 'renda sweep senpuugiri zantetsu victory intimidate berserk', desc: 'いたずら小鬼の 血が 重なり ついに 生まれた 小鬼たちの 皇帝。' },
  { id: 'hajimari', name: 'ハジマリプルン', family: 'slime', rank: 5, model: 'firstdrop', color: '#c0e4ff', tints: { p: '#a070ff', q: '#50c0ff' }, base: s(50, 34, 20, 28, 22, 34), skills: [[1, 'mahoudan'], [8, 'soyokaze'], [16, 'hadou'], [22, 'hametsu']], resist: 'heal', need: 25, rare: 'line', set: 'mahoudan soyokaze hadou hametsu allRes cleanse healAura', desc: 'いのちの いちばん はじめの ひとしずく。体の 中に 小さな 宇宙が ある。' },
  { id: 'mugen', name: 'ムゲンリュウ', family: 'dragon', rank: 5, model: 'endless', color: '#3c4a9a', tints: { l: '#b8b0f0', p: '#ffe080', q: '#c0a0ff' }, base: s(50, 40, 28, 26, 24, 34), skills: [[1, 'yamigiri'], [8, 'raiunnoiki'], [16, 'darkwave'], [22, 'hametsu']], resist: 'dark', need: 30, rare: 'line', set: 'yamigiri raiunnoiki darkwave hametsu manaflow mpSave giantKiller', desc: 'はじまりも 終わりも ない 竜。血を 重ねつづけた 者だけが 会える。' },
];

// --- variants ------------------------------------------------------------------------------
// Every species below rank 5 also lives in other forms: touched by fire, snow, thunder, poison, darkness,
// light, steel or wind, or grown huge. A form is named from a prefix and the species' name, painted in a
// mix of the species' color and its own, takes on that element and learns two skills of it.

export type VariantId = 'hi' | 'yuki' | 'rai' | 'doku' | 'yami' | 'kira' | 'tetsu' | 'deka' | 'kaze';

interface VariantDef {
  id: VariantId;
  prefix: string;
  label: string; // shown in the book
  color: string;
  mixK: number;
  mult: Partial<Stats>;
  skills: [string, string];
  sig: string; // the skill only this kind of form learns
  strong?: string; // replaces the second skill for forms of rank 5
  weak?: Element;
  resist?: Element;
  flavor: string;
}

export const VARIANTS: VariantDef[] = [
  { id: 'hi', prefix: 'ヒノ', label: '炎', color: '#ff5a1e', mixK: 0.72, mult: { atk: 1.1, wis: 1.05 }, skills: ['ember', 'blaze'], sig: 'homura', strong: 'inferno', resist: 'fire', weak: 'ice', flavor: '体の芯で 炎が もえさかっている。' },
  { id: 'yuki', prefix: 'ユキ', label: '雪', color: '#b0e4ff', mixK: 0.7, mult: { def: 1.05, wis: 1.1 }, skills: ['icicle', 'blizzard'], sig: 'hyouketsu', resist: 'ice', weak: 'fire', flavor: '雪の精に 祝福された すがた。' },
  { id: 'rai', prefix: 'ライ', label: '雷', color: '#ffe23a', mixK: 0.7, mult: { agi: 1.15 }, skills: ['spark', 'thunder'], sig: 'raijin', resist: 'bolt', flavor: 'ふれると ビリビリ しびれる。' },
  { id: 'doku', prefix: 'ドク', label: '毒', color: '#86c828', mixK: 0.65, mult: { hp: 1.08 }, skills: ['venom', 'lullaby'], sig: 'dokugiri', flavor: '毒の沼で 生まれ育った。' },
  { id: 'yami', prefix: 'ヤミ', label: '闇', color: '#3a2a5a', mixK: 0.65, mult: { atk: 1.08, wis: 1.08 }, skills: ['drain', 'lullaby'], sig: 'tamakui', strong: 'inferno', weak: 'heal', flavor: '闇に そまり 夜に 力を ます。' },
  { id: 'kira', prefix: 'キラ', label: '光', color: '#fff3b0', mixK: 0.62, mult: { mp: 1.2, wis: 1.1 }, skills: ['holy', 'mendall'], sig: 'yomigaeri', resist: 'heal', flavor: '聖なる光を まとっている。' },
  { id: 'tetsu', prefix: 'テツ', label: '鋼', color: '#a0a8b4', mixK: 0.7, mult: { hp: 1.1, def: 1.4, agi: 0.75 }, skills: ['harden', 'quake'], sig: 'kouhekida', weak: 'bolt', flavor: '鋼のように かたい 体を もつ。' },
  { id: 'deka', prefix: 'デカ', label: '巨', color: '#201c18', mixK: 0.22, mult: { agi: 0.8 }, skills: ['rush', 'warcry'], sig: 'fumitsubu', flavor: 'ふつうの 何倍も 大きく 育った。' },
  { id: 'kaze', prefix: 'カゼ', label: '風', color: '#8ff0c0', mixK: 0.6, mult: { agi: 1.3, def: 0.9 }, skills: ['sweep', 'guard'], sig: 'shippuu', flavor: '風に のって 野山を かける。' },
];
export const VARIANT_BY_ID = Object.fromEntries(VARIANTS.map((v) => [v.id, v])) as Record<VariantId, VariantDef>;

function mixHex(a: string, b: string, k: number): string {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((pa >> sh) & 255) * (1 - k) + ((pb >> sh) & 255) * k);
  return '#' + ((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0');
}

// A form's color: the species' color mixed with the form's own. When that comes out too close to the original
// (a dark species in its dark form, say), it is mixed with a brighter shade of the form's color instead.
const BRIGHT: Record<VariantId, string> = { hi: '#ff9a40', yuki: '#e0f6ff', rai: '#fff070', doku: '#b8f060', yami: '#a060f0', kira: '#fffbe0', tetsu: '#dde4ec', deka: '#a02828', kaze: '#b0ffd8' };
function colorDist(a: string, b: string): number {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  return Math.hypot(((pa >> 16) & 255) - ((pb >> 16) & 255), ((pa >> 8) & 255) - ((pb >> 8) & 255), (pa & 255) - (pb & 255));
}
function formColor(b: Species, v: VariantDef): string {
  const c = mixHex(b.color, v.color, v.mixK);
  if (colorDist(c, b.color) >= 80) return c;
  const alt = mixHex(b.color, BRIGHT[v.id], Math.max(v.mixK, 0.6));
  return colorDist(alt, b.color) >= colorDist(c, b.color) ? alt : c;
}

function variantAllowed(b: Species, v: VariantDef): boolean {
  if (b.rank >= 5) return false;
  if (b.name.startsWith(v.prefix)) return false;
  if (v.resist && (b.resist === v.resist || b.weak === v.resist)) return false; // no snow form of a fire-born
  if (v.id === 'kira' && b.family === 'spirit') return false;
  if (v.id === 'yami' && b.name.startsWith('ヤミ')) return false;
  return true;
}

function makeVariant(b: Species, v: VariantDef): Species {
  const rank = Math.min(5, b.rank + 1);
  const st = {} as Stats;
  for (const k of Object.keys(b.base) as Array<keyof Stats>) st[k] = Math.max(k === 'mp' ? 0 : 1, Math.round(b.base[k] * (v.mult[k] ?? 1) * 1.12));
  if (st.mp < 4 && v.skills.some((id) => SKILLS[id].mp > 0)) st.mp = 4;
  const mid = b.skills[1]?.[0] ?? 8;
  const high = b.skills[2]?.[0] ?? 16;
  const second = rank >= 5 && v.strong ? v.strong : v.skills[1];
  const list: Array<[number, string]> = [[1, b.skills[0][1]], [mid, v.skills[0]]];
  if (b.skills[1]) list.push([mid + 4, b.skills[1][1]]);
  list.push([high, second]);
  list.push([Math.max(high + 6, 20), v.sig]);
  const seen = new Set<string>();
  const skills = list.filter(([, id]) => (seen.has(id) ? false : (seen.add(id), true)));
  return {
    id: `${v.id}_${b.id}`,
    name: v.prefix + (b.stem ?? b.name),
    family: b.family,
    rank,
    model: b.model,
    color: formColor(b, v),
    tints: b.tints,
    base: st,
    skills,
    weak: v.resist ? v.weak : v.weak ?? b.weak,
    resist: v.resist ?? b.resist,
    size: Math.min(3, sizeOf(b) + (v.id === 'deka' ? 1 : 0)), // (a デカ is one size up)
    desc: `${b.name}の 変種。${v.flavor}`,
    parent: b.id,
    variant: v.id,
  };
}

// --- size ---------------------------------------------------------------------------------------
// The big ones take two of the party's three places, the huge ones all three, and are as strong as that many: what each
// size does to the stats (measured in battles against three ordinary ones), and room for four more skills and traits a size.
const HUGE = 'sennenju tenkuujou kazanryu kodairyu mugen ookujira umibouzu kyojinzou gashadokuro yuureisen hitotsuoni umihebi'.split(' ');
const BIG = [
  'tenrou fushichou taiyou wadatsumi ouryu tenryu tirano hoshiryu', // ★5
  'gamaou yoroisai munetataki manmon raichou washijishi yokozuna morinonushi oohanabira oomukade arinohaha shachiou ikkakun', // ★4
  'youganjin tsumiking toudai gyuuma kimera sufin lampmajin hyouryu mitsukubi honeryu haryuu moriryu tsukiryu',
  'zoumaru kabadon kokeiwao manbou yoroiryu kameryu tsuchiryu kubinagaryu tsubasaryu hokakeryu umitokage hashinoshita', // ★3
  'kirinbo stegoryu mitsunoryu nurikabe', // ★2
].join(' ').split(' ');
for (const b of BASE_SPECIES) if (HUGE.includes(b.id)) b.size = 3; else if (BIG.includes(b.id)) b.size = 2;
export const SIZE_NAME = ['', '通常', '大', '特大'];
export const SIZE_MULT: Array<Partial<Stats>> = [{}, {}, { hp: 2, mp: 1.5, atk: 1.5, def: 1.15, wis: 1.5 }, { hp: 3, mp: 2, atk: 2, def: 1.3, wis: 2 }];
export function sizeOf(sp: Species): number {
  return sp.size ?? 1;
}
// A line-up that fits in so many places: each in turn that still fits.
export function fitting<T>(list: T[], places: number, size: (x: T) => number): T[] {
  let left = places;
  return list.filter((x) => (size(x) <= left ? ((left -= size(x)), true) : false));
}

// The book's order: by family, then by rank (the order they are listed in otherwise).
const FAMILY_ORDER = Object.keys(FAMILY_NAME);
const ORDERED = [...BASE_SPECIES].sort((a, b) => FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family) || a.rank - b.rank);

// Each species of rank 1-3 lives in just one other form (ranks 4-5 in none).
// The forms are dealt out so that every kind turns up about as often across the book, and so that a form's color
// stands apart from its original's; the forms the
// areas' bosses and their followers are (e.g. yuki_iwao) are always kept.
const FORMS_PER_RANK = [0, 1, 1, 1, 0, 0];
const REQUIRED_FORMS = new Set<string>(['deka_hyouryu', 'yuki_iwao', 'kaze_raichou', 'yami_hitorikabuto', 'yami_bourei', 'kira_majutsushi', 'tetsu_karakuri', 'rai_zenibako', 'tetsu_hibashira', 'hi_mizuchi', 'deka_ryuunoko']);
function hashStr(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}
const formCount: Record<string, number> = Object.fromEntries(VARIANTS.map((v) => [v.id, 0]));
function formsOf(b: Species): VariantDef[] {
  const allowed = VARIANTS.filter((v) => variantAllowed(b, v));
  const picked = allowed.filter((v) => REQUIRED_FORMS.has(`${v.id}_${b.id}`));
  // Kinds whose color would come out close to the species' own are dealt last.
  const near = (v: VariantDef): number => (colorDist(formColor(b, v), b.color) < 80 ? 1 : 0);
  const rest = allowed.filter((v) => !picked.includes(v)).sort((x, y) => near(x) - near(y) || formCount[x.id] - formCount[y.id] || hashStr(b.id + x.id) - hashStr(b.id + y.id));
  while (picked.length < FORMS_PER_RANK[b.rank] && rest.length) picked.push(rest.shift()!);
  for (const v of picked) formCount[v.id]++;
  return VARIANTS.filter((v) => picked.includes(v));
}
export const SPECIES: Species[] = ORDERED.flatMap((b) => [b, ...formsOf(b).map((v) => makeVariant(b, v))]);

export const SPECIES_BY_ID: Record<string, Species> = Object.fromEntries(SPECIES.map((sp) => [sp.id, sp]));

export function variantOf(baseId: string, v: VariantId): Species | undefined {
  return SPECIES_BY_ID[`${v}_${baseId}`];
}
export function baseOf(sp: Species): Species {
  return sp.parent ? SPECIES_BY_ID[sp.parent] : sp;
}


// --- breeding -------------------------------------------------------------------------
// How far a line must have come (the child's +value) for one of these to be born of it: a ★4 takes a few generations, a
// ★5 more, and some of the rare ones a long line indeed.
const RANK_NEED = [0, 0, 0, 0, 10, 20];
export const needOf = (sp: Species): number => sp.need ?? RANK_NEED[sp.rank];

// The child is decided by the pedigree parent (血統) and its partner (相手):
// first a special recipe for the exact pair of species; otherwise a recipe for the pair of
// families; otherwise a monster of the pedigree's family, a rank above the parents' average.

export const SPECIES_RECIPES: Array<[pedigree: string, partner: string, child: string]> = [
  ['purun', 'purun', 'iyashizuku'],
  ['iyashizuku', 'takarabako', 'kinpurun'],
  ['kinokko', 'yurari', 'madoidake'],
  ['iwao', 'bakudan', 'youganjin'],
  ['iwao', 'yoruga', 'karakuri'],
  ['majutsushi', 'youganjin', 'kodairyu'],
  ['purun', 'kinokko', 'honoojelly'],
  ['futago', 'dokuga', 'dokunuma'],
  ['chutaro', 'kagebo', 'yaminezumi'],
  ['gamaguchi', 'kinuo', 'gamaou'],
  ['kobatto', 'yamihaku', 'chikomori'],
  ['kobatto', 'kobatto', 'chikomori'],
  ['kinokko', 'dokuga', 'kemuridake'],
  ['tsutanomi', 'midareoni', 'ibaratsuta'],
  ['kaburi', 'iwao', 'yoroimushi'],
  ['kaburi', 'bakudan', 'kaenmushi'],
  ['hagamiuo', 'kinpurun', 'kinuo'],
  ['yurari', 'yoroioni', 'bourei'],
  ['bourei', 'yamihaku', 'yaminokage'],
  ['iwao', 'tsutanomi', 'kokeiwao'],
  ['karakuri', 'kagami', 'sunadokei'],
  ['gobuta', 'kobatto', 'yumigobu'],
  ['gobuta', 'yurari', 'yobigobu'],
  ['onigumo', 'bakudan', 'midareoni'],
  ['onigumo', 'iwao', 'yoroioni'],
  ['majutsushi', 'chikomori', 'yamihaku'],
  ['majutsushi', 'kagami', 'maboroshi'],
  ['yobigobu', 'kokeiwao', 'daichi'],
  ['yoroioni', 'bourei', 'kurokishi'],
  ['kurokishi', 'yaminokage', 'maou'],
  ['umihebi', 'shimotake', 'hyouryu'],
  ['kodairyu', 'raichou', 'ouryu'],
  ['hyouryu', 'kinpurun', 'ouryu'],
  ['mizukurage', 'purun', 'iyashizuku'],
  ['yadorigi', 'yadorigi', 'tsutanomi'],
  ['watabou', 'yoruga', 'dokuga'],
  ['hikarigoke', 'kinokko', 'madoidake'],
  ['mayoibito', 'yurari', 'bourei'],
  ['ueoni', 'gobuta', 'onigumo'],
  ['zenibako', 'takarabako', 'hibashira'],
  ['shinobi', 'chutaro', 'kagefutaba'],
  ['ryuunoko', 'ryuunoko', 'mizuchi'],
  ['mizuchi', 'shibireunagi', 'umihebi'],
  ['ryuunoko', 'youganjin', 'kodairyu'],
  ['tsuchinoko', 'mizuchi', 'umihebi'],
  ['hitorikabuto', 'yoroioni', 'kurokishi'],
  ['hibashira', 'sunadokei', 'karakuri'],
  ['kagefutaba', 'yamihaku', 'yaminokage'],
  ['maou', 'ouryu', 'hatenoou'],
  ['kurokishi', 'maou', 'hatenoou'],
  // 新しい原種
  ['mochimochi', 'purun', 'fuwakumo'],
  ['fuwakumo', 'iwao', 'daruman'],
  ['piyoko', 'piyoko', 'hoohoo'],
  ['hoohoo', 'hanetobi', 'kazakiri'],
  ['kazakiri', 'kokonobi', 'fushichou'],
  ['raichou', 'honoojelly', 'fushichou'],
  ['mofuusa', 'chutaro', 'tsunoinoshi'],
  ['tsunoinoshi', 'yoroigani', 'yoroiarma'],
  ['tsunoinoshi', 'noroibina', 'kokonobi'],
  ['tsunoinoshi', 'onigumo', 'gyuuma'],
  ['yadorigi', 'iwao', 'sabote'],
  ['sabote', 'gamaguchi', 'pakurisou'],
  ['yadorigi', 'kokeiwao', 'morinonushi'],
  ['mozomozo', 'watabou', 'haribachi'],
  ['haribachi', 'yumigobu', 'kamakirio'],
  ['yoroigani', 'dokuga', 'hasamisasori'],
  ['mizukurage', 'kobatto', 'takosumi'],
  ['hagamiuo', 'iwao', 'yoroigani'],
  ['yoroigani', 'iwao', 'kouragame'],
  ['kouragame', 'umihebi', 'ookujira'],
  ['onibi', 'karakasa', 'chouchinbi'],
  ['chouchinbi', 'kagami', 'noroibina'],
  ['karakasa', 'zenibako', 'tsubomajin'],
  ['tsubomajin', 'majutsushi', 'madousho'],
  ['koakuma', 'koakuma', 'onigumo'],
  ['ootokage', 'umihebi', 'mitsukubi'],
  ['mizuchi', 'mizuchi', 'mitsukubi'],
  ['ootokage', 'ootokage', 'ryuunoko'],
  ['purun', 'hagamiuo', 'gamaguchi'],
  // さらに新しい原種
  ['purun', 'shabon', 'dorodoro'],
  ['shabon', 'daruman', 'tsuraran'],
  ['dorodoro', 'youganjin', 'magumaru'],
  ['dorodoro', 'bakudan', 'magumaru'],
  ['shabon', 'yoroigani', 'kaigaran'],
  ['kaigaran', 'iyashizuku', 'nijiiron'],
  ['harinezu', 'mofuusa', 'tanukichi'],
  ['mofuusa', 'yoruga', 'yumebaku'],
  ['tanukichi', 'tsunoinoshi', 'kumagoro'],
  ['hanetobi', 'kumagoro', 'kibatora'],
  ['kumagoro', 'daruman', 'yukizaru'],
  ['kibatora', 'kokonobi', 'tsukigarou'],
  ['piyoko', 'hagamiuo', 'pentan'],
  ['kotsukotsu', 'piyoko', 'kataashi'],
  ['kataashi', 'hagamiuo', 'oobukuro'],
  ['kazakiri', 'kibatora', 'washijishi'],
  ['donguri', 'yadorigi', 'takenokon'],
  ['donguri', 'kinokko', 'hikkonuki'],
  ['yadorigi', 'mizukurage', 'hasunoko'],
  ['takenokon', 'piyoko', 'himawarin'],
  ['hikkonuki', 'chouchinbi', 'kabochan'],
  ['himawarin', 'ibaratsuta', 'barahime'],
  ['tentoumu', 'mozomozo', 'arihei'],
  ['haribachi', 'kobatto', 'yanmaru'],
  ['tentoumu', 'kaburi', 'kuwagatan'],
  ['mozomozo', 'hasamisasori', 'oomukade'],
  ['hagamiuo', 'fugupuku', 'haneebi'],
  ['haneebi', 'takosumi', 'yariikan'],
  ['yariikan', 'hagamiuo', 'samehada'],
  ['takosumi', 'onibi', 'hikarianko'],
  ['gamaguchi', 'kouragame', 'kappappa'],
  ['kappappa', 'yurari', 'umibouzu'],
  ['samehada', 'ookujira', 'umibouzu'],
  ['hitotsume', 'yurari', 'noppera'],
  ['hitotsume', 'iwao', 'honehone'],
  ['yurari', 'daruman', 'yukiwarashi'],
  ['yurari', 'kazakiri', 'tenguri'],
  ['honehone', 'madousho', 'miiran'],
  ['honehone', 'bourei', 'shinigami'],
  ['karakasa', 'madousho', 'orizuru'],
  ['karakasa', 'onibi', 'rousokun'],
  ['rousokun', 'iwao', 'haguruma'],
  ['zenibako', 'tanukichi', 'fukumaneki'],
  ['haguruma', 'iwao', 'burikin'],
  ['burikin', 'kokeiwao', 'tsumiking'],
  ['koakuma', 'karakasa', 'ketaketa'],
  ['koakuma', 'tanukichi', 'nekomata'],
  ['gobuta', 'onigumo', 'tsunoboo'],
  ['majutsushi', 'chouchinbi', 'majorin'],
  ['iwao', 'koakuma', 'ishibane'],
  ['tsunoboo', 'gyuuma', 'hitotsuoni'],
  ['ootokage', 'piyoko', 'tamagoryu'],
  ['ootokage', 'tsunoinoshi', 'mitsunoryu'],
  ['ryuunoko', 'kazakiri', 'tsubasaryu'],
  ['ootokage', 'yoroiarma', 'yoroiryu'],
  ['honehone', 'tsubasaryu', 'honeryu'],
  ['mitsukubi', 'fushichou', 'tenryu'],
  ['kodairyu', 'tsubasaryu', 'tenryu'],
  ['banesura', 'yumebaku', 'medamazeri'],
  ['tsubutsubu', 'nijiiron', 'hoshikuzu'],
  ['toromitsu', 'fuurin', 'hoshikuzu'],
  ['kirinbo', 'kumagoro', 'zoumaru'],
  ['kibatora', 'rakudan', 'shishiou'],
  ['zoumaru', 'tsukigarou', 'shishiou'],
  ['oumun', 'hachidorin', 'kujakun'],
  ['kirinbo', 'washijishi', 'tenba'],
  ['dachoon', 'fushichou', 'tenba'],
  ['kuroba', 'kumosuke', 'utsubo'],
  ['matsubokkuri', 'yashinomi', 'nenrinboku'],
  ['nenrinboku', 'barahime', 'sakurabito'],
  ['kuroba', 'kabochan', 'sakurabito'],
  ['minomushi', 'semimaru', 'sanagin'],
  ['kuwagatan', 'sanagin', 'koganeou'],
  ['hitoden', 'namazun', 'manbou'],
  ['azarashin', 'umihebi', 'shachiou'],
  ['manbou', 'kappappa', 'shachiou'],
  ['teruteru', 'nurikabe', 'rokurokubi'],
  ['shinigami', 'rokurokubi', 'gashadokuro'],
  ['umibouzu', 'fuurin', 'yuureisen'],
  ['daisun', 'zenibako', 'tenbin'],
  ['taikon', 'fuurin', 'orgel'],
  ['tsumiking', 'nurikabe', 'kyojinzou'],
  ['tenbin', 'iwao', 'kyojinzou'],
  ['kakashin', 'tsunoboo', 'hannya'],
  ['tokagehei', 'majorin', 'hebionna'],
  ['majorin', 'yakanbo', 'lampmajin'],
  ['shishiou', 'hebionna', 'kimera'],
  ['salamanda', 'umihebi', 'kameryu'],
  ['moguran', 'oomukade', 'tsuchiryu'],
  ['tsuchiryu', 'kodairyu', 'tirano'],
  ['shishiou', 'tsubasaryu', 'tirano'],
  ['purinpuru', 'kakuzeri', 'dorotaaru'],
  ['dorodoro', 'kakuzeri', 'dorotaaru'],
  ['kakuzeri', 'tsuraran', 'kesshouzeri'],
  ['dorotaaru', 'hoshikuzu', 'kesshouzeri'],
  ['kurumin', 'yuukarin', 'kangarun'],
  ['zoumaru', 'kusaitachi', 'kabadon'],
  ['makihitsuji', 'kabadon', 'yoroisai'],
  ['kangarun', 'mitsunoryu', 'yoroisai'],
  ['tokinokoe', 'pentan', 'hakuchoun'],
  ['karasuke', 'oohashi', 'hagetakan'],
  ['kyabetsun', 'tanpopon', 'bonsai'],
  ['nenrinboku', 'chuurin', 'bonsai'],
  ['nanafushin', 'battan', 'arijigoku'],
  ['hitoden', 'uparupa', 'eimanto'],
  ['azarashin', 'oumugain', 'seiuchin'],
  ['seiuchin', 'eimanto', 'ikkakun'],
  ['shachiou', 'tsuraran', 'ikkakun'],
  ['bakezouri', 'kakashin', 'ittanmomen'],
  ['ittanmomen', 'hikarianko', 'wanyuudou'],
  ['magumaru', 'menoshouji', 'wanyuudou'],
  ['jishakun', 'yakanbo', 'kanatoko'],
  ['rakudan', 'ayatsuri', 'jinba'],
  ['oohashi', 'tongaribou', 'haapia'],
  ['jinba', 'yuureisen', 'kaizokuou'],
  ['taikon', 'tsunoboo', 'kaminarioni'],
  ['haapia', 'raichou', 'kaminarioni'],
  ['kamereon', 'puteran', 'hokakeryu'],
  ['sangohime', 'mizuchi', 'kubinagaryu'],
  ['hokakeryu', 'kesshouzeri', 'haryuu'],
  ['kubinagaryu', 'ishibane', 'haryuu'],
  ['haryuu', 'wanyuudou', 'kazanryu'],
  ['tirano', 'magumaru', 'kazanryu'],
  ['magumaru', 'medamazeri', 'rabaran'],
  ['shabon', 'manbou', 'naminoko'],
  ['dorodoro', 'kaigaran', 'naminoko'],
  ['tsubutsubu', 'dokunuma', 'tarezeri'],
  ['shabon', 'kasanezeri', 'shizukukan'],
  ['kumagoro', 'takenokon', 'sasakui'],
  ['tsunoinoshi', 'nenrinboku', 'shikanoou'],
  ['yukizaru', 'kumagoro', 'munetataki'],
  ['saruboo', 'shishiou', 'munetataki'],
  ['zoumaru', 'tsuraran', 'manmon'],
  ['yukizaru', 'zoumaru', 'manmon'],
  ['butamaru', 'tsunoinoshi', 'ushimoo'],
  ['moguran', 'tentoumu', 'arikui'],
  ['oobukuro', 'kamomen', 'nodobukuro'],
  ['karasuke', 'hibashira', 'mitsuashi'],
  ['nodobukuro', 'fushichou', 'mitsuashi'],
  ['pentan', 'gaagaa', 'nijibashi'],
  ['dachoon', 'piyoko', 'doodon'],
  ['nenrinboku', 'yurari', 'yanagi'],
  ['barahime', 'utsubo', 'oohanabira'],
  ['yanagi', 'dokunuma', 'oohanabira'],
  ['ninjan', 'kyabetsun', 'daikon'],
  ['yoroimushi', 'kaigaran', 'sanyou'],
  ['haribachi', 'minomushi', 'hachinosu'],
  ['arihei', 'sanagin', 'arinohaha'],
  ['hachinosu', 'arihei', 'arinohaha'],
  ['kuwagatan', 'kaburi', 'ootsuno'],
  ['tamamushin', 'kamakirio', 'ootsuno'],
  ['yariikan', 'samehada', 'kajikin'],
  ['ootokage', 'namazun', 'wanio'],
  ['kouragame', 'hagamiuo', 'shiirakan'],
  ['hikarianko', 'sangohime', 'ningyo'],
  ['haneebi', 'yoroigani', 'higeebiou'],
  ['kajikin', 'yoroigani', 'higeebiou'],
  ['rakkon', 'hagamiuo', 'irukan'],
  ['yukiwarashi', 'noroibina', 'yukionna'],
  ['noppera', 'rokurokubi', 'nurari'],
  ['honehone', 'yoroioni', 'kubinashi'],
  ['gakubuchi', 'yuureisen', 'kubinashi'],
  ['orgel', 'taikon', 'chikuon'],
  ['fuurin', 'tenbin', 'tsurigane'],
  ['hasamin', 'madousho', 'maken'],
  ['rousokun', 'tsurigane', 'toudai'],
  ['tsurigane', 'hikarianko', 'toudai'],
  ['kokeshin', 'noroibina', 'ireko'],
  ['gobuta', 'kibatora', 'kemonobito'],
  ['hebionna', 'kagami', 'hebigami'],
  ['midareoni', 'kokeiwao', 'hashinoshita'],
  ['shinobi', 'yumigobu', 'samurai'],
  ['shishiou', 'majutsushi', 'sufin'],
  ['washijishi', 'hebigami', 'sufin'],
  ['yoroioni', 'hitotsuoni', 'mutsuude'],
  ['samurai', 'gyuuma', 'mutsuude'],
  ['mizuchi', 'kazakiri', 'hanehebi'],
  ['kubinagaryu', 'samehada', 'umitokage'],
  ['kameryu', 'morinonushi', 'moriryu'],
  ['tsuchiryu', 'yanagi', 'moriryu'],
  ['tsubasaryu', 'tsukigarou', 'tsukiryu'],
  ['hanehebi', 'yuureisen', 'tsukiryu'],
  ['kirinbo', 'mitsunoryu', 'hourin'],
  ['tenba', 'shishiou', 'hourin'],
  ['tsukiryu', 'mitsuashi', 'hoshiryu'],
  ['hourin', 'tenryu', 'hoshiryu'],
  // レア: the only way to each
  ['nijiiron', 'shinjugai', 'opalun'],
  ['shikanoou', 'tsukigarou', 'gekkoujika'],
  ['kujakun', 'washijishi', 'gokuraku'],
  ['barahime', 'kesshouzeri', 'suishoubana'],
  ['dokuga', 'hoshikuzu', 'gingachou'],
  ['kinuo', 'ningyo', 'hagoromo'],
  ['yukionna', 'takenokon', 'kaguyabi'],
  ['sunadokei', 'haguruma', 'tenkyuugi'],
  ['kubinashi', 'maken', 'shirogane'],
  ['haryuu', 'takarabako', 'hougyoku'],
  // two レア together
  ['gekkoujika', 'kaguyabi', 'tenrou'],
  ['suishoubana', 'opalun', 'sennenju'],
  ['gingachou', 'shirogane', 'taiyou'],
  ['hagoromo', 'hougyoku', 'wadatsumi'],
  ['tenkyuugi', 'gokuraku', 'tenkuujou'],
  // a long line of one humble kind
  ['piyoko', 'piyoko', 'yokozuna'],
  ['gobuta', 'gobuta', 'gobutei'],
  ['purun', 'purun', 'hajimari'],
  ['yamorin', 'yamorin', 'mugen'],
];

export const RARES = SPECIES.filter((sp) => sp.rare);
// What is told of a rare one: one parent by name, of the other only its family.
export function rumorOf(sp: Species): string {
  const r = SPECIES_RECIPES.find((x) => x[2] === sp.id)!;
  const [p, q] = [SPECIES_BY_ID[r[0]], SPECIES_BY_ID[r[1]]];
  if (sp.rare === 'line') return `${p.name}の 血だけを 重ねに 重ねると（＋${needOf(sp)}〜）`;
  return `${p.name}と ${FAMILY_NAME[q.family]}の だれか${sp.rare === 'double' ? '（どちらも レア）' : ''}から（＋${needOf(sp)}〜）`;
}

export const FAMILY_RECIPES: Array<[pedigree: Family, partner: Family, child: string]> = [
  ['slime', 'material', 'takarabako'],
  ['beast', 'flyer', 'raichou'],
  ['fiend', 'spirit', 'majutsushi'],
  ['beast', 'slime', 'umihebi'],
  ['flyer', 'material', 'raichou'],
  ['material', 'bug', 'hasamin'],
  ['water', 'spirit', 'yuureisen'],
  ['beast', 'plant', 'namake'],
  ['flyer', 'dragon', 'rapton'],
  ['slime', 'plant', 'purinpuru'],
  ['beast', 'material', 'nuigurumi'],
  ['bug', 'water', 'uparupa'],
  ['plant', 'water', 'yanagi'],
  ['beast', 'bug', 'arikui'],
  ['dragon', 'material', 'maken'],
  ['water', 'beast', 'gamaou'],
  ['water', 'slime', 'kinuo'],
  ['slime', 'water', 'umihebi'],
  ['water', 'dragon', 'umihebi'],
  ['bug', 'material', 'yoroimushi'],
  ['plant', 'spirit', 'kemuridake'],
  ['spirit', 'fiend', 'bourei'],
  ['material', 'spirit', 'sunadokei'],
  ['fiend', 'material', 'yoroioni'],
  ['fiend', 'beast', 'midareoni'],
  ['flyer', 'fiend', 'chikomori'],
  ['dragon', 'fiend', 'hyouryu'],
  ['beast', 'dragon', 'ryuunoko'],
  ['material', 'fiend', 'zenibako'],
  ['spirit', 'material', 'hitorikabuto'],
  ['beast', 'spirit', 'kokonobi'],
  ['bug', 'plant', 'pakurisou'],
  ['water', 'material', 'kouragame'],
  ['spirit', 'water', 'kappappa'],
  ['plant', 'material', 'kabochan'],
  ['dragon', 'spirit', 'honeryu'],
  ['flyer', 'water', 'oobukuro'],
  ['bug', 'flyer', 'yanmaru'],
];


// --- areas ---------------------------------------------------------------------------

export type Terrain = 'grass' | 'forest' | 'rock' | 'marsh' | 'snow' | 'ruins';

export interface Area {
  id: string;
  name: string;
  levels: [number, number];
  encounters: Array<[species: string, weight: number]>;
  boss: {
    species: string; level: number; plus: number; name: string; minions: Array<[string, number]>;
    // The hard lands' bosses: what the boss and each follower has (boss first), how raised the followers are, and how
    // much more HP they have than one the player raised.
    kits?: string[][]; minionPlus?: number; hp?: number; minionHp?: number;
    lines?: string[]; // what it says before the fight
  };
  terrain: Terrain;
  ground: string; // grass color
  sky: [string, string]; // battle backdrop gradient
  seed: number;
  floors: number; // how many floors, the boss's own (the last, with no wild monsters) among them
  wildPlus: number; // how raised the wild monsters are (-18: x0.55 of a raised one's stats)
  hard?: boolean; // 果ての その先: beyond the last of the plain lands; the boss is there again after it is beaten
  vets: string[]; // of `encounters`, those known from the first lands: raised to match the others here
  advice?: string; // what to bring besides the level
  part: 'near' | 'far' | 'door' | 'hard' | 'side' | 'key'; // which list in town it is on
  kind?: 'side' | 'key'; // not one of the main lands
  joins?: boolean; // its boss joins whoever beats it
  again?: boolean; // the boss is there again on every visit
  fruits?: number; // how many fruits the boss leaves (1 unless said)
  talk?: string[]; // what a traveler met on the first floor says
  how?: string; // side: how it was come by; key: what the key is good for
  host?: [area: string, floor: number]; // the hidden way in
  found?: string; // what is seen when that is found
  need?: number; // key: sold once this many tiers of the main lands are beaten
  price?: number; // key: times the tier reached
  exp?: number; // how many times the experience, the gold and the chance of a scout
  gold?: number;
  scout?: number;
}

export const AREAS: Area[] = AREA_DEFS.map(({ common, some, rare, vets, ...d }) => ({
  ...d,
  vets: vets?.split(' ') ?? [],
  wildPlus: d.wildPlus ?? -18,
  encounters: [[common, 4], [some, 2], [rare, 1], [vets, 2]].flatMap(([ids, w]) => ((ids as string) || '').split(' ').filter(Boolean).map((id): [string, number] => [id, w as number])),
}));
export const MAIN_AREAS = AREAS.filter((a) => !a.kind);
export const areaById = (id: string): Area | undefined => AREAS.find((a) => a.id === id);

// How far along a land is, by its monsters' levels (0 the first, 13 the last): what lies about and is sold goes by it.
const TIERS = [5, 13, 20, 27, 34, 38, 42, 46, 50, 58, 64, 70, 77];
export const tierOf = (a: Area): number => TIERS.filter((lv) => a.levels[0] >= lv).length;

// A key's room is as strong as the party that enters it: the area as it is for a party of this level.
export function areaAt(a: Area, lv?: number): Area {
  if (a.kind !== 'key' || !lv) return a;
  const L = Math.max(8, Math.min(90, lv));
  const b = a.boss;
  return {
    ...a, levels: [Math.max(1, L - 3), L + 3], wildPlus: Math.round(-20 + Math.max(0, L - 25) * 0.3),
    boss: { ...b, level: L + 3, plus: b.plus + Math.round(Math.max(0, L - 25) * 0.5), minionPlus: b.plus + Math.round(Math.max(0, L - 25) * 0.4), hp: Math.max(0, L - 20) * 14, minions: b.minions.map(([id]) => [id, L]) },
  };
}

// The wild monsters' levels on a floor: the area's range, shared out from the first floor to the one above the boss.
export function floorLevels(a: Area, floor: number): [number, number] {
  const n = a.floors - 1;
  const f = Math.max(1, Math.min(n, floor));
  const at = (k: number) => Math.round(a.levels[0] + ((a.levels[1] - a.levels[0]) * k) / n);
  return [at(f - 1), at(f)];
}

// --- 耐性 (what a species resists from birth; not passed on by breeding) ---------------------------
export type ResistLevel = 'res' | 'null';
export interface Resist {
  el: Partial<Record<Element, ResistLevel>>; // halves / stops that element's damage
  weak?: Element;
  noPoison: boolean;
  noSleep: boolean;
}
const FAMILY_RES: Partial<Record<Family, Element>> = { water: 'ice', dragon: 'fire' };
const resistCache = new Map<string, Resist>();
export function resistOf(sp: Species): Resist {
  let r = resistCache.get(sp.id);
  if (r) return r;
  const el: Partial<Record<Element, ResistLevel>> = {};
  const fam = FAMILY_RES[sp.family];
  if (fam && sp.weak !== fam) el[fam] = 'res';
  if (sp.resist) {
    // A form of that very element, or a rank-5 one, takes none of it at all.
    const formEl = sp.variant ? VARIANT_BY_ID[sp.variant].resist : undefined;
    el[sp.resist] = formEl === sp.resist || sp.rank >= 5 ? 'null' : 'res';
  }
  r = {
    el,
    weak: sp.weak,
    noPoison: sp.family === 'material' || sp.family === 'plant' || sp.variant === 'doku' || sp.variant === 'tetsu',
    noSleep: sp.family === 'spirit' || (sp.family === 'material' && sp.rank >= 3) || sp.variant === 'yami',
  };
  resistCache.set(sp.id, r);
  return r;
}

// --- 秘伝 --------------------------------------------------------------------------------------
// Hidden skills and traits that no species learns: one comes to a monster that has the right others together
// (one of each group of `from`, in any grown form) and has the level or the stat besides. Once a monster has it,
// it is passed on like any other: its child asks only for the level or the stat.
// (`lv`, `stat`: what learning it asks for, see LEARN)
export interface Secret {
  from: string[][];
  lv: number;
  stat: 'hp' | 'mp' | 'atk' | 'def' | 'agi' | 'wis';
  only?: string; // the one species (a ★5) it comes to; its children may have it, whatever they are
}
const FIRE_ARTS = ['ember', 'hinoame', 'blaze', 'bakuen'];
const ICE_ARTS = ['icicle', 'mizudeppou', 'arare', 'blizzard', 'tide', 'hyouga'];
const BOLT_ARTS = ['spark', 'houden', 'thunder', 'raikou'];
export const SECRETS: Record<string, Secret> = {
  // 特技
  hyouen: { from: [FIRE_ARTS, ICE_ARTS], lv: 34, stat: 'wis' },
  raifuu: { from: [BOLT_ARTS, ['gust', 'kazeokoshi', 'storm', 'kamikaze']], lv: 38, stat: 'wis' },
  yougan: { from: [FIRE_ARTS, ['stone', 'sunaarashi', 'landslide']], lv: 38, stat: 'wis' },
  meian: { from: [['holy', 'kirameki', 'hikarinoame', 'shinpan'], ['shadow', 'yamigiri', 'darkwave']], lv: 40, stat: 'wis' },
  banshou: { from: [['hadou', 'hametsu', 'mahoudan'], FIRE_ARTS, ICE_ARTS, BOLT_ARTS], lv: 45, stat: 'wis' },
  ryuuou: { from: [['kaennoiki'], ['fubuki'], ['raiunnoiki', 'toppuu', 'yaminoiki']], lv: 42, stat: 'atk' },
  hyourai: { from: [['hyoujin', 'koorinokiba'], ['inazumagiri', 'kaminarinokiba']], lv: 36, stat: 'atk' },
  tenchi: { from: [['kamaitachi', 'senpuugiri'], ['quake', 'daichikudaki']], lv: 40, stat: 'atk' },
  rengeki: { from: [['kyuusho'], ['renda', 'midaregiri']], lv: 40, stat: 'agi' },
  setsuna: { from: [['hayategiri'], ['tsuranuki', 'kabutowari', 'zantetsu']], lv: 34, stat: 'agi' },
  ginga: { from: [['ryuusei', 'kamaitachi'], ['midaregiri', 'renda'], ['sweep', 'mawashigeri']], lv: 42, stat: 'agi' },
  fudou: { from: [['nokkakari'], ['harden']], lv: 34, stat: 'def' },
  inochigui: { from: [['drain'], ['yamiuchi', 'kagenui', 'shinigami']], lv: 34, stat: 'atk' },
  raibaku: { from: [['shibirezuki', 'kaminarinokiba'], ['mahi', 'mahigiri']], lv: 32, stat: 'agi' },
  eimin: { from: [['spores', 'nemurigiri'], ['lullaby']], lv: 32, stat: 'wis' },
  saiyaku: { from: [['venom', 'dokubari', 'dokunoiki'], ['ayashii', 'madoi'], ['mafuuji', 'kagenui']], lv: 36, stat: 'wis' },
  shukufuku: { from: [['mendall', 'soyokaze'], ['kiyome'], ['mend', 'inori', 'saisei']], lv: 40, stat: 'wis' },
  fushichou: { from: [['inochinouta'], ['mend', 'inori', 'kanzen']], lv: 36, stat: 'wis' },
  senjin: { from: [['warcry', 'rouse'], ['guard', 'harden'], ['kousoku']], lv: 32, stat: 'wis' },
  horobi: { from: [['yowarase', 'niramitsuke'], ['noroi'], ['moroku', 'kuzushi']], lv: 32, stat: 'wis' },
  // 体質
  enpyou: { from: [['res_fire', 'absorb_fire'], ['res_ice', 'absorb_ice']], lv: 30, stat: 'def' },
  fuurai: { from: [['res_wind', 'absorb_wind'], ['res_bolt', 'absorb_bolt']], lv: 30, stat: 'def' },
  kouan: { from: [['res_heal', 'absorb_heal'], ['res_dark', 'absorb_dark']], lv: 30, stat: 'def' },
  nanairo: { from: [['elemGuard'], ['enpyou', 'fuurai', 'kouan', 'res_earth', 'absorb_earth']], lv: 38, stat: 'def' },
  tensai: { from: [['absorb_fire', 'absorb_ice', 'absorb_bolt'], ['absorb_wind', 'absorb_earth', 'absorb_dark', 'absorb_heal']], lv: 42, stat: 'def' },
  meikyou: { from: [['allRes', 'cleanse'], ['res_poison', 'res_sleep'], ['res_paralyze', 'res_confuse', 'res_seal']], lv: 32, stat: 'hp' },
  hasha: { from: [['master_fire', 'master_ice', 'master_bolt'], ['master_wind', 'master_earth', 'master_dark', 'master_heal']], lv: 40, stat: 'wis' },
  kanpa: { from: [['critUp'], ['armorBreak', 'giantKiller']], lv: 38, stat: 'atk' },
  bushin: { from: [['powerUp'], ['fervor', 'berserk', 'brute']], lv: 38, stat: 'atk' },
  madou: { from: [['magicUp'], ['mpSave', 'manaflow', 'sage']], lv: 38, stat: 'wis' },
  gensou: { from: [['evade', 'coward'], ['quick', 'swift', 'hasty']], lv: 36, stat: 'agi' },
  kageboushi: { from: [['double'], ['quick', 'swift']], lv: 42, stat: 'agi' },
  fujimi: { from: [['tough'], ['regen']], lv: 38, stat: 'hp' },
  ketsumei: { from: [['vampire'], ['adversity', 'victory', 'lifeBurn']], lv: 36, stat: 'atk' },
  jousai: { from: [['sturdy', 'heavy'], ['mguard']], lv: 38, stat: 'def' },
  kagami: { from: [['counter', 'thorns'], ['mreturn']], lv: 36, stat: 'def' },
  wazawai: { from: [['venomFang'], ['paraFang', 'sleepFang', 'sealFang']], lv: 34, stat: 'atk' },
  jibo: { from: [['healUp', 'saint'], ['healAura']], lv: 36, stat: 'wis' },
  ikou: { from: [['intimidate'], ['guardAura', 'charisma']], lv: 38, stat: 'atk' },
  houjou: { from: [['scholar'], ['greed', 'treasure']], lv: 30, stat: 'agi' },
  // ★5の それぞれだけが ひらめくもの（子には ふつうに 受けつがれる）
  ougon: { from: [['healAura'], ['guard']], lv: 40, stat: 'def', only: 'kinpurun' },
  raisoku: { from: [['double'], ['inazumagiri', 'kamaitachi']], lv: 42, stat: 'agi', only: 'kaze_raichou' },
  fushi: { from: [['mendall'], ['ember']], lv: 40, stat: 'hp', only: 'fushichou' },
  kyomu: { from: [['magicUp'], ['mguard']], lv: 42, stat: 'wis', only: 'yaminokage' },
  kishin: { from: [['sturdy'], ['nokkakari']], lv: 42, stat: 'def', only: 'tetsu_karakuri' },
  shikkoku: { from: [['vampire'], ['shinigami', 'kagenui']], lv: 44, stat: 'atk', only: 'kurokishi' },
  maraiu: { from: [['chaos'], ['thunder', 'raikou']], lv: 44, stat: 'wis', only: 'maou' },
  haou: { from: [['giantKiller'], ['chaos']], lv: 42, stat: 'atk', only: 'hatenoou' },
  daihyoukai: { from: [['fubuki'], ['hyoujin']], lv: 42, stat: 'atk', only: 'deka_hyouryu' },
  taiko: { from: [['kaennoiki'], ['blaze']], lv: 42, stat: 'atk', only: 'kodairyu' },
  ryuuouKago: { from: [['mendall'], ['berserk', 'giantKiller']], lv: 42, stat: 'wis', only: 'ouryu' },
  houju: { from: [['absorb_fire'], ['pierce_ice', 'hyouga']], lv: 42, stat: 'wis', only: 'tenryu' },
  agito: { from: [['powerUp'], ['quake', 'daichikudaki']], lv: 42, stat: 'atk', only: 'tirano' },
  daifunka: { from: [['adversity'], ['quake', 'daichikudaki']], lv: 42, stat: 'atk', only: 'kazanryu' },
  hoshifuru: { from: [['magicUp'], ['thunder', 'hyouga']], lv: 44, stat: 'wis', only: 'hoshiryu' },
  tenrouga: { from: [['critUp'], ['koorinokiba', 'hyoujin']], lv: 42, stat: 'atk', only: 'tenrou' },
  taijunone: { from: [['healAura'], ['landslide']], lv: 42, stat: 'wis', only: 'sennenju' },
  nichirin: { from: [['counter'], ['honoonokiba']], lv: 42, stat: 'atk', only: 'taiyou' },
  ootsunami: { from: [['magicUp'], ['tide']], lv: 42, stat: 'wis', only: 'wadatsumi' },
  tenkuuhou: { from: [['guardAura'], ['nokkakari']], lv: 42, stat: 'def', only: 'tenkuujou' },
  onigunzei: { from: [['victory'], ['renda']], lv: 42, stat: 'atk', only: 'gobutei' },
  hajimarinohikari: { from: [['cleanse'], ['hadou']], lv: 44, stat: 'wis', only: 'hajimari' },
  tsukinuinochi: { from: [['mpSave'], ['manaflow']], lv: 44, stat: 'mp', only: 'mugen' },
};

// --- 特技・体質の 習得 ---------------------------------------------------------------------------
// A monster carries eight skills and traits at most. Each one is learned once the monster reaches its level,
// or sooner (from level 2) once one of its stats reaches the amount set for it. The stronger the skill, the later
// its level and the more of the stat it asks for (TIER_NEED).
export const KIT_MAX = 8; // (an ordinary one's; four more for each size: kitMax)
export const kitMax = (sp: Species): number => KIT_MAX + 4 * (sizeOf(sp) - 1);
export const LEARN_MIN_LEVEL = 2;
export type StatKey = keyof Stats;
export const STAT_NAME: Record<StatKey, string> = { hp: 'さいだいHP', mp: 'さいだいMP', atk: 'こうげき', def: 'しゅび', agi: 'すばやさ', wis: 'かしこさ' };
// How each stat grows a level (statsOf uses these).
export const GROWTH: Record<StatKey, number> = { hp: 0.16, mp: 0.14, atk: 0.13, def: 0.12, agi: 0.11, wis: 0.12 };
// The level-1 amount of a monster good at that stat: the stat a learning asks for is what such a monster has at its level.
const STAT_REF: Record<StatKey, number> = { hp: 24, mp: 10, atk: 14, def: 13, agi: 15, wis: 14 };
export interface LearnReq {
  lv: number;
  stat: StatKey;
  need: number;
  tier: number; // 1 (basic) .. 4 (the strongest), 5: 秘伝
}
// [id, tier, level, stat]
const LEARN_TABLE: Array<[id: string, tier: number, lv: number, stat: StatKey]> = [
  // 特技 ★1: すぐに おぼえる
  ['tackle', 1, 2, 'atk'], ['bite', 1, 3, 'atk'], ['mizudeppou', 1, 3, 'wis'], ['ember', 1, 4, 'wis'], ['venom', 1, 4, 'wis'], ['gust', 1, 4, 'wis'],
  ['stone', 1, 4, 'wis'], ['icicle', 1, 5, 'wis'], ['spores', 1, 5, 'wis'], ['mend', 1, 5, 'wis'], ['renda', 1, 5, 'atk'], ['dokubari', 1, 5, 'agi'],
  ['hayategiri', 1, 5, 'agi'], ['spark', 1, 6, 'wis'], ['shadow', 1, 6, 'wis'], ['rouse', 1, 6, 'atk'], ['harden', 1, 6, 'def'], ['kiyome', 1, 6, 'wis'],
  ['drain', 1, 8, 'atk'], ['mahi', 1, 8, 'wis'], ['kuzushi', 1, 8, 'wis'], ['hikkaki', 1, 2, 'atk'], ['niramitsuke', 1, 4, 'wis'],
  ['honoonokiba', 1, 6, 'atk'], ['koorinokiba', 1, 6, 'atk'], ['kaminarinokiba', 1, 6, 'atk'], ['dorokake', 1, 4, 'wis'], ['kirameki', 1, 5, 'wis'],
  ['mahoudan', 1, 3, 'wis'], ['zutsuki', 1, 2, 'atk'], ['mawashigeri', 1, 7, 'atk'],
  // ★2
  ['ayashii', 2, 10, 'wis'], ['sweep', 2, 12, 'atk'], ['rush', 2, 12, 'atk'], ['guard', 2, 12, 'def'], ['shibirezuki', 2, 12, 'agi'], ['nokkakari', 2, 12, 'def'],
  ['yowarase', 2, 12, 'wis'], ['kabutowari', 2, 14, 'atk'], ['meisou', 2, 14, 'wis'], ['mafuuji', 2, 16, 'wis'], ['holy', 2, 18, 'wis'], ['warcry', 2, 18, 'atk'],
  ['makabe', 2, 18, 'def'], ['kamaitachi', 2, 20, 'agi'], ['lullaby', 2, 20, 'wis'],
  ['hinoame', 2, 14, 'wis'], ['arare', 2, 14, 'wis'], ['houden', 2, 15, 'wis'], ['kazeokoshi', 2, 14, 'wis'], ['sunaarashi', 2, 14, 'wis'], ['yamigiri', 2, 15, 'wis'],
  ['soyokaze', 2, 16, 'wis'], ['tsuranuki', 2, 14, 'atk'], ['nemurigiri', 2, 13, 'atk'],
  ['kaennoiki', 2, 16, 'atk'], ['fubuki', 2, 16, 'atk'], ['raiunnoiki', 2, 17, 'atk'], ['toppuu', 2, 16, 'atk'], ['dokunoiki', 2, 14, 'atk'],
  ['kagenui', 2, 15, 'agi'], ['seiken', 2, 18, 'atk'], ['midaregiri', 2, 14, 'agi'], ['tobihiza', 2, 15, 'atk'], ['nagetobashi', 2, 13, 'atk'],
  ['kousoku', 2, 14, 'agi'], ['noroi', 2, 13, 'wis'], ['mpdrain', 2, 12, 'wis'], ['saisei', 2, 15, 'wis'], ['inori', 2, 13, 'wis'],
  // ★3
  ['blaze', 3, 22, 'wis'], ['tide', 3, 26, 'wis'], ['mendall', 3, 26, 'wis'], ['storm', 3, 26, 'wis'], ['quake', 3, 26, 'atk'], ['landslide', 3, 28, 'wis'],
  ['blizzard', 3, 28, 'wis'], ['kyuusho', 3, 28, 'agi'], ['madoi', 3, 28, 'wis'], ['thunder', 3, 30, 'wis'], ['mahigiri', 3, 30, 'wis'],
  ['darkwave', 3, 32, 'wis'], ['hikarinoame', 3, 32, 'wis'], ['inazumagiri', 3, 24, 'atk'], ['hyoujin', 3, 24, 'atk'], ['yamiuchi', 3, 26, 'atk'],
  ['yaminoiki', 3, 24, 'atk'], ['senpuugiri', 3, 26, 'agi'], ['hadou', 3, 28, 'wis'], ['moroku', 3, 24, 'wis'], ['inochinouta', 3, 30, 'wis'], ['jibaku', 3, 22, 'hp'],
  // ★4: とても まれ
  ['bakuen', 4, 38, 'wis'], ['hyouga', 4, 38, 'wis'], ['raikou', 4, 40, 'wis'], ['zantetsu', 4, 40, 'atk'], ['ryuusei', 4, 42, 'agi'], ['hametsu', 4, 45, 'wis'],
  ['kamikaze', 4, 38, 'wis'], ['daichikudaki', 4, 40, 'atk'], ['shinigami', 4, 42, 'agi'], ['shinpan', 4, 40, 'wis'], ['kanzen', 4, 44, 'wis'],
  // 変種だけの技
  ['shippuu', 2, 16, 'agi'], ['homura', 2, 20, 'atk'], ['kouhekida', 2, 20, 'def'], ['dokugiri', 3, 24, 'wis'], ['raijin', 3, 28, 'agi'],
  ['hyouketsu', 3, 30, 'wis'], ['tamakui', 3, 30, 'wis'], ['fumitsubu', 3, 30, 'atk'], ['yomigaeri', 4, 36, 'wis'],
  // 体質 ★1
  ['fervor', 1, 6, 'atk'], ['bulwark', 1, 6, 'def'], ['tough', 1, 6, 'hp'], ['regen', 1, 8, 'hp'], ['thorns', 1, 8, 'def'], ['poisonBody', 1, 8, 'def'],
  ['quick', 1, 8, 'agi'],
  ...(['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'] as const).map((el): [string, number, number, StatKey] => [`res_${el}`, 1, 10, 'def']),
  ...(['poison', 'sleep', 'paralyze', 'confuse', 'seal'] as const).map((st): [string, number, number, StatKey] => [`res_${st}`, 1, 8, 'hp']),
  // 体質 ★2
  ['healUp', 2, 12, 'wis'], ['evade', 2, 14, 'agi'], ['critUp', 2, 14, 'atk'], ['manaflow', 2, 14, 'mp'], ['cleanse', 2, 14, 'hp'], ['sturdy', 2, 16, 'def'],
  ['mguard', 2, 16, 'wis'],
  ...(['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'] as const).map((el): [string, number, number, StatKey] => [`master_${el}`, 2, 18, 'wis']),
  ['venomFang', 1, 6, 'atk'], ['paraBody', 1, 8, 'def'], ['sleepBody', 1, 8, 'hp'], ['confBody', 1, 9, 'wis'], ['critGuard', 1, 8, 'def'],
  ['greed', 1, 5, 'agi'], ['charisma', 1, 6, 'wis'], ['foresight', 1, 7, 'agi'],
  ['paraFang', 2, 12, 'atk'], ['sleepFang', 2, 13, 'agi'], ['sealFang', 2, 14, 'agi'], ['swift', 2, 14, 'agi'], ['sage', 2, 14, 'wis'], ['victory', 2, 14, 'atk'],
  ['soulEater', 2, 15, 'wis'], ['intimidate', 2, 14, 'atk'], ['elemGuard', 2, 16, 'def'], ['allRes', 2, 16, 'hp'],
  // 体質 ★3
  ['lastWill', 3, 22, 'hp'], ['mreturn', 3, 24, 'wis'], ['healAura', 3, 24, 'wis'], ['guardAura', 3, 26, 'def'], ['berserk', 3, 22, 'atk'], ['giantKiller', 3, 24, 'atk'],
  ...(['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'] as const).map((el): [string, number, number, StatKey] => [`absorb_${el}`, 3, 30, 'def']),
  ...(['fire', 'ice', 'bolt', 'wind', 'earth', 'dark', 'heal'] as const).map((el): [string, number, number, StatKey] => [`pierce_${el}`, 3, 28, 'wis']),
  ['adversity', 3, 20, 'hp'], ['powerUp', 3, 22, 'atk'], ['magicUp', 3, 22, 'wis'], ['mpSave', 3, 22, 'mp'], ['statusUp', 3, 22, 'wis'], ['counter', 3, 24, 'def'],
  ['vampire', 3, 24, 'atk'], ['armorBreak', 3, 26, 'atk'], ['double', 3, 30, 'agi'],
  // デメリットも ある 体質
  ['coward', 1, 6, 'agi'], ['heavy', 1, 8, 'def'], ['hasty', 1, 8, 'agi'],
  ['rearguard', 2, 12, 'hp'], ['focus', 2, 12, 'wis'], ['brute', 2, 12, 'atk'], ['reckless', 2, 14, 'atk'], ['overcast', 2, 16, 'mp'], ['saint', 2, 16, 'wis'],
  ['lifeBurn', 3, 24, 'hp'], ['chaos', 3, 26, 'wis'],
  // 戦いの あとに 役立つ 体質
  ['scholar', 1, 5, 'wis'], ['treasure', 1, 6, 'agi'],
];
// What is of use on the road, not in a battle. These are not dealt with the rest but come on top, to some species
// (FIELD_LINES), and so take nothing from what those fight with.
const FIELD_TABLE: typeof LEARN_TABLE = [
  ['yobiyose', 1, 8, 'wis'], ['zawameki', 1, 8, 'wis'], ['shinobi', 1, 9, 'agi'], ['oikaze', 2, 12, 'agi'],
  ['noisy', 1, 7, 'hp'], ['stealth', 1, 8, 'agi'], ['strider', 2, 12, 'agi'], ['sandkeep', 2, 16, 'wis'],
];
// 身代わり comes on top in the same way, to those built to take it (dealSets).
const COVER_TABLE: typeof LEARN_TABLE = [['kabau', 2, 12, 'def']];
const FIELD_LINES: Record<Family, string[]> = {
  slime: ['zawameki', 'shinobi', 'sandkeep'], beast: ['strider', 'noisy', 'yobiyose'], flyer: ['oikaze', 'strider', 'oikaze'],
  plant: ['zawameki', 'stealth', 'sandkeep'], bug: ['noisy', 'stealth', 'zawameki'], water: ['oikaze', 'sandkeep', 'shinobi'],
  spirit: ['stealth', 'shinobi', 'yobiyose'], material: ['sandkeep', 'noisy', 'strider'], fiend: ['yobiyose', 'noisy', 'shinobi'],
  dragon: ['strider', 'yobiyose', 'oikaze'],
};
// A stronger tier asks for more of the stat than a monster good at it has at that level.
// (5: 秘伝; 6: the ★5's own, whose stats are far above the rest)
const TIER_NEED = [1, 1, 1.08, 1.18, 1.3, 1.35, 2];
function tierOfLevel(lv: number): number {
  return lv >= 34 ? 4 : lv >= 22 ? 3 : lv >= 10 ? 2 : 1;
}
function needAt(stat: StatKey, lv: number, tier: number): number {
  return Math.floor(STAT_REF[stat] * (1 + GROWTH[stat] * (lv - 1)) * TIER_NEED[tier]);
}
export const LEARN: Record<string, LearnReq> = {};
for (const [id, tier, lv, stat] of [...LEARN_TABLE, ...FIELD_TABLE, ...COVER_TABLE]) LEARN[id] = { lv, stat, tier, need: needAt(stat, lv, tier) };
// An upper form (reached by growing) asks for its growing level, and the same stat as the form below it.
for (const [evo, lowerOf] of [[SKILL_EVOLVE, rootSkill], [TRAIT_EVOLVE, rootTrait]] as const) {
  for (const [lo, [lv, up]] of Object.entries(evo)) {
    const stat = LEARN[lowerOf(lo)]?.stat ?? 'wis';
    const tier = Math.max(tierOfLevel(lv), LEARN[lowerOf(lo)]?.tier ?? 1);
    LEARN[up] = { lv, stat, tier, need: needAt(stat, lv, tier) };
  }
}
for (const [id, { lv, stat, only }] of Object.entries(SECRETS)) LEARN[id] = { lv, stat, tier: 5, need: needAt(stat, lv, only ? 6 : 5) };
for (const id of [...Object.keys(SKILLS), ...Object.keys(TRAITS)]) if (!LEARN[id]) throw new Error(`no learning set for ${id}`);

// A skill's or trait's line: the form it grows from.
export function lineOf(id: string): string {
  return SKILLS[id] ? rootSkill(id) : rootTrait(id);
}
export function evolveAny(id: string, level: number): string {
  return SKILLS[id] ? evolveSkill(id, level) : evolveTrait(id, level);
}

// --- what each species learns ------------------------------------------------------------------
// Every species learns a few skills and two traits of its own, dealt out across the whole book so that each one
// is had by only some species (the stronger, the fewer): a species gets the ones that fit it best (its element,
// how it fights, its family) among those few others have taken yet.
const SKILL_SLOTS: number[][] = [[], [1, 1, 2], [1, 1, 2, 2], [1, 2, 2, 3], [1, 2, 3, 3], [1, 2, 3, 4]];
const TRAIT_SLOTS: number[][] = [[], [1, 1], [1, 2], [1, 2, 3], [1, 2, 3], [2, 3, 3]];
const FAMILY_EL: Partial<Record<Family, Element>> = { water: 'ice', dragon: 'fire', spirit: 'dark', flyer: 'wind', material: 'earth', fiend: 'dark' };
const VARIANT_EL: Partial<Record<VariantId, Element>> = { hi: 'fire', yuki: 'ice', rai: 'bolt', yami: 'dark', kira: 'heal', tetsu: 'earth', deka: 'earth', kaze: 'wind' };
const FAMILY_TRAITS: Record<Family, string[]> = {
  slime: ['regen', 'tough', 'thorns', 'healUp', 'mguard', 'res_poison', 'cleanse', 'sturdy', 'sleepBody', 'allRes', 'healAura', 'absorb_ice', 'scholar', 'saint'],
  beast: ['powerUp', 'critUp', 'quick', 'adversity', 'fervor', 'armorBreak', 'res_sleep', 'vampire', 'venomFang', 'paraFang', 'victory', 'intimidate', 'berserk', 'swift', 'reckless', 'brute', 'lifeBurn'],
  flyer: ['evade', 'quick', 'double', 'manaflow', 'res_wind', 'res_earth', 'master_wind', 'res_paralyze', 'swift', 'foresight', 'greed', 'sleepFang', 'hasty', 'coward', 'treasure'],
  plant: ['regen', 'poisonBody', 'healUp', 'mpSave', 'res_earth', 'cleanse', 'statusUp', 'res_sleep', 'sleepBody', 'paraBody', 'healAura', 'absorb_earth', 'saint', 'rearguard'],
  bug: ['poisonBody', 'counter', 'double', 'critUp', 'res_poison', 'statusUp', 'sturdy', 'armorBreak', 'venomFang', 'paraBody', 'sealFang', 'swift', 'hasty', 'coward', 'treasure'],
  water: ['regen', 'healUp', 'counter', 'manaflow', 'res_ice', 'master_ice', 'res_fire', 'mguard', 'absorb_ice', 'healAura', 'mreturn', 'guardAura', 'saint', 'rearguard', 'scholar'],
  spirit: ['magicUp', 'evade', 'mpSave', 'manaflow', 'res_dark', 'master_dark', 'res_confuse', 'mguard', 'confBody', 'soulEater', 'mreturn', 'sage', 'lastWill', 'overcast', 'focus', 'chaos'],
  material: ['thorns', 'counter', 'tough', 'mpSave', 'sturdy', 'bulwark', 'res_seal', 'res_bolt', 'guardAura', 'critGuard', 'elemGuard', 'foresight', 'heavy', 'rearguard', 'treasure'],
  fiend: ['magicUp', 'adversity', 'vampire', 'manaflow', 'master_dark', 'res_dark', 'res_confuse', 'statusUp', 'sealFang', 'soulEater', 'lastWill', 'charisma', 'sage', 'giantKiller', 'overcast', 'chaos', 'reckless'],
  dragon: ['powerUp', 'adversity', 'critUp', 'magicUp', 'fervor', 'res_fire', 'master_fire', 'double', 'intimidate', 'berserk', 'victory', 'giantKiller', 'absorb_fire', 'lifeBurn', 'brute', 'reckless'],
};
const FORM_TRAIT: Record<VariantId, string> = {
  hi: 'master_fire', yuki: 'master_ice', rai: 'master_bolt', doku: 'poisonBody', yami: 'vampire', kira: 'healUp', tetsu: 'sturdy', deka: 'tough', kaze: 'double',
};
const MAGIC_TRAITS = new Set(['magicUp', 'mpSave', 'manaflow', 'healUp', 'mguard', 'statusUp', 'sage', 'soulEater', 'mreturn', 'overcast', 'focus']);
const PHYS_TRAITS = new Set(['powerUp', 'critUp', 'armorBreak', 'vampire', 'fervor', 'adversity', 'counter', 'venomFang', 'paraFang', 'sleepFang', 'sealFang', 'victory', 'berserk', 'giantKiller', 'intimidate', 'reckless', 'brute', 'lifeBurn']);

interface Profile {
  els: Set<Element>;
  weak?: Element;
  caster: number; // + spell-caster, - fighter
  tank: boolean;
  agile: boolean;
  healer: boolean;
  statusy: boolean;
  own: Set<string>; // the lines it used to learn (kept as a hint)
}
function profileOf(sp: Species): Profile {
  const own = new Set(sp.skills.map(([, id]) => rootSkill(id)));
  const els = new Set<Element>();
  if (sp.resist) els.add(sp.resist);
  if (sp.variant && VARIANT_EL[sp.variant]) els.add(VARIANT_EL[sp.variant]!);
  if (FAMILY_EL[sp.family]) els.add(FAMILY_EL[sp.family]!);
  for (const id of own) { const e = SKILLS[id].element; if (e && e !== 'none' && e !== 'heal') els.add(e); }
  if (sp.weak) els.delete(sp.weak);
  const b = sp.base;
  return {
    els, weak: sp.weak,
    caster: b.wis > b.atk * 1.1 ? 1 : b.atk > b.wis * 1.1 ? -1 : 0,
    tank: b.def >= b.atk && b.def >= b.agi,
    agile: b.agi >= b.atk && b.agi >= b.def,
    healer: own.has('mend') || own.has('mendall') || sp.variant === 'kira',
    statusy: own.has('spores') || own.has('venom') || own.has('lullaby') || sp.variant === 'doku' || sp.family === 'plant' || sp.family === 'bug',
    own,
  };
}
function skillFit(p: Profile, sk: Skill): number {
  let v = 0;
  const el = sk.element && sk.element !== 'none' ? sk.element : undefined;
  if (el && el !== 'heal') v += p.els.has(el) ? 4 : p.els.size ? -1.5 : 0;
  if (el && el === p.weak) v -= 4;
  const attack = sk.kind === 'physical' || sk.kind === 'magic';
  if (sk.kind === 'magic' && !sk.breath) v += p.caster > 0 ? 3 : p.caster < 0 ? -3 : 0.5;
  if (sk.kind === 'physical' || sk.breath) v += p.caster < 0 ? 3 : p.caster > 0 ? -3 : 0.5;
  if (sk.kind === 'mpdrain') v += p.caster > 0 ? 1.5 : -1;
  if (sk.kind === 'heal' || sk.kind === 'cure' || sk.kind === 'revive' || (el === 'heal' && attack)) v += p.healer ? 4 : p.caster > 0 ? 0.5 : -2;
  if (sk.kind === 'status' || sk.inflict) v += p.statusy ? 3 : p.caster > 0 ? 0.5 : -0.5;
  if (sk.kind === 'buff' || sk.kind === 'debuff') v += sk.buff === 'def' || sk.buff === 'mdef' ? (p.tank ? 2 : 0) : sk.buff === 'atk' && sk.kind === 'buff' ? (p.caster < 0 ? 1.5 : -1) : 0.5;
  if (sk.useDef) v += p.tank ? 4 : -3;
  if (sk.first || sk.hits) v += p.agile ? 2 : 0;
  if (p.own.has(sk.id)) v += 3;
  return v;
}
function traitFit(sp: Species, p: Profile, tr: Trait, skills: string[]): number {
  let v = FAMILY_TRAITS[sp.family].includes(tr.id) ? 3 : 0;
  if (MAGIC_TRAITS.has(tr.id)) v += p.caster > 0 ? 2 : p.caster < 0 ? -3 : 0;
  if (PHYS_TRAITS.has(tr.id)) v += p.caster < 0 ? 2 : p.caster > 0 ? -3 : 0;
  // 使い手 only for one that learns a skill of that element.
  if (tr.master) v += skills.some((id) => SKILLS[id].element === tr.master) ? 5 : -12;
  if (tr.pierce) v += skills.some((id) => SKILLS[id].element === tr.pierce!.el) ? 4 : -14;
  if (tr.absorb) v += p.els.has(tr.absorb) ? 3 : -5;
  if (tr.res?.el) v += tr.res.el === p.weak ? 2.5 : p.els.has(tr.res.el) ? -1 : 0;
  if (tr.id === 'healUp') v += p.healer ? 3 : -2;
  if (tr.id === 'saint') v += p.healer ? 4 : -8;
  if (tr.id === 'rearguard') v += p.healer ? 2.5 : p.agile ? -6 : p.tank ? 1 : -1;
  if (tr.id === 'heavy') v += p.tank ? 3 : p.agile ? -6 : -1;
  if (tr.id === 'hasty' || tr.id === 'coward') v += p.agile ? 3 : p.tank ? -5 : -1;
  if (tr.id === 'chaos') v += p.els.size >= 2 || skills.filter((id) => SKILLS[id].element && SKILLS[id].element !== 'none').length >= 2 ? 2 : -6;
  if (tr.id === 'statusUp') v += p.statusy ? 2 : -2;
  if (tr.id === 'sturdy' || tr.id === 'bulwark' || tr.id === 'thorns') v += p.tank ? 1.5 : 0;
  if (tr.id === 'evade' || tr.id === 'quick' || tr.id === 'double') v += p.agile ? 1.5 : 0;
  return v;
}

const setCache = new Map<string, string[]>();
function dealSets(): void {
  const skillTier = (id: string) => LEARN[id].tier;
  const skillIds = Object.keys(SKILLS).filter((id) => !SKILL_LOWER[id] && !SKILLS[id].signature && LEARN_TABLE.some(([x]) => x === id));
  const traitIds = Object.keys(TRAITS).filter((id) => !TRAIT_LOWER[id] && LEARN_TABLE.some(([x]) => x === id));
  for (const sp of SPECIES) if (sp.set) setCache.set(sp.id, sp.set.split(' ').map((id, i) => ({ id, i })).sort((a, b) => (a.i ? LEARN[a.id].lv : 0) - (b.i ? LEARN[b.id].lv : 0)).map((x) => x.id));
  // How many each one would get if the slots of its tier were shared out evenly.
  const fair = new Map<string, number>();
  for (const [ids, slots] of [[skillIds, SKILL_SLOTS], [traitIds, TRAIT_SLOTS]] as const) {
    const perTier: Record<number, number> = {};
    for (const sp of SPECIES) {
      if (sp.set) continue;
      const own = slots === SKILL_SLOTS && sp.rank === 4 && hashStr(sp.id + ':top') % 4 === 0 ? [1, 2, 3, 4] : slots[sp.rank];
      for (const tier of own) perTier[tier] = (perTier[tier] ?? 0) + 1;
    }
    for (const id of ids) fair.set(id, (perTier[skillTier(id)] ?? 0) / ids.filter((x) => skillTier(x) === skillTier(id)).length);
  }
  const used = new Map<string, number>();
  const pick = (sp: Species, cands: string[], fit: (id: string) => number, salt: string): string | undefined => {
    let best: string | undefined;
    let bestV = -Infinity;
    for (const id of cands) {
      // Past its fair share, a skill gets ever harder to deal.
      const r = (used.get(id) ?? 0) / Math.max(1, fair.get(id) ?? 1);
      const v = fit(id) - 8 * r - 25 * Math.max(0, r - 1.1) + (hashStr(sp.id + salt + id) % 1000) / 600;
      if (v > bestV) { bestV = v; best = id; }
    }
    if (best) used.set(best, (used.get(best) ?? 0) + 1);
    return best;
  };
  // The rarer species are dealt first, so that they get the rare ones that fit them.
  const order = SPECIES.filter((sp) => !sp.set).sort((a, b) => b.rank - a.rank || hashStr(a.id) - hashStr(b.id));
  for (const sp of order) {
    const p = profileOf(sp);
    const got: string[] = [];
    // One rank-4 species in four gets a ★4 skill in place of its second ★3.
    const slots = sp.rank === 4 && hashStr(sp.id + ':top') % 4 === 0 ? [1, 2, 3, 4] : SKILL_SLOTS[sp.rank];
    slots.forEach((tier, i) => {
      const cands = skillIds.filter((id) => skillTier(id) === tier && !got.includes(id) &&
        (i > 0 || ((SKILLS[id].kind === 'physical' || SKILLS[id].kind === 'magic') && SKILLS[id].element !== 'heal')) &&
        !(SKILLS[id].kind === 'status' && got.some((g) => SKILLS[g].kind === 'status')));
      // Its first skill shows what it is: one of its own element when it has one.
      const id = pick(sp, cands, (x) => skillFit(p, SKILLS[x]) + (i === 0 && p.els.has(SKILLS[x].element!) ? 3 : 0), ':s' + i);
      if (id) got.push(id);
    });
    if (sp.variant) got.push(VARIANT_BY_ID[sp.variant].sig);
    const traits: string[] = [];
    TRAIT_SLOTS[sp.rank].forEach((tier, i) => {
      if (i === 0 && sp.variant && !traits.includes(FORM_TRAIT[sp.variant])) {
        traits.push(FORM_TRAIT[sp.variant]);
        used.set(FORM_TRAIT[sp.variant], (used.get(FORM_TRAIT[sp.variant]) ?? 0) + 1);
        return;
      }
      const cands = traitIds.filter((id) => LEARN[id].tier === tier && !traits.includes(id));
      const id = pick(sp, cands, (x) => traitFit(sp, p, TRAITS[x], got), ':t' + i);
      if (id) traits.push(id);
    });
    const rest = [...got.slice(1), ...traits].sort((a, b) => LEARN[a].lv - LEARN[b].lv);
    setCache.set(sp.id, [got[0], ...rest]);
  }
  // No species may have all a 秘伝 is made of among its own: those are for breeding to bring together. One that does
  // gives up one part for another of the same rank (the swap that suits it best, and is not dealt too often already).
  // The ★5 are the exception: those few may come to one by themselves.
  for (const sp of order) {
    if (sp.rank >= 5) continue;
    const p = profileOf(sp);
    const set = setCache.get(sp.id)!;
    for (let ways = soleWays(set); ways; ways = soleWays(set)) {
      let best: { at: number; to: string; v: number } | undefined;
      const skills = set.filter((id) => SKILLS[id]);
      const fit = (id: string) => (SKILLS[id] ? skillFit(p, SKILLS[id]) : traitFit(sp, p, TRAITS[id], skills));
      set.forEach((id, at) => {
        if (at === 0 || (sp.variant && id === FORM_TRAIT[sp.variant]) || soleWays(set.filter((x) => x !== id)) === ways) return;
        for (const to of SKILLS[id] ? skillIds : traitIds) {
          if (LEARN[to].tier !== LEARN[id].tier || set.includes(to)) continue;
          if (SKILLS[to]?.kind === 'status' && skills.some((g) => g !== id && SKILLS[g].kind === 'status')) continue;
          const left = soleWays(set.map((x) => (x === id ? to : x)));
          if (left >= ways) continue;
          const load = (x: string) => (used.get(x) ?? 0) / Math.max(1, fair.get(x) ?? 1);
          const v = -50 * left + fit(to) - fit(id) - 8 * (load(to) - load(id)) - 25 * Math.max(0, load(to) - 1.1) + (hashStr(sp.id + ':x' + to) % 1000) / 600;
          if (!best || v > best.v) best = { at, to, v };
        }
      });
      if (!best) throw new Error(`${sp.id} has all of a 秘伝`);
      used.set(set[best.at], used.get(set[best.at])! - 1);
      used.set(best.to, (used.get(best.to) ?? 0) + 1);
      set[best.at] = best.to;
    }
    set.splice(1, set.length, ...set.slice(1).sort((a, b) => LEARN[a].lv - LEARN[b].lv));
  }
  // One in three has something for the road besides (where there is room for it among its eight).
  for (const sp of order) {
    const h = hashStr(sp.id + ':road');
    const set = setCache.get(sp.id)!;
    if (h % 3 || set.length >= KIT_MAX) continue;
    set.push(FIELD_LINES[sp.family][Math.floor(h / 3) % 3]);
    set.splice(1, set.length, ...set.slice(1).sort((a, b) => LEARN[a].lv - LEARN[b].lv));
  }
  // The sturdy ones stand before their friends: those whose defense is well above all else they fight with.
  for (const sp of SPECIES) {
    const set = setCache.get(sp.id)!;
    const b = sp.base;
    if (set.length >= KIT_MAX || b.def < 1.25 * Math.max(b.atk, b.agi, b.wis)) continue;
    set.push('kabau');
    set.splice(1, set.length, ...set.slice(1).sort((a, b) => LEARN[a].lv - LEARN[b].lv));
  }
  // The big ones have room for more, and learn four more by themselves for each size: skills and traits by turns.
  for (const sp of [...SPECIES].filter((x) => sizeOf(x) > 1).sort((a, b) => b.rank - a.rank || hashStr(a.id) - hashStr(b.id))) {
    const p = profileOf(sp);
    const set = setCache.get(sp.id)!;
    for (let i = 0; i < 4 * (sizeOf(sp) - 1); i++) {
      const skill = i % 2 === 0;
      const slots = (skill ? SKILL_SLOTS : TRAIT_SLOTS)[sp.rank];
      const tier = slots[(slots.length - 1 - (i >> 1) % slots.length)];
      const skills = set.filter((id) => SKILLS[id]);
      const cands = (skill ? skillIds : traitIds).filter((id) => LEARN[id].tier === Math.min(3, tier) && !set.includes(id) &&
        !(SKILLS[id]?.kind === 'status' && skills.some((g) => SKILLS[g].kind === 'status')) && (sp.rank >= 5 || !soleWays([...set, id])));
      const id = pick(sp, cands, (x) => (skill ? skillFit(p, SKILLS[x]) : traitFit(sp, p, TRAITS[x], skills)), ':z' + i);
      if (id) set.push(id);
    }
    set.splice(1, set.length, ...set.slice(1).sort((a, b) => LEARN[a].lv - LEARN[b].lv));
  }
}
// How many ways these alone make up a 秘伝 (0: none).
function soleWays(ids: string[]): number {
  return Object.values(SECRETS).filter((x) => !x.only).reduce((n, { from }) => n + from.reduce((k, g) => k * g.filter((x) => ids.includes(x)).length, 1), 0);
}

// Everything a species learns on its own, in learning order (its first skill it is born with).
export function speciesSet(sp: Species): string[] {
  if (!setCache.size) dealSets();
  return setCache.get(sp.id)!;
}
export function speciesTraits(sp: Species): string[] {
  return speciesSet(sp).filter((id) => TRAITS[id]);
}
