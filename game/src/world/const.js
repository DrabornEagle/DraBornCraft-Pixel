export const CS = 16, H = 96, SEA = 30, WORLD_R = 640;
export const REALM = { OVER: 0, INK: 1, ISLES: 2 };
export const MODES = ['d2', 'iso', 'd3'];
export const MODE_NAME = { d2: '2D', iso: '2.5D', d3: '3D' };
export const MODE_TITLE = { d2: 'DÜZLEM', iso: 'EĞİK', d3: 'DERİNLİK' };
export const MODE_COLOR = { d2: '#ffb648', iso: '#5fe3a1', d3: '#5cc8ff' };
export const idx = (x, y, z) => (y << 8) | (z << 4) | x;
export const ckey = (cx, cz) => cx + ',' + cz;
export const BIOMES = [
  { id: 0, key: 'vale', name: 'Zümrüt Ova', sub: 'Kök Kral uyuyor', boss: 'yggrath', fog: 0x9fd4e8, sky: [0x3f8fd6, 0xbfe6f2], grade: [1.02, 1.03, 0.98], temp: 0 },
  { id: 1, key: 'desert', name: 'Kor Çölü', sub: 'Kumun altında bir şey yüzüyor', boss: 'sarhazar', fog: 0xf0cf9a, sky: [0x3a86c8, 0xf6dcae], grade: [1.07, 1.0, 0.9], temp: 1 },
  { id: 2, key: 'snow', name: 'Ayaz Doruklar', sub: 'Nefesin donuyor', boss: 'vhalgrim', fog: 0xcfe4f2, sky: [0x5b93c9, 0xe6f3fb], grade: [0.95, 1.0, 1.08], temp: -1 },
  { id: 3, key: 'swamp', name: 'Fısıltı Bataklığı', sub: 'Mantarlar seni dinliyor', boss: 'morvenna', fog: 0x4f8a80, sky: [0x24606a, 0x7fb8a4], grade: [0.93, 1.05, 0.98], temp: 0 },
  { id: 4, key: 'ash', name: 'Kül Diyarı', sub: 'Yer nefes alıyor', boss: 'ignarok', fog: 0x6e4a40, sky: [0x3a2a30, 0xc46a3c], grade: [1.08, 0.97, 0.92], temp: 1 },
  { id: 5, key: 'ocean', name: 'Kırık Deniz', sub: 'Dünyanın kenarı', boss: null, fog: 0x9fd4e8, sky: [0x3f8fd6, 0xbfe6f2], grade: [0.98, 1.02, 1.04], temp: 0 },
  { id: 6, key: 'ink', name: 'Mürekkep Diyarı', sub: 'Burada derinlik yok', boss: 'nyxaal', fog: 0xe9dfc4, sky: [0xcdbf9d, 0xf6eed8], grade: [1.03, 1.0, 0.94], temp: 0 },
  { id: 7, key: 'isles', name: 'Eğik Adalar', sub: 'Geometri canlı', boss: 'oktaron', fog: 0xbfe0ee, sky: [0x2f7fa8, 0xd8f2ea], grade: [1.0, 1.04, 1.03], temp: 0 },
];
