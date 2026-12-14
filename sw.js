// EGG QUEST のサービスワーカー: 一度開いたら、オフラインでも起動して遊べるようにする
// 読み込み方は「ネットワーク優先」: オンラインのときは毎回最新版を取りに行き、取れたら保存し直す。
// オフラインのときだけ、保存した版を返す(なので、更新はこれまでどおり届く)。
// ほかのサイト(ランキングのサーバーなど)への通信は、ここでは扱わない。
// ※ 下の ASSETS は _work/tools/make_sw_list.js で作り直せる(画像などを足したら実行する)
const CACHE = 'eggquest-v1';   // daisuqe.github.io のほかのゲームと保存場所を分けるため、名前は eggquest- で始める
const ASSETS = [
  // ASSETS-BEGIN
  './',
  'index.html',
  'game.js',
  'lang.js',
  'icon.png',
  'manifest.webmanifest',
  'data/card1.bin',
  'data/card2.bin',
  'data/card3.bin',
  'fonts/misaki_gothic.woff2',
  'fonts/yodaka.woff',
  'image/Luneria_damage.png',
  'image/Luneria_fight.png',
  'image/Luneria_fight2.png',
  'image/Luneria_happy.png',
  'image/Luneria_move.png',
  'image/bg/wall_I.png',
  'image/bg/wall_J.png',
  'image/bg/wall_L.png',
  'image/bg/wall_O.png',
  'image/bg/wall_S.png',
  'image/bg/wall_T.png',
  'image/bg/wall_Z.png',
  'image/bin_back.png',
  'image/bin_front.png',
  'image/bin_in.png',
  'image/boss2/BOSS2_II.png',
  'image/boss2/BOSS2_JJ.png',
  'image/boss2/BOSS2_LL.png',
  'image/boss2/BOSS2_OO.png',
  'image/boss2/BOSS2_SS.png',
  'image/boss2/BOSS2_TT.png',
  'image/boss2/BOSS2_ZZ.png',
  'image/close_red.png',
  'image/color_egg_base.png',
  'image/color_egg_color1.png',
  'image/color_egg_color2.png',
  'image/effect_dark.png',
  'image/effect_fireball.png',
  'image/effect_ice.png',
  'image/effect_rock.png',
  'image/effect_thunder.png',
  'image/effect_vines.png',
  'image/effect_water.png',
  'image/enemy2/enemy2_bat.png',
  'image/enemy2/enemy2_crawler.png',
  'image/enemy2/enemy2_ghost.png',
  'image/enemy2/enemy2_goblin.png',
  'image/enemy2/enemy2_harpy.png',
  'image/enemy2/enemy2_kobold.png',
  'image/enemy2/enemy2_mimic.png',
  'image/enemy2/enemy2_mummy.png',
  'image/enemy2/enemy2_orc.png',
  'image/enemy2/enemy2_rockling.png',
  'image/enemy2/enemy2_scorpion.png',
  'image/enemy2/enemy2_servant.png',
  'image/enemy2/enemy2_slime.png',
  'image/enemy2/enemy2_slime_green.png',
  'image/enemy2/enemy2_spider.png',
  'image/enemy2/enemy2_wolf.png',
  'image/monster/II.png',
  'image/monster/IL.png',
  'image/monster/IT.png',
  'image/monster/JI.png',
  'image/monster/JJ.png',
  'image/monster/JL.png',
  'image/monster/JO.png',
  'image/monster/JS.png',
  'image/monster/JT.png',
  'image/monster/LL.png',
  'image/monster/LT.png',
  'image/monster/OI.png',
  'image/monster/OL.png',
  'image/monster/OO.png',
  'image/monster/OT.png',
  'image/monster/SI.png',
  'image/monster/SL.png',
  'image/monster/SO.png',
  'image/monster/SS.png',
  'image/monster/ST.png',
  'image/monster/TT.png',
  'image/monster/ZI.png',
  'image/monster/ZJ.png',
  'image/monster/ZL.png',
  'image/monster/ZO.png',
  'image/monster/ZS.png',
  'image/monster/ZT.png',
  'image/monster/ZZ.png',
  'image/moon-cross-icon.png',
  'image/open_back_red.png',
  'image/open_front_red.png',
  'music/bgm_gameover.js',
  'music/bgm_score_dark.js',
  'music/bgm_score_earth.js',
  'music/bgm_score_fire.js',
  'music/bgm_score_forest.js',
  'music/bgm_score_ice.js',
  'music/bgm_score_thunder.js',
  'music/bgm_score_water.js',
  'music/bgm_title.js',
  // ASSETS-END
];

self.addEventListener('install', e => {
  // 1つ読めなくても、ほかは保存する
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASSETS.map(u =>
    fetch(u, { cache: 'reload' }).then(r => { if (r.ok) return c.put(keyOf(new URL(u, self.registration.scope)), r); }).catch(() => {})))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('eggquest-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// 保存するときの名前: ?t= や ?v= を取りのぞく(同じファイルが何個も保存されないように)
function keyOf(url) { const u = new URL(url); u.search = ''; u.hash = ''; return u.href; }

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // ほかのサイトへの通信は、ふつうどおり(オフラインなら失敗する)
  if (req.headers.has('range')) return;              // 音や動画の部分読みは扱わない
  e.respondWith(fetch(req).then(res => {
    if (res.ok && res.type === 'basic') {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(keyOf(req.url), copy)).catch(() => {});
    }
    return res;
  }).catch(async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(keyOf(req.url)) || await c.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {   // ページを開くとき: index.html を返す
      const page = await c.match(keyOf(new URL('index.html', self.registration.scope))) || await c.match(keyOf(new URL('./', self.registration.scope)));
      if (page) return page;
    }
    return Response.error();
  }));
});
