(() => {
  'use strict';

  window.BLOK = window.BLOK || {};

  // Deterministik piksel gürültüsü üreteci
  function createRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function fillNoise(ctx, palette, seed, x0 = 0, y0 = 0, w = 16, h = 16) {
    const rnd = createRng(seed);
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        ctx.fillStyle = palette[Math.floor(rnd() * palette.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  // =========================================================
  // 1. 16x16 PROSEDÜREL VOXEL DOKULARI VE MATERYALLER
  // =========================================================
  function createPixelTexture(drawFn) {
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx);

    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    // Uzaktaki bloklarda piksel titremesini (shimmer) azaltmak için mipmap kullan;
    // yakında piksel piksel keskin görünüm korunur.
    tex.minFilter = THREE.NearestMipmapLinearFilter;
    tex.generateMipmaps = true;
    return tex;
  }

  // 6 yüzlü yön gölgelendirmeli materyal dizisi [+X, -X, +Y, -Y, +Z, -Z]
  function makeCubeMaterials(textures, tintHex = 0xffffff) {
    const faceShades = [0xdadada, 0xdadada, 0xffffff, 0xa2a2a2, 0xebebeb, 0xebebeb];
    const texArray = Array.isArray(textures)
      ? textures
      : [textures, textures, textures, textures, textures, textures];

    return texArray.map((map, idx) => {
      const color = new THREE.Color(tintHex).multiply(new THREE.Color(faceShades[idx]));
      return new THREE.MeshLambertMaterial({ map, color });
    });
  }

  // Temel Blok Dokuları
  const texDirt = createPixelTexture((c) => {
    fillNoise(c, ['#7c5334', '#6b4529', '#8a5e3c', '#5c3a21'], 101);
  });

  const texGrassTop = createPixelTexture((c) => {
    fillNoise(c, ['#4ea832', '#5bb83c', '#429428', '#68c748'], 102);
  });

  const texGrassSide = createPixelTexture((c) => {
    fillNoise(c, ['#7c5334', '#6b4529', '#8a5e3c', '#5c3a21'], 103);
    const rnd = createRng(104);
    for (let x = 0; x < 16; x++) {
      const overhang = 3 + Math.floor(rnd() * 3);
      for (let y = 0; y < overhang; y++) {
        c.fillStyle = rnd() > 0.45 ? '#5bb83c' : '#4ea832';
        c.fillRect(x, y, 1, 1);
      }
      c.fillStyle = '#387d21';
      c.fillRect(x, overhang, 1, 1);
    }
  });

  const texCobble = createPixelTexture((c) => {
    fillNoise(c, ['#7c7c7c', '#696969', '#8f8f8f', '#575757'], 105);
    c.fillStyle = '#424242';
    c.fillRect(0, 5, 16, 1);
    c.fillRect(0, 11, 16, 1);
    c.fillRect(4, 0, 1, 5);
    c.fillRect(11, 0, 1, 5);
    c.fillRect(7, 5, 1, 6);
    c.fillRect(2, 11, 1, 5);
    c.fillRect(13, 11, 1, 5);
  });

  const texStoneBricks = createPixelTexture((c) => {
    fillNoise(c, ['#8d9299', '#7f848c', '#999ea6'], 106);
    c.fillStyle = '#52565e';
    c.fillRect(0, 7, 16, 1);
    c.fillRect(0, 15, 16, 1);
    c.fillRect(7, 0, 1, 7);
    c.fillRect(15, 8, 1, 7);
    c.fillStyle = '#adb3bc';
    c.fillRect(0, 0, 7, 1);
    c.fillRect(8, 0, 8, 1);
    c.fillRect(0, 8, 15, 1);
  });

  const texOakPlanks = createPixelTexture((c) => {
    fillNoise(c, ['#b89158', '#a67f48', '#c69e63'], 107);
    c.fillStyle = '#755529';
    for (let y = 3; y < 16; y += 4) c.fillRect(0, y, 16, 1);
    c.fillRect(6, 0, 1, 3);
    c.fillRect(13, 4, 1, 3);
    c.fillRect(3, 8, 1, 3);
    c.fillRect(10, 12, 1, 3);
  });

  const texOakLogSide = createPixelTexture((c) => {
    const rnd = createRng(108);
    for (let x = 0; x < 16; x++) {
      const darkGroove = x % 3 === 0;
      for (let y = 0; y < 16; y++) {
        if (darkGroove) {
          c.fillStyle = rnd() > 0.3 ? '#473018' : '#3b2612';
        } else {
          c.fillStyle = rnd() > 0.45 ? '#5e4021' : '#6c4b28';
        }
        c.fillRect(x, y, 1, 1);
      }
    }
  });

  const texOakLogTop = createPixelTexture((c) => {
    c.fillStyle = '#5c3f21';
    c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#c49d63';
    c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#9e7a46';
    c.fillRect(4, 4, 8, 8);
    c.fillStyle = '#c49d63';
    c.fillRect(6, 6, 4, 4);
    c.fillStyle = '#856436';
    c.fillRect(7, 7, 2, 2);
  });

  const texEndstone = createPixelTexture((c) => {
    fillNoise(c, ['#e5e2a8', '#d5d192', '#f0edb9', '#c4bf7e'], 109);
    const rnd = createRng(110);
    c.fillStyle = '#b3ae6d';
    for (let i = 0; i < 14; i++) {
      c.fillRect(Math.floor(rnd() * 15), Math.floor(rnd() * 15), 2, 1);
    }
  });

  const texObsidian = createPixelTexture((c) => {
    fillNoise(c, ['#140f24', '#1d1533', '#0d0918', '#261b42'], 111);
    const flecks = [
      [3, 2], [4, 3], [11, 4], [12, 4], [6, 8], [7, 9], [2, 12], [10, 13], [13, 11]
    ];
    flecks.forEach(([x, y], i) => {
      c.fillStyle = i % 2 === 0 ? '#5b21b6' : '#3b0764';
      c.fillRect(x, y, 1, 1);
    });
  });

  const texFurnaceTop = createPixelTexture((c) => {
    fillNoise(c, ['#858585', '#787878', '#919191'], 112);
    c.strokeStyle = '#525252';
    c.strokeRect(0.5, 0.5, 15, 15);
  });

  const texFurnaceSide = createPixelTexture((c) => {
    fillNoise(c, ['#7a7a7a', '#6b6b6b', '#888888'], 113);
    c.fillStyle = '#4a4a4a';
    c.fillRect(0, 0, 16, 2);
    c.fillRect(0, 14, 16, 2);
  });

  const texFurnaceFront = createPixelTexture((c) => {
    fillNoise(c, ['#7a7a7a', '#6b6b6b', '#888888'], 114);
    // Üst havalandırma ve alt ateş haznesi
    c.fillStyle = '#1e293b';
    c.fillRect(3, 3, 10, 3);
    c.fillRect(4, 8, 8, 6);
    c.fillStyle = '#f97316';
    c.fillRect(5, 10, 6, 4);
    c.fillStyle = '#facc15';
    c.fillRect(6, 11, 4, 3);
  });

  const texDiamondBlock = createPixelTexture((c) => {
    fillNoise(c, ['#38bdf8', '#22d3ee', '#67e8f9', '#0ea5e9'], 115);
    c.fillStyle = '#cffafe';
    c.fillRect(2, 2, 12, 1);
    c.fillRect(2, 2, 1, 12);
    c.fillStyle = '#0284c7';
    c.fillRect(2, 13, 12, 1);
    c.fillRect(13, 2, 1, 12);
  });

  const texEmeraldBlock = createPixelTexture((c) => {
    fillNoise(c, ['#10b981', '#059669', '#34d399', '#047857'], 116);
    c.fillStyle = '#a7f3d0';
    c.fillRect(3, 3, 10, 10);
    c.fillStyle = '#34d399';
    c.fillRect(5, 5, 6, 6);
    c.fillStyle = '#ecfdf5';
    c.fillRect(6, 6, 2, 2);
  });

  const texTntSide = createPixelTexture((c) => {
    for (let x = 0; x < 16; x++) {
      c.fillStyle = x % 2 === 0 ? '#dc2626' : '#b91c1c';
      c.fillRect(x, 0, 1, 16);
    }
    // Beyaz orta şerit
    c.fillStyle = '#f8fafc';
    c.fillRect(0, 5, 16, 6);
    // Piksel "TNT" yazısı
    c.fillStyle = '#0f172a';
    // T
    c.fillRect(2, 6, 3, 1);
    c.fillRect(3, 6, 1, 4);
    // N
    c.fillRect(6, 6, 1, 4);
    c.fillRect(7, 7, 1, 1);
    c.fillRect(8, 8, 1, 1);
    c.fillRect(9, 6, 1, 4);
    // T
    c.fillRect(11, 6, 3, 1);
    c.fillRect(12, 6, 1, 4);
  });

  const texTntTop = createPixelTexture((c) => {
    c.fillStyle = '#dc2626';
    c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#991b1b';
    c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#475569';
    c.fillRect(6, 6, 4, 4);
    c.fillStyle = '#facc15';
    c.fillRect(7, 7, 2, 2);
  });

  function createWoolTexture(palette, seed) {
    return createPixelTexture((c) => {
      fillNoise(c, palette, seed);
      c.fillStyle = 'rgba(255,255,255,0.16)';
      for (let y = 0; y < 16; y += 2) {
        for (let x = (y % 4 === 0 ? 0 : 1); x < 16; x += 2) {
          c.fillRect(x, y, 1, 1);
        }
      }
    });
  }

  const texWoolRed = createWoolTexture(['#ef4444', '#dc2626', '#f87171', '#b91c1c'], 120);
  const texWoolBlue = createWoolTexture(['#3b82f6', '#2563eb', '#60a5fa', '#1d4ed8'], 121);
  const texWoolGreen = createWoolTexture(['#22c55e', '#16a34a', '#4ade80', '#15803d'], 122);
  const texWoolYellow = createWoolTexture(['#eab308', '#ca8a04', '#facc15', '#a16207'], 123);
  const texWoolWhite = createWoolTexture(['#f8fafc', '#e2e8f0', '#cbd5e1', '#ffffff'], 124);

  // Harita süs blokları: gerçek dokulu yosunlu kırıktaş, fener ve çiçekler
  // (önceden dokusuz düz renkli yedek materyallere düşüp "boşluk / bozuk kare" gibi görünüyorlardı)
  const texMossyCobble = createPixelTexture((c) => {
    fillNoise(c, ['#7c7c7c', '#696969', '#8f8f8f', '#575757'], 125);
    // Taş blokları arasındaki derzler
    c.fillStyle = '#3f4a3a';
    c.fillRect(0, 5, 16, 1);
    c.fillRect(0, 11, 16, 1);
    c.fillRect(4, 0, 1, 5);
    c.fillRect(11, 0, 1, 5);
    c.fillRect(7, 5, 1, 6);
    c.fillRect(2, 11, 1, 5);
    c.fillRect(13, 11, 1, 5);
    // Taşların üzerine deterministik yosun lekeleri
    const rnd = createRng(126);
    const moss = ['#4a7a2c', '#3c681f', '#5c8f38', '#33591c', '#6a9c44'];
    for (let i = 0; i < 82; i++) {
      c.fillStyle = moss[Math.floor(rnd() * moss.length)];
      const mx = Math.floor(rnd() * 16);
      const my = Math.floor(rnd() * 16);
      c.fillRect(mx, my, 1, 1);
      if (rnd() > 0.6) c.fillRect((mx + 1) % 16, my, 1, 1);
    }
  });

  const texLantern = createPixelTexture((c) => {
    // Koyu ahşap/metal çerçeve
    c.fillStyle = '#3b2612';
    c.fillRect(0, 0, 16, 16);
    // Sıcak ışık panelleri
    c.fillStyle = '#d97706';
    c.fillRect(2, 2, 12, 12);
    c.fillStyle = '#fbbf24';
    c.fillRect(3, 3, 10, 10);
    c.fillStyle = '#fde047';
    c.fillRect(4, 4, 8, 8);
    c.fillStyle = '#fef9c3';
    c.fillRect(6, 6, 4, 4);
    // İnce çerçeve çizgileri (4 panelli fener görünümü)
    c.fillStyle = '#3b2612';
    c.fillRect(7, 2, 2, 12);
    c.fillRect(2, 7, 12, 2);
    c.fillStyle = '#5e4021';
    c.fillRect(0, 0, 16, 1);
    c.fillRect(0, 15, 16, 1);
    c.fillRect(0, 0, 1, 16);
    c.fillRect(15, 0, 1, 16);
  });

  function createFlowerTexture(petalDark, petalMain, petalLight, centerCol, seed) {
    return createPixelTexture((c) => {
      // Yaprak / çim zemini
      fillNoise(c, ['#2f7d1f', '#3b8f2a', '#276b19'], seed);
      c.fillStyle = '#3f9a2a';
      c.fillRect(1, 6, 5, 4);
      c.fillRect(10, 6, 5, 4);
      c.fillRect(6, 10, 4, 5);
      // Taç yaprakları
      c.fillStyle = petalDark;
      c.fillRect(4, 3, 8, 8);
      c.fillRect(3, 5, 10, 4);
      c.fillStyle = petalMain;
      c.fillRect(5, 4, 6, 6);
      c.fillRect(4, 6, 8, 2);
      c.fillStyle = petalLight;
      c.fillRect(5, 5, 2, 2);
      c.fillRect(9, 5, 2, 2);
      // Çiçek göbeği
      c.fillStyle = centerCol;
      c.fillRect(7, 6, 2, 2);
    });
  }
  const texFlowerRed = createFlowerTexture('#b91c1c', '#ef4444', '#fca5a5', '#facc15', 127);
  const texFlowerYellow = createFlowerTexture('#ca8a04', '#facc15', '#fef9c3', '#b45309', 128);

  window.BLOK.createPixelTexture = createPixelTexture;

  // =========================================================
  // 1B. AŞAMALI BLOK KIRILMA / ÇATLAK DOKULARI (0..9)
  // =========================================================
  function createCrackTextures() {
    const stages = [];
    const crackPaths = [
      [[7, 7], [8, 7]],
      [[7, 8], [8, 8], [6, 6]],
      [[9, 6], [6, 8], [5, 7], [9, 9]],
      [[5, 5], [10, 5], [6, 10], [10, 10]],
      [[4, 7], [11, 7], [7, 4], [7, 11], [4, 4]],
      [[3, 6], [12, 6], [6, 3], [8, 12], [11, 11], [3, 10]],
      [[2, 5], [13, 5], [5, 2], [9, 13], [12, 9], [2, 11], [10, 2]],
      [[1, 4], [14, 4], [4, 1], [11, 14], [1, 9], [14, 10], [6, 14], [13, 2]],
      [[1, 2], [14, 1], [2, 14], [14, 13], [0, 7], [15, 8], [8, 0], [8, 15], [3, 13]],
      [[0, 1], [15, 0], [1, 15], [15, 15], [0, 11], [15, 4], [5, 0], [11, 15], [3, 3], [12, 12]]
    ];

    for (let stage = 0; stage < 10; stage++) {
      const tex = createPixelTexture((c) => {
        c.clearRect(0, 0, 16, 16);
        for (let s = 0; s <= stage; s++) {
          const pts = crackPaths[s];
          for (let i = 0; i < pts.length; i++) {
            const [x, y] = pts[i];
            c.fillStyle = s <= stage - 2 ? 'rgba(10, 12, 18, 0.85)' : 'rgba(20, 24, 34, 0.65)';
            c.fillRect(x, y, 1, 1);
            if (stage >= 4 && x + 1 < 16 && ((x + y + s) & 1) === 0) {
              c.fillStyle = 'rgba(255, 255, 255, 0.16)';
              c.fillRect(x + 1, y, 1, 1);
            }
          }
        }
      });
      stages.push(tex);
    }
    return stages;
  }

  window.BLOK.CrackTextures = createCrackTextures();

  window.BLOK.Textures = {
    grass_top: texGrassTop,
    grass_side: texGrassSide,
    dirt: texDirt,
    cobblestone: texCobble,
    stone_bricks: texStoneBricks,
    oak_planks: texOakPlanks,
    oak_log_side: texOakLogSide,
    oak_log_top: texOakLogTop,
    endstone: texEndstone,
    obsidian: texObsidian,
    furnace_front: texFurnaceFront,
    furnace_side: texFurnaceSide,
    furnace_top: texFurnaceTop,
    diamond_block: texDiamondBlock,
    emerald_block: texEmeraldBlock,
    tnt_side: texTntSide,
    tnt_top: texTntTop,
    wool_red: texWoolRed,
    wool_blue: texWoolBlue,
    wool_green: texWoolGreen,
    wool_yellow: texWoolYellow,
    wool_white: texWoolWhite,
    mossy_cobblestone: texMossyCobble,
    lantern: texLantern,
    flower_red: texFlowerRed,
    flower_yellow: texFlowerYellow
  };

  window.BLOK.Materials = {
    grass: makeCubeMaterials([texGrassSide, texGrassSide, texGrassTop, texDirt, texGrassSide, texGrassSide]),
    dirt: makeCubeMaterials(texDirt),
    cobblestone: makeCubeMaterials(texCobble),
    stone_bricks: makeCubeMaterials(texStoneBricks),
    oak_planks: makeCubeMaterials(texOakPlanks),
    oak_log: makeCubeMaterials([texOakLogSide, texOakLogSide, texOakLogTop, texOakLogTop, texOakLogSide, texOakLogSide]),
    endstone: makeCubeMaterials(texEndstone),
    obsidian: makeCubeMaterials(texObsidian),
    furnace: makeCubeMaterials([texFurnaceSide, texFurnaceSide, texFurnaceTop, texFurnaceTop, texFurnaceFront, texFurnaceSide]),
    diamond_block: makeCubeMaterials(texDiamondBlock),
    emerald_block: makeCubeMaterials(texEmeraldBlock),
    tnt: makeCubeMaterials([texTntSide, texTntSide, texTntTop, texTntTop, texTntSide, texTntSide]),
    wool_red: makeCubeMaterials(texWoolRed),
    wool_blue: makeCubeMaterials(texWoolBlue),
    wool_green: makeCubeMaterials(texWoolGreen),
    wool_yellow: makeCubeMaterials(texWoolYellow),
    wool_white: makeCubeMaterials(texWoolWhite),
    mossy_cobblestone: makeCubeMaterials(texMossyCobble),
    lantern: makeCubeMaterials(texLantern).map((m) => {
      // Fenerler karanlıkta da sıcak parlasın: doku haritası emissive olarak da kullanılır
      m.emissive = new THREE.Color(0x9a5a10);
      m.emissiveMap = texLantern;
      m.emissiveIntensity = 0.55;
      return m;
    }),
    flower_red: makeCubeMaterials(texFlowerRed),
    flower_yellow: makeCubeMaterials(texFlowerYellow)
  };

  // =========================================================
  // 2. 32x32 PİKSEL SANATI EŞYA VE KAYNAK İKONLARI
  // =========================================================
  function createIconDataURL(draw16Fn) {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * 2, y * 2, w * 2, h * 2);
    };
    draw16Fn(px, ctx);
    return canvas.toDataURL('image/png');
  }

  function drawIngot(px, dark, mid, light, shine) {
    px(4, 6, 8, 2, light);
    px(3, 8, 10, 3, mid);
    px(2, 11, 12, 2, dark);
    px(5, 7, 5, 1, shine);
    px(4, 9, 2, 1, shine);
  }

  function drawBlockIcon(px, topCol, leftCol, rightCol, detailFn) {
    // İzometrik 16x16 piksel blok ikonu
    for (let i = 0; i < 6; i++) {
      px(8 - i, 2 + Math.floor(i * 0.5), i * 2, 1, topCol);
      px(2 + i, 5 + Math.floor(i * 0.5), 12 - i * 2, 1, topCol);
    }
    px(2, 5, 6, 7, leftCol);
    px(8, 5, 6, 7, rightCol);
    px(4, 12, 8, 1, leftCol);
    px(6, 13, 4, 1, rightCol);
    if (detailFn) detailFn(px);
  }

  function drawSword(px, bladeMain, bladeEdge, guardCol, hiltCol) {
    // Çapraz kılıç (sol alttan sağ üste)
    for (let i = 0; i < 8; i++) {
      px(6 + i, 9 - i, 2, 2, bladeMain);
      px(7 + i, 9 - i, 1, 1, bladeEdge);
    }
    px(13, 2, 2, 2, bladeEdge);
    // Kabza koruması
    px(4, 8, 2, 2, guardCol);
    px(5, 9, 2, 2, guardCol);
    px(6, 10, 2, 2, guardCol);
    // Sap ve topuz
    px(3, 11, 2, 2, hiltCol);
    px(2, 12, 2, 2, guardCol);
  }

  function drawPickaxe(px, headCol, headLight, handleCol) {
    // Kavisli kazma başı
    px(5, 2, 6, 2, headCol);
    px(6, 2, 4, 1, headLight);
    px(3, 3, 3, 2, headCol);
    px(10, 3, 3, 2, headCol);
    px(2, 5, 2, 2, headCol);
    px(12, 5, 2, 2, headCol);
    // Ahşap sap
    for (let i = 0; i < 9; i++) {
      px(7, 4 + i, 2, 1, handleCol);
    }
  }

  const Icons = {
    iron: createIconDataURL((px) => drawIngot(px, '#64748b', '#cbd5e1', '#f1f5f9', '#ffffff')),
    gold: createIconDataURL((px) => drawIngot(px, '#b45309', '#eab308', '#facc15', '#fef08a')),

    diamond: createIconDataURL((px) => {
      px(5, 3, 6, 2, '#67e8f9');
      px(3, 5, 10, 3, '#22d3ee');
      px(4, 8, 8, 2, '#06b6d4');
      px(5, 10, 6, 2, '#0284c7');
      px(7, 12, 2, 2, '#0369a1');
      px(5, 5, 2, 2, '#ecfeff');
    }),

    emerald: createIconDataURL((px) => {
      px(5, 2, 6, 2, '#34d399');
      px(4, 4, 8, 8, '#10b981');
      px(5, 12, 6, 2, '#047857');
      px(6, 5, 4, 6, '#6ee7b7');
      px(6, 5, 2, 2, '#ecfdf5');
    }),

    wool: createIconDataURL((px) => drawBlockIcon(px, '#ffffff', '#e2e8f0', '#cbd5e1')),
    // Takım renkli yün ikonları: elde tutulan ve yerleştirilen yünle aynı renkte görünür
    wool_red: createIconDataURL((px) => drawBlockIcon(px, '#f87171', '#ef4444', '#b91c1c')),
    wool_blue: createIconDataURL((px) => drawBlockIcon(px, '#60a5fa', '#3b82f6', '#1d4ed8')),
    wool_green: createIconDataURL((px) => drawBlockIcon(px, '#4ade80', '#22c55e', '#15803d')),
    wool_yellow: createIconDataURL((px) => drawBlockIcon(px, '#fde047', '#eab308', '#a16207')),
    wool_white: createIconDataURL((px) => drawBlockIcon(px, '#ffffff', '#e2e8f0', '#cbd5e1')),
    wood: createIconDataURL((px) => drawBlockIcon(px, '#c69e63', '#b89158', '#96703c', (p) => {
      p(2, 8, 6, 1, '#755529');
      p(8, 8, 6, 1, '#5e431f');
    })),
    endstone: createIconDataURL((px) => drawBlockIcon(px, '#f0edb9', '#e5e2a8', '#c4bf7e')),
    obsidian: createIconDataURL((px) => drawBlockIcon(px, '#261b42', '#1d1533', '#140f24', (p) => {
      p(4, 7, 1, 1, '#7c3aed');
      p(10, 9, 1, 1, '#6d28d9');
    })),
    tnt: createIconDataURL((px) => drawBlockIcon(px, '#ef4444', '#dc2626', '#b91c1c', (p) => {
      p(2, 7, 12, 3, '#f8fafc');
      p(4, 8, 2, 1, '#0f172a');
      p(7, 8, 2, 1, '#0f172a');
      p(10, 8, 2, 1, '#0f172a');
    })),

    fireball: createIconDataURL((px) => {
      px(5, 3, 6, 10, '#ea580c');
      px(3, 5, 10, 6, '#ea580c');
      px(4, 4, 8, 8, '#f97316');
      px(5, 5, 6, 6, '#facc15');
      px(6, 6, 4, 4, '#fef9c3');
    }),

    wood_sword: createIconDataURL((px) => drawSword(px, '#b89158', '#d6b27c', '#78350f', '#5c280a')),
    stone_sword: createIconDataURL((px) => drawSword(px, '#94a3b8', '#cbd5e1', '#475569', '#78350f')),
    iron_sword: createIconDataURL((px) => drawSword(px, '#e2e8f0', '#ffffff', '#64748b', '#78350f')),
    diamond_sword: createIconDataURL((px) => drawSword(px, '#22d3ee', '#a5f3fc', '#0284c7', '#78350f')),

    wood_pickaxe: createIconDataURL((px) => drawPickaxe(px, '#b89158', '#d6b27c', '#78350f')),
    iron_pickaxe: createIconDataURL((px) => drawPickaxe(px, '#cbd5e1', '#ffffff', '#78350f')),
    diamond_pickaxe: createIconDataURL((px) => drawPickaxe(px, '#22d3ee', '#a5f3fc', '#78350f')),

    wood_axe: createIconDataURL((px) => {
      // Balta başı
      px(8, 2, 4, 5, '#b89158');
      px(10, 3, 3, 4, '#d6b27c');
      // Sap
      for (let i = 0; i < 10; i++) px(7, 3 + i, 2, 1, '#78350f');
    }),

    shears: createIconDataURL((px) => {
      // Çelik bıçaklar
      px(8, 3, 2, 4, '#e2e8f0');
      px(10, 2, 2, 4, '#cbd5e1');
      px(6, 5, 3, 3, '#94a3b8');
      // Kırmızı tutamaçlar
      px(3, 8, 4, 3, '#dc2626');
      px(6, 10, 4, 3, '#b91c1c');
    }),

    bow: createIconDataURL((px) => {
      // Ahşap yay gövdesi
      px(5, 2, 3, 1, '#92400e');
      px(8, 3, 2, 2, '#b45309');
      px(10, 5, 2, 6, '#92400e');
      px(8, 11, 2, 2, '#b45309');
      px(5, 13, 3, 1, '#92400e');
      // Yay kirişi
      px(5, 3, 1, 10, '#e2e8f0');
    }),

    arrow: createIconDataURL((px) => {
      // Ok ucu
      px(11, 2, 3, 3, '#cbd5e1');
      px(12, 2, 2, 2, '#ffffff');
      // Gövde
      for (let i = 0; i < 7; i++) px(5 + i, 9 - i, 2, 2, '#92400e');
      // Tüyler
      px(2, 11, 3, 3, '#f8fafc');
      px(3, 10, 2, 2, '#ef4444');
    })
  };

  window.BLOK.Icons = Icons;

  // =========================================================
  // 3. PROSEDÜREL WEB AUDIO SES EFEKTLERİ
  // =========================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.noiseBuffer = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = this.ctx.sampleRate;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      return this.ctx;
    }

    tone(freqStart, freqEnd, duration, type = 'sine', volume = 0.14, delay = 0) {
      try {
        const c = this.ensureContext();
        if (!c) return;
        const t = c.currentTime + delay;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freqStart, t);
        if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(15, freqEnd), t + duration);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(volume, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t);
        osc.stop(t + duration + 0.01);
      } catch (_) {}
    }

    noise(duration, filterFreq = 1000, filterType = 'lowpass', volume = 0.14, delay = 0) {
      try {
        const c = this.ensureContext();
        if (!c || !this.noiseBuffer) return;
        const t = c.currentTime + delay;
        const src = c.createBufferSource();
        src.buffer = this.noiseBuffer;

        const filter = c.createBiquadFilter();
        filter.type = filterType;
        filter.frequency.setValueAtTime(filterFreq, t);

        const gain = c.createGain();
        gain.gain.setValueAtTime(volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(c.destination);
        src.start(t);
        src.stop(t + duration + 0.01);
      } catch (_) {}
    }

    playStep() {
      const pitch = 95 + Math.random() * 25;
      this.tone(pitch, 52, 0.055, 'triangle', 0.06);
      this.noise(0.04, 700, 'lowpass', 0.035);
    }

    playPlace() {
      this.tone(250, 145, 0.075, 'square', 0.09);
      this.noise(0.05, 1300, 'bandpass', 0.07);
    }

    playBreak() {
      this.noise(0.13, 820, 'lowpass', 0.16);
      this.tone(165, 68, 0.11, 'sawtooth', 0.09);
    }

    playSwing() {
      this.noise(0.11, 1900, 'bandpass', 0.11);
      this.tone(420, 140, 0.09, 'sine', 0.05);
    }

    playHit() {
      this.tone(175, 55, 0.12, 'sawtooth', 0.18);
      this.noise(0.08, 1200, 'lowpass', 0.14);
    }

    playBow() {
      this.tone(520, 190, 0.14, 'triangle', 0.12);
      this.noise(0.09, 2400, 'highpass', 0.06);
    }

    playBlast() {
      this.tone(95, 26, 0.55, 'sawtooth', 0.28);
      this.noise(0.6, 420, 'lowpass', 0.3);
    }

    playBedBreak() {
      this.tone(125, 44, 0.5, 'sawtooth', 0.25);
      this.tone(92, 36, 0.58, 'square', 0.18, 0.06);
      this.noise(0.45, 520, 'lowpass', 0.22);
    }

    playBuy() {
      this.tone(660, 880, 0.09, 'triangle', 0.14, 0);
      this.tone(990, 1320, 0.14, 'triangle', 0.14, 0.075);
    }

    playPickup() {
      this.tone(760, 1220, 0.085, 'sine', 0.1);
    }
  }

  const audioEngine = new SoundEngine();

  // Kullanıcı etkileşiminde AudioContext'i güvenli şekilde uyandır
  const unlockAudio = () => {
    audioEngine.ensureContext();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  window.BLOK.Audio = audioEngine;
})();