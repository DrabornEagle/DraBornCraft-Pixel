// Blok kayıtları. Sayısal kimlikler kayıt dosyalarında ve ağda kullanılır: yenisini ekle, eskisini değiştirme.
import tiles from './tiles.json' with { type: 'json' };
export const TILE = Object.fromEntries(tiles.map((n, i) => [n, i]));
export const SHAPE = { CUBE: 0, CROSS: 1, LIQUID: 2, BOX: 3 };
export const BLOCKS = [];      // id -> tanım
export const B = {};           // ANAHTAR -> id

function def(id, key, name, tex, o = {}) {
  const t = Array.isArray(tex) ? tex : [tex, tex, tex]; // üst, yan, alt [, ön]
  const front = t[3] ?? t[1];
  const d = {
    id, key, name, tex: t.map((n) => { if (!(n in TILE)) throw new Error('doku yok: ' + n); return TILE[n]; }), front: TILE[front],
    shape: SHAPE.CUBE, solid: true, opaque: true, light: 0, hard: 1, tool: 'pick', tier: 0, drop: key, dropN: 1, color: 0x888888, sway: 0, ...o,
  };
  if (d.shape === SHAPE.CROSS) { d.solid = false; d.opaque = false; if (!('hard' in o)) d.hard = 0.05; d.sway = o.sway ?? 1; d.tool = 'none'; }
  if (d.shape === SHAPE.LIQUID) { d.solid = false; d.opaque = false; d.hard = -1; d.drop = null; }
  if (d.shape === SHAPE.BOX) d.opaque = false;
  BLOCKS[id] = d; B[key] = id; return d;
}
BLOCKS[0] = { id: 0, key: 'AIR', name: 'Hava', solid: false, opaque: false, light: 0, shape: -1, tex: [0, 0, 0], hard: -1 }; B.AIR = 0;
const X = SHAPE.CROSS;
def(1, 'GRASS', 'Çimen', ['grass_top', 'grass_side', 'dirt'], { hard: 0.6, tool: 'shovel', drop: 'DIRT', color: 0x4fae55 });
def(2, 'DIRT', 'Toprak', 'dirt', { hard: 0.5, tool: 'shovel', color: 0x68482a });
def(3, 'STONE', 'Taş', 'stone', { hard: 1.6, tier: 1, drop: 'COBBLE', color: 0x7a8595 });
def(4, 'SAND', 'Kum', 'sand', { hard: 0.45, tool: 'shovel', color: 0xe2bd78 });
def(5, 'WATER', 'Su', 'water', { shape: SHAPE.LIQUID, color: 0x2389b5 });
def(6, 'OAK_LOG', 'Meşe Kütüğü', ['oak_top', 'oak_side', 'oak_top'], { hard: 1.1, tool: 'axe', color: 0x583b25 });
def(7, 'OAK_LEAVES', 'Meşe Yaprağı', 'oak_leaves', { hard: 0.2, tool: 'axe', opaque: false, leaf: true, sway: 0.35, color: 0x287a3e, drop: 'OAK_LEAVES' });
def(8, 'PLANKS', 'Tahta', 'planks', { hard: 0.9, tool: 'axe', color: 0xa8733f });
def(9, 'COBBLE', 'Moloz Taş', 'cobble', { hard: 1.5, tier: 1, color: 0x6b7582 });
def(10, 'SNOW_GRASS', 'Karlı Toprak', ['snow_top', 'snow_side', 'dirt'], { hard: 0.6, tool: 'shovel', drop: 'DIRT', color: 0xeef7fc });
def(11, 'SNOW', 'Kar', 'snow', { hard: 0.35, tool: 'shovel', color: 0xf2f9fd });
def(12, 'ICE', 'Buz', 'ice', { hard: 0.7, slip: true, color: 0x95d2ee });
def(13, 'PINE_LOG', 'Çam Kütüğü', ['pine_top', 'pine_side', 'pine_top'], { hard: 1.1, tool: 'axe', color: 0x4b3736 });
def(14, 'PINE_LEAVES', 'Çam İğnesi', 'pine_leaves', { hard: 0.2, tool: 'axe', opaque: false, leaf: true, sway: 0.25, color: 0x206156 });
def(15, 'SANDSTONE', 'Kumtaşı', ['sandstone_top', 'sandstone_side', 'sandstone_top'], { hard: 1.2, tier: 1, color: 0xe2bd78 });
def(16, 'REDROCK', 'Kızıl Kaya', 'redrock', { hard: 1.4, tier: 1, color: 0x98452b });
def(17, 'ASH', 'Kül Toprağı', 'ash', { hard: 0.6, tool: 'shovel', color: 0x3b363b });
def(18, 'BASALT', 'Bazalt', 'basalt', { hard: 1.9, tier: 1, color: 0x2f303b });
def(19, 'MAGMA', 'Magma Taşı', 'magma', { hard: 1.6, tier: 1, light: 7, hot: true, color: 0xb03a12 });
def(20, 'LAVA', 'Lav', 'lava', { shape: SHAPE.LIQUID, light: 14, hot: true, color: 0xf05a10 });
def(21, 'OBSIDIAN', 'Obsidyen', 'obsidian', { hard: 6, tier: 4, color: 0x1c2340 });
def(22, 'SWAMP_GRASS', 'Bataklık Çimi', ['swamp_top', 'swamp_side', 'mud'], { hard: 0.6, tool: 'shovel', drop: 'MUD', color: 0x336a43 });
def(23, 'MOSS_STONE', 'Yosunlu Taş', 'moss_stone', { hard: 1.5, tier: 1, color: 0x55785c });
def(24, 'SHROOM_STEM', 'Dev Mantar Sapı', 'shroom_stem', { hard: 0.7, tool: 'axe', color: 0xc9bcaf });
def(25, 'SHROOM_CAP', 'Dev Mantar Şapkası', 'shroom_cap', { hard: 0.6, tool: 'axe', light: 9, color: 0x1c8486 });
def(26, 'SWAMP_LOG', 'Fısıltı Kütüğü', ['swamp_top_log', 'swamp_side_log', 'swamp_top_log'], { hard: 1.2, tool: 'axe', light: 3, color: 0x28443d });
def(27, 'SWAMP_LEAVES', 'Fısıltı Yaprağı', 'swamp_leaves', { hard: 0.2, tool: 'axe', opaque: false, leaf: true, light: 4, sway: 0.4, color: 0x1c5a4c });
def(28, 'COAL_ORE', 'Kömür Damarı', 'coal_ore', { hard: 1.7, tier: 1, drop: 'coal', xp: 2, color: 0x4a4f60, ore: 1 });
def(29, 'COPPER_ORE', 'Bakır Damarı', 'copper_ore', { hard: 1.9, tier: 1, drop: 'raw_copper', xp: 3, color: 0xc86a34, ore: 1 });
def(30, 'IRON_ORE', 'Demir Damarı', 'iron_ore', { hard: 2.2, tier: 2, drop: 'raw_iron', xp: 4, color: 0xd8c2b2, ore: 1 });
def(31, 'CRYSTAL_ORE', 'Kristal Damarı', 'crystal_ore', { hard: 2.8, tier: 4, drop: 'crystal', xp: 8, light: 5, color: 0x35b8ea, ore: 1 });
def(32, 'PRISM_ORE', 'Prizma Damarı', 'prism_ore', { hard: 4, tier: 5, drop: 'prism_shard', xp: 16, light: 9, color: 0xb0ffe0, ore: 1 });
def(33, 'GRAVEL', 'Çakıl', 'gravel', { hard: 0.6, tool: 'shovel', color: 0x676770 });
def(34, 'CLAY', 'Kil', 'clay', { hard: 0.6, tool: 'shovel', color: 0x8a99aa });
def(35, 'CACTUS', 'Kaktüs', ['cactus_top', 'cactus_side', 'cactus_top'], { hard: 0.5, tool: 'axe', color: 0x3f8646, thorn: true, shape: SHAPE.BOX, box: [1, 0, 1, 15, 16, 15] });
def(36, 'BURNT_LOG', 'Yanık Kütük', ['burnt_top', 'burnt_side', 'burnt_top'], { hard: 1, tool: 'axe', color: 0x241e20 });
def(37, 'EMBER_LEAVES', 'Kor Yaprağı', 'ember_leaves', { hard: 0.2, tool: 'axe', opaque: false, leaf: true, light: 6, sway: 0.3, color: 0xd5541a });
def(38, 'EMBER_ORE', 'Kor Damarı', 'ember_ore', { hard: 2.3, tier: 3, drop: 'ember', xp: 6, light: 6, color: 0xff9420, ore: 1 });
def(39, 'SNOW_LEAVES', 'Karlı Çam', 'snow_leaves', { hard: 0.2, tool: 'axe', opaque: false, leaf: true, sway: 0.2, color: 0xb9d8dc, drop: 'PINE_LEAVES' });
def(40, 'TALLGRASS', 'Uzun Ot', 'tallgrass', { shape: X, drop: 'fiber', color: 0x4fae55 });
def(41, 'FLOWER_RED', 'Kızıl Yıldız', 'flower_red', { shape: X, color: 0xf56a55 });
def(42, 'FLOWER_BLUE', 'Gök Menekşesi', 'flower_blue', { shape: X, color: 0x6ab4f8 });
def(43, 'FLOWER_YELLOW', 'Güneş Papatyası', 'flower_yellow', { shape: X, color: 0xffd040 });
def(44, 'FERN', 'Eğrelti', 'fern', { shape: X, drop: 'fiber', color: 0x287a3e });
def(45, 'DEADBUSH', 'Kuru Çalı', 'deadbush', { shape: X, drop: 'stick', color: 0x8a6236 });
def(46, 'GLOWSHROOM', 'Fener Mantarı', 'glowshroom', { shape: X, light: 8, drop: 'glowshroom', color: 0x4fe0c4 });
def(47, 'REEDS', 'Saz', 'reeds', { shape: X, drop: 'fiber', dropN: 2, color: 0x6d9a4c });
def(48, 'SNOWBERRY', 'Kar Üzümü', 'snowberry', { shape: X, drop: 'snowberry', dropN: 2, color: 0x5aa8f0 });
def(49, 'EMBERFLOWER', 'Kor Çiçeği', 'emberflower', { shape: X, light: 6, drop: 'emberflower', color: 0xff6a10 });
def(50, 'BERRYBUSH', 'Böğürtlen Çalısı', 'berrybush', { shape: X, drop: 'berry', dropN: 3, color: 0xd8303a });
def(51, 'WHEAT0', 'Buğday Filizi', 'wheat0', { shape: X, drop: 'seeds', color: 0x4fae55, grow: 52 });
def(52, 'WHEAT1', 'Yeşil Buğday', 'wheat1', { shape: X, drop: 'seeds', color: 0x8cc25a, grow: 53 });
def(53, 'WHEAT2', 'Olgun Buğday', 'wheat2', { shape: X, drop: 'wheat', dropN: 2, color: 0xecc858 });
def(54, 'FARMLAND', 'Tarla', ['farmland', 'dirt', 'dirt'], { hard: 0.5, tool: 'shovel', drop: 'DIRT', color: 0x573a24 });
def(60, 'STONE_BRICK', 'Taş Tuğla', 'stone_brick', { hard: 1.8, tier: 1, color: 0x7a8595 });
def(61, 'MOSSY_BRICK', 'Yosunlu Tuğla', 'mossy_brick', { hard: 1.8, tier: 1, color: 0x55785c });
def(62, 'MARBLE', 'Mermer', 'marble', { hard: 1.8, tier: 1, color: 0xe8e6dc });
def(63, 'GLASS', 'Cam', 'glass', { hard: 0.3, opaque: false, color: 0xb8e4ea });
def(64, 'TORCH', 'Meşale', 'torch', { hard: 0.05, tool: 'none', solid: false, light: 13, shape: SHAPE.BOX, box: [7, 0, 7, 9, 10, 9], color: 0xffb030 });
def(65, 'LANTERN', 'Fener', 'lantern', { hard: 0.6, light: 15, color: 0xffdf86 });
def(66, 'WORKBENCH', 'Tezgâh', ['workbench_top', 'workbench_side', 'planks'], { hard: 1, tool: 'axe', use: 'workbench', color: 0xa8733f });
def(67, 'FURNACE', 'Ocak', ['furnace_side', 'furnace_side', 'furnace_side', 'furnace_front'], { hard: 1.6, tier: 1, use: 'furnace', light: 8, color: 0x636d7d });
def(68, 'CHEST', 'Sandık', ['chest_top', 'chest_side', 'planks', 'chest_front'], { hard: 1, tool: 'axe', use: 'chest', shape: SHAPE.BOX, box: [1, 0, 1, 15, 14, 15], color: 0xb0741a });
def(69, 'BED', 'Uyku Tulumu', ['bed_top', 'bed_side', 'planks'], { hard: 0.5, tool: 'axe', use: 'bed', shape: SHAPE.BOX, box: [0, 0, 0, 16, 8, 16], color: 0xb03c34 });
def(70, 'RUNE_ANVIL', 'Rün Örsü', ['anvil_top', 'anvil_side', 'iron_block'], { hard: 2, tier: 2, use: 'anvil', light: 6, color: 0x6ff0ff });
def(71, 'WOOL_RED', 'Kızıl Yün', 'wool_red', { hard: 0.5, tool: 'none', color: 0xb03c34 });
def(72, 'WOOL_BLUE', 'Mavi Yün', 'wool_blue', { hard: 0.5, tool: 'none', color: 0x3a7eb0 });
def(73, 'WOOL_GOLD', 'Altın Yün', 'wool_gold', { hard: 0.5, tool: 'none', color: 0xd29c34 });
def(74, 'WOOL_GREEN', 'Yeşil Yün', 'wool_green', { hard: 0.5, tool: 'none', color: 0x448e5a });
def(75, 'WOOL_WHITE', 'Ak Yün', 'wool_white', { hard: 0.5, tool: 'none', color: 0xe4e0d6 });
def(76, 'WOOL_BLACK', 'Kara Yün', 'wool_black', { hard: 0.5, tool: 'none', color: 0x30333f });
def(77, 'ROOF_RED', 'Kızıl Kiremit', 'roof_red', { hard: 1.2, tier: 1, color: 0x9c4331 });
def(78, 'ROOF_TEAL', 'Zümrüt Kiremit', 'roof_teal', { hard: 1.2, tier: 1, color: 0x27757a });
def(79, 'RED_BRICK', 'Tuğla', 'red_brick', { hard: 1.6, tier: 1, color: 0xb8583f });
def(80, 'ALTAR', 'Muhafız Sunağı', ['altar_top', 'altar_side', 'altar_side'], { hard: -1, use: 'altar', light: 10, color: 0xffc04a, drop: null });
def(81, 'WAYSTONE', 'Yol Taşı', ['waystone', 'waystone', 'marble'], { hard: -1, use: 'waystone', light: 12, color: 0x4fe8ff, drop: null });
def(82, 'PORTAL', 'Boyut Geçidi', 'portal', { hard: -1, solid: false, opaque: false, light: 13, portal: true, color: 0x2fd6c4, drop: null });
def(83, 'RUNE_BRICK', 'Rün Tuğlası', 'rune_brick', { hard: 3, tier: 3, light: 4, color: 0x35555b });
def(84, 'BEDROCK', 'Dipkaya', 'bedrock', { hard: -1, color: 0x151922, drop: null });
def(85, 'IRON_BLOCK', 'Demir Blok', 'iron_block', { hard: 2.5, tier: 2, color: 0xc8cfd6 });
def(86, 'CRYSTAL_BLOCK', 'Kristal Blok', 'crystal_block', { hard: 2, tier: 2, light: 10, color: 0x35b8ea });
def(87, 'HAY', 'Saman Balyası', 'hay', { hard: 0.5, tool: 'axe', color: 0xd3a948 });
def(88, 'BONE', 'Kadim Kemik', 'bone', { hard: 1.2, tier: 1, color: 0xd2c9ae });
def(89, 'SAND_BRICK', 'Kum Tuğlası', 'sand_brick', { hard: 1.5, tier: 1, color: 0xe2bd78 });
def(90, 'INKSTONE', 'Mürekkep Taşı', 'inkstone', { hard: 1.5, tier: 1, color: 0x1b2130 });
def(91, 'PAPER', 'Kâğıt Toprak', 'ink_top', { hard: 0.6, tool: 'shovel', color: 0xe4d9bd });
def(92, 'INK_GRASS', 'Hat Çimi', ['ink_top', 'ink_side', 'inkstone'], { hard: 0.6, tool: 'shovel', drop: 'PAPER', color: 0xe4d9bd });
def(93, 'INK_LAMP', 'Kâğıt Fener', 'ink_lamp', { hard: 0.5, light: 15, color: 0xfff0c0 });
def(94, 'INK_LOG', 'Hat Ağacı', ['ink_top_log', 'ink_side_log', 'ink_top_log'], { hard: 1.2, tool: 'axe', color: 0x2a3245 });
def(95, 'INK_LEAVES', 'Mürekkep Yaprağı', 'ink_leaves', { hard: 0.2, tool: 'axe', opaque: false, leaf: true, sway: 0.4, color: 0x414c63 });
def(96, 'INK_BRICK', 'Mürekkep Tuğla', 'ink_brick', { hard: 1.8, tier: 1, color: 0x1b2130 });
def(97, 'INKGRASS_T', 'Hat Otu', 'inkgrass', { shape: X, drop: 'fiber', color: 0x2a3245 });
def(98, 'INKFLOWER', 'Mühür Çiçeği', 'inkflower', { shape: X, light: 5, color: 0xf0cc70 });
def(100, 'CLOUDSTONE', 'Bulut Taşı', 'cloudstone', { hard: 1.3, tier: 1, color: 0xcbdce8 });
def(101, 'SKY_GRASS', 'Gök Çimi', ['sky_top', 'sky_side', 'cloudstone'], { hard: 0.6, tool: 'shovel', color: 0x43b594 });
def(102, 'PRISM_AMBER', 'Kehribar Prizma', 'prism_amber', { hard: 2, tier: 2, light: 5, color: 0xf0a030 });
def(103, 'PRISM_MINT', 'Zümrüt Prizma', 'prism_mint', { hard: 2, tier: 2, light: 5, color: 0x36c997 });
def(104, 'PRISM_BLUE', 'Gök Prizma', 'prism_blue', { hard: 2, tier: 2, light: 5, color: 0x38a6f0 });
def(105, 'GOLD_TRIM', 'Altın İşleme', 'gold_trim', { hard: 2, tier: 2, color: 0xe0a52c });
def(106, 'BIRCH_LOG', 'Ak Kütük', ['birch_top', 'birch_side', 'birch_top'], { hard: 1.1, tool: 'axe', color: 0xdbd8d0 });
def(107, 'CORAL_LEAVES', 'Mercan Yaprağı', 'coral_leaves', { hard: 0.2, tool: 'axe', opaque: false, leaf: true, sway: 0.4, color: 0xe06a55 });
def(108, 'SKYGRASS_T', 'Gök Otu', 'skygrass', { shape: X, drop: 'fiber', color: 0x43b594 });
def(109, 'SKYFLOWER', 'Şafak Çiçeği', 'skyflower', { shape: X, color: 0xf59377 });
def(110, 'SWAMPGRASS_T', 'Bataklık Otu', 'swampgrass', { shape: X, drop: 'fiber', color: 0x4d864b });
def(111, 'BASALT_BRICK', 'Bazalt Tuğla', 'basalt_brick', { hard: 2, tier: 1, light: 4, color: 0x2f303b });
def(112, 'ICE_BRICK', 'Buz Tuğla', 'ice_brick', { hard: 1.2, tier: 1, color: 0x95d2ee });
def(113, 'MUD', 'Çamur', 'mud', { hard: 0.5, tool: 'shovel', color: 0x473a30 });
def(114, 'BLOSSOM_LEAVES', 'Çiçekli Yaprak', 'blossom_leaves', { hard: 0.2, tool: 'axe', opaque: false, leaf: true, sway: 0.4, color: 0x7dc062 });

export const isSolid = new Uint8Array(256), isOpaque = new Uint8Array(256), lightOf = new Uint8Array(256), shapeOf = new Uint8Array(256).fill(255), isLeaf = new Uint8Array(256);
for (const b of BLOCKS) if (b && b.id) { isSolid[b.id] = +b.solid; isOpaque[b.id] = +(b.opaque && b.shape === SHAPE.CUBE); lightOf[b.id] = b.light; shapeOf[b.id] = b.shape; isLeaf[b.id] = +!!b.leaf; }
export const CHEST = B.CHEST;
