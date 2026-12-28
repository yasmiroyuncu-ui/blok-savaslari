(() => {
  'use strict';

  window.BLOK = window.BLOK || {};

  // Yavaş can yenilenmesi ayarları (1 can = yarım kalp, 20 can = 10 kalp)
  const REGEN_DELAY = 4;    // Son hasardan sonra bekleme süresi (saniye)
  const REGEN_INTERVAL = 3; // Her yenilenme arasındaki süre (saniye)
  const REGEN_AMOUNT = 1;   // Tek seferde yenilenen can miktarı (yarım kalp)

  const TEAM_IDS = ['red', 'blue', 'green', 'yellow'];
  const DEFAULT_TEAM_INFO = {
    red:    { id: 'red',    name: 'Kırmızı', hex: 0xef4444, css: '#ef4444', rot: 2 },
    blue:   { id: 'blue',   name: 'Mavi',    hex: 0x3b82f6, css: '#3b82f6', rot: 0 },
    green:  { id: 'green',  name: 'Yeşil',   hex: 0x22c55e, css: '#22c55e', rot: 3 },
    yellow: { id: 'yellow', name: 'Sarı',    hex: 0xeab308, css: '#eab308', rot: 1 }
  };

  function getTeam(tid) {
    return (window.BLOK.TEAM_CONFIG && window.BLOK.TEAM_CONFIG[tid]) || DEFAULT_TEAM_INFO[tid] || DEFAULT_TEAM_INFO.red;
  }

  // =========================================================
  // 0. GARANTİLİ MINECRAFT BEDWARS CHEST GUI STİL ENJEKSİYONU
  // =========================================================
  function injectMinecraftShopStyles() {
    if (document.getElementById('mc-bedwars-gui-style')) return;
    const style = document.createElement('style');
    style.id = 'mc-bedwars-gui-style';
    style.textContent = `
      #shop-modal > div,
      #shop-modal .modal-box,
      #shop-modal .shop-container {
        max-width: 780px !important;
        width: 92vw !important;
        max-height: 84vh !important;
        background: #C6C6C6 !important;
        border-top: 4px solid #FFFFFF !important;
        border-left: 4px solid #FFFFFF !important;
        border-bottom: 4px solid #555555 !important;
        border-right: 4px solid #555555 !important;
        border-radius: 0 !important;
        padding: 12px 14px !important;
        color: #222222 !important;
        box-shadow: 0 18px 48px rgba(0, 0, 0, 0.85) !important;
        display: flex !important;
        flex-direction: column !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
      }

      #shop-modal > div > div:first-child {
        padding-bottom: 8px !important;
        margin-bottom: 8px !important;
      }

      #shop-title {
        color: #222222 !important;
        font-weight: 900 !important;
        font-size: 16px !important;
        letter-spacing: 0.02em !important;
        text-shadow: 1px 1px 0 #FFFFFF !important;
      }

      #shop-tab-items,
      #shop-tab-upgrades {
        background: #9E9E9E !important;
        border-top: 2px solid #FFFFFF !important;
        border-left: 2px solid #FFFFFF !important;
        border-bottom: 2px solid #555555 !important;
        border-right: 2px solid #555555 !important;
        border-radius: 0 !important;
        color: #1E1E1E !important;
        font-weight: 800 !important;
        font-size: 11px !important;
        line-height: 1.2 !important;
        padding: 5px 11px !important;
        cursor: pointer !important;
        transition: background-color 0.1s ease !important;
      }

      #shop-tab-items:hover,
      #shop-tab-upgrades:hover {
        background: #B2B2B2 !important;
      }

      #shop-tab-items.active,
      #shop-tab-upgrades.active {
        background: #3B8526 !important;
        border-top: 3px solid #65C449 !important;
        border-left: 3px solid #65C449 !important;
        border-bottom: 3px solid #1E4D12 !important;
        border-right: 3px solid #1E4D12 !important;
        color: #FFFFFF !important;
        text-shadow: 1px 1px 0 #1B3F11 !important;
      }

      #btn-close-shop {
        background: #B91C1C !important;
        border-top: 2px solid #FCA5A5 !important;
        border-left: 2px solid #FCA5A5 !important;
        border-bottom: 2px solid #7F1D1D !important;
        border-right: 2px solid #7F1D1D !important;
        border-radius: 0 !important;
        color: #FFFFFF !important;
        font-weight: 900 !important;
        font-size: 11px !important;
        line-height: 1.2 !important;
        padding: 4px 10px !important;
        cursor: pointer !important;
      }

      #btn-close-shop:hover {
        background: #DC2626 !important;
      }

      #shop-resources {
        display: flex !important;
        flex-wrap: wrap !important;
        align-items: center !important;
        gap: 10px !important;
        background: #373737 !important;
        border-top: 2px solid #1E1E1E !important;
        border-left: 2px solid #1E1E1E !important;
        border-bottom: 2px solid #FFFFFF !important;
        border-right: 2px solid #FFFFFF !important;
        padding: 4px 10px !important;
        margin-bottom: 8px !important;
        border-radius: 0 !important;
      }

      .mc-cat-bar {
        display: flex !important;
        flex-direction: row !important;
        flex-wrap: wrap !important;
        gap: 6px !important;
        margin-bottom: 8px !important;
      }

      .mc-cat-btn {
        background: #9E9E9E !important;
        border-top: 2px solid #FFFFFF !important;
        border-left: 2px solid #FFFFFF !important;
        border-bottom: 2px solid #555555 !important;
        border-right: 2px solid #555555 !important;
        border-radius: 0 !important;
        color: #1E1E1E !important;
        font-weight: 800 !important;
        font-size: 11px !important;
        line-height: 1.2 !important;
        padding: 4px 10px !important;
        cursor: pointer !important;
        transition: background-color 0.1s ease !important;
      }

      .mc-cat-btn:hover {
        background: #B0B0B0 !important;
      }

      .mc-cat-btn.active {
        background: #3B8526 !important;
        border-top: 3px solid #65C449 !important;
        border-left: 3px solid #65C449 !important;
        border-bottom: 3px solid #1E4D12 !important;
        border-right: 3px solid #1E4D12 !important;
        color: #FFFFFF !important;
        text-shadow: 1px 1px 0 #1B3F11 !important;
      }

      #shop-items {
        display: block !important;
        width: 100% !important;
        background: transparent !important;
        padding: 0 !important;
      }

      .mc-items-grid {
        display: grid !important;
        grid-template-columns: repeat(auto-fill, minmax(152px, 1fr)) !important;
        gap: 8px !important;
        max-height: 52vh !important;
        overflow-y: auto !important;
        padding: 2px !important;
      }

      .mc-item-slot {
        background: #8B8B8B !important;
        border-top: 3px solid #373737 !important;
        border-left: 3px solid #373737 !important;
        border-bottom: 3px solid #FFFFFF !important;
        border-right: 3px solid #FFFFFF !important;
        padding: 8px 6px !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: flex-start !important;
        gap: 3px !important;
        text-align: center !important;
        min-height: 122px !important;
        cursor: pointer !important;
        border-radius: 0 !important;
        box-sizing: border-box !important;
        transition: background-color 0.1s ease !important;
      }

      .mc-item-slot:hover {
        background: #A2A2A2 !important;
      }

      .mc-item-slot.mc-slot-disabled {
        opacity: 0.78 !important;
        cursor: default !important;
      }

      .mc-item-icon {
        width: 32px !important;
        height: 32px !important;
        flex: 0 0 32px !important;
        flex-shrink: 0 !important;
        margin-bottom: 2px !important;
        image-rendering: pixelated !important;
        object-fit: contain !important;
        filter: drop-shadow(2px 2px 0 rgba(0, 0, 0, 0.45)) !important;
      }

      .mc-item-name {
        color: #FFFFFF !important;
        font-weight: 800 !important;
        font-size: 11.5px !important;
        line-height: 1.2 !important;
        text-shadow: 1.5px 1.5px 0 #1E1E1E !important;
        margin: 0 !important;
        flex-shrink: 0 !important;
        word-break: break-word !important;
      }

      .mc-item-desc {
        color: #F1F5F9 !important;
        font-size: 10px !important;
        line-height: 1.25 !important;
        text-shadow: 1px 1px 0 #262626 !important;
        margin: 0 !important;
      }

      .mc-item-cost {
        display: inline-flex !important;
        align-items: center !important;
        justify-content: center !important;
        gap: 4px !important;
        background: rgba(18, 22, 32, 0.85) !important;
        border: 1px solid rgba(255, 255, 255, 0.25) !important;
        padding: 2px 8px !important;
        font-weight: 900 !important;
        font-size: 10.5px !important;
        line-height: 1.25 !important;
        text-shadow: 1px 1px 0 #000000 !important;
        margin-top: auto !important;
        flex-shrink: 0 !important;
        border-radius: 0 !important;
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================
  // 1. PİKSEL İKON YARDIMCISI (window.BLOK.Icons + FALLBACK CANVAS)
  // =========================================================
  const FALLBACK_ICON_CACHE = {};

  function getFallbackIconDataURL(iconKey) {
    if (FALLBACK_ICON_CACHE[iconKey]) {
      return FALLBACK_ICON_CACHE[iconKey];
    }

    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    const px = (x, y, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(x * 2, y * 2, w * 2, h * 2);
    };

    const drawChestplate = (mainCol, lightCol, darkCol, trimCol) => {
      px(2, 2, 4, 3, mainCol);
      px(10, 2, 4, 3, mainCol);
      px(3, 2, 2, 1, lightCol);
      px(11, 2, 2, 1, lightCol);
      px(6, 3, 4, 2, darkCol);
      px(2, 5, 12, 3, mainCol);
      px(4, 8, 8, 5, mainCol);
      px(5, 13, 6, 1, darkCol);
      px(4, 5, 2, 6, lightCol);
      px(10, 5, 2, 6, darkCol);
      px(7, 6, 2, 5, trimCol);
    };

    const drawSword = (bladeCol, edgeCol, guardCol, hiltCol, enchanted = false) => {
      for (let i = 0; i < 8; i++) {
        px(6 + i, 9 - i, 2, 2, bladeCol);
        px(7 + i, 9 - i, 1, 1, edgeCol);
      }
      px(13, 2, 2, 2, edgeCol);
      px(4, 8, 2, 2, guardCol);
      px(5, 9, 2, 2, guardCol);
      px(6, 10, 2, 2, guardCol);
      px(3, 11, 2, 2, hiltCol);
      px(2, 12, 2, 2, guardCol);
      if (enchanted) {
        px(3, 3, 1, 3, '#fde047');
        px(2, 4, 3, 1, '#fde047');
        px(11, 11, 1, 3, '#fde047');
        px(10, 12, 3, 1, '#fde047');
      }
    };

    const drawPickaxe = (headCol, lightCol, darkCol) => {
      px(4, 2, 8, 2, headCol);
      px(3, 3, 2, 2, headCol);
      px(11, 3, 2, 2, headCol);
      px(2, 4, 2, 2, darkCol);
      px(12, 4, 2, 2, darkCol);
      px(5, 2, 6, 1, lightCol);
      for (let i = 0; i < 9; i++) {
        px(7, 4 + i, 2, 1, i % 2 === 0 ? '#92400e' : '#78350f');
      }
      px(7, 13, 2, 1, '#451a03');
    };

    const drawAxe = (headCol, lightCol, darkCol) => {
      px(7, 2, 5, 2, headCol);
      px(8, 4, 5, 3, headCol);
      px(9, 7, 3, 2, darkCol);
      px(11, 3, 2, 4, lightCol);
      for (let i = 0; i < 10; i++) {
        px(6, 3 + i, 2, 1, i % 2 === 0 ? '#92400e' : '#78350f');
      }
      px(6, 13, 2, 1, '#451a03');
    };

    const drawPotion = (liquidCol, highlightCol) => {
      px(6, 2, 4, 1, '#92400e');
      px(6, 3, 4, 2, '#cbd5e1');
      px(5, 5, 6, 1, '#e2e8f0');
      px(4, 6, 8, 7, '#cbd5e1');
      px(5, 13, 6, 1, '#94a3b8');
      px(5, 7, 6, 6, liquidCol);
      px(6, 8, 2, 3, highlightCol);
    };

    if (iconKey === 'iron') {
      px(3, 6, 10, 5, '#cbd5e1');
      px(4, 5, 8, 2, '#f8fafc');
      px(4, 10, 8, 2, '#64748b');
      px(5, 6, 5, 2, '#ffffff');
    } else if (iconKey === 'gold') {
      px(3, 6, 10, 5, '#facc15');
      px(4, 5, 8, 2, '#fef08a');
      px(4, 10, 8, 2, '#b45309');
      px(5, 6, 5, 2, '#ffffff');
    } else if (iconKey === 'diamond') {
      px(5, 3, 6, 2, '#a5f3fc');
      px(3, 5, 10, 4, '#22d3ee');
      px(4, 9, 8, 3, '#0891b2');
      px(6, 12, 4, 2, '#0e7490');
      px(5, 5, 3, 2, '#ffffff');
    } else if (iconKey === 'emerald') {
      px(5, 3, 6, 2, '#6ee7b7');
      px(4, 5, 8, 6, '#10b981');
      px(5, 11, 6, 2, '#047857');
      px(6, 5, 2, 3, '#d1fae5');
    } else if (iconKey === 'wool') {
      px(2, 2, 12, 12, '#f1f5f9');
      px(3, 3, 10, 10, '#ffffff');
      px(4, 5, 3, 2, '#cbd5e1');
      px(9, 8, 3, 3, '#cbd5e1');
      px(5, 10, 3, 2, '#e2e8f0');
    } else if (iconKey === 'wood') {
      px(2, 2, 12, 12, '#92400e');
      px(3, 3, 10, 3, '#b45309');
      px(3, 7, 10, 3, '#d97706');
      px(3, 11, 10, 2, '#b45309');
      px(2, 6, 12, 1, '#78350f');
      px(2, 10, 12, 1, '#78350f');
    } else if (iconKey === 'cobblestone') {
      px(2, 2, 12, 12, '#475569');
      px(3, 3, 4, 4, '#94a3b8');
      px(8, 3, 5, 3, '#64748b');
      px(3, 8, 5, 5, '#64748b');
      px(9, 7, 4, 6, '#94a3b8');
    } else if (iconKey === 'endstone') {
      px(2, 2, 12, 12, '#eab308');
      px(3, 3, 10, 10, '#fef08a');
      px(4, 4, 3, 2, '#fde047');
      px(9, 7, 3, 3, '#ca8a04');
      px(5, 10, 4, 2, '#fde047');
    } else if (iconKey === 'blast_glass') {
      px(2, 2, 12, 12, '#38bdf8');
      px(3, 3, 10, 10, '#bae6fd');
      px(4, 4, 8, 8, '#e0f2fe');
      px(4, 4, 3, 1, '#ffffff');
      px(4, 5, 1, 2, '#ffffff');
      px(10, 10, 2, 2, '#ffffff');
    } else if (iconKey === 'obsidian') {
      px(2, 2, 12, 12, '#090d16');
      px(3, 3, 10, 10, '#1e1b4b');
      px(4, 4, 2, 2, '#7e22ce');
      px(9, 6, 3, 2, '#581c87');
      px(5, 10, 3, 2, '#a855f7');
    } else if (iconKey === 'ladder') {
      px(4, 2, 2, 12, '#92400e');
      px(10, 2, 2, 12, '#92400e');
      px(4, 4, 8, 2, '#d97706');
      px(4, 8, 8, 2, '#d97706');
      px(4, 12, 8, 2, '#d97706');
    } else if (iconKey === 'tnt') {
      px(2, 2, 12, 12, '#dc2626');
      px(2, 6, 12, 4, '#f8fafc');
      px(3, 7, 2, 2, '#0f172a');
      px(7, 7, 2, 2, '#0f172a');
      px(11, 7, 2, 2, '#0f172a');
    } else if (iconKey === 'wood_sword') {
      drawSword('#b45309', '#f59e0b', '#78350f', '#451a03', false);
    } else if (iconKey === 'stone_sword') {
      drawSword('#94a3b8', '#e2e8f0', '#475569', '#78350f', false);
    } else if (iconKey === 'iron_sword') {
      drawSword('#e2e8f0', '#ffffff', '#94a3b8', '#78350f', false);
    } else if (iconKey === 'diamond_sword') {
      drawSword('#22d3ee', '#a5f3fc', '#0891b2', '#78350f', false);
    } else if (iconKey === 'knockback_stick') {
      for (let i = 0; i < 10; i++) {
        px(3 + i, 12 - i, 2, 2, '#92400e');
        px(4 + i, 12 - i, 1, 1, '#d97706');
      }
      px(12, 2, 2, 2, '#c084fc');
      px(10, 2, 1, 1, '#e879f9');
      px(13, 5, 1, 1, '#e879f9');
    } else if (iconKey === 'armor_chain') {
      drawChestplate('#94a3b8', '#cbd5e1', '#475569', '#64748b');
      for (let y = 5; y <= 11; y += 2) {
        for (let x = 4; x <= 10; x += 2) {
          px(x, y, 1, 1, '#334155');
        }
      }
    } else if (iconKey === 'armor_iron') {
      drawChestplate('#e2e8f0', '#ffffff', '#94a3b8', '#cbd5e1');
    } else if (iconKey === 'armor_diamond') {
      drawChestplate('#22d3ee', '#a5f3fc', '#0891b2', '#67e8f9');
    } else if (iconKey === 'wood_pickaxe') {
      drawPickaxe('#b45309', '#f59e0b', '#78350f');
    } else if (iconKey === 'iron_pickaxe') {
      drawPickaxe('#cbd5e1', '#ffffff', '#64748b');
    } else if (iconKey === 'gold_pickaxe') {
      drawPickaxe('#facc15', '#fef08a', '#b45309');
    } else if (iconKey === 'diamond_pickaxe') {
      drawPickaxe('#22d3ee', '#a5f3fc', '#0891b2');
    } else if (iconKey === 'wood_axe') {
      drawAxe('#b45309', '#f59e0b', '#78350f');
    } else if (iconKey === 'iron_axe') {
      drawAxe('#cbd5e1', '#ffffff', '#64748b');
    } else if (iconKey === 'diamond_axe') {
      drawAxe('#22d3ee', '#a5f3fc', '#0891b2');
    } else if (iconKey === 'shears') {
      px(4, 3, 2, 5, '#e2e8f0');
      px(10, 3, 2, 5, '#e2e8f0');
      px(5, 7, 6, 2, '#94a3b8');
      px(3, 9, 4, 4, '#dc2626');
      px(9, 9, 4, 4, '#dc2626');
      px(4, 10, 2, 2, '#8B8B8B');
      px(10, 10, 2, 2, '#8B8B8B');
    } else if (iconKey === 'bow' || iconKey === 'power_bow') {
      px(5, 2, 3, 1, '#92400e');
      px(4, 3, 2, 2, '#b45309');
      px(3, 5, 2, 6, '#92400e');
      px(4, 11, 2, 2, '#b45309');
      px(5, 13, 3, 1, '#92400e');
      px(8, 3, 1, 10, '#e2e8f0');
      if (iconKey === 'power_bow') {
        px(10, 4, 1, 3, '#facc15');
        px(9, 5, 3, 1, '#facc15');
        px(11, 10, 1, 3, '#f43f5e');
        px(10, 11, 3, 1, '#f43f5e');
      }
    } else if (iconKey === 'arrow') {
      px(10, 3, 3, 3, '#cbd5e1');
      px(11, 3, 2, 2, '#ffffff');
      for (let i = 0; i < 6; i++) {
        px(5 + i, 10 - i, 1, 1, '#92400e');
      }
      px(3, 11, 3, 2, '#f8fafc');
      px(4, 10, 2, 3, '#f8fafc');
    } else if (iconKey === 'golden_apple') {
      px(7, 2, 2, 2, '#78350f');
      px(9, 2, 2, 1, '#22c55e');
      px(4, 4, 8, 2, '#facc15');
      px(3, 6, 10, 5, '#eab308');
      px(4, 11, 8, 2, '#ca8a04');
      px(5, 5, 2, 2, '#fef9c3');
    } else if (iconKey === 'fireball') {
      px(5, 3, 6, 10, '#dc2626');
      px(3, 5, 10, 6, '#dc2626');
      px(4, 4, 8, 8, '#f97316');
      px(5, 5, 6, 6, '#facc15');
      px(6, 6, 4, 4, '#fef9c3');
    } else if (iconKey === 'ender_pearl') {
      px(5, 3, 6, 10, '#064e3b');
      px(3, 5, 10, 6, '#064e3b');
      px(4, 4, 8, 8, '#0d9488');
      px(5, 5, 6, 6, '#2dd4bf');
      px(5, 5, 2, 2, '#ccfbf1');
    } else if (iconKey === 'speed_potion') {
      drawPotion('#38bdf8', '#e0f2fe');
    } else if (iconKey === 'jump_potion') {
      drawPotion('#4ade80', '#dcfce7');
    } else if (iconKey === 'sharpness') {
      drawSword('#38bdf8', '#e0f2fe', '#facc15', '#78350f', true);
    } else if (iconKey === 'protection') {
      px(4, 2, 8, 2, '#38bdf8');
      px(3, 4, 10, 5, '#0284c7');
      px(4, 9, 8, 3, '#0369a1');
      px(6, 12, 4, 2, '#075985');
      px(5, 4, 6, 6, '#7dd3fc');
      px(7, 5, 2, 5, '#facc15');
      px(5, 7, 6, 2, '#facc15');
    } else if (iconKey === 'forge') {
      px(3, 3, 10, 10, '#475569');
      px(4, 4, 8, 3, '#0f172a');
      px(5, 8, 6, 5, '#0f172a');
      px(6, 9, 4, 4, '#f97316');
      px(7, 10, 2, 3, '#facc15');
    } else if (iconKey === 'haste') {
      drawPickaxe('#facc15', '#fef9c3', '#ca8a04');
      px(12, 8, 2, 1, '#fde047');
      px(11, 9, 2, 1, '#fde047');
      px(12, 10, 2, 1, '#fde047');
    } else if (iconKey === 'heal_pool') {
      px(3, 4, 3, 2, '#ef4444');
      px(10, 4, 3, 2, '#ef4444');
      px(2, 6, 12, 3, '#dc2626');
      px(4, 9, 8, 2, '#b91c1c');
      px(6, 11, 4, 2, '#991b1b');
      px(4, 5, 2, 2, '#fca5a5');
    } else if (iconKey === 'trap') {
      px(7, 2, 2, 2, '#facc15');
      px(5, 4, 6, 5, '#ef4444');
      px(4, 9, 8, 3, '#dc2626');
      px(3, 12, 10, 1, '#facc15');
      px(7, 13, 2, 2, '#fde047');
    } else {
      px(3, 3, 10, 10, '#64748b');
      px(4, 4, 8, 8, '#94a3b8');
      px(5, 5, 4, 4, '#e2e8f0');
    }

    const url = canvas.toDataURL('image/png');
    FALLBACK_ICON_CACHE[iconKey] = url;
    return url;
  }

  function getItemIconSrc(iconKey) {
    const icons = window.BLOK.Icons;
    if (icons) {
      // Takım yünü ikonu, oyuncunun takım rengine göre seçilir (eldeki/yerleştirilen yünle aynı renk)
      if (iconKey === 'wool') {
        const teamId = (window.BLOK.Game && window.BLOK.Game.myTeam) || 'red';
        if (icons[`wool_${teamId}`]) return icons[`wool_${teamId}`];
      }
      if (icons[iconKey]) return icons[iconKey];
    }
    return getFallbackIconDataURL(iconKey);
  }

  // =========================================================
  // 1B. GÜNEŞLİ GÖKYÜZÜ KUBBESİ (tek seferlik çizilen equirect doku)
  // =========================================================
  function createSkyDome() {
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 512;
    const ctx = cv.getContext('2d');

    // Dikey gökyüzü degradesi: derin mavi zirve -> açık ufuk -> yumuşak alt boşluk
    const grad = ctx.createLinearGradient(0, 0, 0, cv.height);
    grad.addColorStop(0.0, '#1757b8');
    grad.addColorStop(0.20, '#2f80db');
    grad.addColorStop(0.38, '#66b3ee');
    grad.addColorStop(0.48, '#a9dbfa');
    grad.addColorStop(0.52, '#c6e9fd');
    grad.addColorStop(0.60, '#93c9ef');
    grad.addColorStop(0.80, '#5a9bd8');
    grad.addColorStop(1.0, '#2f6cb0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cv.width, cv.height);

    // Güneş (yön ışığıyla aynı yönde: sağ üst çapraz) — belirgin disk + yumuşak hale
    const sunX = cv.width * 0.3925;
    const sunY = cv.height * 0.1916;
    const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 150);
    glow.addColorStop(0.0, 'rgba(255, 253, 240, 0.96)');
    glow.addColorStop(0.09, 'rgba(255, 249, 220, 0.88)');
    glow.addColorStop(0.20, 'rgba(255, 242, 190, 0.34)');
    glow.addColorStop(0.48, 'rgba(255, 242, 205, 0.10)');
    glow.addColorStop(1.0, 'rgba(255, 240, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, cv.width, cv.height);

    // Equirect dokuda yatayda genişletme katsayısı: küre üzerinde yuvarlak görünmesi için
    const sunLat = (0.5 - sunY / cv.height) * Math.PI;
    const sunStretch = Math.min(3.2, 1 / Math.max(0.3, Math.cos(sunLat)));
    ctx.save();
    ctx.shadowColor = 'rgba(255, 244, 200, 0.95)';
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#fffdf2';
    ctx.beginPath();
    ctx.ellipse(sunX, sunY, 15 * sunStretch, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Yumuşak voxel bulutları (dikiş görünmesin diye yatayda 3 kez sarılarak çizilir)
    let seed = 20261;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let c = 0; c < 15; c++) {
      const cx = rnd() * cv.width;
      const cy = cv.height * (0.11 + rnd() * 0.25);
      const scale = 0.65 + rnd() * 0.8;
      const puffs = 5 + Math.floor(rnd() * 4);
      const alpha = 0.30 + rnd() * 0.26;
      for (let k = 0; k < puffs; k++) {
        const ox = (rnd() - 0.5) * 140 * scale;
        const oy = (rnd() - 0.5) * 22 * scale;
        const rx = (24 + rnd() * 30) * scale;
        const ry = rx * 0.48;
        for (let wrap = -1; wrap <= 1; wrap++) {
          const px = cx + wrap * cv.width + ox;
          const py = cy + oy;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(1, ry / rx);
          const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          cg.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
          cg.addColorStop(0.6, `rgba(246, 251, 255, ${alpha * 0.7})`);
          cg.addColorStop(1, 'rgba(240, 248, 255, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          // Alt tarafa hafif gölge: bulutlara hacim kazandırır
          ctx.save();
          ctx.translate(px, py + ry * 0.42);
          ctx.scale(1, (ry * 0.5) / rx);
          const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
          sg.addColorStop(0, `rgba(96, 140, 190, ${alpha * 0.28})`);
          sg.addColorStop(1, 'rgba(96, 140, 190, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(0, 0, rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    const skyTex = new THREE.CanvasTexture(cv);
    skyTex.magFilter = THREE.LinearFilter;
    skyTex.minFilter = THREE.LinearFilter;
    skyTex.generateMipmaps = false;
    skyTex.wrapS = THREE.RepeatWrapping;
    skyTex.name = 'SkyDome';

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(200, 40, 24),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
        depthTest: false
      })
    );
    mesh.renderOrder = -1000;
    mesh.frustumCulled = false;
    mesh.name = 'SkyDome';
    return mesh;
  }

  // Işın taramasında her karede yeni nesne üretmemek için yeniden kullanılan vektörler
  const _rayOrigin = new THREE.Vector3();
  const _rayDir = new THREE.Vector3();
  const _sunSnap = new THREE.Vector3();
  // Patlamaya hazır TNT için paylaşılan küp geometrisi
  const TNT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);

  function ensureExtraBlockMaterials() {
    if (!window.THREE) return;
    window.BLOK.Materials = window.BLOK.Materials || {};
    if (!window.BLOK.Materials.blast_glass) {
      window.BLOK.Materials.blast_glass = new THREE.MeshLambertMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.62
      });
    }
    if (!window.BLOK.Materials.ladder) {
      window.BLOK.Materials.ladder = new THREE.MeshLambertMaterial({
        color: 0xb45309
      });
    }
  }

  // Patlamaya hazır TNT'nin yanıp sönerken kullanacağı parlak materyal (tek seferlik)
  let cachedTntFlashMaterials = null;
  function getTntFlashMaterials() {
    if (cachedTntFlashMaterials) return cachedTntFlashMaterials;
    const base = window.BLOK.Materials && window.BLOK.Materials.tnt;
    const makeFlash = (srcMat) => new THREE.MeshLambertMaterial({
      map: (srcMat && srcMat.map) || null,
      color: 0xffffff,
      emissive: 0xfff3b0,
      emissiveIntensity: 0.95
    });
    if (Array.isArray(base)) {
      cachedTntFlashMaterials = base.map(makeFlash);
    } else {
      cachedTntFlashMaterials = makeFlash(base);
    }
    return cachedTntFlashMaterials;
  }

  // Patlama efekti: az sayıda kıvılcım + kısa süreli parlama (TNT ve ateş topu için)
  const EXPLOSION_SPARK_COUNT = 16;
  const EXPLOSION_DURATION = 0.5;
  const EXPLOSION_FLASH_DURATION = 0.24;
  const EXPLOSION_SPARK_COLORS = [0xfff7cc, 0xfde047, 0xfbbf24, 0xfb923c, 0xf97316, 0xef4444];
  let cachedExplosionGlowTexture = null;

  function getExplosionGlowTexture() {
    if (cachedExplosionGlowTexture) return cachedExplosionGlowTexture;
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    const ctx = cv.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.3, 'rgba(255, 255, 255, 0.78)');
    g.addColorStop(0.65, 'rgba(255, 255, 255, 0.26)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    cachedExplosionGlowTexture = tex;
    return tex;
  }

  // =========================================================
  // 2. 3D VOXEL KARAKTER, TAM 3D ZIRH SETİ VE BAŞ ÜSTÜ İSİM ETİKETİ
  // =========================================================
  const ARMOR_TIERS = ['leather', 'chain', 'iron', 'diamond'];
  let cachedChainmailTex = null;

  function normalizeArmorTier(val) {
    if (typeof val === 'number') {
      return ARMOR_TIERS[Math.max(0, Math.min(3, Math.floor(val)))] || 'leather';
    }
    if (typeof val === 'string' && ARMOR_TIERS.includes(val)) {
      return val;
    }
    return 'leather';
  }

  function getChainmailTexture() {
    if (cachedChainmailTex) return cachedChainmailTex;
    const cv = document.createElement('canvas');
    cv.width = 16;
    cv.height = 16;
    const c = cv.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#64748b';
    c.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const checker = (x + y) % 2 === 0;
        if (checker) {
          c.fillStyle = (x % 4 === 0) ? '#e2e8f0' : '#94a3b8';
        } else {
          c.fillStyle = '#334155';
        }
        c.fillRect(x, y, 1, 1);
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapLinearFilter;
    tex.generateMipmaps = true;
    cachedChainmailTex = tex;
    return tex;
  }

  function createArmorMaterials(armorKey, teamColorHex) {
    const tier = normalizeArmorTier(armorKey);
    const tHex = teamColorHex !== null && teamColorHex !== undefined ? teamColorHex : 0xef4444;

    if (tier === 'chain') {
      const chainMap = getChainmailTexture();
      return {
        primary: new THREE.MeshLambertMaterial({ map: chainMap, color: 0xd1d5db }),
        accent: new THREE.MeshLambertMaterial({ map: chainMap, color: 0x9ca3af })
      };
    }

    if (tier === 'iron') {
      return {
        primary: new THREE.MeshLambertMaterial({ color: 0xe2e8f0, emissive: 0x1e293b, emissiveIntensity: 0.25 }),
        accent: new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
      };
    }

    if (tier === 'diamond') {
      return {
        primary: new THREE.MeshLambertMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.35 }),
        accent: new THREE.MeshLambertMaterial({ color: 0x0891b2 })
      };
    }

    // Başlangıç Deri Zırhı: Oyuncunun takım rengine boyalı (Kırmızı, Mavi, Yeşil, Sarı)
    const mainCol = new THREE.Color(tHex);
    const trimCol = mainCol.clone().multiplyScalar(0.68);
    return {
      primary: new THREE.MeshLambertMaterial({ color: mainCol }),
      accent: new THREE.MeshLambertMaterial({ color: trimCol })
    };
  }

  function updateCharacterArmor(rig, armorKey, teamColorHex = null) {
    if (!rig || !rig.armorMeshes) return;
    const tier = normalizeArmorTier(armorKey);
    const tHex = teamColorHex !== null && teamColorHex !== undefined ? teamColorHex : (rig.teamColorHex || 0xef4444);
    rig.armorTier = tier;
    rig.teamColorHex = tHex;

    const mats = createArmorMaterials(tier, tHex);
    for (let i = 0; i < rig.armorMeshes.length; i++) {
      const entry = rig.armorMeshes[i];
      if (!entry || !entry.mesh) continue;
      entry.mesh.material = entry.isAccent ? mats.accent : mats.primary;
      if (entry.mesh.material && entry.mesh.material.color) {
        entry.mesh.material.userData._origColorHex = entry.mesh.material.color.getHex();
        entry.mesh.material.userData._origEmissiveHex = entry.mesh.material.emissive
          ? entry.mesh.material.emissive.getHex()
          : 0x000000;
      }
    }
  }

  function createFaceTexture(faceType, skinHex) {
    const createTex = window.BLOK.createPixelTexture;
    if (!createTex) return null;

    return createTex((c) => {
      c.fillStyle = skinHex || '#ffdbac';
      c.fillRect(0, 0, 16, 16);

      c.fillStyle = '#ffffff';
      c.fillRect(3, 6, 3, 2);
      c.fillRect(10, 6, 3, 2);
      c.fillStyle = '#0f172a';
      c.fillRect(4, 6, 2, 2);
      c.fillRect(10, 6, 2, 2);

      if (faceType === 'kararli') {
        c.fillStyle = '#1e293b';
        c.fillRect(3, 5, 3, 1);
        c.fillRect(10, 5, 3, 1);
        c.fillStyle = '#7c2d12';
        c.fillRect(6, 11, 4, 1);
      } else if (faceType === 'gozluk') {
        c.fillStyle = '#090d16';
        c.fillRect(2, 5, 5, 3);
        c.fillRect(9, 5, 5, 3);
        c.fillRect(7, 6, 2, 1);
        c.fillStyle = '#38bdf8';
        c.fillRect(3, 6, 1, 1);
        c.fillRect(10, 6, 1, 1);
        c.fillStyle = '#7c2d12';
        c.fillRect(6, 11, 4, 1);
      } else if (faceType === 'maske') {
        c.fillStyle = '#111827';
        c.fillRect(2, 9, 12, 6);
        c.fillStyle = '#334155';
        c.fillRect(4, 10, 8, 1);
      } else {
        c.fillStyle = '#7c2d12';
        c.fillRect(6, 11, 4, 1);
        c.fillRect(5, 10, 1, 1);
        c.fillRect(10, 10, 1, 1);
      }
    });
  }

  function createCharacterMesh(custom = {}, teamColorHex = null, armorKey = 'leather') {
    const skinHex = custom.skin || '#ffdbac';
    const shirtHex = custom.shirt || '#334155';
    const hatType = custom.hat || 'kisa_sac';
    const faceType = custom.face || 'klasik';
    const hasCape = custom.cape !== false;
    const tHex = teamColorHex !== null && teamColorHex !== undefined ? teamColorHex : 0xef4444;
    const normalizedArmor = normalizeArmorTier(armorKey);

    const root = new THREE.Group();
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const skinMat = new THREE.MeshLambertMaterial({ color: skinHex });
    const shirtMat = new THREE.MeshLambertMaterial({ color: shirtHex });
    const pantsMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const bootMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });

    const armorMats = createArmorMaterials(normalizedArmor, tHex);
    const armorMeshes = [];
    const registerArmorPart = (parent, geo, x, y, z, isAccent = false) => {
      const m = new THREE.Mesh(geo, isAccent ? armorMats.accent : armorMats.primary);
      m.position.set(x, y, z);
      parent.add(m);
      armorMeshes.push({ mesh: m, isAccent });
      return m;
    };

    const faceTex = createFaceTexture(faceType, skinHex);
    const faceMat = faceTex ? new THREE.MeshLambertMaterial({ map: faceTex }) : skinMat;
    const headMats = [skinMat, skinMat, skinMat, skinMat, faceMat, skinMat];

    const headPivot = new THREE.Group();
    headPivot.position.set(0, 1.38, 0);
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), headMats);
    headMesh.position.y = 0.23;
    headPivot.add(headMesh);

    const hairMat = new THREE.MeshLambertMaterial({ color: 0x271911 });
    if (hatType === 'kisa_sac') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.13, 0.49), hairMat);
      top.position.set(0, 0.43, 0);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.49, 0.28, 0.11), hairMat);
      back.position.set(0, 0.28, -0.2);
      headPivot.add(top, back);
    } else if (hatType === 'uzun_sac') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), hairMat);
      top.position.set(0, 0.43, 0);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.14), hairMat);
      back.position.set(0, 0.16, -0.2);
      headPivot.add(top, back);
    } else if (hatType === 'bandana') {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.11, 0.5),
        new THREE.MeshLambertMaterial({ color: 0xdc2626 })
      );
      band.position.set(0, 0.37, 0);
      const knot = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.18, 0.1),
        new THREE.MeshLambertMaterial({ color: 0xb91c1c })
      );
      knot.position.set(0, 0.31, -0.27);
      headPivot.add(band, knot);
    } else if (hatType === 'tac') {
      const goldMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), goldMat);
      ring.position.set(0, 0.48, 0);
      headPivot.add(ring);
      [-0.17, 0, 0.17].forEach((sx) => {
        const spike = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.08), goldMat);
        spike.position.set(sx, 0.57, 0.2);
        headPivot.add(spike);
      });
    } else if (hatType === 'migfer') {
      const steelMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.26, 0.52), steelMat);
      dome.position.set(0, 0.4, 0);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.06), steelMat);
      visor.position.set(0, 0.26, 0.25);
      const plume = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.16, 0.34),
        new THREE.MeshLambertMaterial({ color: tHex })
      );
      plume.position.set(0, 0.58, -0.02);
      headPivot.add(dome, visor, plume);
    } else if (hatType === 'kapuson') {
      const hood = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.52), shirtMat);
      hood.position.set(0, 0.24, -0.03);
      headPivot.add(hood);
    }

    // 1. 3D VOXEL KASK KABUĞU (Helmet Shell)
    registerArmorPart(headPivot, new THREE.BoxGeometry(0.53, 0.13, 0.53), 0, 0.44, 0, false);
    registerArmorPart(headPivot, new THREE.BoxGeometry(0.53, 0.33, 0.07), 0, 0.27, -0.23, false);
    registerArmorPart(headPivot, new THREE.BoxGeometry(0.07, 0.31, 0.50), 0.23, 0.27, 0, false);
    registerArmorPart(headPivot, new THREE.BoxGeometry(0.07, 0.31, 0.50), -0.23, 0.27, 0, false);
    registerArmorPart(headPivot, new THREE.BoxGeometry(0.53, 0.09, 0.07), 0, 0.39, 0.23, true);
    registerArmorPart(headPivot, new THREE.BoxGeometry(0.08, 0.10, 0.06), 0, 0.31, 0.24, true);

    bodyGroup.add(headPivot);

    // Gövde + 2. 3D VOXEL GÖĞÜSLÜK (Chestplate)
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.66, 0.26), shirtMat);
    torso.position.set(0, 1.05, 0);
    bodyGroup.add(torso);

    registerArmorPart(bodyGroup, new THREE.BoxGeometry(0.52, 0.62, 0.30), 0, 1.07, 0, false);
    registerArmorPart(bodyGroup, new THREE.BoxGeometry(0.42, 0.42, 0.04), 0, 1.13, 0.15, true);

    // 3. 3D VOXEL PANTOLON KEMERİ (Leggings Pelvis Guard)
    registerArmorPart(bodyGroup, new THREE.BoxGeometry(0.50, 0.16, 0.28), 0, 0.73, 0, true);

    let capePivot = null;
    if (hasCape) {
      capePivot = new THREE.Group();
      capePivot.position.set(0, 1.35, -0.16);
      const capeMat = new THREE.MeshLambertMaterial({ color: tHex });
      const capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.78, 0.04), capeMat);
      capeMesh.position.set(0, -0.39, -0.02);
      capePivot.add(capeMesh);
      bodyGroup.add(capePivot);
    }

    const buildArm = (xOffset) => {
      const pivot = new THREE.Group();
      pivot.position.set(xOffset, 1.34, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), shirtMat);
      sleeve.position.y = -0.13;
      const foreArm = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.36, 0.19), skinMat);
      foreArm.position.y = -0.44;
      pivot.add(sleeve, foreArm);

      registerArmorPart(pivot, new THREE.BoxGeometry(0.24, 0.28, 0.24), 0, -0.13, 0, false);
      registerArmorPart(pivot, new THREE.BoxGeometry(0.25, 0.07, 0.25), 0, -0.25, 0, true);

      bodyGroup.add(pivot);
      return pivot;
    };

    const leftArm = buildArm(0.35);
    const rightArm = buildArm(-0.35);

    const buildLeg = (xOffset) => {
      const pivot = new THREE.Group();
      pivot.position.set(xOffset, 0.72, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.58, 0.24), pantsMat);
      leg.position.y = -0.29;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.14, 0.26), bootMat);
      boot.position.set(0, -0.65, 0.01);
      pivot.add(leg, boot);

      registerArmorPart(pivot, new THREE.BoxGeometry(0.25, 0.43, 0.27), 0, -0.23, 0, false);
      registerArmorPart(pivot, new THREE.BoxGeometry(0.26, 0.20, 0.29), 0, -0.62, 0.015, false);
      registerArmorPart(pivot, new THREE.BoxGeometry(0.27, 0.06, 0.30), 0, -0.69, 0.015, true);

      bodyGroup.add(pivot);
      return pivot;
    };

    const leftLeg = buildLeg(0.13);
    const rightLeg = buildLeg(-0.13);

    // Gölgeler kapalı: karakter parçaları gölge düşürmez/almaz
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });

    return {
      root,
      bodyGroup,
      headPivot,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      capePivot,
      armorMeshes,
      armorTier: normalizedArmor,
      teamColorHex: tHex,
      nameSprite: null
    };
  }

  function animateRig(rig, walkPhase, swingProgress, isSneaking) {
    if (!rig) return;
    const stride = Math.sin(walkPhase) * 0.65;
    rig.leftLeg.rotation.x = stride;
    rig.rightLeg.rotation.x = -stride;
    rig.leftArm.rotation.x = -stride * 0.75;

    if (swingProgress > 0) {
      rig.rightArm.rotation.x = -Math.sin(swingProgress * Math.PI) * 1.95;
    } else {
      rig.rightArm.rotation.x = stride * 0.75;
    }

    if (rig.capePivot) {
      rig.capePivot.rotation.x = 0.14 + Math.abs(Math.sin(walkPhase * 0.5)) * 0.32;
    }
    if (rig.bodyGroup) {
      rig.bodyGroup.scale.y = isSneaking ? 0.88 : 1.0;
    }
    if (rig.nameSprite) {
      rig.nameSprite.position.y = isSneaking ? 2.02 : 2.22;
    }
  }

  function drawNametagCanvas(canvas, text, colorCss = '#ffffff') {
    const ctx = canvas.getContext('2d');
    const displayText = (text || 'Oyuncu').trim() || 'Oyuncu';

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.font = '800 24px "Segoe UI", Tahoma, sans-serif';
    const textWidth = Math.min(272, Math.max(96, Math.ceil(ctx.measureText(displayText).width) + 34));
    const boxX = Math.floor((canvas.width - textWidth) * 0.5);
    const boxY = 10;
    const boxH = 44;

    ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
    ctx.fillRect(boxX, boxY, textWidth, boxH);

    ctx.strokeStyle = colorCss || '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX + 1, boxY + 1, textWidth - 2, boxH - 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
    ctx.strokeText(displayText, canvas.width * 0.5, boxY + boxH * 0.5 + 1, 264);

    ctx.fillStyle = colorCss || '#ffffff';
    ctx.fillText(displayText, canvas.width * 0.5, boxY + boxH * 0.5 + 1, 264);
  }

  function createNameSprite(text, colorCss = '#ffffff') {
    const cv = document.createElement('canvas');
    cv.width = 320;
    cv.height = 64;
    drawNametagCanvas(cv, text, colorCss);

    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthWrite: false
    });
    const spr = new THREE.Sprite(mat);
    spr.scale.set(2.5, 0.5, 1);
    spr.userData = { canvas: cv, text, colorCss };
    return spr;
  }

  function updateNameSprite(sprite, text, colorCss = '#ffffff') {
    if (!sprite || !sprite.userData || !sprite.userData.canvas) return;
    if (sprite.userData.text === text && sprite.userData.colorCss === colorCss) return;
    sprite.userData.text = text;
    sprite.userData.colorCss = colorCss;
    drawNametagCanvas(sprite.userData.canvas, text, colorCss);
    if (sprite.material && sprite.material.map) {
      sprite.material.map.needsUpdate = true;
    }
  }

  // =========================================================
  // 2B. GERÇEK 3D VOXEL PİKSEL-ART KILIÇ, ALET VE BLOK MODELLERİ
  // =========================================================
  const PIXEL_UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

  const SWORD_GRID = [
    '...........DLL',
    '..........DBBL',
    '.........DBBL.',
    '........DBBL..',
    '.......DBBL...',
    '..GG..DBBL....',
    '...GGDBBL.....',
    '....GGBL......',
    '...WWGG.......',
    '..HWW.GG......',
    '.HWW...GG.....',
    'HH............'
  ];

  const STICK_GRID = [
    '...........LL.',
    '..........LBBL',
    '.........LBBL.',
    '........LBBL..',
    '.......LBBL...',
    '......LBBL....',
    '.....LBBL.....',
    '....LBBL......',
    '...LBBL.......',
    '..LBBL........',
    '.LBBL.........',
    'LL............'
  ];

  const PICKAXE_GRID = [
    '.....BBBBBB...',
    '....BLLLLLLB..',
    '...BL......LB.',
    '..BL.......WL.',
    '..........WW..',
    '.........WW...',
    '........WW....',
    '.......WW.....',
    '......WW......',
    '.....WW.......',
    '....WW........',
    '...HW.........',
    '..HH..........'
  ];

  const AXE_GRID = [
    '.......BBBB...',
    '......BLLLLB..',
    '.....BLLLLLB..',
    '.....BLLLLB...',
    '......BBWW....',
    '.......WW.....',
    '......WW......',
    '.....WW.......',
    '....WW........',
    '...WW.........',
    '..HW..........',
    '.HH...........'
  ];

  const SHEARS_GRID = [
    '......LL..LL..',
    '.....BLL.BLL..',
    '....BLL.BLL...',
    '.....BBBBB....',
    '....RR..RR....',
    '...R..RR..R...',
    '...RR....RR...'
  ];

  const BOW_GRID = [
    '....WW........',
    '...W..S.......',
    '..W....S......',
    '.W......S.....',
    '.W......S.....',
    '.W......S.....',
    '..W....S......',
    '...W..S.......',
    '....WW........'
  ];

  const ARROW_GRID = [
    '.........LL...',
    '........BLL...',
    '.......WWB....',
    '......WW......',
    '.....WW.......',
    '....WW........',
    '..FFW.........',
    '.FFF..........',
    'FF............'
  ];

  const FIREBALL_GRID = [
    '...RRRR...',
    '..ROOOOR..',
    '.ROYYYYOR.',
    'ROYYWWYYOR',
    'ROYYWWYYOR',
    '.ROYYYYOR.',
    '..ROOOOR..',
    '...RRRR...'
  ];

  const ORB_GRID = [
    '....DDDD....',
    '..DDBBBBDD..',
    '.DBLLBBBBBD.',
    'DBLWWBBBBBBD',
    'DBLLBBBBBBBD',
    '.DBBBBBBBBD.',
    '..DDBBBBDD..',
    '....DDDD....'
  ];

  const APPLE_GRID = [
    '......WW....',
    '.....WWGG...',
    '...LLLLLL...',
    '..LLBBBBLL..',
    '.LBBBBBBBBL.',
    '.LBBBBBBBBL.',
    '..DBBBBBBD..',
    '...DDDDDD...'
  ];

  const POTION_GRID = [
    '....WW....',
    '...GGGG...',
    '....GG....',
    '..GGGGGG..',
    '.GLLLLLLG.',
    '.GBBBBBBG.',
    '.GBBBBBBG.',
    '..GGGGGG..'
  ];

  const INGOT_GRID = [
    '....LLLL....',
    '..LLBBBBLL..',
    '.LBBBBBBBBL.',
    '.DDBBBBBDDD.',
    '..DDDDDDDD..'
  ];

  const GEM_GRID = [
    '....LLLL....',
    '..LLBBBBLL..',
    '.LBWWWWBBBL.',
    '.LBBBBBBBBL.',
    '..DBBBBBBD..',
    '...DDBBDD...',
    '.....DD.....'
  ];

  const TOOL_PALETTES = {
    wood_sword:      { H: 0x451a03, W: 0x92400e, G: 0x78350f, B: 0xb45309, L: 0xd97706, D: 0x78350f },
    stone_sword:     { H: 0x451a03, W: 0x92400e, G: 0x475569, B: 0x94a3b8, L: 0xcbd5e1, D: 0x64748b },
    iron_sword:      { H: 0x451a03, W: 0x92400e, G: 0x94a3b8, B: 0xe2e8f0, L: 0xffffff, D: 0x94a3b8 },
    diamond_sword:   { H: 0x451a03, W: 0x92400e, G: 0x0e7490, B: 0x22d3ee, L: 0xa5f3fc, D: 0x0891b2 },
    knockback_stick: { B: 0x92400e, L: 0xd97706 },

    wood_pickaxe:    { H: 0x451a03, W: 0x92400e, B: 0xb45309, L: 0xd97706 },
    iron_pickaxe:    { H: 0x451a03, W: 0x92400e, B: 0xdbeafe, L: 0xffffff },
    gold_pickaxe:    { H: 0x451a03, W: 0x92400e, B: 0xfacc15, L: 0xfef08a },
    diamond_pickaxe: { H: 0x451a03, W: 0x92400e, B: 0x22d3ee, L: 0xa5f3fc },
    wood_axe:        { H: 0x451a03, W: 0x92400e, B: 0xb45309, L: 0xd97706 },
    iron_axe:        { H: 0x451a03, W: 0x92400e, B: 0xdbeafe, L: 0xffffff },
    diamond_axe:     { H: 0x451a03, W: 0x92400e, B: 0x22d3ee, L: 0xa5f3fc },
    shears:          { B: 0xcbd5e1, L: 0xffffff, R: 0xdc2626 },

    bow:             { W: 0x92400e, S: 0xe2e8f0 },
    power_bow:       { W: 0x7c2d12, S: 0xfacc15 },
    arrow:           { W: 0x92400e, B: 0x94a3b8, L: 0xf8fafc, F: 0xf1f5f9 },
    fireball:        { R: 0xdc2626, O: 0xf97316, Y: 0xfacc15, W: 0xfef9c3 },
    ender_pearl:     { D: 0x064e3b, B: 0x0d9488, L: 0x2dd4bf, W: 0xccfbf1 },
    golden_apple:    { W: 0x78350f, G: 0x22c55e, L: 0xfef08a, B: 0xfacc15, D: 0xca8a04 },
    speed_potion:    { W: 0x92400e, G: 0xcbd5e1, L: 0xe0f2fe, B: 0x38bdf8 },
    jump_potion:     { W: 0x92400e, G: 0xcbd5e1, L: 0xdcfce7, B: 0x4ade80 },

    iron:            { B: 0xe2e8f0, L: 0xffffff, D: 0x94a3b8 },
    gold:            { B: 0xfacc15, L: 0xfef08a, D: 0xca8a04 },
    diamond:         { B: 0x22d3ee, L: 0xa5f3fc, D: 0x0891b2, W: 0xffffff },
    emerald:         { B: 0x10b981, L: 0x6ee7b7, D: 0x047857, W: 0xffffff }
  };

  function buildExtrudedPixelGrid(rows, palette, pixelSize = 0.031, depth = 0.034) {
    const group = new THREE.Group();
    const h = rows.length;
    const w = rows[0].length;
    const buckets = {};

    for (let r = 0; r < h; r++) {
      const line = rows[r];
      for (let c = 0; c < w; c++) {
        const ch = line[c];
        if (!ch || ch === '.' || palette[ch] === undefined) continue;
        if (!buckets[ch]) buckets[ch] = [];
        const x = (c - w * 0.5 + 0.5) * pixelSize;
        const y = ((h - 1 - r) - h * 0.5 + 0.5) * pixelSize;
        buckets[ch].push([x, y, 0]);
      }
    }

    const dummy = new THREE.Object3D();
    Object.keys(buckets).forEach((ch) => {
      const coords = buckets[ch];
      const mat = new THREE.MeshLambertMaterial({
        color: palette[ch],
        emissive: ch === 'W' && palette.R ? 0xf97316 : 0x000000,
        emissiveIntensity: ch === 'W' && palette.R ? 0.5 : 0
      });
      const inst = new THREE.InstancedMesh(PIXEL_UNIT_BOX, mat, coords.length);
      inst.frustumCulled = false;

      for (let i = 0; i < coords.length; i++) {
        dummy.position.set(coords[i][0], coords[i][1], coords[i][2]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(pixelSize, pixelSize, depth);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    });

    return group;
  }

  function build3DArrowMesh(isPower = false) {
    const group = new THREE.Group();
    const shaftMat = new THREE.MeshLambertMaterial({ color: isPower ? 0x7c2d12 : 0x92400e });
    const tipMat = new THREE.MeshLambertMaterial({
      color: isPower ? 0xfde047 : 0xcbd5e1,
      emissive: isPower ? 0xb45309 : 0x000000,
      emissiveIntensity: isPower ? 0.35 : 0
    });
    const featherMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const nockMat = new THREE.MeshLambertMaterial({ color: isPower ? 0xf43f5e : 0xef4444 });

    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.56), shaftMat);
    group.add(shaft);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 4), tipMat);
    tip.rotation.x = Math.PI * 0.5;
    tip.rotation.z = Math.PI * 0.25;
    tip.position.z = 0.34;
    group.add(tip);

    const vaneH = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.15), featherMat);
    vaneH.position.z = -0.22;
    const vaneV = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.14, 0.15), featherMat);
    vaneV.position.z = -0.22;
    const nock = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.044, 0.04), nockMat);
    nock.position.z = -0.295;
    group.add(vaneH, vaneV, nock);

    return group;
  }

  function buildFirstPersonBow(isPower = false) {
    const group = new THREE.Group();
    const woodMain = new THREE.MeshLambertMaterial({ color: isPower ? 0x7c2d12 : 0x92400e });
    const woodLight = new THREE.MeshLambertMaterial({ color: isPower ? 0xd97706 : 0xb45309 });
    const gripMat = new THREE.MeshLambertMaterial({ color: isPower ? 0xfacc15 : 0x451a03 });
    const stringMat = new THREE.MeshBasicMaterial({ color: isPower ? 0xfef08a : 0xe2e8f0 });

    const addSeg = (w, h, d, x, y, z, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      group.add(m);
    };

    // Orta tutamak ve kavisli üst/alt yay kolları (-Z ileriye dönük)
    addSeg(0.056, 0.13, 0.056, 0, 0, -0.05, gripMat);
    addSeg(0.048, 0.10, 0.048, 0, 0.105, -0.035, woodMain);
    addSeg(0.048, 0.10, 0.048, 0, -0.105, -0.035, woodMain);
    addSeg(0.044, 0.09, 0.044, 0, 0.185, 0.005, woodLight);
    addSeg(0.044, 0.09, 0.044, 0, -0.185, 0.005, woodLight);
    addSeg(0.040, 0.07, 0.040, 0, 0.245, 0.05, woodMain);
    addSeg(0.040, 0.07, 0.040, 0, -0.245, 0.05, woodMain);

    // İnce yay kirişi (üst ve alt yarı; çekildikçe V şeklinde geriye esner)
    const strGeo = new THREE.BoxGeometry(0.009, 1, 0.009);
    const topStr = new THREE.Mesh(strGeo, stringMat);
    const botStr = new THREE.Mesh(strGeo, stringMat);
    group.add(topStr, botStr);

    // Çekim sırasında kirişe oturan 3D ok
    const nockedArrow = build3DArrowMesh(isPower);
    nockedArrow.scale.set(0.84, 0.84, 0.84);
    nockedArrow.rotation.y = Math.PI;
    nockedArrow.visible = false;
    group.add(nockedArrow);

    const updatePull = (pull = 0) => {
      const clamped = Math.max(0, Math.min(1, pull));
      const pullDist = clamped * 0.20;
      const halfSpan = 0.27;
      const segLen = Math.hypot(halfSpan, pullDist);
      const ang = Math.atan2(pullDist, halfSpan);
      const midZ = 0.055 + pullDist * 0.5;

      topStr.position.set(0, halfSpan * 0.5, midZ);
      topStr.scale.set(1, segLen, 1);
      topStr.rotation.x = -ang;

      botStr.position.set(0, -halfSpan * 0.5, midZ);
      botStr.scale.set(1, segLen, 1);
      botStr.rotation.x = ang;

      if (clamped > 0.001) {
        nockedArrow.visible = true;
        nockedArrow.position.set(0, 0, -0.17 + pullDist);
      } else {
        nockedArrow.visible = false;
      }
    };

    updatePull(0);
    group.userData.updatePull = updatePull;
    group.position.set(-0.04, 0.16, -0.28);
    group.rotation.set(0.06, 0.14, -0.06);
    return group;
  }

  function buildFirstPersonVoxelItem(itemId, teamId) {
    const def = ITEM_DEFS[itemId];
    if (!def) return null;

    if (def.category === 'bow') {
      return buildFirstPersonBow(itemId === 'power_bow');
    }

    if (def.category === 'block') {
      ensureExtraBlockMaterials();
      const bType = def.blockType === 'wool' ? `wool_${teamId}` : def.blockType;
      const mat = (window.BLOK.Materials && window.BLOK.Materials[bType]) || new THREE.MeshLambertMaterial({ color: 0xf8fafc });
      const blockMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), mat);
      blockMesh.position.set(-0.04, 0.13, -0.18);
      blockMesh.rotation.set(0.18, Math.PI * 0.25, 0.05);
      return blockMesh;
    }

    const pal = TOOL_PALETTES[itemId] || TOOL_PALETTES.wood_sword;
    let grid = SWORD_GRID;
    let pixelSize = 0.032;
    let depth = 0.034;

    if (itemId === 'knockback_stick') {
      grid = STICK_GRID;
      pixelSize = 0.032;
      depth = 0.034;
    } else if (def.category === 'sword') {
      grid = SWORD_GRID;
      pixelSize = 0.033;
      depth = 0.035;
    } else if (def.category === 'pickaxe') {
      grid = PICKAXE_GRID;
      pixelSize = 0.031;
      depth = 0.034;
    } else if (def.category === 'axe') {
      grid = AXE_GRID;
      pixelSize = 0.031;
      depth = 0.034;
    } else if (def.category === 'shears') {
      grid = SHEARS_GRID;
      pixelSize = 0.031;
      depth = 0.032;
    } else if (def.category === 'bow') {
      grid = BOW_GRID;
      pixelSize = 0.035;
      depth = 0.034;
    } else if (def.category === 'ammo') {
      grid = ARROW_GRID;
      pixelSize = 0.032;
      depth = 0.03;
    } else if (def.category === 'fireball') {
      grid = FIREBALL_GRID;
      pixelSize = 0.032;
      depth = 0.036;
    } else if (def.category === 'pearl') {
      grid = ORB_GRID;
      pixelSize = 0.032;
      depth = 0.036;
    } else if (def.category === 'food') {
      grid = APPLE_GRID;
      pixelSize = 0.032;
      depth = 0.038;
    } else if (def.category === 'potion') {
      grid = POTION_GRID;
      pixelSize = 0.033;
      depth = 0.038;
    } else if (itemId === 'iron' || itemId === 'gold') {
      grid = INGOT_GRID;
      pixelSize = 0.028;
      depth = 0.04;
    } else if (itemId === 'diamond' || itemId === 'emerald') {
      grid = GEM_GRID;
      pixelSize = 0.03;
      depth = 0.036;
    }

    const toolGroup = buildExtrudedPixelGrid(grid, pal, pixelSize, depth);
    toolGroup.position.set(-0.04, 0.22, -0.2);
    toolGroup.rotation.set(-0.14, -Math.PI * 0.44, 0.22);
    return toolGroup;
  }

  // =========================================================
  // 3. KATEGORİLİ BEDWARS MARKET ÜRÜNLERİ VE ENVANTER TANIMLARI
  // =========================================================
  const ITEM_DEFS = {
    iron:            { name: 'Demir Külçesi',              badge: 'DM',  color: '#e2e8f0', category: 'resource', maxStack: 64 },
    gold:            { name: 'Altın Külçesi',              badge: 'AL',  color: '#facc15', category: 'resource', maxStack: 64 },
    diamond:         { name: 'Elmas',                      badge: 'EL',  color: '#38bdf8', category: 'resource', maxStack: 64 },
    emerald:         { name: 'Zümrüt',                     badge: 'ZM',  color: '#34d399', category: 'resource', maxStack: 64 },

    wool:            { name: 'Takım Yünü',                 badge: 'YN',  color: '#f8fafc', category: 'block', blockType: 'wool',        maxStack: 64 },
    wood:            { name: 'Meşe Tahtası',               badge: 'TH',  color: '#d97706', category: 'block', blockType: 'oak_planks',  maxStack: 64 },
    cobblestone:     { name: 'Kırıktaş',                   badge: 'KT',  color: '#94a3b8', category: 'block', blockType: 'cobblestone', maxStack: 64 },
    endstone:        { name: 'End Taşı',                   badge: 'ET',  color: '#fef08a', category: 'block', blockType: 'endstone',    maxStack: 64 },
    blast_glass:     { name: 'Patlamaya Dayanıklı Cam',    badge: 'CAM', color: '#bae6fd', category: 'block', blockType: 'blast_glass', maxStack: 64 },
    obsidian:        { name: 'Obsidyen',                   badge: 'OB',  color: '#a855f7', category: 'block', blockType: 'obsidian',    maxStack: 64 },
    ladder:          { name: 'Merdiven',                   badge: 'MR',  color: '#d97706', category: 'block', blockType: 'ladder',      maxStack: 64 },
    tnt:             { name: 'TNT Bloğu',                  badge: 'TNT', color: '#ef4444', category: 'block', blockType: 'tnt',         maxStack: 16 },

    wood_sword:      { name: 'Tahta Kılıç',                badge: '⚔️', color: '#d97706', category: 'sword', dmg: 5,   kbMult: 1.0, maxStack: 1 },
    stone_sword:     { name: 'Taş Kılıç',                  badge: '⚔️', color: '#94a3b8', category: 'sword', dmg: 6.5, kbMult: 1.0, maxStack: 1 },
    iron_sword:      { name: 'Demir Kılıç',                badge: '⚔️', color: '#f1f5f9', category: 'sword', dmg: 8.5, kbMult: 1.0, maxStack: 1 },
    diamond_sword:   { name: 'Elmas Kılıç',                badge: '⚔️', color: '#38bdf8', category: 'sword', dmg: 11,  kbMult: 1.0, maxStack: 1 },
    knockback_stick: { name: 'Savurma Çubuğu',             badge: '🪄', color: '#d97706', category: 'knockback', dmg: 3.0, kbMult: 2.35, maxStack: 1 },

    wood_pickaxe:    { name: 'Tahta Kazma',                badge: '⛏️', color: '#d97706', category: 'pickaxe', power: 1.6, maxStack: 1 },
    iron_pickaxe:    { name: 'Demir Kazma',                badge: '⛏️', color: '#f1f5f9', category: 'pickaxe', power: 3.2, maxStack: 1 },
    gold_pickaxe:    { name: 'Altın Kazma',                badge: '⛏️', color: '#facc15', category: 'pickaxe', power: 4.6, maxStack: 1 },
    diamond_pickaxe: { name: 'Elmas Kazma',                badge: '⛏️', color: '#38bdf8', category: 'pickaxe', power: 6.5, maxStack: 1 },
    wood_axe:        { name: 'Tahta Balta',                badge: '🪓', color: '#d97706', category: 'axe',     power: 2.2, maxStack: 1 },
    iron_axe:        { name: 'Demir Balta',                badge: '🪓', color: '#f1f5f9', category: 'axe',     power: 4.0, maxStack: 1 },
    diamond_axe:     { name: 'Elmas Balta',                badge: '🪓', color: '#38bdf8', category: 'axe',     power: 6.5, maxStack: 1 },
    shears:          { name: 'Makas',                      badge: '✂️', color: '#cbd5e1', category: 'shears',  power: 6.5, maxStack: 1 },

    bow:             { name: 'Yay',                        badge: '🏹', color: '#fbbf24', category: 'bow',      powerMult: 1.0, maxStack: 1 },
    power_bow:       { name: 'Güçlü Yay',                  badge: '🏹', color: '#f43f5e', category: 'bow',      powerMult: 1.5, maxStack: 1 },
    arrow:           { name: 'Ok',                         badge: '➶',  color: '#cbd5e1', category: 'ammo',     maxStack: 64 },
    golden_apple:    { name: 'Altın Elma',                 badge: '🍎', color: '#facc15', category: 'food',     maxStack: 16 },
    fireball:        { name: 'Ateş Topu',                  badge: '🔥', color: '#f97316', category: 'fireball', maxStack: 16 },
    ender_pearl:     { name: 'Ender İncisi',               badge: '🔮', color: '#2dd4bf', category: 'pearl',    maxStack: 16 },
    speed_potion:    { name: 'Hız İksiri',                 badge: '🧪', color: '#38bdf8', category: 'potion',   potionType: 'speed', maxStack: 4 },
    jump_potion:     { name: 'Zıplama İksiri',             badge: '🧪', color: '#4ade80', category: 'potion',   potionType: 'jump',  maxStack: 4 }
  };

  const COST_LABELS = {
    iron: 'Demir',
    gold: 'Altın',
    diamond: 'Elmas',
    emerald: 'Zümrüt'
  };

  const COST_COLORS = {
    iron: '#e2e8f0',
    gold: '#facc15',
    diamond: '#38bdf8',
    emerald: '#34d399'
  };

  const SHOP_CATEGORIES = [
    { id: 'bloklar',  label: 'Bloklar' },
    { id: 'kiliclar', label: 'Kılıçlar' },
    { id: 'zirhlar',  label: 'Zırhlar' },
    { id: 'aletler',  label: 'Aletler' },
    { id: 'ozel',     label: 'Özel' }
  ];

  const ITEM_SHOP_CATALOG = [
    // Bloklar
    { id: 'wool',            shopCat: 'bloklar',  giveCount: 16, costType: 'iron',    costAmt: 4,  desc: '16 adet hızlı köprü bloğu' },
    { id: 'wood',            shopCat: 'bloklar',  giveCount: 16, costType: 'gold',    costAmt: 4,  desc: '16 adet sağlam savunma tahtası' },
    { id: 'cobblestone',     shopCat: 'bloklar',  giveCount: 16, costType: 'iron',    costAmt: 12, desc: '16 adet dayanıklı taş yapı bloğu' },
    { id: 'endstone',        shopCat: 'bloklar',  giveCount: 12, costType: 'iron',    costAmt: 24, desc: '12 adet patlamaya dirençli blok' },
    { id: 'blast_glass',     shopCat: 'bloklar',  giveCount: 4,  costType: 'iron',    costAmt: 12, desc: '4 adet TNT ve ateş topuna dayanıklı cam' },
    { id: 'obsidian',        shopCat: 'bloklar',  giveCount: 4,  costType: 'emerald', costAmt: 4,  desc: '4 adet kırılması çok zor blok' },
    { id: 'ladder',          shopCat: 'bloklar',  giveCount: 8,  costType: 'iron',    costAmt: 4,  desc: '8 adet tırmanılabilir ahşap merdiven' },

    // Kılıçlar
    { id: 'stone_sword',     shopCat: 'kiliclar', giveCount: 1,  costType: 'iron',    costAmt: 10, desc: '6.5 Saldırı Hasarı' },
    { id: 'iron_sword',      shopCat: 'kiliclar', giveCount: 1,  costType: 'gold',    costAmt: 7,  desc: '8.5 Saldırı Hasarı' },
    { id: 'diamond_sword',   shopCat: 'kiliclar', giveCount: 1,  costType: 'emerald', costAmt: 4,  desc: '11.0 Saldırı Hasarı' },
    { id: 'knockback_stick', shopCat: 'kiliclar', giveCount: 1,  costType: 'gold',    costAmt: 5,  desc: 'Yüksek savurma gücü ile rakipleri aşağı iter' },

    // Zırhlar
    { id: 'armor_chain',     shopCat: 'zirhlar',  name: 'Zincir Zırh Seti', giveCount: 1, costType: 'iron',    costAmt: 24, desc: 'Kalıcı Zincir Zırh (+%15 Koruma)', armorTier: 1 },
    { id: 'armor_iron',      shopCat: 'zirhlar',  name: 'Demir Zırh Seti',  giveCount: 1, costType: 'gold',    costAmt: 12, desc: 'Kalıcı Demir Zırh (+%30 Koruma)', armorTier: 2 },
    { id: 'armor_diamond',   shopCat: 'zirhlar',  name: 'Elmas Zırh Seti',  giveCount: 1, costType: 'emerald', costAmt: 6,  desc: 'Kalıcı Elmas Zırh (+%45 Koruma)', armorTier: 3 },

    // Aletler
    { id: 'wood_pickaxe',    shopCat: 'aletler',  giveCount: 1,  costType: 'iron',    costAmt: 10, desc: 'Taş ve End Taşı kırmak için temel kazma' },
    { id: 'iron_pickaxe',    shopCat: 'aletler',  giveCount: 1,  costType: 'gold',    costAmt: 3,  desc: 'Hızlı taş ve End Taşı kazması' },
    { id: 'gold_pickaxe',    shopCat: 'aletler',  giveCount: 1,  costType: 'gold',    costAmt: 6,  desc: 'Çok hızlı altın kazma' },
    { id: 'diamond_pickaxe', shopCat: 'aletler',  giveCount: 1,  costType: 'gold',    costAmt: 8,  desc: 'Obsidyeni ve tüm taşları hızla kırar' },
    { id: 'wood_axe',        shopCat: 'aletler',  giveCount: 1,  costType: 'iron',    costAmt: 10, desc: 'Ahşap blokları hızla kırar' },
    { id: 'iron_axe',        shopCat: 'aletler',  giveCount: 1,  costType: 'gold',    costAmt: 3,  desc: 'Güçlü ve hızlı demir balta' },
    { id: 'diamond_axe',     shopCat: 'aletler',  giveCount: 1,  costType: 'gold',    costAmt: 6,  desc: 'Ahşap savunmaları anında parçalar' },
    { id: 'shears',          shopCat: 'aletler',  giveCount: 1,  costType: 'iron',    costAmt: 20, desc: 'Yün bloklarını anında keser' },

    // Özel
    { id: 'bow',             shopCat: 'ozel',     giveCount: 1,  costType: 'gold',    costAmt: 12, desc: 'Uzak mesafe saldırı yayı' },
    { id: 'power_bow',       shopCat: 'ozel',     giveCount: 1,  costType: 'gold',    costAmt: 24, desc: 'Yüksek hasarlı ve güçlü savurmalı yay' },
    { id: 'arrow',           shopCat: 'ozel',     giveCount: 8,  costType: 'gold',    costAmt: 2,  desc: '8 adet yay oku' },
    { id: 'golden_apple',    shopCat: 'ozel',     giveCount: 1,  costType: 'gold',    costAmt: 3,  desc: 'Sağ tıkla yendiğinde anında +4 kalp iyileştirir' },
    { id: 'tnt',             shopCat: 'ozel',     giveCount: 1,  costType: 'gold',    costAmt: 4,  desc: '2.5 sn sonra 3.5 blok alanı patlatır' },
    { id: 'fireball',        shopCat: 'ozel',     giveCount: 1,  costType: 'iron',    costAmt: 40, desc: 'Sağ tıkla fırlatılır ve çarptığı yeri patlatır' },
    { id: 'ender_pearl',     shopCat: 'ozel',     giveCount: 1,  costType: 'emerald', costAmt: 4,  desc: 'Sağ tıkla fırlatıldığı yere ışınlar' },
    { id: 'speed_potion',    shopCat: 'ozel',     giveCount: 1,  costType: 'emerald', costAmt: 1,  desc: 'Sağ tıkla içildiğinde 20 sn +%40 hız verir' },
    { id: 'jump_potion',     shopCat: 'ozel',     giveCount: 1,  costType: 'emerald', costAmt: 1,  desc: 'Sağ tıkla içildiğinde 20 sn yüksek zıplama verir' }
  ];

  const UPGRADE_SHOP_CATALOG = [
    {
      id: 'forge',
      iconKey: 'forge',
      name: 'Hızlı Ocak',
      costType: 'diamond',
      maxLevel: 4,
      levels: [
        { cost: 2, desc: 'Sv.1: Demir ve Altın hızı +%50 artar' },
        { cost: 4, desc: 'Sv.2: Demir ve Altın hızı +%100 artar' },
        { cost: 6, desc: 'Sv.3: Takım ocağından artık Zümrüt de çıkar! (+%150 hız)' },
        { cost: 8, desc: 'Sv.4: Efsanevi Ocak — maksimum hız (+%200) ve hızlı Zümrüt üretimi' }
      ]
    },
    {
      id: 'sharpness',
      iconKey: 'sharpness',
      name: 'Keskinlik Kılıcı',
      costType: 'diamond',
      maxLevel: 3,
      levels: [
        { cost: 4,  desc: 'Sv.1: Takım kılıç hasarını +%15 artırır' },
        { cost: 8,  desc: 'Sv.2: Takım kılıç hasarını +%30 artırır' },
        { cost: 12, desc: 'Sv.3: Takım kılıç hasarını +%45 artırır' }
      ]
    },
    {
      id: 'protection',
      iconKey: 'protection',
      name: 'Takım Zırh Koruması',
      costType: 'diamond',
      maxLevel: 4,
      levels: [
        { cost: 2,  desc: 'Sv.1: Takıma +%10 hasar koruması sağlar' },
        { cost: 4,  desc: 'Sv.2: Takıma +%20 hasar koruması sağlar' },
        { cost: 8,  desc: 'Sv.3: Takıma +%30 hasar koruması sağlar' },
        { cost: 12, desc: 'Sv.4: Takıma +%40 hasar koruması sağlar' }
      ]
    },
    {
      id: 'haste',
      iconKey: 'haste',
      name: 'Hızlı Kazma',
      costType: 'diamond',
      maxLevel: 2,
      levels: [
        { cost: 2, desc: 'Sv.1: Blok kırma hızını +%30 artırır' },
        { cost: 4, desc: 'Sv.2: Blok kırma hızını +%60 artırır' }
      ]
    },
    {
      id: 'healPool',
      iconKey: 'heal_pool',
      name: 'İyileştirme Havuzu',
      costType: 'diamond',
      maxLevel: 2,
      levels: [
        { cost: 1, desc: 'Sv.1: Kendi adanda can yenilenmesi sağlar' },
        { cost: 3, desc: 'Sv.2: Kendi adanda hızlı can yenilenmesi sağlar' }
      ]
    },
    {
      id: 'trap',
      iconKey: 'trap',
      name: 'Alarm Tuzağı',
      costType: 'diamond',
      maxLevel: 3,
      levels: [
        { cost: 1, desc: 'Sv.1: Düşman adaya yaklaşınca uyarı verir ve yavaşlatır' },
        { cost: 2, desc: 'Sv.2: Düşman adaya yaklaşınca uyarı verir ve yavaşlatır (2 Yük)' },
        { cost: 4, desc: 'Sv.3: Düşman adaya yaklaşınca uyarı verir ve yavaşlatır (3 Yük)' }
      ]
    }
  ];

  const BLOCK_HARDNESS = {
    wool: 0.45,
    wool_red: 0.45,
    wool_blue: 0.45,
    wool_green: 0.45,
    wool_yellow: 0.45,
    wool_white: 0.45,
    ladder: 0.35,
    tnt: 0.25,
    blast_glass: 0.9,
    oak_planks: 1.15,
    cobblestone: 1.85,
    endstone: 2.2,
    obsidian: 8.5
  };

  const BLOCK_LABELS_TR = {
    wool: 'Yün',
    wool_red: 'Kırmızı Yün',
    wool_blue: 'Mavi Yün',
    wool_green: 'Yeşil Yün',
    wool_yellow: 'Sarı Yün',
    wool_white: 'Beyaz Yün',
    oak_planks: 'Meşe Tahtası',
    cobblestone: 'Kırıktaş',
    endstone: 'End Taşı',
    blast_glass: 'Dayanıklı Cam',
    obsidian: 'Obsidyen',
    ladder: 'Merdiven',
    tnt: 'TNT'
  };

  const BLOCK_PARTICLE_COLORS = {
    wool_red: 0xef4444,
    wool_blue: 0x3b82f6,
    wool_green: 0x22c55e,
    wool_yellow: 0xeab308,
    wool_white: 0xf8fafc,
    oak_planks: 0xb89158,
    cobblestone: 0x7c7c7c,
    endstone: 0xe5e2a8,
    blast_glass: 0xbae6fd,
    obsidian: 0x3b0764,
    ladder: 0xb45309,
    tnt: 0xdc2626
  };

  const PARTICLE_BOX_GEO = new THREE.BoxGeometry(0.095, 0.095, 0.095);

  const PLAYER_HALF_WIDTH = 0.30;
  const PLAYER_HEIGHT = 1.82;
  const PLAYER_SNEAK_HEIGHT = 1.60;
  const HITBOX_HALF_WIDTH = 0.34;
  const HITBOX_HEIGHT = 1.84;
  const HITBOX_SNEAK_HEIGHT = 1.62;

  function rayIntersectsAABB(origin, dir, minX, minY, minZ, maxX, maxY, maxZ, maxDist) {
    let tmin = 0;
    let tmax = maxDist;
    const ox = [origin.x, origin.y, origin.z];
    const dx = [dir.x, dir.y, dir.z];
    const bmin = [minX, minY, minZ];
    const bmax = [maxX, maxY, maxZ];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(dx[i]) < 1e-8) {
        if (ox[i] < bmin[i] || ox[i] > bmax[i]) return null;
      } else {
        let t1 = (bmin[i] - ox[i]) / dx[i];
        let t2 = (bmax[i] - ox[i]) / dx[i];
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return null;
      }
    }
    return tmin >= 0 && tmin <= maxDist ? tmin : null;
  }

  // Java Edition'a yakın: tam güçlü bir yakın saldırı yaklaşık 0.625 saniyede dolar.
  const ATTACK_COOLDOWN_SECONDS = 0.625;
  const BOW_MIN_CHARGE_SECONDS = 0.18;
  const BOW_MAX_CHARGE_SECONDS = 1.0;

  function createEmptyUpgrades() {
    return {
      forge: 0,
      sharpness: 0,
      protection: 0,
      haste: 0,
      healPool: 0,
      trap: 0
    };
  }

  // =========================================================
  // 4. ANA OYUN MOTORU (window.BLOK.Game)
  // =========================================================
  const Game = {
    scene: null,
    camera: null,
    renderer: null,
    previewScene: null,
    previewCamera: null,
    previewRenderer: null,
    previewRig: null,
    previewYaw: 0.45,
    previewDragging: false,
    previewLastX: 0,
    invPreviewCanvas: null,
    invPreviewCtx: null,
    _invPreviewTimer: 0,

    inMatch: false,
    matchOver: false,
    soloTestMode: false,
    paused: false,
    shopOpen: false,
    inventoryOpen: false,
    chatOpen: false,

    activeShopType: 'item_shop',
    activeShopCategory: 'bloklar',
    activeNpcPos: null,
    selectedInvSlot: null,

    myTeam: 'red',
    armorTier: 0,
    armor: 'leather',
    teamUpgrades: {
      red:    createEmptyUpgrades(),
      blue:   createEmptyUpgrades(),
      green:  createEmptyUpgrades(),
      yellow: createEmptyUpgrades()
    },
    activeTeams: { red: true, blue: true, green: true, yellow: true },

    inventory: new Array(36).fill(null),
    selectedSlot: 0,

    player: {
      x: 0, y: 2, z: 67.5,
      vx: 0, vy: 0, vz: 0,
      yaw: 0, pitch: 0,
      hp: 20, maxHp: 20,
      onGround: false,
      fallPeakY: 2,
      alive: true,
      spectator: false,
      respawnTimer: 0,
      walkBob: 0,
      stepDist: 0,
      swingTimer: 0,
      healTimer: 0,
      lastDamageTime: 0,
      kills: 0
    },

    buffs: {
      speed: 0,
      jump: 0,
      trapSlow: 0
    },
    trapCheckTimer: 0,
    buffHudEl: null,
    npcPromptEl: null,
    lastAttackerId: null,
    lastAttackerTime: 0,

    keys: {},
    mouseLeft: false,
    mouseRight: false,
    isSprinting: false,
    isSneaking: false,
    isZooming: false,
    isFlying: false,
    prevDevMode: false,
    lastWTapTime: 0,
    lastSpaceTapTime: 0,
    devStatusBadgeEl: null,

    miningKey: null,
    miningProgress: 0,
    bedBreakTarget: null,
    bedBreakTime: 0,
    toolWarnTimer: 0,

    respawnOverlay: null,
    respawnTimerText: null,
    damageVignetteEl: null,
    hitmarkerEl: null,
    damageVignetteTimer: 0,
    damageShakeTimer: 0,
    damageTiltDir: 1,
    hitmarkerTimer: 0,
    attackCooldown: 1,
    attackCooldownFillEl: null,
    attackCooldownTextEl: null,
    bowCharging: false,
    bowChargeTime: 0,
    bowChargeItemId: null,

    localRig: null,
    remoteRigs: new Map(),
    redTintEntries: [],
    hitParticles: [],
    explosionEffects: [],
    damagePopups: [],
    primedTnts: [],
    projectiles: [],
    fpHandGroup: null,
    fpArmMesh: null,
    fpItemMesh: null,
    fpEquippedKey: null,
    selBoxMesh: null,
    blockCrackMesh: null,
    blockCrackStage: -1,
    currentEyeH: 1.58,
    landingDip: 0,
    lastFrameTime: performance.now(),
    netSyncTimer: 0,
    _lastNetSnapshot: null,

    // Görüntü kalitesi & akıcılık (adaptif çözünürlük + gökyüzü/güneş)
    skyDome: null,
    sunLight: null,
    sunTarget: null,
    sunOffset: new THREE.Vector3(50, 95, 40),
    _maxPixelRatio: 1,
    _resScale: 1,
    _perfAccum: 0,
    _perfFrames: 0,
    _perfSlow: 0,
    _matchElapsed: 0,
    _npcPromptKey: '',
    _buffHudKey: '',
    _attackCooldownKey: '',
    _devBadgeKey: '',
    _selBoxColorHex: -1,

    // Sol üst FPS / Ping göstergesi (F3 ile açılıp kapanır)
    perfHudVisible: true,
    _perfHudEl: null,
    _perfFpsEl: null,
    _perfPingEl: null,
    _fpsHudFrames: 0,
    _fpsHudAccum: 0,
    _fpsHudTimer: 0,

    // =========================================================
    // BAŞLATMA VE SAHNE KURULUMU
    // =========================================================
    init() {
      injectMinecraftShopStyles();
      ensureExtraBlockMaterials();
      this._initThree();
      this._initPreview();
      this._ensureRespawnOverlay();
      this._ensureCombatFeedbackUI();
      this._ensureAttackCooldownUI();
      this._ensureDevBadge();
      this._ensurePerfHud();
      this._ensureBuffHud();
      this._ensureNpcPromptUI();
      this._bindCustomizationUI();
      this._bindControlsAndModals();

      if (window.BLOK.Map) {
        window.BLOK.Map.init(this.scene);
      }

      this._renderHotbar();
      this._renderHearts();
      this._updateFirstPersonHeldItem();
      requestAnimationFrame((t) => this._loop(t));
    },

    _ensurePerfHud() {
      this._perfHudEl = document.getElementById('perf-hud');
      this._perfFpsEl = document.getElementById('perf-fps');
      this._perfPingEl = document.getElementById('perf-ping');
      this._applyPerfHudVisibility();
      this._refreshPerfPingText();
    },

    _applyPerfHudVisibility() {
      if (this._perfHudEl) {
        this._perfHudEl.classList.toggle('hidden', !this.perfHudVisible);
      }
    },

    _refreshPerfPingText() {
      if (!this._perfPingEl) return;
      const text = window.BLOK.Net?.getPingDisplayText?.() || 'Ping: -';
      if (this._perfPingEl.textContent !== text) {
        this._perfPingEl.textContent = text;
      }
    },

    togglePerfHud() {
      this.perfHudVisible = !this.perfHudVisible;
      this._fpsHudFrames = 0;
      this._fpsHudAccum = 0;
      this._fpsHudTimer = 0;
      this._applyPerfHudVisibility();
      if (this.perfHudVisible) this._refreshPerfPingText();
    },

    _updatePerfHud(dt) {
      if (!this.perfHudVisible) return;
      if (dt > 1) {
        // Sekme arka plandan döndüyse ölçümü sıfırla
        this._fpsHudFrames = 0;
        this._fpsHudAccum = 0;
        return;
      }
      this._fpsHudFrames++;
      this._fpsHudAccum += dt;
      if (this._fpsHudAccum >= 1) {
        const fps = Math.round(this._fpsHudFrames / this._fpsHudAccum);
        this._fpsHudFrames = 0;
        this._fpsHudAccum = 0;
        if (this._perfFpsEl) this._perfFpsEl.textContent = `FPS: ${fps}`;
      }
      this._fpsHudTimer += dt;
      if (this._fpsHudTimer >= 0.5) {
        this._fpsHudTimer = 0;
        this._refreshPerfPingText();
      }
    },

    _isDevMode() {
      // Bu kontrol yalnızca yerel oyuncunun kendi yetkisini kabul eder. Ağdan gelen
      // hiçbir oyuncu durumu diğer oyuncuya bedava market, uçuş veya ölümsüzlük vermez.
      return Boolean(
        window.BLOK && window.BLOK.devMode &&
        window.BLOK.devOwnerId &&
        window.BLOK.devOwnerId === window.BLOK.Net?.localId
      );
    },

    _ensureDevBadge() {
      let badge = document.getElementById('dev-flight-badge');
      if (!badge) {
        badge = document.createElement('div');
        badge.id = 'dev-flight-badge';
        badge.className = 'hidden';
        Object.assign(badge.style, {
          position: 'fixed',
          top: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: '24',
          backgroundColor: 'rgba(9, 13, 22, 0.88)',
          border: '2px solid #facc15',
          color: '#fef08a',
          padding: '4px 12px',
          fontSize: '12px',
          fontWeight: '800',
          letterSpacing: '0.03em',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.6)',
          pointerEvents: 'none',
          whiteSpace: 'nowrap'
        });
        const hud = document.getElementById('hud-screen');
        if (hud) {
          hud.appendChild(badge);
        } else {
          document.body.appendChild(badge);
        }
      }
      this.devStatusBadgeEl = badge;
    },

    _ensureBuffHud() {
      let el = document.getElementById('active-buffs-hud');
      if (!el) {
        el = document.createElement('div');
        el.id = 'active-buffs-hud';
        Object.assign(el.style, {
          position: 'fixed',
          bottom: '148px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: '21',
          display: 'none',
          gap: '6px',
          alignItems: 'center',
          pointerEvents: 'none'
        });
        const hud = document.getElementById('hud-screen');
        if (hud) {
          hud.appendChild(el);
        } else {
          document.body.appendChild(el);
        }
      }
      this.buffHudEl = el;
    },

    _ensureNpcPromptUI() {
      let el = document.getElementById('npc-prompt');
      if (!el) {
        el = document.createElement('div');
        el.id = 'npc-prompt';
        Object.assign(el.style, {
          position: 'fixed',
          bottom: '116px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: '21',
          display: 'none',
          backgroundColor: 'rgba(9, 13, 22, 0.9)',
          border: '2px solid #facc15',
          color: '#fef08a',
          padding: '3px 10px',
          fontSize: '11px',
          lineHeight: '1.25',
          fontWeight: '900',
          letterSpacing: '0.03em',
          boxShadow: '0 4px 14px rgba(0, 0, 0, 0.65)',
          pointerEvents: 'none',
          whiteSpace: 'nowrap'
        });
        const hud = document.getElementById('hud-screen');
        (hud || document.body).appendChild(el);
      }
      this.npcPromptEl = el;
    },

    _updateNpcPrompt() {
      if (!this.npcPromptEl) return;
      let key = 'hidden';
      let near = null;
      if (this.inMatch && this.player.alive && !this.player.spectator && !this.shopOpen && !this.inventoryOpen && !this.chatOpen && !this.paused && !this.matchOver) {
        near = this._findNearestNPC(4.0);
        if (near) key = `${near.npc.type}|${near.npc.title}`;
      }
      if (key === this._npcPromptKey) return;
      this._npcPromptKey = key;
      if (!near) {
        this.npcPromptEl.style.display = 'none';
        return;
      }
      const isUpgrade = near.npc.type === 'upgrade_shop';
      this.npcPromptEl.style.borderColor = isUpgrade ? '#38bdf8' : '#facc15';
      this.npcPromptEl.style.color = isUpgrade ? '#bae6fd' : '#fef08a';
      this.npcPromptEl.textContent = `[E / F] ${near.npc.title} Aç`;
      this.npcPromptEl.style.display = 'block';
    },

    _renderKillsHUD() {
      const killsEl = document.getElementById('hud-kills');
      if (killsEl) killsEl.textContent = String(this.player.kills || 0);
    },

    _updateBuffHud() {
      if (!this.buffHudEl) this._ensureBuffHud();
      if (!this.buffHudEl) return;

      const tags = [];
      if (this.buffs.speed > 0) {
        tags.push({ text: `⚡ Hız: ${Math.ceil(this.buffs.speed)}s`, color: '#38bdf8', border: '#0284c7' });
      }
      if (this.buffs.jump > 0) {
        tags.push({ text: `🐇 Zıplama: ${Math.ceil(this.buffs.jump)}s`, color: '#4ade80', border: '#16a34a' });
      }
      if (this.buffs.trapSlow > 0) {
        tags.push({ text: `⚠️ Tuzak Yavaşlatması: ${Math.ceil(this.buffs.trapSlow)}s`, color: '#fca5a5', border: '#dc2626' });
      }

      if (!this.inMatch || tags.length === 0) {
        if (this._buffHudKey === 'hidden') return;
        this._buffHudKey = 'hidden';
        this.buffHudEl.style.display = 'none';
        return;
      }

      // Yalnızca yazı/renk gerçekten değiştiğinde DOM'u güncelle (her karede gereksiz yazma yapma)
      const hudKey = tags.map((t) => `${t.text}|${t.color}|${t.border}`).join('||');
      if (this._buffHudKey === hudKey) return;
      this._buffHudKey = hudKey;

      this.buffHudEl.style.display = 'flex';
      this.buffHudEl.innerHTML = '';
      tags.forEach((t) => {
        const pill = document.createElement('span');
        Object.assign(pill.style, {
          backgroundColor: 'rgba(9, 13, 22, 0.88)',
          border: `2px solid ${t.border}`,
          color: t.color,
          padding: '3px 10px',
          fontSize: '12px',
          fontWeight: '800',
          boxShadow: '0 3px 10px rgba(0,0,0,0.55)'
        });
        pill.textContent = t.text;
        this.buffHudEl.appendChild(pill);
      });
    },

    _syncDevModeState() {
      const devMode = this._isDevMode();
      if (!devMode) {
        if (this.isFlying) {
          this.isFlying = false;
        }
        this.lastSpaceTapTime = 0;
      } else if (!this.prevDevMode) {
        // /yetki77 ile yeni açıldığında uçuş kapalı başlar, oyuncu yerde kalır
        this.isFlying = false;
        this.lastSpaceTapTime = 0;
      }
      this.prevDevMode = devMode;
      this._updateDevBadge();
    },

    _updateDevBadge() {
      if (!this.devStatusBadgeEl) this._ensureDevBadge();
      if (!this.devStatusBadgeEl) return;

      const devMode = this._isDevMode();
      const show = this.inMatch && devMode;
      const key = show ? `show|${this.isFlying ? 'AÇIK' : 'KAPALI'}` : 'hide';
      if (key === this._devBadgeKey) return;
      this._devBadgeKey = key;
      if (show) {
        const flightLabel = this.isFlying ? 'AÇIK' : 'KAPALI';
        this.devStatusBadgeEl.textContent = `YETKİ AÇIK | Uçuş [Çift Boşluk]: ${flightLabel}`;
        this.devStatusBadgeEl.style.borderColor = this.isFlying ? '#22c55e' : '#facc15';
        this.devStatusBadgeEl.style.color = this.isFlying ? '#86efac' : '#fef08a';
        this.devStatusBadgeEl.classList.remove('hidden');
        this.devStatusBadgeEl.style.display = 'block';
      } else {
        this.devStatusBadgeEl.classList.add('hidden');
        this.devStatusBadgeEl.style.display = 'none';
      }
    },

    _ensureRespawnOverlay() {
      let overlay = document.getElementById('respawn-overlay');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'respawn-overlay';
        overlay.className = 'hidden';
        Object.assign(overlay.style, {
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: '25',
          backgroundColor: 'rgba(9, 13, 22, 0.88)',
          border: '3px solid #ef4444',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.75)',
          padding: '18px 34px',
          textAlign: 'center',
          pointerEvents: 'none'
        });

        const title = document.createElement('div');
        title.textContent = 'ÖLDÜN!';
        Object.assign(title.style, {
          fontSize: '34px',
          fontWeight: '900',
          letterSpacing: '0.08em',
          color: '#ef4444',
          textShadow: '2px 2px 0 #000000',
          marginBottom: '6px'
        });

        const sub = document.createElement('div');
        sub.id = 'respawn-countdown-text';
        sub.textContent = 'Yeniden Doğmana: 5s';
        Object.assign(sub.style, {
          fontSize: '16px',
          fontWeight: '800',
          color: '#facc15',
          textShadow: '1px 1px 0 #000000'
        });

        overlay.appendChild(title);
        overlay.appendChild(sub);

        const hud = document.getElementById('hud-screen');
        if (hud) {
          hud.appendChild(overlay);
        } else {
          document.body.appendChild(overlay);
        }
      }
      this.respawnOverlay = overlay;
      this.respawnTimerText = overlay.querySelector('#respawn-countdown-text') || overlay.lastElementChild;
    },

    _ensureCombatFeedbackUI() {
      let vignette = document.getElementById('damage-vignette');
      if (!vignette) {
        vignette = document.createElement('div');
        vignette.id = 'damage-vignette';
        Object.assign(vignette.style, {
          position: 'fixed',
          inset: '0',
          pointerEvents: 'none',
          zIndex: '22',
          opacity: '0',
          background: 'radial-gradient(circle, rgba(220, 38, 38, 0) 46%, rgba(220, 38, 38, 0.74) 100%)',
          boxShadow: 'inset 0 0 80px rgba(239, 68, 68, 0.85)'
        });
        document.body.appendChild(vignette);
      }
      this.damageVignetteEl = vignette;

      let hitmarker = document.getElementById('hitmarker-overlay');
      if (!hitmarker) {
        hitmarker = document.createElement('div');
        hitmarker.id = 'hitmarker-overlay';
        Object.assign(hitmarker.style, {
          position: 'fixed',
          top: '50%',
          left: '50%',
          width: '24px',
          height: '24px',
          transform: 'translate(-50%, -50%)',
          pointerEvents: 'none',
          zIndex: '23',
          opacity: '0'
        });

        const bar1 = document.createElement('div');
        Object.assign(bar1.style, {
          position: 'absolute',
          top: '10px',
          left: '0',
          width: '24px',
          height: '3px',
          backgroundColor: '#ffffff',
          boxShadow: '0 0 4px #ef4444, 0 0 2px #000000',
          transform: 'rotate(45deg)'
        });

        const bar2 = document.createElement('div');
        Object.assign(bar2.style, {
          position: 'absolute',
          top: '10px',
          left: '0',
          width: '24px',
          height: '3px',
          backgroundColor: '#ffffff',
          boxShadow: '0 0 4px #ef4444, 0 0 2px #000000',
          transform: 'rotate(-45deg)'
        });

        hitmarker.appendChild(bar1);
        hitmarker.appendChild(bar2);
        document.body.appendChild(hitmarker);
      }
      this.hitmarkerEl = hitmarker;
    },

    _ensureAttackCooldownUI() {
      let meter = document.getElementById('attack-cooldown-meter');
      if (!meter) {
        meter = document.createElement('div');
        meter.id = 'attack-cooldown-meter';
        Object.assign(meter.style, {
          position: 'fixed', bottom: '82px', left: '50%', transform: 'translateX(-50%)',
          width: '112px', padding: '3px 6px', zIndex: '16', pointerEvents: 'none',
          backgroundColor: 'rgba(9, 13, 22, 0.84)', border: '1px solid #64748b',
          textAlign: 'center', fontSize: '9px', lineHeight: '1.1', fontWeight: '900', letterSpacing: '0.06em', color: '#e2e8f0'
        });
        const label = document.createElement('div');
        label.textContent = 'SALDIRI %100';
        label.id = 'attack-cooldown-text';
        const track = document.createElement('div');
        Object.assign(track.style, { height: '4px', marginTop: '2px', backgroundColor: '#334155' });
        const fill = document.createElement('div');
        fill.id = 'attack-cooldown-fill';
        Object.assign(fill.style, { height: '100%', width: '100%', backgroundColor: '#22c55e', transition: 'width 45ms linear, background-color 80ms linear' });
        track.appendChild(fill);
        meter.appendChild(label);
        meter.appendChild(track);
        document.getElementById('hud-screen')?.appendChild(meter);
      }
      this.attackCooldownFillEl = meter.querySelector('#attack-cooldown-fill');
      this.attackCooldownTextEl = meter.querySelector('#attack-cooldown-text');
      this._updateAttackCooldownUI();
    },

    _updateAttackCooldownUI() {
      let percent;
      let color;
      let label;
      if (this.bowCharging) {
        const ratio = Math.max(0, Math.min(1, this.bowChargeTime / BOW_MAX_CHARGE_SECONDS));
        percent = Math.round(ratio * 100);
        color = this.bowChargeTime < BOW_MIN_CHARGE_SECONDS ? '#ef4444' : (ratio >= 0.95 ? '#22c55e' : '#38bdf8');
        label = `YAY %${percent}`;
      } else {
        const strength = Math.max(0, Math.min(1, this.attackCooldown));
        percent = Math.round(strength * 100);
        color = strength >= 0.9 ? '#22c55e' : (strength >= 0.55 ? '#facc15' : '#ef4444');
        label = `SALDIRI %${percent}`;
      }
      const key = `${label}|${color}`;
      if (this._attackCooldownKey === key) return;
      this._attackCooldownKey = key;
      if (this.attackCooldownFillEl) {
        this.attackCooldownFillEl.style.width = `${percent}%`;
        this.attackCooldownFillEl.style.backgroundColor = color;
      }
      if (this.attackCooldownTextEl) this.attackCooldownTextEl.textContent = label;
    },

    _setRespawnOverlayVisible(visible, seconds = 5) {
      if (!this.respawnOverlay) this._ensureRespawnOverlay();
      if (!this.respawnOverlay) return;

      if (visible) {
        if (this.respawnTimerText) {
          this.respawnTimerText.textContent = `Yeniden Doğmana: ${Math.max(1, Math.ceil(seconds))}s`;
        }
        this.respawnOverlay.classList.remove('hidden');
        this.respawnOverlay.style.display = 'block';
      } else {
        this.respawnOverlay.classList.add('hidden');
        this.respawnOverlay.style.display = 'none';
      }
    },

    _initThree() {
      const canvas = document.getElementById('game-canvas');
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        powerPreference: 'high-performance'
      });
      // Zayıf ekranlarda piksel oranını en fazla 1'de tut (adaptif ölçek yine düşürebilir)
      this._maxPixelRatio = Math.min(window.devicePixelRatio || 1, 1);
      this._resScale = 1;
      this.renderer.setPixelRatio(this._maxPixelRatio);
      this.renderer.setSize(window.innerWidth, window.innerHeight);

      // Gölge haritası tamamen kapalı: ek gölge geçişi ve gölge dokusu oluşturulmaz
      this.renderer.shadowMap.enabled = false;
      this.renderer.shadowMap.autoUpdate = false;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0xbfe6ff);
      this.scene.fog = new THREE.FogExp2(0xc4e6fb, 0.0048);

      // Güneşli gökyüzü kubbesi (kamerayla birlikte hareket eder, ek çizim yükü yoktur)
      this.skyDome = createSkyDome();
      this.scene.add(this.skyDome);

      this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 260);
      this.camera.rotation.order = 'YXZ';
      this.scene.add(this.camera);

      // Aydınlatma: gökyüzü/çim tonlu yarım küre ışığı + sıcak güneş + serin dolgu ışığı
      this.scene.add(new THREE.HemisphereLight(0xe6f4ff, 0x5f6f52, 0.70));
      const sun = new THREE.DirectionalLight(0xfff3d6, 0.95);
      sun.position.copy(this.sunOffset);
      sun.castShadow = false;
      this.sunLight = sun;
      this.sunTarget = new THREE.Object3D();
      this.sunTarget.position.set(0, 0, 0);
      this.scene.add(this.sunTarget);
      sun.target = this.sunTarget;
      this.scene.add(sun);

      const fill = new THREE.DirectionalLight(0x9cc8ff, 0.20);
      fill.position.set(-40, 32, -46);
      this.scene.add(fill);

      this.fpHandGroup = new THREE.Group();
      this.fpHandGroup.position.set(0.42, -0.38, -0.62);
      this.fpArmMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.52),
        new THREE.MeshLambertMaterial({ color: 0xf1c27d })
      );
      this.fpArmMesh.rotation.x = 0.25;
      this.fpHandGroup.add(this.fpArmMesh);
      this.camera.add(this.fpHandGroup);

      this.selBoxMesh = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.008, 1.008, 1.008)),
        new THREE.LineBasicMaterial({ color: 0x0f172a })
      );
      this.selBoxMesh.visible = false;
      this.scene.add(this.selBoxMesh);

      const crackStages = window.BLOK.CrackTextures || [];
      this.blockCrackMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.004, 1.004, 1.004),
        new THREE.MeshBasicMaterial({
          map: crackStages[0] || null,
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2
        })
      );
      this.blockCrackMesh.visible = false;
      this.scene.add(this.blockCrackMesh);

      window.addEventListener('resize', () => {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setPixelRatio(this._maxPixelRatio * this._resScale);
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      });
    },

    _initPreview() {
      const pCanvas = document.getElementById('preview-canvas');
      if (!pCanvas) return;

      this.previewRenderer = new THREE.WebGLRenderer({ canvas: pCanvas, alpha: true, antialias: false });
      // false: canvas'ın görünen boyutunu CSS sınıfları belirlesin (çizim tamponu 160x210 kalır)
      this.previewRenderer.setSize(pCanvas.width, pCanvas.height, false);
      pCanvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
      pCanvas.addEventListener('webglcontextrestored', () => {
        this.refreshPreviewCharacter();
      });

      this.previewScene = new THREE.Scene();
      this.previewCamera = new THREE.PerspectiveCamera(42, pCanvas.width / pCanvas.height, 0.1, 20);
      this.previewCamera.position.set(0, 1.15, 2.75);
      this.previewCamera.lookAt(0, 0.95, 0);

      this.previewScene.add(new THREE.AmbientLight(0xffffff, 0.82));
      const dir = new THREE.DirectionalLight(0xffffff, 0.7);
      dir.position.set(2, 4, 3);
      this.previewScene.add(dir);

      pCanvas.addEventListener('mousedown', (e) => {
        this.previewDragging = true;
        this.previewLastX = e.clientX;
      });
      window.addEventListener('mouseup', () => {
        this.previewDragging = false;
      });
      window.addEventListener('mousemove', (e) => {
        if (!this.previewDragging) return;
        if (this.inMatch && !this.inventoryOpen) return;
        this.previewYaw += (e.clientX - this.previewLastX) * 0.015;
        this.previewLastX = e.clientX;
      });

      // Envanterin ortadaki kutusu için 2B tuval (WebGL önizlemesi buraya kopyalanır)
      const invCanvas = document.getElementById('inv-preview-canvas');
      if (invCanvas) {
        this.invPreviewCanvas = invCanvas;
        this.invPreviewCtx = invCanvas.getContext('2d');
        invCanvas.addEventListener('mousedown', (e) => {
          if (!this.inMatch || !this.inventoryOpen) return;
          this.previewDragging = true;
          this.previewLastX = e.clientX;
          e.preventDefault();
        });
      }

      this.refreshPreviewCharacter();
    },

    _renderPreviewFrame() {
      if (!this.previewRenderer || !this.previewScene || !this.previewCamera) return;
      if (this.previewRig && this.previewRig.root) {
        // Lobi yeniden açıldığında karakterin sahnede ve görünür kaldığından emin ol
        if (this.previewRig.root.parent !== this.previewScene) {
          this.previewScene.add(this.previewRig.root);
        }
        this.previewRig.root.visible = true;
        this.previewRig.root.rotation.y = this.previewYaw;
      }
      this.previewRenderer.render(this.previewScene, this.previewCamera);
    },

    refreshPreviewCharacter() {
      if (!this.previewScene) return;
      if (this.previewRig) {
        this.previewScene.remove(this.previewRig.root);
      }
      const profile = window.BLOK.Net?.getLocalProfile?.() || {
        custom: { skin: '#ffdbac', hat: 'kisa_sac', face: 'klasik', shirt: '#334155', cape: true }
      };
      if (this.fpArmMesh && profile.custom && profile.custom.skin) {
        this.fpArmMesh.material.color.set(profile.custom.skin);
      }
      const custom = profile.custom || { skin: '#ffdbac', hat: 'kisa_sac', face: 'klasik', shirt: '#334155', cape: true };
      const armorKey = normalizeArmorTier(this.armorTier);
      this.previewRig = createCharacterMesh(custom, getTeam(this.myTeam).hex, armorKey);
      this.previewRig.root.visible = true;
      this.previewRig.root.rotation.y = this.previewYaw;
      this.previewScene.add(this.previewRig.root);
      this._renderPreviewFrame();
    },

    _syncInventoryPreviewRig() {
      if (!this.previewScene) return;
      if (!this.previewRig) {
        this.refreshPreviewCharacter();
        return;
      }
      updateCharacterArmor(
        this.previewRig,
        normalizeArmorTier(this.armorTier),
        getTeam(this.myTeam).hex
      );
      this.previewRig.root.visible = true;
      if (this.previewRig.root.parent !== this.previewScene) {
        this.previewScene.add(this.previewRig.root);
      }
    },

    _renderInventoryPreview(dt = 0, force = false) {
      if (!this.inventoryOpen || !this.inMatch || this.matchOver) return;
      const ctx = this.invPreviewCtx;
      const canvas = this.invPreviewCanvas;
      if (!ctx || !canvas || !this.previewRenderer || !this.previewScene || !this.previewCamera) return;

      let step = dt;
      if (force) {
        this._invPreviewTimer = 0;
        step = 0;
      } else {
        this._invPreviewTimer += dt;
        // En fazla ~30 FPS önizleme çiz: oyunu yormamak için her karede çizilmez
        if (this._invPreviewTimer < 1 / 30) return;
        step = this._invPreviewTimer;
        this._invPreviewTimer = 0;
      }

      if (this.previewRig) {
        if (!this.previewDragging) this.previewYaw += step * 0.6;
        this.previewRig.root.rotation.y = this.previewYaw;
      }
      this.previewRenderer.render(this.previewScene, this.previewCamera);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(this.previewRenderer.domElement, 0, 0, canvas.width, canvas.height);
    },

    _bindCustomizationUI() {
      const bindGroup = (containerId, selector, onSelect) => {
        const box = document.getElementById(containerId);
        if (!box) return;
        box.querySelectorAll(selector).forEach((btn) => {
          btn.addEventListener('click', () => {
            box.querySelectorAll(selector).forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            onSelect(btn);
            this.refreshPreviewCharacter();
            window.BLOK.Net?.syncLocalLobbyEntry?.();
          });
        });
      };

      bindGroup('skin-options', '.swatch-btn', () => {});
      bindGroup('hat-options', '.option-btn', () => {});
      bindGroup('face-options', '.option-btn', () => {});
      bindGroup('shirt-options', '.swatch-btn', () => {});

      const capeBtn = document.getElementById('toggle-cape');
      if (capeBtn) {
        capeBtn.addEventListener('click', () => {
          const currentlyOn = capeBtn.textContent.includes('Açık');
          capeBtn.textContent = currentlyOn ? 'Pelerin: Kapalı' : 'Pelerin: Açık';
          this.refreshPreviewCharacter();
          window.BLOK.Net?.syncLocalLobbyEntry?.();
        });
      }
    },

    // =========================================================
    // 5. TAM EKRAN, CTRL+W KORUMASI, ZOOM (C), EŞYA ATMA (Q) VE RESETINPUTS()
    // =========================================================
    _requestPointerLockSafe() {
      const gameCanvas = document.getElementById('game-canvas');
      if (!gameCanvas || !gameCanvas.requestPointerLock) return;
      try {
        const res = gameCanvas.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      } catch (_) {}
    },

    _updateCrackOverlay(x, y, z, progress) {
      if (!this.blockCrackMesh) return;
      const crackStages = window.BLOK.CrackTextures || [];
      if (!progress || progress <= 0 || crackStages.length === 0) {
        this.blockCrackMesh.visible = false;
        this.blockCrackStage = -1;
        return;
      }
      const stage = Math.max(0, Math.min(crackStages.length - 1, Math.floor(progress * crackStages.length)));
      if (this.blockCrackStage !== stage) {
        this.blockCrackStage = stage;
        this.blockCrackMesh.material.map = crackStages[stage];
        this.blockCrackMesh.material.needsUpdate = true;
      }
      this.blockCrackMesh.position.set(x + 0.5, y + 0.5, z + 0.5);
      this.blockCrackMesh.visible = true;
    },

    _updateMiningProgressUI(visible, text = '', pct = 0) {
      const bedBox = document.getElementById('bed-progress-box');
      if (!bedBox) return;
      if (!visible) {
        bedBox.classList.add('hidden');
        return;
      }
      const bedBar = document.getElementById('bed-progress-bar');
      const bedTxt = document.getElementById('bed-progress-text');
      bedBox.classList.remove('hidden');
      if (bedBar) bedBar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      if (bedTxt) bedTxt.textContent = text;
    },

    _cancelBowDraw() {
      if (!this.bowCharging && this.bowChargeTime === 0) return;
      this.bowCharging = false;
      this.bowChargeTime = 0;
      this.bowChargeItemId = null;
      this._updateAttackCooldownUI();
    },

    _releaseBowDraw() {
      if (!this.bowCharging) return;
      const chargeTime = this.bowChargeTime;
      const bowId = this.bowChargeItemId;
      this.bowCharging = false;
      this.bowChargeTime = 0;
      this.bowChargeItemId = null;
      this._updateAttackCooldownUI();

      if (chargeTime < BOW_MIN_CHARGE_SECONDS) return;
      if (!this.inMatch || this.matchOver || this.paused || this.shopOpen || this.inventoryOpen || this.chatOpen) return;
      if (!this.player.alive || this.player.spectator) return;

      const held = this.inventory[this.selectedSlot];
      if (!held || held.id !== bowId) return;
      if (!this._consumeItemById('arrow', 1)) return;

      const chargeRatio = Math.max(0.18, Math.min(1, chargeTime / BOW_MAX_CHARGE_SECONDS));
      this.swingTimer = 0.7;
      this._spawnProjectile(bowId === 'power_bow' ? 'power_arrow' : 'arrow', chargeRatio);
      window.BLOK.Audio?.playBow?.();
    },

    resetInputs() {
      for (const k in this.keys) {
        this.keys[k] = false;
      }
      this.mouseLeft = false;
      this.mouseRight = false;
      this._cancelBowDraw();
      this.isSprinting = false;
      this.isSneaking = false;
      this.isZooming = false;
      this.lastWTapTime = 0;
      this.lastSpaceTapTime = 0;
      this.miningKey = null;
      this.miningProgress = 0;
      this.bedBreakTarget = null;
      this.bedBreakTime = 0;
      this._updateCrackOverlay(0, 0, 0, 0);
      this._updateMiningProgressUI(false);
    },

    async enterFullscreenAndLockKeys() {
      window.BLOK.Audio?.ensureContext?.();
      try {
        if (!document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
      } catch (_) {}
      try {
        if (navigator.keyboard && navigator.keyboard.lock) {
          // Ctrl tuşları kilitlenmez: Ctrl+W tarayıcı sekme kapatma uyarısı oluşmasın
          await navigator.keyboard.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD']);
        }
      } catch (_) {}
    },

    _bindControlsAndModals() {
      const gameCanvas = document.getElementById('game-canvas');

      window.addEventListener('blur', () => this.resetInputs());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.resetInputs();
      });

      document.addEventListener('pointerlockchange', () => {
        const locked = document.pointerLockElement === gameCanvas;
        if (!locked) {
          this.resetInputs();
          if (this.inMatch && !this.matchOver && !this.shopOpen && !this.inventoryOpen && !this.chatOpen) {
            this.paused = true;
            document.getElementById('pause-modal')?.classList.remove('hidden');
          }
        } else {
          this.paused = false;
          document.getElementById('pause-modal')?.classList.add('hidden');
        }
      });

      window.addEventListener('beforeunload', (e) => {
        if (this.inMatch && !this.matchOver) {
          e.preventDefault();
          e.returnValue = '';
        }
      });

      document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
        this.enterFullscreenAndLockKeys();
      });

      document.getElementById('btn-resume')?.addEventListener('click', () => {
        this.paused = false;
        document.getElementById('pause-modal')?.classList.add('hidden');
        this._requestPointerLockSafe();
      });

      document.getElementById('btn-leave-lobby')?.addEventListener('click', () => this.returnToLobby());
      document.getElementById('btn-end-lobby')?.addEventListener('click', () => this.returnToLobby());
      document.getElementById('btn-close-shop')?.addEventListener('click', () => this.closeShop());
      document.getElementById('btn-close-inv')?.addEventListener('click', () => this.toggleInventory(false));

      document.getElementById('shop-tab-items')?.addEventListener('click', () => {
        this.activeShopType = 'item_shop';
        this._renderShopModal();
      });
      document.getElementById('shop-tab-upgrades')?.addEventListener('click', () => {
        this.activeShopType = 'upgrade_shop';
        this._renderShopModal();
      });

      const chatInput = document.getElementById('chat-input');
      if (chatInput) {
        chatInput.addEventListener('keydown', (e) => {
          e.stopPropagation();
          if (e.key === 'Enter') {
            window.BLOK.Net?.sendChat?.(chatInput.value);
            chatInput.value = '';
            this.toggleChat(false);
            this._syncDevModeState();
            if (this.shopOpen) this._renderShopModal();
          } else if (e.key === 'Escape') {
            chatInput.value = '';
            this.toggleChat(false);
          }
        });
      }

      window.addEventListener('keydown', (e) => {
        // F3: sol üstteki FPS/Ping göstergesini aç/kapat
        if (e.code === 'F3' && !e.repeat) {
          e.preventDefault();
          this.togglePerfHud();
          return;
        }
        if (!this.inMatch) return;
        if (this.chatOpen) return;

        // Ctrl+W sekme kapatma kısayolunu engellemeye çalış (koşma artık Ctrl'e bağlı değil)
        if ((e.ctrlKey || e.metaKey) && e.code === 'KeyW') {
          e.preventDefault();
        }

        if (e.code === 'Escape') {
          if (this.shopOpen) { this.closeShop(); return; }
          if (this.inventoryOpen) { this.toggleInventory(false); return; }
        }

        if (e.code === 'KeyT' && !this.shopOpen && !this.inventoryOpen && !this.paused) {
          e.preventDefault();
          this.toggleChat(true);
          return;
        }

        if (e.code === 'KeyI' && !this.shopOpen && !this.paused) {
          e.preventDefault();
          this.toggleInventory(!this.inventoryOpen);
          return;
        }

        if (e.code === 'KeyE' && !this.paused) {
          e.preventDefault();
          if (this.shopOpen) {
            this.closeShop();
          } else if (this.inventoryOpen) {
            this.toggleInventory(false);
          } else {
            const nearNpc = this._findNearestNPC(4.0);
            if (nearNpc) {
              this.openShop(nearNpc.npc.type, nearNpc.npc);
            } else {
              this.toggleInventory(true);
            }
          }
          return;
        }

        if (this.shopOpen || this.inventoryOpen || this.paused) return;

        // Tüccarın yanında F de E gibi marketi açar (uçuş ile ilgisi yoktur).
        if (e.code === 'KeyF' && !e.repeat) {
          const nearNpc = this._findNearestNPC(4.0);
          if (nearNpc) {
            e.preventDefault();
            this.openShop(nearNpc.npc.type, nearNpc.npc);
          }
          return;
        }

        // Geliştirici Modu (/yetki77) içinde uçuş YALNIZCA 300ms içinde Çift Boşluk (Space) ile aç/kapat
        if (e.code === 'Space' && !e.repeat && !this.keys['Space']) {
          if (this._isDevMode() && this.player.alive && !this.player.spectator && !this.matchOver) {
            const now = performance.now();
            if (this.lastSpaceTapTime > 0 && now - this.lastSpaceTapTime <= 300) {
              this.isFlying = !this.isFlying;
              this.lastSpaceTapTime = 0;
              if (this.isFlying) {
                this.player.vy = 0;
                this.player.onGround = false;
              }
              this._updateDevBadge();
            } else {
              this.lastSpaceTapTime = now;
            }
          } else {
            this.lastSpaceTapTime = 0;
          }
        }

        if (e.code === 'KeyQ' && !e.repeat) {
          e.preventDefault();
          this._dropHeldItem(Boolean(e.shiftKey || this.isSneaking));
          return;
        }

        if (e.code === 'KeyC') {
          this.isZooming = true;
        }

        // Koşma Ctrl'e veya çift W'ye bağlı değildir: W basılı tutulurken _updateLocalPlayer içinde
        // otomatik olarak açılır (Ctrl+W tarayıcı sekme kapatma uyarısını tetiklemesin diye).
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          this.isSneaking = true;
          this.isSprinting = false;
        }

        if (e.code && e.code.startsWith('Digit')) {
          const num = parseInt(e.code.replace('Digit', ''), 10);
          if (num >= 1 && num <= 9) {
            this.selectedSlot = num - 1;
            this._cancelBowDraw();
            this._renderHotbar();
            this._updateFirstPersonHeldItem();
          }
        }

        this.keys[e.code] = true;
      });

      window.addEventListener('keyup', (e) => {
        if (e.code === 'KeyC') {
          this.isZooming = false;
        }
        if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
          this.isSneaking = false;
        }
        this.keys[e.code] = false;
      });

      window.addEventListener('wheel', (e) => {
        if (!this.inMatch || this.shopOpen || this.inventoryOpen || this.chatOpen || this.paused) return;
        const dir = e.deltaY > 0 ? 1 : -1;
        this.selectedSlot = (this.selectedSlot + dir + 9) % 9;
        this._cancelBowDraw();
        this._renderHotbar();
        this._updateFirstPersonHeldItem();
      }, { passive: true });

      if (gameCanvas) {
        gameCanvas.addEventListener('mousedown', (e) => {
          if (!this.inMatch || this.matchOver) return;
          window.BLOK.Audio?.ensureContext?.();

          if (this.shopOpen || this.inventoryOpen || this.chatOpen) return;

          if (document.pointerLockElement !== gameCanvas) {
            this.paused = false;
            document.getElementById('pause-modal')?.classList.add('hidden');
            this._requestPointerLockSafe();
            return;
          }

          if (e.button === 0) {
            this.mouseLeft = true;
            this._handlePrimaryAttackOrStartMine();
          } else if (e.button === 2) {
            this.mouseRight = true;
            this._handleSecondaryUse();
          }
        });

        gameCanvas.addEventListener('contextmenu', (e) => e.preventDefault());
      }

      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) {
          this.mouseLeft = false;
          this.miningKey = null;
          this.miningProgress = 0;
          this.bedBreakTarget = null;
          this.bedBreakTime = 0;
          this._updateCrackOverlay(0, 0, 0, 0);
          this._updateMiningProgressUI(false);
        } else if (e.button === 2) {
          this.mouseRight = false;
          this._releaseBowDraw();
        }
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.inMatch || this.paused || this.shopOpen || this.inventoryOpen || this.chatOpen) return;
        if (document.pointerLockElement !== gameCanvas) return;

        const zoomFactor = (this.camera ? this.camera.fov : 75) / 75;
        const sens = 0.0022 * zoomFactor;
        this.player.yaw -= e.movementX * sens;
        this.player.pitch -= e.movementY * sens;
        const maxPitch = Math.PI * 0.49;
        this.player.pitch = Math.max(-maxPitch, Math.min(maxPitch, this.player.pitch));
      });
    },

    // =========================================================
    // 6. MAÇ BAŞLATMA, YEREL 3D KARAKTER / ZIRH / İSİM ETİKETİ VE LOBİYE DÖNÜŞ
    // =========================================================
    _setupLocalCharacterRig(profile) {
      if (this.localRig && this.localRig.root) {
        this.scene.remove(this.localRig.root);
      }
      const tInfo = getTeam(this.myTeam);
      const custom = (profile && profile.custom) || {
        skin: '#ffdbac',
        hat: 'kisa_sac',
        face: 'klasik',
        shirt: '#334155',
        cape: true
      };
      const nickname = (profile && profile.nickname) || 'Oyuncu';
      const armorKey = normalizeArmorTier(this.armorTier);

      const rig = createCharacterMesh(custom, tInfo.hex, armorKey);
      const nameSprite = createNameSprite(nickname, tInfo.css);
      nameSprite.position.set(0, 2.22, 0);
      rig.root.add(nameSprite);
      rig.nameSprite = nameSprite;
      rig.bodyGroup.visible = false;

      this.scene.add(rig.root);
      this.localRig = rig;
    },

    startMatch(playersMap = {}) {
      injectMinecraftShopStyles();
      ensureExtraBlockMaterials();

      this.inMatch = true;
      this.matchOver = false;
      this.paused = false;
      this.shopOpen = false;
      this.inventoryOpen = false;
      this.chatOpen = false;
      this.isFlying = false;
      this.lastSpaceTapTime = 0;
      // Önceki maçtan / lobiden kalan sohbet ve sistem mesajlarını temizle
      const chatMessagesEl = document.getElementById('chat-messages');
      if (chatMessagesEl) chatMessagesEl.innerHTML = '';
      const chatInputBoxEl = document.getElementById('chat-input-box');
      if (chatInputBoxEl) chatInputBoxEl.classList.add('hidden');
      const chatInputEl = document.getElementById('chat-input');
      if (chatInputEl) chatInputEl.value = '';
      this._matchElapsed = 0;
      this._perfAccum = 0;
      this._perfFrames = 0;
      this._perfSlow = 0;
      this._lastNetSnapshot = null;
      this.prevDevMode = this._isDevMode();
      this.activeShopCategory = 'bloklar';
      this.buffs = { speed: 0, jump: 0, trapSlow: 0 };
      this.trapCheckTimer = 0;
      this.lastAttackerId = null;
      this.lastAttackerTime = 0;
      this.resetInputs();
      this._setRespawnOverlayVisible(false);
      this._updateDevBadge();
      this._updateBuffHud();

      // FPS/Ping göstergesini yeni maç için sıfırla
      this._fpsHudFrames = 0;
      this._fpsHudAccum = 0;
      this._fpsHudTimer = 0;
      if (this._perfFpsEl) this._perfFpsEl.textContent = 'FPS: --';
      this._applyPerfHudVisibility();
      this._refreshPerfPingText();

      document.getElementById('lobby-screen')?.classList.add('hidden');
      document.getElementById('end-screen')?.classList.add('hidden');
      document.getElementById('pause-modal')?.classList.add('hidden');
      document.getElementById('shop-modal')?.classList.add('hidden');
      document.getElementById('inv-modal')?.classList.add('hidden');
      document.getElementById('inventory-modal')?.classList.add('hidden');
      document.getElementById('hud-screen')?.classList.remove('hidden');

      if (window.BLOK.Map) {
        window.BLOK.Map.clearPlayerBlocks();
      }

      this._clearRemoteRigs();
      this._clearEntities();

      const localId = window.BLOK.Net?.localId;
      const localEntry = localId && playersMap[localId];
      this.myTeam = (localEntry && localEntry.team) || 'red';

      const profile = window.BLOK.Net?.getLocalProfile?.();
      if (this.fpArmMesh && profile?.custom?.skin) {
        this.fpArmMesh.material.color.set(profile.custom.skin);
      }

      this.armorTier = 0;
      this.armor = 'leather';
      this._setupLocalCharacterRig(profile);

      TEAM_IDS.forEach((tid) => {
        this.teamUpgrades[tid] = createEmptyUpgrades();
      });

      const playersList = Object.values(playersMap || {}).filter(Boolean);
      this.soloTestMode = playersList.length <= 1;

      if (this.soloTestMode) {
        TEAM_IDS.forEach((tid) => {
          this.activeTeams[tid] = true;
        });
      } else {
        const populatedTeams = new Set();
        playersList.forEach((p) => {
          if (p.team && TEAM_IDS.includes(p.team)) {
            populatedTeams.add(p.team);
          }
        });
        if (populatedTeams.size === 0) {
          populatedTeams.add(this.myTeam);
        }

        TEAM_IDS.forEach((tid) => {
          if (populatedTeams.has(tid)) {
            this.activeTeams[tid] = true;
          } else {
            this.activeTeams[tid] = false;
            window.BLOK.Map?.destroyBed?.(tid);
          }
        });
      }

      this.inventory = new Array(36).fill(null);
      this.selectedSlot = 0;
      this.addItemToInventory('wood_sword', 1);

      this.player.kills = 0;
      this._renderKillsHUD();

      this._spawnLocalPlayer();
      this._renderHotbar();
      this._renderHearts();
      this._renderBedStatusHUD();
      this.fpEquippedKey = null;
      this._updateFirstPersonHeldItem();
      this._broadcastLocalState(true);

      this._requestPointerLockSafe();
    },

    returnToLobby() {
      this.inMatch = false;
      this.matchOver = false;
      this.soloTestMode = false;
      this.paused = false;
      this.shopOpen = false;
      this.inventoryOpen = false;
      this.chatOpen = false;
      this.isFlying = false;
      this.lastSpaceTapTime = 0;
      // Lobiye dönüşte zırh/yeniden doğuş durumunu sıfırla; yeni maç temiz başlasın
      this.armorTier = 0;
      this.armor = 'leather';
      if (this.player) {
        this.player.spectator = false;
        this.player.alive = true;
      }
      this.buffs = { speed: 0, jump: 0, trapSlow: 0 };
      this.lastAttackerId = null;
      this.lastAttackerTime = 0;
      this.resetInputs();
      this._setRespawnOverlayVisible(false);
      this._updateDevBadge();
      this._updateBuffHud();
      this._updateNpcPrompt();

      // Eski maça ait sohbet / sistem mesajlarını (ör. "[Sistem] Boşluğa düştün!") temizle
      const chatMessagesEl = document.getElementById('chat-messages');
      if (chatMessagesEl) chatMessagesEl.innerHTML = '';
      const chatInputBoxEl = document.getElementById('chat-input-box');
      if (chatInputBoxEl) chatInputBoxEl.classList.add('hidden');
      const chatInputEl = document.getElementById('chat-input');
      if (chatInputEl) chatInputEl.value = '';
      this._npcPromptKey = 'hidden';

      if (this.damageVignetteEl) this.damageVignetteEl.style.opacity = '0';
      if (this.hitmarkerEl) this.hitmarkerEl.style.opacity = '0';
      this.damageVignetteTimer = 0;
      this.damageShakeTimer = 0;
      this.hitmarkerTimer = 0;

      if (document.pointerLockElement) {
        try { document.exitPointerLock(); } catch (_) {}
      }

      document.getElementById('hud-screen')?.classList.add('hidden');
      document.getElementById('end-screen')?.classList.add('hidden');
      document.getElementById('pause-modal')?.classList.add('hidden');
      document.getElementById('shop-modal')?.classList.add('hidden');
      document.getElementById('inv-modal')?.classList.add('hidden');
      document.getElementById('inventory-modal')?.classList.add('hidden');
      document.getElementById('lobby-screen')?.classList.remove('hidden');

      if (this.localRig && this.localRig.root) {
        this.scene.remove(this.localRig.root);
        this.localRig = null;
      }
      this._clearRemoteRigs();
      this._clearEntities();
      window.BLOK.Map?.clearPlayerBlocks?.();

      if (window.BLOK.Net) {
        window.BLOK.Net.inMatch = false;
        window.BLOK.Net.renderLobbyPlayers();
      }
      // Lobi görünür olduktan sonra önizlemeyi sıfırla ve aynı karede yeniden çiz (karanlık/boş kalmasın)
      this.previewYaw = 0.45;
      this.previewDragging = false;
      this.refreshPreviewCharacter();
      this._renderPreviewFrame();
    },

    _spawnLocalPlayer() {
      const sp = window.BLOK.Map?.spawns?.[this.myTeam] || { x: 0, y: 1.1, z: 67.5, yaw: 0 };
      this.player.x = sp.x;
      this.player.y = sp.y + 0.05;
      this.player.z = sp.z;
      this.player.vx = 0;
      this.player.vy = 0;
      this.player.vz = 0;
      this.player.fallPeakY = this.player.y;
      this.player.yaw = sp.yaw || 0;
      this.player.pitch = 0;
      this.player.hp = this.player.maxHp;
      this.player.alive = true;
      this.player.spectator = false;
      this.player.respawnTimer = 0;
      this.player.healTimer = 0;
      this.player.lastDamageTime = 0;
      this.buffs.trapSlow = 0;
      this.lastAttackerId = null;
      this.lastAttackerTime = 0;
      this._setRespawnOverlayVisible(false);
      this._renderHearts();
      if (this.fpHandGroup) this.fpHandGroup.visible = true;
      this._updateFirstPersonHeldItem();
      if (this.localRig && this.localRig.root) {
        this.localRig.root.visible = true;
        this.localRig.root.position.set(this.player.x, this.player.y, this.player.z);
        updateCharacterArmor(this.localRig, normalizeArmorTier(this.armorTier), getTeam(this.myTeam).hex);
      }
    },

    // =========================================================
    // 7. HAREKET, OPTIFINE ZOOM, UÇUŞ VE AABB ÇARPIŞMA FİZİĞİ
    // =========================================================
    _updateZoom(dt) {
      if (!this.camera) return;
      let targetFov = 75;
      if (this.isZooming && !this.chatOpen && !this.shopOpen && !this.inventoryOpen && !this.paused) {
        targetFov = 24;
      } else {
        if (this.isSprinting && this.player.alive) {
          targetFov = this.buffs.speed > 0 ? 94 : 88;
        }
        if (this.bowCharging && this.player.alive) {
          const drawRatio = Math.min(1, this.bowChargeTime / BOW_MAX_CHARGE_SECONDS);
          targetFov -= drawRatio * 12;
        }
      }

      const nextFov = this.camera.fov + (targetFov - this.camera.fov) * Math.min(1, dt * 16);
      if (Math.abs(nextFov - this.camera.fov) > 0.02) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
    },

    _syncLocalRigTransform() {
      if (!this.localRig || !this.localRig.root) return;
      const p = this.player;
      this.localRig.root.visible = Boolean(p.alive && !p.spectator);
      this.localRig.root.position.set(p.x, p.y, p.z);
      this.localRig.root.rotation.y = p.yaw + Math.PI;
      if (this.localRig.headPivot) {
        this.localRig.headPivot.rotation.x = -p.pitch;
      }
      animateRig(
        this.localRig,
        p.walkBob,
        this.swingTimer > 0 ? (1 - this.swingTimer) : 0,
        this.isSneaking
      );
    },

    _updateTrapSystem(dt) {
      const myUpgrades = this.teamUpgrades[this.myTeam];
      const sp = window.BLOK.Map?.spawns?.[this.myTeam];
      if (!myUpgrades || !myUpgrades.trap || myUpgrades.trap <= 0 || !sp) return;

      this.trapCheckTimer += dt;
      if (this.trapCheckTimer < 0.25) return;
      this.trapCheckTimer = 0;

      if (!window.BLOK.Net || !window.BLOK.Net.remotePlayers) return;
      for (const [, rp] of window.BLOK.Net.remotePlayers.entries()) {
        if (!rp || !rp.alive || rp.spectator || rp.team === this.myTeam) continue;
        const dist = Math.hypot(rp.x - sp.x, rp.z - sp.z);
        if (dist <= 13.5) {
          myUpgrades.trap = Math.max(0, myUpgrades.trap - 1);
          window.BLOK.Audio?.playBedBreak?.();
          const intruderName = rp.nickname || 'Bir düşman';
          window.BLOK.Net?.addChatMessage?.(
            'Alarm Tuzağı',
            `⚠️ ${intruderName} adana yaklaştı! Tuzak tetiklendi ve düşman yavaşlatıldı!`,
            '#ef4444',
            true
          );
          if (this.shopOpen) this._renderShopModal();
          break;
        }
      }
    },

    _isTouchingLadder(x, y, z) {
      const mapObj = window.BLOK.Map;
      if (!mapObj) return false;
      const checks = [
        [Math.floor(x), Math.floor(y + 0.2), Math.floor(z)],
        [Math.floor(x), Math.floor(y + 1.0), Math.floor(z)]
      ];
      for (let i = 0; i < checks.length; i++) {
        const b = mapObj.getBlock(checks[i][0], checks[i][1], checks[i][2]);
        if (b && b.type === 'ladder') return true;
      }
      return false;
    },

    _updateLocalPlayer(dt) {
      const p = this.player;
      const devMode = this._isDevMode();

      if (this.bowCharging) {
        const uiLocked = this.shopOpen || this.inventoryOpen || this.chatOpen || this.paused || this.matchOver;
        const heldSlot = this.inventory[this.selectedSlot];
        if (uiLocked || !p.alive || p.spectator || !this.mouseRight || !heldSlot || heldSlot.id !== this.bowChargeItemId || !this._hasItem('arrow')) {
          this._cancelBowDraw();
        } else {
          this.bowChargeTime = Math.min(BOW_MAX_CHARGE_SECONDS, this.bowChargeTime + dt);
        }
      }

      this.attackCooldown = Math.min(1, this.attackCooldown + dt / ATTACK_COOLDOWN_SECONDS);
      this._updateAttackCooldownUI();

      if (this.swingTimer > 0) {
        this.swingTimer = Math.max(0, this.swingTimer - dt * 4.6);
      }
      if (this.toolWarnTimer > 0) {
        this.toolWarnTimer = Math.max(0, this.toolWarnTimer - dt);
      }

      if (this.buffs.speed > 0) this.buffs.speed = Math.max(0, this.buffs.speed - dt);
      if (this.buffs.jump > 0) this.buffs.jump = Math.max(0, this.buffs.jump - dt);
      if (this.buffs.trapSlow > 0) this.buffs.trapSlow = Math.max(0, this.buffs.trapSlow - dt);
      this._updateBuffHud();

      this._updateTrapSystem(dt);

      // Ölüm / Yeniden Doğuş / İzleyici Modu
      if (!p.alive) {
        if (this.localRig && this.localRig.root) {
          this.localRig.root.visible = false;
        }
        if (!p.spectator) {
          p.respawnTimer -= dt;
          this._setRespawnOverlayVisible(true, p.respawnTimer);

          const sp = window.BLOK.Map?.spawns?.[this.myTeam] || { x: 0, y: 1, z: 67.5 };
          const angle = performance.now() * 0.0005;
          this.camera.position.set(
            sp.x + Math.cos(angle) * 14,
            18,
            sp.z + Math.sin(angle) * 14
          );
          this.camera.rotation.z = 0;
          this.camera.lookAt(sp.x, 2, sp.z);

          if (p.respawnTimer <= 0) {
            if (window.BLOK.Map?.beds?.[this.myTeam]?.alive) {
              this._spawnLocalPlayer();
            } else {
              p.spectator = true;
              this._setRespawnOverlayVisible(false);
              window.BLOK.Net?.addChatMessage?.('Sistem', 'Yatağın kırıldığı için İzleyici Moduna geçtin.', '#facc15', true);
            }
          }
          return;
        }
      }

      // Yavaş can yenilenmesi: son hasardan REGEN_DELAY sn sonra her REGEN_INTERVAL sn'de REGEN_AMOUNT can
      // Şifa Havuzu yükseltmesi varsa ve üsse yakınsa aralığı %60 kısaltır
      if (p.alive && !p.spectator && p.hp < p.maxHp) {
        const now = performance.now();
        if ((now - (p.lastDamageTime || 0)) >= REGEN_DELAY * 1000) {
          const healLevel = this.teamUpgrades[this.myTeam]?.healPool || 0;
          const sp = window.BLOK.Map?.spawns?.[this.myTeam];
          const inHealPool = healLevel > 0 && sp && Math.hypot(p.x - sp.x, p.z - sp.z) < 15;
          const healInterval = inHealPool ? REGEN_INTERVAL * 0.4 : REGEN_INTERVAL;
          p.healTimer += dt;
          if (p.healTimer >= healInterval) {
            p.healTimer = 0;
            p.hp = Math.min(p.maxHp, p.hp + REGEN_AMOUNT);
            this._renderHearts();
          }
        } else {
          p.healTimer = 0;
        }
      } else {
        p.healTimer = 0;
      }

      if (devMode && p.alive && p.hp < p.maxHp) {
        p.hp = p.maxHp;
        this._renderHearts();
      }

      // Giriş vektörü
      const lockedInput = this.shopOpen || this.inventoryOpen || this.chatOpen || this.paused || this.matchOver;
      let forward = 0;
      let strafe = 0;
      if (!lockedInput) {
        if (this.keys['KeyW']) forward += 1;
        if (this.keys['KeyS']) forward -= 1;
        if (this.keys['KeyD']) strafe += 1;
        if (this.keys['KeyA']) strafe -= 1;
      }

      const len = Math.hypot(forward, strafe);
      if (len > 0) {
        forward /= len;
        strafe /= len;
      }

      // Otomatik koşu: Ctrl veya çift W gerekmez. W basılıyken, geri gidilmiyorken ve eğilmiyorken koşulur.
      const wantAutoSprint = !lockedInput && !this.isSneaking && !this.keys['KeyS'] && Boolean(this.keys['KeyW']) && forward > 0.1;
      this.isSprinting = wantAutoSprint;

      const sinY = Math.sin(p.yaw);
      const cosY = Math.cos(p.yaw);
      const dirX = -sinY * forward + cosY * strafe;
      const dirZ = -cosY * forward - sinY * strafe;

      // Hasar kamera sarsıntısı ve yatma (roll) hesabı
      let shakeOffsetX = 0;
      let shakeOffsetY = 0;
      let rollAngle = 0;
      if (this.damageShakeTimer > 0) {
        const intensity = this.damageShakeTimer / 0.28;
        rollAngle = this.damageTiltDir * 0.11 * intensity;
        shakeOffsetX = (Math.random() - 0.5) * 0.08 * intensity;
        shakeOffsetY = (Math.random() - 0.5) * 0.08 * intensity;
      }

      // İzleyici Modu veya Geliştirici Uçuş Modu (yalnızca isFlying === true iken)
      if (p.spectator || (devMode && this.isFlying && p.alive)) {
        if (this.fpHandGroup) this.fpHandGroup.visible = !p.spectator;
        const flySpeed = this.isSprinting ? 16.5 : 10.5;
        p.vx = dirX * flySpeed;
        p.vz = dirZ * flySpeed;
        p.vy = 0;

        if (!lockedInput) {
          if (this.keys['Space']) p.vy += 9.5;
          if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) p.vy -= 9.5;
        }

        if (p.spectator) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
        } else {
          this._moveWithCollision(dt, true);
        }

        if (p.y < -15) {
          const sp = window.BLOK.Map?.spawns?.[this.myTeam] || { x: 0, y: 1.1, z: 67.5 };
          p.x = sp.x;
          p.y = sp.y + 4.5;
          p.z = sp.z;
          p.vy = 0;
          p.fallPeakY = p.y;
        }

        // İzleyici/uçuşta düşme birikmez
        p.fallPeakY = p.y;

        const eyeH = this.isSneaking ? 1.42 : 1.58;
        this.camera.position.set(p.x + shakeOffsetX, p.y + eyeH + shakeOffsetY, p.z);
        this.camera.rotation.y = p.yaw;
        this.camera.rotation.x = p.pitch;
        this.camera.rotation.z = rollAngle;
        this._syncLocalRigTransform();
        this._updateFirstPersonHandTransform(0);
        return;
      }

      if (this.fpHandGroup) this.fpHandGroup.visible = true;

      // Normal BedWars Yürüme / Koşma / Eğilme Fiziği + İksir Hızı
      let moveSpeed = 5.4;
      if (this.isSneaking) moveSpeed = 2.1;
      else if (this.isSprinting) moveSpeed = 7.4;

      if (this.buffs.speed > 0) moveSpeed *= 1.4;
      if (this.buffs.trapSlow > 0) moveSpeed *= 0.55;

      p.vx = dirX * moveSpeed;
      p.vz = dirZ * moveSpeed;

      // Eğilerek köprü kurma kenar koruması (yalnızca yerdeyken)
      if (this.isSneaking && p.onGround) {
        const testX = p.x + p.vx * dt;
        if (!this._hasSupportUnder(testX, p.y, p.z)) {
          p.vx = 0;
        }
        const testZ = p.z + p.vz * dt;
        if (!this._hasSupportUnder(p.x, p.y, testZ)) {
          p.vz = 0;
        }
      }

      // Merdiven tırmanma ve zıplama / yerçekimi
      const onLadder = this._isTouchingLadder(p.x, p.y, p.z);
      if (onLadder) {
        p.fallPeakY = p.y;
        if (!lockedInput && (this.keys['Space'] || this.keys['KeyW'])) {
          p.vy = 4.6;
        } else if (this.isSneaking) {
          p.vy = 0;
        } else {
          p.vy = -2.2;
        }
      } else {
        if (!lockedInput && this.keys['Space'] && p.onGround) {
          p.vy = this.buffs.jump > 0 ? 12.2 : 8.4;
          p.onGround = false;
        }
        p.vy -= 24.0 * dt;
        if (p.vy < -36) p.vy = -36;
      }

      this._moveWithCollision(dt, false);

      // Boşluğa düşme kontrolü
      if (p.y < -15) {
        if (devMode) {
          const sp = window.BLOK.Map?.spawns?.[this.myTeam] || { x: 0, y: 1.1, z: 67.5 };
          p.x = sp.x;
          p.y = sp.y + 4.5;
          p.z = sp.z;
          p.vy = 0;
          p.fallPeakY = p.y;
        } else {
          // Haritanın altına düşmek kuralı değiştirmez: düşüş yüksekliğine göre hasar yine uygulanır
          this._applyFallDamage(p.fallPeakY - p.y, 'Boşluğa düştün!');
          if (p.alive) this.killLocalPlayer('Boşluğa düştün!');
          return;
        }
      }

      // Kamera pozisyonu, akıcı eğilme/iniş geçişi, yürüme salınımı ve adım sesi
      if (this.landingDip > 0) {
        this.landingDip = Math.max(0, this.landingDip - dt * 1.15);
      }
      const targetEyeH = this.isSneaking ? 1.40 : 1.58;
      this.currentEyeH += (targetEyeH - this.currentEyeH) * Math.min(1, dt * 18);

      const horizSpeed = Math.hypot(p.vx, p.vz);
      if (p.onGround && horizSpeed > 0.35) {
        p.walkBob += dt * horizSpeed * 2.1;
        p.stepDist += horizSpeed * dt;
        if (p.stepDist >= 1.85) {
          p.stepDist = 0;
          if (!this.isSneaking) {
            window.BLOK.Audio?.playStep?.();
          }
        }
      } else {
        p.stepDist = 0;
      }
      const bobOffset = p.onGround ? Math.sin(p.walkBob) * 0.042 : 0;
      const eyeH = this.currentEyeH + bobOffset - this.landingDip;

      this.camera.position.set(p.x + shakeOffsetX, p.y + eyeH + shakeOffsetY, p.z);
      this.camera.rotation.y = p.yaw;
      this.camera.rotation.x = p.pitch;
      this.camera.rotation.z = rollAngle;

      this._syncLocalRigTransform();
      this._updateFirstPersonHandTransform(bobOffset);
    },

    _updateFirstPersonHandTransform(bobOffset = 0) {
      if (!this.fpHandGroup) return;
      const t = 1 - this.swingTimer;
      const swingArc = this.swingTimer > 0 ? Math.sin(t * Math.PI) : 0;
      const swayX = Math.cos(this.player.walkBob * 0.5) * 0.022;
      const bowPull = this.bowCharging ? Math.min(1, this.bowChargeTime / BOW_MAX_CHARGE_SECONDS) : 0;
      if (this.fpItemMesh && this.fpItemMesh.userData && typeof this.fpItemMesh.userData.updatePull === 'function') {
        this.fpItemMesh.userData.updatePull(bowPull);
      }

      this.fpHandGroup.position.set(
        0.42 + swayX - swingArc * 0.24 - bowPull * 0.05,
        -0.37 + bobOffset * 0.55 - swingArc * 0.14 + bowPull * 0.02,
        -0.61 - swingArc * 0.18 + bowPull * 0.06
      );
      this.fpHandGroup.rotation.set(
        -swingArc * 0.92 + bowPull * 0.08,
        swingArc * 0.42 + bowPull * 0.06,
        swingArc * 0.58
      );
    },

    _hasSupportUnder(x, y, z) {
      const mapObj = window.BLOK.Map;
      if (!mapObj) return true;
      const hw = PLAYER_HALF_WIDTH - 0.02;
      const checkY = Math.floor(y - 0.08);
      const xs = [Math.floor(x - hw), Math.floor(x + hw)];
      const zs = [Math.floor(z - hw), Math.floor(z + hw)];
      for (let i = 0; i < xs.length; i++) {
        for (let j = 0; j < zs.length; j++) {
          if (mapObj.hasSolidAt(xs[i], checkY, zs[j])) return true;
        }
      }
      return false;
    },

    _collidesAABB(x, y, z) {
      const mapObj = window.BLOK.Map;
      if (!mapObj) return false;
      const hw = PLAYER_HALF_WIDTH;
      const h = this.isSneaking ? PLAYER_SNEAK_HEIGHT : PLAYER_HEIGHT;

      const minX = Math.floor(x - hw);
      const maxX = Math.floor(x + hw);
      const minY = Math.floor(y + 0.001);
      const maxY = Math.floor(y + h - 0.001);
      const minZ = Math.floor(z - hw);
      const maxZ = Math.floor(z + hw);

      for (let bx = minX; bx <= maxX; bx++) {
        for (let by = minY; by <= maxY; by++) {
          for (let bz = minZ; bz <= maxZ; bz++) {
            const b = mapObj.getBlock(bx, by, bz);
            if (b && !b.isBed && !b.isDecor && b.type !== 'ladder') return true;
          }
        }
      }
      return false;
    },

    // Düşme hasarı: 3 bloktan kısa düşüşlerde hasar yok; sonrasında her blok için 1 can.
    // Yükseklik arttıkça hasar artar. Su/boşluk gibi özel bir muafiyet yoktur.
    _applyFallDamage(fallDistance, deathText = 'Yüksekten düştün!') {
      if (!(fallDistance > 3)) return 0;
      const rawDamage = fallDistance - 3;
      this.takeDamage(rawDamage, null, '', null, deathText);
      return rawDamage;
    },

    _moveWithCollision(dt, isFlying) {
      const p = this.player;
      const wasOnGround = p.onGround;
      const prevVy = p.vy;

      // Düşüş yüksekliğini ölçmek için havadayken ulaşılan en yüksek noktayı takip et
      if (isFlying) {
        p.fallPeakY = p.y;
      } else if (wasOnGround || p.y > p.fallPeakY) {
        p.fallPeakY = p.y;
      }

      const nextX = p.x + p.vx * dt;
      if (!this._collidesAABB(nextX, p.y, p.z)) {
        p.x = nextX;
      } else {
        p.vx = 0;
      }

      const nextZ = p.z + p.vz * dt;
      if (!this._collidesAABB(p.x, p.y, nextZ)) {
        p.z = nextZ;
      } else {
        p.vz = 0;
      }

      const nextY = p.y + p.vy * dt;
      if (!this._collidesAABB(p.x, nextY, p.z)) {
        p.y = nextY;
        p.onGround = false;
      } else {
        if (p.vy < 0 && !isFlying) {
          p.onGround = true;
          p.y = Math.floor(p.y + 0.05);
          if (!wasOnGround) {
            // Yere iniş: düşülen yüksekliğe göre düşme hasarı
            const fallDistance = p.fallPeakY - p.y;
            if (fallDistance > 3) {
              this._applyFallDamage(fallDistance);
            }
            if (prevVy < -5.5) {
              this.landingDip = Math.min(0.16, Math.abs(prevVy) * 0.01);
              window.BLOK.Audio?.playStep?.();
            }
          }
          p.fallPeakY = p.y;
        }
        p.vy = 0;
      }
    },

    // =========================================================
    // 8. HASAR ALMA/VERME GERİ BİLDİRİMLERİ, RAYCAST, BLOK KIRMA/KOYMA
    // =========================================================
    takeDamage(amount, knockback = null, attackerName = '', attackerId = null, deathText = '') {
      if (!this.inMatch || this.matchOver) return;
      const p = this.player;
      if (!p.alive || p.spectator) return;

      if (attackerId) {
        this.lastAttackerId = attackerId;
        this.lastAttackerTime = performance.now();
      }

      if (this._isDevMode()) {
        p.hp = p.maxHp;
        this._renderHearts();
        return;
      }

      this._cancelBowDraw();

      const armorReduce = this.armorTier * 0.15;
      const protReduce = (this.teamUpgrades[this.myTeam]?.protection || 0) * 0.10;
      const totalMitigation = Math.min(0.80, armorReduce + protReduce);
      const finalDmg = Math.max(0.5, amount * (1 - totalMitigation));

      p.hp = Math.max(0, p.hp - finalDmg);
      p.lastDamageTime = performance.now();
      p.healTimer = 0;
      this._renderHearts();

      this.damageVignetteTimer = 0.36;
      this.damageShakeTimer = 0.28;
      this.damageTiltDir = Math.random() < 0.5 ? -1 : 1;
      p.pitch = Math.min(Math.PI * 0.48, p.pitch + 0.045);
      if (this.damageVignetteEl) {
        this.damageVignetteEl.style.opacity = '1';
      }
      window.BLOK.Audio?.playHit?.();

      if (knockback) {
        p.vx += knockback.x || 0;
        p.vy = Math.max(p.vy, knockback.y || 4.2);
        p.vz += knockback.z || 0;
        p.onGround = false;
      }

      if (p.hp <= 0) {
        this.killLocalPlayer(deathText || (attackerName ? `${attackerName} tarafından elendin!` : 'Öldün!'));
      }
    },

    _triggerDealDamageFeedback(hitWorldPos, damageAmount, targetRig = null, isCritical = false) {
      this.hitmarkerTimer = 0.25;
      if (this.hitmarkerEl) {
        this.hitmarkerEl.style.opacity = '1';
        this.hitmarkerEl.style.transform = 'translate(-50%, -50%) scale(1.15)';
      }

      window.BLOK.Audio?.playHit?.();

      if (targetRig && targetRig.root) {
        this._flashRigRed(targetRig, 0.2);
      }

      if (hitWorldPos) {
        this._spawnHitParticles(hitWorldPos.x, hitWorldPos.y, hitWorldPos.z);
        this._spawnFloatingDamageNumber(hitWorldPos.x, hitWorldPos.y + 0.95, hitWorldPos.z, damageAmount, isCritical);
      }
    },

    _flashRigRed(rig, duration = 0.2) {
      if (!rig || !rig.root) return;
      const tintedMaterials = [];

      rig.root.traverse((obj) => {
        if (!obj.isMesh || !obj.material) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m || !m.color) return;
          if (m.userData._origColorHex === undefined) {
            m.userData._origColorHex = m.color.getHex();
            m.userData._origEmissiveHex = m.emissive ? m.emissive.getHex() : 0x000000;
          }
          m.color.setHex(0xff3333);
          if (m.emissive) m.emissive.setHex(0xb91c1c);
          tintedMaterials.push(m);
        });
      });

      this.redTintEntries.push({
        rig,
        materials: tintedMaterials,
        timer: duration
      });
    },

    _spawnHitParticles(x, y, z) {
      if (!this.scene) return;
      for (let i = 0; i < 8; i++) {
        const mat = new THREE.MeshBasicMaterial({ color: (i & 1) === 0 ? 0xef4444 : 0xb91c1c });
        const mesh = new THREE.Mesh(PARTICLE_BOX_GEO, mat);
        mesh.position.set(x, y, z);
        this.scene.add(mesh);

        const angle = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
        const speed = 2.0 + Math.random() * 2.5;
        this.hitParticles.push({
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 2.2 + Math.random() * 2.4,
          vz: Math.sin(angle) * speed,
          life: 0.45
        });
      }
    },

    _spawnBlockBreakParticles(x, y, z, blockType, overrideColor = null) {
      if (!this.scene) return;
      const baseHex = overrideColor !== null ? overrideColor : (BLOCK_PARTICLE_COLORS[blockType] || 0x94a3b8);
      for (let i = 0; i < 10; i++) {
        const col = new THREE.Color(baseHex);
        if ((i & 1) === 1) col.multiplyScalar(0.78);
        const mat = new THREE.MeshLambertMaterial({ color: col });
        const mesh = new THREE.Mesh(PARTICLE_BOX_GEO, mat);
        mesh.position.set(
          x + (Math.random() - 0.5) * 0.55,
          y + (Math.random() - 0.5) * 0.55,
          z + (Math.random() - 0.5) * 0.55
        );
        this.scene.add(mesh);

        const angle = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.5;
        const speed = 1.4 + Math.random() * 2.1;
        this.hitParticles.push({
          mesh,
          vx: Math.cos(angle) * speed,
          vy: 1.8 + Math.random() * 2.4,
          vz: Math.sin(angle) * speed,
          life: 0.42
        });
      }
    },

    _spawnFloatingDamageNumber(x, y, z, damageAmount, isCritical = false) {
      if (!this.scene) return;
      const heartsLost = Math.max(1, Math.round((damageAmount || 2) / 2));
      const label = isCritical ? `KRİTİK! -${heartsLost} ❤` : `-${heartsLost} ❤`;

      const cv = document.createElement('canvas');
      cv.width = 160;
      cv.height = 56;
      const ctx = cv.getContext('2d');
      ctx.font = '900 32px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#090d16';
      ctx.strokeText(label, 80, 28);
      ctx.fillStyle = isCritical ? '#facc15' : '#ff4d4d';
      ctx.fillText(label, 80, 28);

      const tex = new THREE.CanvasTexture(cv);
      const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3);
      sprite.scale.set(1.25, 0.44, 1);
      this.scene.add(sprite);

      this.damagePopups.push({
        sprite,
        vy: 1.55,
        life: 0.75,
        maxLife: 0.75
      });
    },

    _updateCombatEffects(dt) {
      if (this.damageVignetteTimer > 0) {
        this.damageVignetteTimer = Math.max(0, this.damageVignetteTimer - dt);
        if (this.damageVignetteEl) {
          this.damageVignetteEl.style.opacity = String(Math.min(1, this.damageVignetteTimer / 0.36));
        }
      }

      if (this.damageShakeTimer > 0) {
        this.damageShakeTimer = Math.max(0, this.damageShakeTimer - dt);
      }

      if (this.hitmarkerTimer > 0) {
        this.hitmarkerTimer = Math.max(0, this.hitmarkerTimer - dt);
        if (this.hitmarkerEl) {
          if (this.hitmarkerTimer <= 0) {
            this.hitmarkerEl.style.opacity = '0';
          } else {
            const scale = 1.0 + (this.hitmarkerTimer / 0.25) * 0.18;
            this.hitmarkerEl.style.transform = `translate(-50%, -50%) scale(${scale})`;
          }
        }
      }

      for (let i = this.redTintEntries.length - 1; i >= 0; i--) {
        const entry = this.redTintEntries[i];
        entry.timer -= dt;
        if (entry.timer <= 0) {
          entry.materials.forEach((m) => {
            if (m && m.color && m.userData._origColorHex !== undefined) {
              m.color.setHex(m.userData._origColorHex);
              if (m.emissive && m.userData._origEmissiveHex !== undefined) {
                m.emissive.setHex(m.userData._origEmissiveHex);
              }
            }
          });
          this.redTintEntries.splice(i, 1);
        }
      }

      for (let i = this.hitParticles.length - 1; i >= 0; i--) {
        const pt = this.hitParticles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.scene.remove(pt.mesh);
          pt.mesh.material.dispose();
          this.hitParticles.splice(i, 1);
          continue;
        }
        pt.vy -= 14 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        const s = Math.max(0.2, pt.life / 0.45);
        pt.mesh.scale.set(s, s, s);
      }

      // Patlama efektleri: kısa süreli parlama + az sayıda kıvılcım, bitince tamamen temizlenir
      for (let i = this.explosionEffects.length - 1; i >= 0; i--) {
        const fx = this.explosionEffects[i];
        fx.age += dt;

        if (fx.sprite) {
          const flashRatio = Math.min(1, fx.age / EXPLOSION_FLASH_DURATION);
          const flashScale = (0.9 + 3.6 * Math.sqrt(flashRatio)) * fx.strength;
          fx.sprite.scale.set(flashScale, flashScale, 1);
          fx.spriteMat.opacity = Math.max(0, 1 - flashRatio) * 0.95;
          if (fx.age >= EXPLOSION_FLASH_DURATION) {
            this.scene.remove(fx.sprite);
            fx.spriteMat.dispose();
            fx.sprite = null;
            fx.spriteMat = null;
          }
        }

        const remain = Math.max(0, 1 - fx.age / EXPLOSION_DURATION);
        const drag = Math.max(0, 1 - 1.8 * dt);
        const pos = fx.positions;
        const vel = fx.velocities;
        for (let p = 0; p < EXPLOSION_SPARK_COUNT; p++) {
          const i3 = p * 3;
          vel[i3 + 1] -= 9.5 * dt;
          vel[i3] *= drag;
          vel[i3 + 2] *= drag;
          pos[i3] += vel[i3] * dt;
          pos[i3 + 1] += vel[i3 + 1] * dt;
          pos[i3 + 2] += vel[i3 + 2] * dt;
        }
        fx.geo.attributes.position.needsUpdate = true;
        fx.pointsMat.opacity = remain;
        fx.pointsMat.size = fx.baseSize * (0.55 + 0.45 * remain);

        if (fx.age >= EXPLOSION_DURATION) {
          if (fx.sprite) {
            this.scene.remove(fx.sprite);
            fx.spriteMat.dispose();
            fx.sprite = null;
            fx.spriteMat = null;
          }
          this.scene.remove(fx.points);
          fx.geo.dispose();
          fx.pointsMat.dispose();
          this.explosionEffects.splice(i, 1);
        }
      }

      for (let i = this.damagePopups.length - 1; i >= 0; i--) {
        const pop = this.damagePopups[i];
        pop.life -= dt;
        if (pop.life <= 0) {
          this.scene.remove(pop.sprite);
          pop.sprite.material.map?.dispose();
          pop.sprite.material.dispose();
          this.damagePopups.splice(i, 1);
          continue;
        }
        pop.sprite.position.y += pop.vy * dt;
        pop.sprite.material.opacity = Math.min(1, (pop.life / pop.maxLife) * 1.4);
      }
    },

    killLocalPlayer(reasonText = '') {
      const p = this.player;
      if (!p.alive || p.spectator) return;

      for (let i = 0; i < this.inventory.length; i++) {
        const slot = this.inventory[i];
        if (!slot) continue;
        const def = ITEM_DEFS[slot.id];
        if (def && def.category === 'resource') {
          const drop = window.BLOK.Map?.spawnDroppedItem?.(slot.id, slot.count, p.x, p.y + 0.5, p.z);
          if (drop) {
            drop.netDropId = `${window.BLOK.Net?.localId || 'p'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            // Ölünce düşen kaynaklar diğer oyunculara da gitsin
            window.BLOK.Net?.sendItemDrop?.(drop.netDropId, slot.id, slot.count, drop.x, drop.y, drop.z);
          }
          this.inventory[i] = null;
        } else if (def && def.category === 'sword' && slot.id !== 'wood_sword') {
          this.inventory[i] = null;
        }
      }
      if (!this._hasItem('wood_sword')) {
        this.addItemToInventory('wood_sword', 1);
      }

      p.hp = 0;
      p.alive = false;
      p.vx = 0;
      p.vy = 0;
      p.vz = 0;
      this.buffs = { speed: 0, jump: 0, trapSlow: 0 };
      this._updateBuffHud();
      if (this.localRig && this.localRig.root) {
        this.localRig.root.visible = false;
      }
      this.resetInputs();
      this._renderHotbar();
      this._updateFirstPersonHeldItem();
      this._renderHearts();

      const bedAlive = Boolean(window.BLOK.Map?.beds?.[this.myTeam]?.alive);
      if (this.lastAttackerId && (performance.now() - this.lastAttackerTime) <= 10000) {
        const myName = window.BLOK.Net?.getLocalProfile?.().nickname || 'Oyuncu';
        window.BLOK.Net?.sendPlayerKill?.(this.lastAttackerId, myName, !bedAlive);
      }
      this.lastAttackerId = null;
      this.lastAttackerTime = 0;
      if (bedAlive) {
        p.respawnTimer = 5.0;
        this._setRespawnOverlayVisible(true, 5.0);
        if (reasonText) {
          window.BLOK.Net?.addChatMessage?.('Sistem', reasonText, '#f87171', true);
        }
      } else {
        p.spectator = true;
        this._setRespawnOverlayVisible(false);
        window.BLOK.Net?.addChatMessage?.('Sistem', 'Yatağın kırıldığı için elendin! (İzleyici Modu)', '#ef4444', true);
        this._checkTeamEliminated(this.myTeam);
      }
    },

    _raycastWorld(maxDist = 5.2) {
      const mapObj = window.BLOK.Map;
      if (!mapObj || !this.camera) return null;

      const origin = _rayOrigin;
      this.camera.getWorldPosition(origin);
      const dir = _rayDir.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();

      // 3D DDA (Amanatides-Woo) tam eksenel ızgara ışın taraması
      let bx = Math.floor(origin.x);
      let by = Math.floor(origin.y);
      let bz = Math.floor(origin.z);

      const stepX = dir.x > 0 ? 1 : (dir.x < 0 ? -1 : 0);
      const stepY = dir.y > 0 ? 1 : (dir.y < 0 ? -1 : 0);
      const stepZ = dir.z > 0 ? 1 : (dir.z < 0 ? -1 : 0);

      const tDeltaX = stepX !== 0 ? Math.abs(1 / dir.x) : Infinity;
      const tDeltaY = stepY !== 0 ? Math.abs(1 / dir.y) : Infinity;
      const tDeltaZ = stepZ !== 0 ? Math.abs(1 / dir.z) : Infinity;

      let tMaxX = stepX !== 0 ? ((stepX > 0 ? bx + 1 - origin.x : origin.x - bx) * tDeltaX) : Infinity;
      let tMaxY = stepY !== 0 ? ((stepY > 0 ? by + 1 - origin.y : origin.y - by) * tDeltaY) : Infinity;
      let tMaxZ = stepZ !== 0 ? ((stepZ > 0 ? bz + 1 - origin.z : origin.z - bz) * tDeltaZ) : Infinity;

      let t = 0;
      const normal = { x: 0, y: 0, z: 0 };

      for (let i = 0; i < 64; i++) {
        if (t > 0.05) {
          const block = mapObj.getBlock(bx, by, bz);
          if (block && !block.isDecor) {
            return {
              block,
              x: bx,
              y: by,
              z: bz,
              distance: t,
              normal: { x: normal.x, y: normal.y, z: normal.z }
            };
          }
        }

        if (tMaxX <= tMaxY && tMaxX <= tMaxZ) {
          t = tMaxX;
          if (t > maxDist) break;
          bx += stepX;
          tMaxX += tDeltaX;
          normal.x = -stepX;
          normal.y = 0;
          normal.z = 0;
        } else if (tMaxY <= tMaxZ) {
          t = tMaxY;
          if (t > maxDist) break;
          by += stepY;
          tMaxY += tDeltaY;
          normal.x = 0;
          normal.y = -stepY;
          normal.z = 0;
        } else {
          t = tMaxZ;
          if (t > maxDist) break;
          bz += stepZ;
          tMaxZ += tDeltaZ;
          normal.x = 0;
          normal.y = 0;
          normal.z = -stepZ;
        }
      }
      return null;
    },

    _updateTargetHighlight() {
      if (!this.selBoxMesh) return;
      if (!this.inMatch || !this.player.alive || this.player.spectator || this.shopOpen || this.inventoryOpen) {
        this.selBoxMesh.visible = false;
        return;
      }

      const hit = this._raycastWorld(5.2);
      const held = this.inventory[this.selectedSlot];
      const holdingBlock = Boolean(held && ITEM_DEFS[held.id]?.category === 'block');

      if (hit && (!hit.block.isMapBlock || hit.block.isBed || holdingBlock)) {
        const colorHex = (!hit.block.isMapBlock || hit.block.isBed) ? 0x0f172a : 0xfacc15;
        this.selBoxMesh.visible = true;
        this.selBoxMesh.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
        if (this._selBoxColorHex !== colorHex) {
          this._selBoxColorHex = colorHex;
          this.selBoxMesh.material.color.setHex(colorHex);
        }
      } else {
        this.selBoxMesh.visible = false;
      }
    },

    _handlePrimaryAttackOrStartMine() {
      if (!this.player.alive || this.player.spectator) return;
      this.swingTimer = 1.0;

      // Hasar, saldırı çubuğu doldukça yükselir. Böylece tıklamayı spamlemek
      // mümkündür fakat Java Edition'daki gibi vuruş başına daha az hasar verir.
      const attackStrength = Math.max(0, Math.min(1, this.attackCooldown));
      this.attackCooldown = 0;
      this._updateAttackCooldownUI();

      const origin = new THREE.Vector3();
      this.camera.getWorldPosition(origin);
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();

      const held = this.inventory[this.selectedSlot];
      const def = held ? ITEM_DEFS[held.id] : null;
      let baseDmg = def && (def.category === 'sword' || def.category === 'knockback') ? def.dmg : 2.0;
      const sharpLevel = this.teamUpgrades[this.myTeam]?.sharpness || 0;
      if (sharpLevel > 0 && def && def.category === 'sword') {
        baseDmg *= 1 + sharpLevel * 0.15;
      }

      // Genel yakın dövüş hasarı önceki değerden küçük bir miktar azaltıldı.
      baseDmg *= 0.90;

      // Minecraft formülü: en zayıf vuruş %20, güç arttıkça karesel olarak %100'e yaklaşır.
      const cooldownMultiplier = 0.2 + 0.8 * attackStrength * attackStrength;
      baseDmg *= cooldownMultiplier;

      // Kritik vuruş: tam dolu saldırıyla, düşerken ve sprint atmıyorken yapılan kılıç yumruğu.
      const canCrit = Boolean(
        def && def.category === 'sword' &&
        attackStrength >= 0.9 &&
        !this.player.onGround &&
        this.player.vy < -1.0 &&
        !this.isSprinting &&
        !this.isSneaking &&
        !this._isTouchingLadder(this.player.x, this.player.y, this.player.z)
      );
      if (canCrit) baseDmg *= 1.5;

      const kbMult = def && def.kbMult ? def.kbMult : 1.0;

      // Görsel karakter sınırlarına (ayak tabanından kafa tepesine) tam oturan 3D AABB ışın testi
      const reach = 3.35;
      const worldHit = this._raycastWorld(reach);
      const blockedDistance = worldHit ? worldHit.distance : Infinity;

      if (window.BLOK.Net && window.BLOK.Net.remotePlayers) {
        let bestHit = null;
        for (const [rid, rp] of window.BLOK.Net.remotePlayers.entries()) {
          if (!rp.alive || rp.spectator || rp.team === this.myTeam) continue;
          const targetH = rp.sneaking ? HITBOX_SNEAK_HEIGHT : HITBOX_HEIGHT;
          const tHit = rayIntersectsAABB(
            origin,
            forward,
            rp.x - HITBOX_HALF_WIDTH,
            rp.y,
            rp.z - HITBOX_HALF_WIDTH,
            rp.x + HITBOX_HALF_WIDTH,
            rp.y + targetH,
            rp.z + HITBOX_HALF_WIDTH,
            reach
          );
          if (tHit !== null && tHit <= blockedDistance + 0.05 && (!bestHit || tHit < bestHit.dist)) {
            bestHit = { rid, rp, targetH, dist: tHit };
          }
        }
        if (bestHit) {
          const { rid, rp, targetH } = bestHit;
          window.BLOK.Net.sendPlayerHit(rid, baseDmg, {
            x: forward.x * 7.2 * kbMult,
            y: 4.5 * (kbMult > 1 ? 1.3 : 1.0) * (canCrit ? 1.12 : 1.0),
            z: forward.z * 7.2 * kbMult
          });

          const rigEntry = this.remoteRigs.get(rid);
          this._triggerDealDamageFeedback(
            { x: rp.x, y: rp.y + targetH * 0.58, z: rp.z },
            baseDmg,
            rigEntry ? rigEntry.rig : null,
            canCrit
          );
          return;
        }
      }
    },

    _updateMiningAndBedBreak(dt) {
      if (!this.mouseLeft || !this.player.alive || this.player.spectator || this.shopOpen || this.inventoryOpen || this.chatOpen || this.paused) {
        this._updateCrackOverlay(0, 0, 0, 0);
        this._updateMiningProgressUI(false);
        return;
      }

      if (this.swingTimer <= 0.15) {
        this.swingTimer = 1.0;
      }

      const hit = this._raycastWorld(5.2);
      if (!hit) {
        this.miningKey = null;
        this.miningProgress = 0;
        this.bedBreakTarget = null;
        this.bedBreakTime = 0;
        this._updateCrackOverlay(0, 0, 0, 0);
        this._updateMiningProgressUI(false);
        return;
      }

      if (hit.block.isBed) {
        this.miningKey = null;
        this.miningProgress = 0;
        const targetTeam = hit.block.teamId;
        if (targetTeam === this.myTeam) {
          this.bedBreakTarget = null;
          this.bedBreakTime = 0;
          this._updateCrackOverlay(0, 0, 0, 0);
          this._updateMiningProgressUI(false);
          return;
        }

        if (this.bedBreakTarget !== targetTeam) {
          this.bedBreakTarget = targetTeam;
          this.bedBreakTime = 0;
        }
        this.bedBreakTime += dt;
        const bedRatio = Math.min(1, this.bedBreakTime / 0.8);
        const pct = Math.min(100, Math.round(bedRatio * 100));

        this._updateCrackOverlay(hit.x, hit.y, hit.z, bedRatio);
        this._updateMiningProgressUI(true, `${getTeam(targetTeam).name} Yatağı Kırılıyor... %${pct}`, pct);

        if (this.bedBreakTime >= 0.8) {
          this.bedBreakTarget = null;
          this.bedBreakTime = 0;
          this._updateCrackOverlay(0, 0, 0, 0);
          this._updateMiningProgressUI(false);

          const destroyed = window.BLOK.Map?.destroyBed?.(targetTeam);
          if (destroyed) {
            window.BLOK.Audio?.playBedBreak?.();
            this._spawnBlockBreakParticles(hit.x + 0.5, hit.y + 0.35, hit.z + 0.5, 'bed', getTeam(targetTeam).hex);
            const myName = window.BLOK.Net?.getLocalProfile?.().nickname || 'Oyuncu';
            window.BLOK.Net?.sendBedBreak?.(targetTeam, myName);
            this._renderBedStatusHUD();
            this._checkTeamEliminated(targetTeam);
          }
        }
        return;
      } else {
        this.bedBreakTarget = null;
        this.bedBreakTime = 0;
      }

      if (hit.block.isMapBlock) {
        this.miningKey = null;
        this.miningProgress = 0;
        this._updateCrackOverlay(0, 0, 0, 0);
        this._updateMiningProgressUI(false);
        return;
      }

      const key = `${hit.x},${hit.y},${hit.z}`;
      if (this.miningKey !== key) {
        this.miningKey = key;
        this.miningProgress = 0;
      }

      const bType = hit.block.type;
      const held = this.inventory[this.selectedSlot];
      const def = held ? ITEM_DEFS[held.id] : null;
      const hasteLevel = this.teamUpgrades[this.myTeam]?.haste || 0;
      const hasteMult = 1 + hasteLevel * 0.30;

      let speed = 1.0;
      if (bType.startsWith('wool')) {
        speed = def && def.category === 'shears' ? 6.5 : 1.3;
      } else if (bType === 'oak_planks' || bType === 'ladder') {
        speed = def && def.category === 'axe' ? def.power : 1.0;
      } else if (bType === 'blast_glass') {
        speed = def && def.category === 'pickaxe' ? Math.max(1.4, def.power * 0.65) : 1.0;
      } else if (bType === 'cobblestone' || bType === 'endstone') {
        if (def && def.category === 'pickaxe') {
          speed = def.power;
        } else {
          speed = 0.25;
          if (this.toolWarnTimer <= 0) {
            this.toolWarnTimer = 2.5;
            window.BLOK.Net?.addChatMessage?.('İpucu', 'Taş ve End Taşı için Kazma kullanmalısın!', '#fbbf24', true);
          }
        }
      } else if (bType === 'obsidian') {
        if (held && held.id === 'diamond_pickaxe') {
          speed = 2.8;
        } else {
          speed = 0.12;
          if (this.toolWarnTimer <= 0) {
            this.toolWarnTimer = 2.5;
            window.BLOK.Net?.addChatMessage?.('İpucu', 'Obsidyen için Elmas Kazma gerekir!', '#c084fc', true);
          }
        }
      }

      const hardness = BLOCK_HARDNESS[bType] || 1.0;
      this.miningProgress += (dt * speed * hasteMult) / hardness;

      const pct = Math.min(100, Math.round(this.miningProgress * 100));
      const blockLabel = BLOCK_LABELS_TR[bType] || 'Blok';
      this._updateCrackOverlay(hit.x, hit.y, hit.z, Math.min(0.99, this.miningProgress));
      this._updateMiningProgressUI(true, `${blockLabel} Kırılıyor... %${pct}`, pct);

      if (this.miningProgress >= 1.0) {
        this.miningKey = null;
        this.miningProgress = 0;
        this._updateCrackOverlay(0, 0, 0, 0);
        this._updateMiningProgressUI(false);
        if (window.BLOK.Map?.removeBlock?.(hit.x, hit.y, hit.z)) {
          window.BLOK.Audio?.playBreak?.();
          this._spawnBlockBreakParticles(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5, bType);
          window.BLOK.Net?.sendBlockBreak?.(hit.x, hit.y, hit.z);
          const dropItem = bType.startsWith('wool') ? 'wool' : (bType === 'oak_planks' ? 'wood' : bType);
          if (ITEM_DEFS[dropItem]) {
            this.addItemToInventory(dropItem, 1);
            this._renderHotbar();
          }
        }
      }
    },

    _handleSecondaryUse() {
      if (!this.player.alive || this.player.spectator) return;

      const held = this.inventory[this.selectedSlot];
      if (!held) return;
      const def = ITEM_DEFS[held.id];
      if (!def) return;

      // Altın Elma: Sağ tıkla yendiğinde anında +4 kalp (+8 HP) iyileştirir
      if (def.category === 'food' && held.id === 'golden_apple') {
        if (this._consumeSlot(this.selectedSlot, 1)) {
          this.swingTimer = 0.8;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 8);
          this._renderHearts();
          window.BLOK.Audio?.playPickup?.();
          window.BLOK.Net?.addChatMessage?.('İksir & Eşya', '🍎 Altın Elma yendi! +4 Kalp yenilendi.', '#facc15', true);
        }
        return;
      }

      // Hız ve Zıplama İksirleri
      if (def.category === 'potion') {
        if (this._consumeSlot(this.selectedSlot, 1)) {
          this.swingTimer = 0.8;
          window.BLOK.Audio?.playPickup?.();
          if (def.potionType === 'speed') {
            this.buffs.speed = 20.0;
            window.BLOK.Net?.addChatMessage?.('İksir & Eşya', '⚡ Hız İksiri içildi! (20 saniye +%40 hız)', '#38bdf8', true);
          } else if (def.potionType === 'jump') {
            this.buffs.jump = 20.0;
            window.BLOK.Net?.addChatMessage?.('İksir & Eşya', '🐇 Zıplama İksiri içildi! (20 saniye yüksek zıplama)', '#4ade80', true);
          }
          this._updateBuffHud();
        }
        return;
      }

      // Ender İncisi: Sağ tıkla fırlatıldığı yere ışınlar
      if (def.category === 'pearl') {
        this._consumeSlot(this.selectedSlot, 1);
        this.swingTimer = 0.9;
        this._spawnProjectile('ender_pearl');
        return;
      }

      // Ateş Topu
      if (def.category === 'fireball') {
        this._consumeSlot(this.selectedSlot, 1);
        this.swingTimer = 0.9;
        this._spawnProjectile('fireball');
        return;
      }

      // Yay ve Güçlü Yay (basılı tutarak çekme, bırakınca atış)
      if (def.category === 'bow') {
        if (this._hasItem('arrow')) {
          this.bowCharging = true;
          this.bowChargeTime = 0;
          this.bowChargeItemId = held.id;
          this._updateAttackCooldownUI();
        } else {
          window.BLOK.Net?.addChatMessage?.('Sistem', 'Yay kullanmak için envanterinde Ok bulunmalı!', '#fbbf24', true);
        }
        return;
      }

      if (def.category === 'block') {
        const hit = this._raycastWorld(5.0);
        if (!hit) return;
        const tx = hit.x + hit.normal.x;
        const ty = hit.y + hit.normal.y;
        const tz = hit.z + hit.normal.z;

        const px = this.player.x;
        const py = this.player.y;
        const pz = this.player.z;
        const ph = this.isSneaking ? PLAYER_SNEAK_HEIGHT : PLAYER_HEIGHT;
        const overlapX = px + PLAYER_HALF_WIDTH > tx && px - PLAYER_HALF_WIDTH < tx + 1;
        const overlapY = py + ph > ty && py + 0.01 < ty + 1;
        const overlapZ = pz + PLAYER_HALF_WIDTH > tz && pz - PLAYER_HALF_WIDTH < tz + 1;
        if (overlapX && overlapY && overlapZ && def.blockType !== 'ladder') return;

        ensureExtraBlockMaterials();
        const blockToPlace = def.blockType === 'wool' ? `wool_${this.myTeam}` : def.blockType;

        // TNT bir blok olarak değil, bomba gibi davranan ayrı bir nesne olarak yerleştirilir:
        // böylece patlama süresince kırılamaz, altındaki blok gidince yerçekimiyle düşer.
        const occupiedByTnt = this.primedTnts.some((t) =>
          Math.floor(t.x) === tx && Math.floor(t.y) === ty && Math.floor(t.z) === tz
        );
        if (occupiedByTnt) return; // hazır TNT'nin içine blok/TNT konamaz

        if (window.BLOK.Map?.isSpawnProtected?.(tx, ty, tz)) {
          window.BLOK.Net?.addChatMessage?.('Sistem', 'Doğuş noktasına blok koyamazsın!', '#f87171', true);
          return;
        }

        if (blockToPlace === 'tnt') {
          if (window.BLOK.Map?.getBlock?.(tx, ty, tz)) return; // dolu hücreye koyma
          this.swingTimer = 1.0;
          window.BLOK.Audio?.playPlace?.();
          this._consumeSlot(this.selectedSlot, 1);
          this._registerPrimedTnt(tx, ty, tz, window.BLOK.Net?.localId || 'local');
          window.BLOK.Net?.sendTntPlace?.(tx, ty, tz);
          return;
        }

        if (window.BLOK.Map?.placeBlock?.(tx, ty, tz, blockToPlace, false)) {
          this.swingTimer = 1.0;
          window.BLOK.Audio?.playPlace?.();
          this._consumeSlot(this.selectedSlot, 1);
          window.BLOK.Net?.sendBlockPlace?.(tx, ty, tz, blockToPlace);
        }
      }
    },

    // =========================================================
    // 9. EŞYA ATMA (Q TUŞU), TNT VE MERMİLER (ATEŞ TOPU / OK / ENDER İNCİSİ)
    // =========================================================
    _dropHeldItem(dropWholeStack = false) {
      if (!this.inMatch || !this.player.alive || this.player.spectator) return;
      const slot = this.inventory[this.selectedSlot];
      if (!slot || slot.count <= 0) return;

      const itemId = slot.id;
      const dropCount = dropWholeStack ? slot.count : 1;
      if (!this._consumeSlot(this.selectedSlot, dropCount)) return;

      this.swingTimer = 0.65;

      const origin = new THREE.Vector3();
      this.camera.getWorldPosition(origin);
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();

      const spawnX = origin.x + dir.x * 0.65;
      const spawnY = origin.y - 0.16 + dir.y * 0.45;
      const spawnZ = origin.z + dir.z * 0.65;

      const drop = window.BLOK.Map?.spawnDroppedItem?.(itemId, dropCount, spawnX, spawnY, spawnZ, this.myTeam);
      if (drop) {
        drop.pickupDelay = 1.2;
        drop.isThrown = true;
        drop.vx = dir.x * 6.8;
        drop.vy = Math.max(2.0, dir.y * 5.2 + 2.5);
        drop.vz = dir.z * 6.8;
        drop.netDropId = `${window.BLOK.Net?.localId || 'p'}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        window.BLOK.Net?.sendItemDrop?.(
          drop.netDropId,
          itemId,
          dropCount,
          drop.x,
          drop.y,
          drop.z,
          drop.vx,
          drop.vy,
          drop.vz,
          true,
          drop.pickupDelay,
          this.myTeam
        );
      }
    },

    _updateThrownDrops(dt) {
      const mapObj = window.BLOK.Map;
      if (!mapObj || !Array.isArray(mapObj.droppedItems)) return;

      for (let i = mapObj.droppedItems.length - 1; i >= 0; i--) {
        const drop = mapObj.droppedItems[i];
        if (!drop.isThrown) continue;

        drop.vy -= 18.0 * dt;
        const nx = drop.x + drop.vx * dt;
        const nz = drop.z + drop.vz * dt;
        const ny = drop.y + drop.vy * dt;

        if (!mapObj.hasSolidAt(nx, drop.y, drop.z)) {
          drop.x = nx;
        } else {
          drop.vx *= -0.3;
        }

        if (!mapObj.hasSolidAt(drop.x, drop.y, nz)) {
          drop.z = nz;
        } else {
          drop.vz *= -0.3;
        }

        if (drop.vy < 0 && mapObj.hasSolidAt(drop.x, ny - 0.15, drop.z)) {
          const settledY = Math.floor(ny - 0.15) + 1.22;
          drop.y = settledY;
          drop.baseY = settledY;
          drop.vx = 0;
          drop.vy = 0;
          drop.vz = 0;
          drop.isThrown = false;
        } else {
          drop.y = ny;
          drop.baseY = ny;
        }

        if (drop.mesh) {
          drop.mesh.position.set(drop.x, drop.y, drop.z);
        }

        if (drop.y < -18) {
          if (drop.mesh && drop.mesh.parent) drop.mesh.parent.remove(drop.mesh);
          mapObj.droppedItems.splice(i, 1);
        }
      }
    },

    _registerPrimedTnt(x, y, z, ownerId) {
      const baseMat = (window.BLOK.Materials && window.BLOK.Materials.tnt) ||
        new THREE.MeshLambertMaterial({ color: 0xdc2626 });
      let mesh = null;
      if (this.scene) {
        mesh = new THREE.Mesh(TNT_BOX_GEO, baseMat);
        mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        this.scene.add(mesh);
      }
      this.primedTnts.push({
        x, y, z, ownerId,
        timer: 2.5,
        totalTime: 2.5,
        vy: 0,
        mesh,
        baseMat,
        flashMat: getTntFlashMaterials(),
        flashing: false,
        flashClock: 0
      });
    },

    onRemoteTntPlace(msg) {
      this._registerPrimedTnt(msg.x, msg.y, msg.z, msg.ownerId || 'remote');
    },

    onTntBlast(msg) {
      if (!msg) return;
      // Hasar yarıçapı ağ paketiyle gelen yarıçaptır (TNT: 3.5, ateş topu: 2.5).
      // Yarıçap gelmezse (ör. yerel TNT çağrısı) TNT'nin varsayılan 3.5 blok yarıçapı kullanılır.
      const radius = Number.isFinite(msg.radius) && msg.radius > 0 ? msg.radius : 3.5;
      const dist = Math.hypot(this.player.x - (msg.x + 0.5), this.player.y - (msg.y + 0.5), this.player.z - (msg.z + 0.5));
      if (dist < radius && this.player.alive && !this.player.spectator) {
        const power = (1 - dist / radius);
        const dx = this.player.x - (msg.x + 0.5);
        const dz = this.player.z - (msg.z + 0.5);
        const d = Math.max(0.1, Math.hypot(dx, dz));
        this.takeDamage(power * 9, {
          x: (dx / d) * power * 10,
          y: 5.5 * power + 2.5,
          z: (dz / d) * power * 10
        }, 'TNT Patlaması');
      }
    },

    // TNT ve ateş topu patlamalarında kısa süreli görsel efekt (parlama + kıvılcımlar)
    spawnExplosionEffect(cx, cy, cz, radius = 3.5) {
      if (!this.scene || typeof THREE === 'undefined') return;
      const strength = Math.max(0.75, Math.min(1.35, (radius || 3.5) / 3.5));
      const n = EXPLOSION_SPARK_COUNT;
      const positions = new Float32Array(n * 3);
      const colors = new Float32Array(n * 3);
      const velocities = new Float32Array(n * 3);
      const color = new THREE.Color();

      for (let i = 0; i < n; i++) {
        const i3 = i * 3;
        positions[i3] = cx + (Math.random() - 0.5) * 0.4;
        positions[i3 + 1] = cy + (Math.random() - 0.5) * 0.4;
        positions[i3 + 2] = cz + (Math.random() - 0.5) * 0.4;

        const angle = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
        const speed = (2.1 + Math.random() * 4.0) * strength;
        velocities[i3] = Math.cos(angle) * speed;
        velocities[i3 + 1] = (1.2 + Math.random() * 2.8) * strength;
        velocities[i3 + 2] = Math.sin(angle) * speed;

        color.setHex(EXPLOSION_SPARK_COLORS[i % EXPLOSION_SPARK_COLORS.length]);
        colors[i3] = color.r;
        colors[i3 + 1] = color.g;
        colors[i3 + 2] = color.b;
      }

      const glowTex = getExplosionGlowTexture();
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      const pointsMat = new THREE.PointsMaterial({
        map: glowTex,
        size: 0.38 * strength,
        vertexColors: true,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true
      });
      const points = new THREE.Points(geo, pointsMat);
      points.frustumCulled = false;
      this.scene.add(points);

      const spriteMat = new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xffc44d,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(cx, cy, cz);
      sprite.scale.set(strength, strength, 1);
      this.scene.add(sprite);

      this.explosionEffects.push({
        points, sprite, spriteMat, geo, pointsMat,
        positions, velocities,
        strength,
        baseSize: 0.38 * strength,
        age: 0
      });
    },

    _clearBlastRadiusPreservingGlass(cx, cy, cz, radius) {
      const mapObj = window.BLOK.Map;
      if (!mapObj) return;
      const minX = Math.floor(cx - radius);
      const maxX = Math.ceil(cx + radius);
      const minY = Math.floor(cy - radius);
      const maxY = Math.ceil(cy + radius);
      const minZ = Math.floor(cz - radius);
      const maxZ = Math.ceil(cz + radius);
      const rSq = radius * radius;

      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          for (let z = minZ; z <= maxZ; z++) {
            const dx = (x + 0.5) - cx;
            const dy = (y + 0.5) - cy;
            const dz = (z + 0.5) - cz;
            if (dx * dx + dy * dy + dz * dz > rSq) continue;

            const b = mapObj.getBlock(x, y, z);
            if (!b || b.isMapBlock || b.type === 'obsidian' || b.type === 'blast_glass') continue;
            mapObj.removeBlock(x, y, z);
          }
        }
      }
    },

    _spawnProjectile(type, chargeRatio = 1.0) {
      const origin = new THREE.Vector3();
      this.camera.getWorldPosition(origin);
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const clampedCharge = Math.max(0.18, Math.min(1, chargeRatio));

      let mesh;
      let speed = 34;

      if (type === 'fireball') {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xf97316 })
        );
        speed = 22;
      } else if (type === 'ender_pearl') {
        mesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 10, 10),
          new THREE.MeshBasicMaterial({ color: 0x14b8a6 })
        );
        speed = 26;
      } else {
        mesh = build3DArrowMesh(type === 'power_arrow');
        const maxArrowSpeed = type === 'power_arrow' ? 38 : 34;
        speed = 12 + (maxArrowSpeed - 12) * clampedCharge;
      }

      mesh.position.copy(origin).addScaledVector(dir, 0.6);
      if (type === 'arrow' || type === 'power_arrow') {
        mesh.lookAt(mesh.position.x + dir.x, mesh.position.y + dir.y, mesh.position.z + dir.z);
      }
      this.scene.add(mesh);

      this.projectiles.push({
        type,
        charge: clampedCharge,
        mesh,
        prevX: mesh.position.x,
        prevY: mesh.position.y,
        prevZ: mesh.position.z,
        x: mesh.position.x,
        y: mesh.position.y,
        z: mesh.position.z,
        vx: dir.x * speed,
        vy: type === 'ender_pearl' ? dir.y * speed + 3.2 : dir.y * speed,
        vz: dir.z * speed,
        age: 0
      });
    },

    _updateEntities(dt) {
      const mapObj = window.BLOK.Map;
      for (let i = this.primedTnts.length - 1; i >= 0; i--) {
        const tnt = this.primedTnts[i];
        tnt.timer -= dt;

        // Altındaki blok kırılınca/yok olunca TNT yerçekimiyle düşer
        if (mapObj) {
          tnt.vy -= 24 * dt;
          let newY = tnt.y + tnt.vy * dt;
          if (tnt.vy <= 0) {
            const colX = Math.floor(tnt.x);
            const colZ = Math.floor(tnt.z);
            const fromCell = Math.floor(tnt.y - 0.0001);
            const toCell = Math.floor(newY - 0.0001);
            for (let cy = fromCell; cy >= toCell; cy--) {
              if (mapObj.hasSolidAt(colX, cy, colZ)) {
                const top = cy + 1;
                if (tnt.y >= top - 0.001 && newY <= top) {
                  newY = top;
                  tnt.vy = 0;
                }
                break;
              }
            }
          }
          tnt.y = newY;
        }

        // Haritanın altına düşen TNT kaybolur
        if (tnt.y < -18) {
          if (tnt.mesh) this.scene.remove(tnt.mesh);
          this.primedTnts.splice(i, 1);
          continue;
        }

        if (tnt.timer <= 0) {
          const bx = tnt.x, by = tnt.y, bz = tnt.z;
          if (tnt.mesh) this.scene.remove(tnt.mesh);
          this.primedTnts.splice(i, 1);

          // Yakındaki diğer hazır TNT'leri de zincirleme ateşle
          for (let j = 0; j < this.primedTnts.length; j++) {
            const other = this.primedTnts[j];
            const od = Math.hypot(other.x - bx, other.y - by, other.z - bz);
            if (od <= 3.5 && other.timer > 0.12) other.timer = 0.12;
          }

          this._clearBlastRadiusPreservingGlass(bx + 0.5, by + 0.5, bz + 0.5, 3.5);
          this.spawnExplosionEffect(bx + 0.5, by + 0.5, bz + 0.5, 3.5);
          window.BLOK.Audio?.playBlast?.();
          window.BLOK.Net?.sendTntBlast?.(bx + 0.5, by + 0.5, bz + 0.5, 3.5);
          this.onTntBlast({ x: bx, y: by, z: bz });
          continue;
        }

        if (tnt.mesh) {
          tnt.mesh.position.set(tnt.x + 0.5, tnt.y + 0.5, tnt.z + 0.5);

          // Yanıp sönme: süre azaldıkça hızlanan uyarı
          const progress = Math.max(0, Math.min(1, 1 - tnt.timer / tnt.totalTime));
          const period = 0.42 - 0.26 * progress;
          tnt.flashClock += dt;
          const flashOn = (tnt.flashClock % period) < period * 0.5;
          if (flashOn !== tnt.flashing) {
            tnt.flashing = flashOn;
            tnt.mesh.material = flashOn ? tnt.flashMat : tnt.baseMat;
          }
          tnt.mesh.scale.setScalar(flashOn ? 1.06 : 1.0);
        }
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.age += dt;
        pr.prevX = pr.x;
        pr.prevY = pr.y;
        pr.prevZ = pr.z;

        if (pr.type === 'arrow' || pr.type === 'power_arrow') {
          pr.vy -= 14 * dt;
        } else if (pr.type === 'ender_pearl') {
          pr.vy -= 18 * dt;
        }

        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.z += pr.vz * dt;
        pr.mesh.position.set(pr.x, pr.y, pr.z);
        if (pr.type === 'arrow' || pr.type === 'power_arrow') {
          pr.mesh.lookAt(pr.x + pr.vx, pr.y + pr.vy, pr.z + pr.vz);
        }

        let hit = false;
        let hitSolid = false;
        if (window.BLOK.Map?.hasSolidAt?.(pr.x, pr.y, pr.z)) {
          hit = true;
          hitSolid = true;
        } else if (pr.age > 4.5 || pr.y < -15) {
          hit = true;
        }

        if (!hit && pr.type !== 'ender_pearl' && window.BLOK.Net && window.BLOK.Net.remotePlayers) {
          const segDx = pr.x - pr.prevX;
          const segDy = pr.y - pr.prevY;
          const segDz = pr.z - pr.prevZ;
          const segLen = Math.hypot(segDx, segDy, segDz);
          const segDir = segLen > 1e-6
            ? { x: segDx / segLen, y: segDy / segLen, z: segDz / segLen }
            : { x: 0, y: 0, z: 1 };
          const segOrigin = { x: pr.prevX, y: pr.prevY, z: pr.prevZ };
          const projPad = pr.type === 'fireball' ? 0.16 : 0.08;

          for (const [rid, rp] of window.BLOK.Net.remotePlayers.entries()) {
            if (!rp.alive || rp.spectator || rp.team === this.myTeam) continue;
            const targetH = rp.sneaking ? HITBOX_SNEAK_HEIGHT : HITBOX_HEIGHT;
            const hw = HITBOX_HALF_WIDTH + projPad;
            const hitT = segLen > 1e-6
              ? rayIntersectsAABB(
                  segOrigin,
                  segDir,
                  rp.x - hw,
                  rp.y - projPad * 0.5,
                  rp.z - hw,
                  rp.x + hw,
                  rp.y + targetH + projPad * 0.5,
                  rp.z + hw,
                  segLen
                )
              : null;
            if (hitT !== null) {
              hit = true;
              const charge = pr.charge !== undefined ? pr.charge : 1.0;
              const dmg = pr.type === 'fireball'
                ? 8
                : Math.max(1.2, (pr.type === 'power_arrow' ? 7.5 : 6.0) * charge);
              const kbScale = pr.type === 'fireball'
                ? 7.0
                : (pr.type === 'power_arrow' ? 8.0 : 6.5) * (0.45 + 0.55 * charge);
              const spd = Math.max(0.1, Math.hypot(pr.vx, pr.vz));
              window.BLOK.Net.sendPlayerHit(rid, dmg, {
                x: (pr.vx / spd) * kbScale,
                y: 4.4,
                z: (pr.vz / spd) * kbScale
              });

              const rigEntry = this.remoteRigs.get(rid);
              this._triggerDealDamageFeedback(
                { x: rp.x, y: rp.y + targetH * 0.58, z: rp.z },
                dmg,
                rigEntry ? rigEntry.rig : null
              );
              break;
            }
          }
        }

        if (hit) {
          if (pr.type === 'fireball') {
            this._clearBlastRadiusPreservingGlass(pr.x, pr.y, pr.z, 2.5);
            this.spawnExplosionEffect(pr.x, pr.y, pr.z, 2.5);
            window.BLOK.Audio?.playBlast?.();
            window.BLOK.Net?.sendTntBlast?.(pr.x, pr.y, pr.z, 2.5);
          } else if (pr.type === 'ender_pearl' && hitSolid && this.player.alive && !this.player.spectator) {
            const safeX = pr.prevX;
            const safeY = Math.max(pr.prevY, Math.floor(pr.y) + 1.05);
            const safeZ = pr.prevZ;
            this.player.x = safeX;
            this.player.y = safeY;
            this.player.z = safeZ;
            this.player.vx = 0;
            this.player.vy = 0;
            this.player.vz = 0;
            this.player.fallPeakY = this.player.y;
            window.BLOK.Audio?.playPickup?.();
            this.takeDamage(2, null, 'Ender İncisi');
          }
          this.scene.remove(pr.mesh);
          this.projectiles.splice(i, 1);
        }
      }
    },

    _clearEntities() {
      for (let i = this.primedTnts.length - 1; i >= 0; i--) {
        if (this.primedTnts[i].mesh) this.scene.remove(this.primedTnts[i].mesh);
      }
      this.primedTnts.length = 0;
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        this.scene.remove(this.projectiles[i].mesh);
      }
      this.projectiles.length = 0;

      for (let i = this.hitParticles.length - 1; i >= 0; i--) {
        this.scene.remove(this.hitParticles[i].mesh);
        this.hitParticles[i].mesh.material.dispose();
      }
      this.hitParticles.length = 0;

      for (let i = this.explosionEffects.length - 1; i >= 0; i--) {
        const fx = this.explosionEffects[i];
        if (fx.points && fx.points.parent) fx.points.parent.remove(fx.points);
        if (fx.sprite && fx.sprite.parent) fx.sprite.parent.remove(fx.sprite);
        fx.geo.dispose();
        fx.pointsMat.dispose();
        if (fx.spriteMat) fx.spriteMat.dispose();
      }
      this.explosionEffects.length = 0;

      for (let i = this.damagePopups.length - 1; i >= 0; i--) {
        this.scene.remove(this.damagePopups[i].sprite);
        this.damagePopups[i].sprite.material.map?.dispose();
        this.damagePopups[i].sprite.material.dispose();
      }
      this.damagePopups.length = 0;

      this.redTintEntries.length = 0;
    },

    // =========================================================
    // 10. İKON DESTEKLİ KATEGORİLİ MINECRAFT BEDWARS MARKETİ
    // =========================================================
    _findNearestNPC(maxDist = 4.0) {
      const npcs = window.BLOK.Map?.npcs || [];
      let best = null;
      let minDist = maxDist;
      for (let i = 0; i < npcs.length; i++) {
        const npc = npcs[i];
        const d = Math.hypot(this.player.x - npc.x, this.player.y - npc.y, this.player.z - npc.z);
        if (d <= minDist) {
          minDist = d;
          best = { npc, dist: d };
        }
      }
      return best;
    },

    openShop(shopType = 'item_shop', npcRef = null) {
      if (!this.inMatch || this.matchOver) return;
      injectMinecraftShopStyles();
      this.shopOpen = true;
      this.inventoryOpen = false;
      this.activeShopType = shopType || 'item_shop';
      this.activeNpcPos = npcRef ? { x: npcRef.x, y: npcRef.y, z: npcRef.z } : null;
      this.resetInputs();

      if (document.pointerLockElement) {
        try { document.exitPointerLock(); } catch (_) {}
      }

      document.getElementById('inv-modal')?.classList.add('hidden');
      document.getElementById('inventory-modal')?.classList.add('hidden');
      document.getElementById('shop-modal')?.classList.remove('hidden');
      this._renderShopModal();
    },

    closeShop() {
      this.shopOpen = false;
      this.activeNpcPos = null;
      document.getElementById('shop-modal')?.classList.add('hidden');
      if (this.inMatch && !this.matchOver && !this.inventoryOpen && !this.chatOpen) {
        this._requestPointerLockSafe();
      }
    },

    _ensureShopControls(itemsContainer) {
      const parent = itemsContainer.parentElement;
      if (!parent) return { resBar: null, tabsBar: null };

      let resBar = document.getElementById('shop-resources');
      if (!resBar) {
        resBar = document.createElement('div');
        resBar.id = 'shop-resources';
        resBar.className = 'shop-resources';
        parent.insertBefore(resBar, itemsContainer);
      }

      let tabsBar = document.getElementById('shop-tabs');
      if (!tabsBar) {
        tabsBar = document.createElement('div');
        tabsBar.id = 'shop-tabs';
        tabsBar.className = 'mc-cat-bar';
        parent.insertBefore(tabsBar, itemsContainer);
      } else {
        tabsBar.className = 'mc-cat-bar';
      }

      return { resBar, tabsBar };
    },

    _createShopItemSlot({ iconKey, title, countLabel = '', desc = '', costType, costAmt, statusText = null, disabled = false, canAfford = true, isDev = false, onClick }) {
      const slot = document.createElement('div');
      slot.className = `mc-item-slot${disabled ? ' mc-slot-disabled' : ''}`;

      // 1. 44x44 Piksel Eşya / Yükseltme İkonu
      const iconImg = document.createElement('img');
      iconImg.src = getItemIconSrc(iconKey);
      iconImg.alt = title;
      iconImg.className = 'mc-item-icon';
      slot.appendChild(iconImg);

      // 2. Eşya / Yükseltme Adı
      const nameEl = document.createElement('div');
      nameEl.className = 'mc-item-name';
      nameEl.textContent = `${title}${countLabel}`;
      slot.appendChild(nameEl);

      // 3. Açıklama
      const descEl = document.createElement('div');
      descEl.className = 'mc-item-desc';
      descEl.textContent = desc;
      slot.appendChild(descEl);

      // 4. Maliyet / Durum Rozeti (veya MAKSİMUM rozeti)
      const costEl = document.createElement('div');
      costEl.className = 'mc-item-cost';
      if (statusText) {
        costEl.style.color = '#6ee7b7';
        costEl.textContent = statusText;
      } else if (isDev) {
        costEl.style.color = '#fde047';
        costEl.textContent = '0 (BEDAVA)';
      } else {
        const resMini = document.createElement('img');
        resMini.src = getItemIconSrc(costType);
        resMini.alt = COST_LABELS[costType] || costType;
        resMini.style.width = '14px';
        resMini.style.height = '14px';
        resMini.style.imageRendering = 'pixelated';
        costEl.appendChild(resMini);

        const costTxt = document.createElement('span');
        costTxt.style.color = canAfford ? (COST_COLORS[costType] || '#FACC15') : '#fca5a5';
        costTxt.textContent = `${costAmt} ${COST_LABELS[costType] || costType}`;
        costEl.appendChild(costTxt);
      }
      slot.appendChild(costEl);

      if (!disabled && onClick) {
        slot.addEventListener('click', onClick);
      }
      return slot;
    },

    _renderShopModal() {
      injectMinecraftShopStyles();

      const titleEl = document.getElementById('shop-title');
      const itemsContainer = document.getElementById('shop-items');
      const tabItems = document.getElementById('shop-tab-items');
      const tabUpgrades = document.getElementById('shop-tab-upgrades');
      if (!itemsContainer) return;

      const isDev = this._isDevMode();
      const isUpgrades = this.activeShopType === 'upgrade_shop';

      if (titleEl) {
        const baseTitle = isUpgrades ? 'Takım Yükseltmeleri' : 'Eşya Marketi';
        titleEl.textContent = isDev ? `${baseTitle} [DEV: BEDAVA]` : baseTitle;
      }

      if (tabItems && tabUpgrades) {
        tabItems.classList.toggle('active', !isUpgrades);
        tabUpgrades.classList.toggle('active', isUpgrades);
      }

      const { resBar, tabsBar } = this._ensureShopControls(itemsContainer);

      // Oyuncunun mevcut kaynaklarını üst çubukta piksel ikonlarla göster
      if (resBar) {
        resBar.innerHTML = '';
        ['iron', 'gold', 'diamond', 'emerald'].forEach((resId) => {
          const badge = document.createElement('span');
          badge.style.display = 'inline-flex';
          badge.style.alignItems = 'center';
          badge.style.gap = '4px';
          badge.style.fontWeight = '900';
          badge.style.fontSize = '11px';
          badge.style.color = COST_COLORS[resId];

          const img = document.createElement('img');
          img.src = getItemIconSrc(resId);
          img.alt = COST_LABELS[resId];
          img.style.width = '14px';
          img.style.height = '14px';
          img.style.imageRendering = 'pixelated';

          const txt = document.createElement('span');
          txt.textContent = `${COST_LABELS[resId]}: ${this._countItem(resId)}`;

          badge.appendChild(img);
          badge.appendChild(txt);
          resBar.appendChild(badge);
        });
      }

      // Kategori Sekmeleri (Sadece Eşya Marketi sekmesinde görünür)
      if (tabsBar) {
        tabsBar.innerHTML = '';
        if (isUpgrades) {
          tabsBar.style.setProperty('display', 'none', 'important');
        } else {
          tabsBar.style.setProperty('display', 'flex', 'important');
          SHOP_CATEGORIES.forEach((cat) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `mc-cat-btn${this.activeShopCategory === cat.id ? ' active' : ''}`;
            btn.textContent = cat.label;
            btn.addEventListener('click', () => {
              this.activeShopCategory = cat.id;
              this._renderShopModal();
            });
            tabsBar.appendChild(btn);
          });
        }
      }

      itemsContainer.innerHTML = '';

      const grid = document.createElement('div');
      grid.className = 'mc-items-grid';

      if (!isUpgrades) {
        const filteredItems = ITEM_SHOP_CATALOG.filter(
          (entry) => entry.shopCat === this.activeShopCategory
        );

        filteredItems.forEach((entry) => {
          const def = ITEM_DEFS[entry.id];
          const displayName = entry.name || (def ? def.name : entry.id);
          const countLabel = entry.giveCount > 1 ? ` x${entry.giveCount}` : '';
          const alreadyOwnedArmor = Boolean(entry.armorTier && this.armorTier >= entry.armorTier);
          const canAfford = isDev || this._countItem(entry.costType) >= entry.costAmt;

          const slotEl = this._createShopItemSlot({
            iconKey: entry.id,
            title: displayName,
            countLabel,
            desc: entry.desc,
            costType: entry.costType,
            costAmt: entry.costAmt,
            statusText: alreadyOwnedArmor ? 'KUŞANILDI' : null,
            disabled: alreadyOwnedArmor,
            canAfford,
            isDev,
            onClick: () => {
              if (alreadyOwnedArmor) return;
              this.buyShopItem(entry);
            }
          });

          grid.appendChild(slotEl);
        });
      } else {
        const curUpgrades = this.teamUpgrades[this.myTeam] || createEmptyUpgrades();
        UPGRADE_SHOP_CATALOG.forEach((upg) => {
          const level = curUpgrades[upg.id] || 0;
          const maxed = level >= upg.maxLevel;
          const tierInfo = maxed
            ? upg.levels[upg.levels.length - 1]
            : upg.levels[level];
          const cost = tierInfo ? tierInfo.cost : 1;
          const descText = tierInfo ? tierInfo.desc : '';
          const canAfford = isDev || this._countItem(upg.costType) >= cost;

          const slotEl = this._createShopItemSlot({
            iconKey: upg.iconKey || upg.id,
            title: `${upg.name} (Sv.${level}/${upg.maxLevel})`,
            desc: descText,
            costType: upg.costType,
            costAmt: cost,
            statusText: maxed ? 'MAKSİMUM' : null,
            disabled: maxed,
            canAfford,
            isDev,
            onClick: () => {
              if (maxed) return;
              this.buyTeamUpgrade(upg);
            }
          });

          grid.appendChild(slotEl);
        });
      }

      itemsContainer.appendChild(grid);
    },

    buyShopItem(entry) {
      const isDev = this._isDevMode();

      if (entry.armorTier) {
        if (this.armorTier >= entry.armorTier) return;
        if (!isDev) {
          if (!this._consumeItemById(entry.costType, entry.costAmt)) return;
        }
        this.armorTier = entry.armorTier;
        const tierKey = normalizeArmorTier(this.armorTier);
        this.armor = tierKey;

        const teamHex = getTeam(this.myTeam).hex;
        updateCharacterArmor(this.localRig, tierKey, teamHex);
        updateCharacterArmor(this.previewRig, tierKey, teamHex);

        window.BLOK.Audio?.playBuy?.();
        this._broadcastLocalState(true);
        this._renderShopModal();
        this._renderHotbar();
        return;
      }

      if (!isDev) {
        if (!this._consumeItemById(entry.costType, entry.costAmt)) return;
      }

      const def = ITEM_DEFS[entry.id];
      if (def && def.category === 'sword') {
        for (let i = 0; i < this.inventory.length; i++) {
          const sl = this.inventory[i];
          if (sl && ITEM_DEFS[sl.id]?.category === 'sword') {
            this.inventory[i] = null;
          }
        }
      }

      this.addItemToInventory(entry.id, entry.giveCount);
      window.BLOK.Audio?.playBuy?.();
      this._renderHotbar();
      this._updateFirstPersonHeldItem();
      this._renderShopModal();
    },

    buyTeamUpgrade(upg) {
      const isDev = this._isDevMode();
      const curUpgrades = this.teamUpgrades[this.myTeam];
      if (!curUpgrades) return;

      const level = curUpgrades[upg.id] || 0;
      if (level >= upg.maxLevel) return;

      const tierInfo = upg.levels[level];
      const cost = tierInfo ? tierInfo.cost : 1;
      if (!isDev) {
        if (!this._consumeItemById(upg.costType, cost)) return;
      }

      curUpgrades[upg.id] = level + 1;
      window.BLOK.Audio?.playBuy?.();
      window.BLOK.Net?.addChatMessage?.(
        'Takım',
        `${upg.name} (Seviye ${level + 1}) aktifleştirildi!`,
        '#38bdf8',
        true
      );
      this._renderShopModal();
    },

    // =========================================================
    // 11. ENVANTER, HOTBAR, YERDEN EŞYA TOPLAMA VE SOHBET TOGGLE
    // =========================================================
    toggleInventory(forceState) {
      if (!this.inMatch || this.matchOver) return;
      const next = forceState !== undefined ? forceState : !this.inventoryOpen;
      this.inventoryOpen = next;
      this.selectedInvSlot = null;

      const invModal = document.getElementById('inv-modal') || document.getElementById('inventory-modal');
      if (next) {
        this.shopOpen = false;
        document.getElementById('shop-modal')?.classList.add('hidden');
        this.resetInputs();
        if (document.pointerLockElement) {
          try { document.exitPointerLock(); } catch (_) {}
        }
        invModal?.classList.remove('hidden');
        this._syncInventoryPreviewRig();
        this._renderInventoryModal();
        this.previewDragging = false;
        this._invPreviewTimer = 0;
        this._renderInventoryPreview(0, true);
      } else {
        invModal?.classList.add('hidden');
        // Envanter kapanınca önizleme çizimi tamamen durur
        this.previewDragging = false;
        this._invPreviewTimer = 0;
        if (!this.shopOpen && !this.chatOpen && !this.paused) {
          this._requestPointerLockSafe();
        }
      }
    },

    toggleChat(forceState) {
      if (!this.inMatch) return;
      const next = forceState !== undefined ? forceState : !this.chatOpen;
      this.chatOpen = next;
      const box = document.getElementById('chat-input-box');
      const input = document.getElementById('chat-input');

      if (next) {
        this.resetInputs();
        if (document.pointerLockElement) {
          try { document.exitPointerLock(); } catch (_) {}
        }
        box?.classList.remove('hidden');
        if (input) {
          input.value = '';
          setTimeout(() => input.focus(), 10);
        }
      } else {
        box?.classList.add('hidden');
        if (input) input.blur();
        if (!this.shopOpen && !this.inventoryOpen && !this.paused && !this.matchOver) {
          this._requestPointerLockSafe();
        }
      }
    },

    addItemToInventory(id, count = 1) {
      const def = ITEM_DEFS[id];
      if (!def || count <= 0) return false;
      let remaining = count;

      for (let i = 0; i < this.inventory.length && remaining > 0; i++) {
        const slot = this.inventory[i];
        if (slot && slot.id === id && slot.count < def.maxStack) {
          const add = Math.min(remaining, def.maxStack - slot.count);
          slot.count += add;
          remaining -= add;
        }
      }

      for (let i = 0; i < this.inventory.length && remaining > 0; i++) {
        if (!this.inventory[i]) {
          const add = Math.min(remaining, def.maxStack);
          this.inventory[i] = { id, count: add };
          remaining -= add;
        }
      }
      return remaining === 0;
    },

    _countItem(id) {
      let total = 0;
      for (let i = 0; i < this.inventory.length; i++) {
        if (this.inventory[i] && this.inventory[i].id === id) {
          total += this.inventory[i].count;
        }
      }
      return total;
    },

    _hasItem(id) {
      return this._countItem(id) > 0;
    },

    _consumeSlot(slotIndex, amount = 1) {
      const slot = this.inventory[slotIndex];
      if (!slot || slot.count < amount) return false;
      slot.count -= amount;
      if (slot.count <= 0) {
        this.inventory[slotIndex] = null;
      }
      this._renderHotbar();
      this._updateFirstPersonHeldItem();
      return true;
    },

    _consumeItemById(id, amount = 1) {
      if (this._countItem(id) < amount) return false;
      let left = amount;
      for (let i = this.inventory.length - 1; i >= 0 && left > 0; i--) {
        const slot = this.inventory[i];
        if (slot && slot.id === id) {
          const take = Math.min(left, slot.count);
          slot.count -= take;
          left -= take;
          if (slot.count <= 0) this.inventory[i] = null;
        }
      }
      this._renderHotbar();
      this._updateFirstPersonHeldItem();
      return true;
    },

    _collectNearbyPickups() {
      if (!this.inMatch || !this.player.alive || this.player.spectator) return;
      const mapObj = window.BLOK.Map;
      if (!mapObj || !Array.isArray(mapObj.droppedItems)) return;

      for (let i = mapObj.droppedItems.length - 1; i >= 0; i--) {
        const d = mapObj.droppedItems[i];
        if (d.pickupDelay > 0) continue;
        const dist = Math.hypot(this.player.x - d.x, (this.player.y + 0.8) - d.y, this.player.z - d.z);
        if (dist <= 1.65) {
          if (this.addItemToInventory(d.type, d.count)) {
            if (d.mesh) mapObj.worldGroup.remove(d.mesh);
            mapObj.droppedItems.splice(i, 1);
            window.BLOK.Audio?.playPickup?.();
            window.BLOK.Net?.sendItemPickup?.(d.netDropId || d.id, d.x, d.y, d.z);
            this._renderHotbar();
            this._updateFirstPersonHeldItem();
            if (this.shopOpen) this._renderShopModal();
            if (this.inventoryOpen) this._renderInventoryModal();
          }
        }
      }
    },

    _updateFirstPersonHeldItem() {
      if (!this.fpHandGroup) return;
      const held = this.inventory[this.selectedSlot];
      const nextId = held ? held.id : null;
      const nextKey = nextId ? `${nextId}_${this.myTeam}` : null;
      if (this.fpEquippedKey === nextKey) return;
      this.fpEquippedKey = nextKey;

      if (this.fpItemMesh) {
        this.fpHandGroup.remove(this.fpItemMesh);
        this.fpItemMesh = null;
      }
      if (!nextId) return;

      const mesh = buildFirstPersonVoxelItem(nextId, this.myTeam);
      if (mesh) {
        this.fpItemMesh = mesh;
        this.fpHandGroup.add(this.fpItemMesh);
      }
    },

    _renderHotbar() {
      const container = document.getElementById('hotbar') || document.getElementById('hotbar-container');
      if (!container) return;
      container.innerHTML = '';

      for (let i = 0; i < 9; i++) {
        const slot = this.inventory[i];
        const def = slot ? ITEM_DEFS[slot.id] : null;
        const active = i === this.selectedSlot;

        const el = document.createElement('div');
        el.className = `hotbar-slot w-9 h-9 border-2 flex flex-col items-center justify-center relative select-none ${
          active ? 'active border-amber-400 bg-slate-800/95 scale-105' : 'border-slate-700 bg-slate-950/85'
        }`;

        const numTag = document.createElement('span');
        numTag.className = 'slot-key absolute top-0.5 left-1 text-[9px] font-bold text-slate-400';
        numTag.textContent = String(i + 1);
        el.appendChild(numTag);

        if (slot && def) {
          const iconImg = document.createElement('img');
          iconImg.src = getItemIconSrc(slot.id);
          iconImg.alt = def.name;
          iconImg.style.width = '24px';
          iconImg.style.height = '24px';
          iconImg.style.imageRendering = 'pixelated';
          iconImg.style.pointerEvents = 'none';
          el.appendChild(iconImg);

          if (slot.count > 1) {
            const cnt = document.createElement('span');
            cnt.className = 'slot-count absolute bottom-0.5 right-1 text-[9px] font-black text-white';
            cnt.textContent = String(slot.count);
            el.appendChild(cnt);
          }
        }
        container.appendChild(el);
      }
    },

    _renderInventoryArmorSlots() {
      const wrap = document.getElementById('inv-armor-slots');
      if (!wrap) return;

      const tierKey = normalizeArmorTier(this.armorTier);
      const tierNum = Math.max(0, ARMOR_TIERS.indexOf(tierKey));
      const tierLabel = {
        leather: 'Deri Zırh',
        chain: 'Zincir Zırh',
        iron: 'Demir Zırh',
        diamond: 'Elmas Zırh'
      }[tierKey] || 'Deri Zırh';
      const partLabels = {
        helmet: 'Kask',
        chestplate: 'Göğüslük',
        leggings: 'Pantolon',
        boots: 'Bot'
      };

      let palette;
      if (tierKey === 'leather') {
        // Başlangıç deri zırhı takım renginde görünür
        const teamColor = new THREE.Color(getTeam(this.myTeam).css || '#ef4444');
        palette = {
          base: teamColor.getStyle(),
          trim: teamColor.clone().multiplyScalar(0.68).getStyle(),
          dark: teamColor.clone().multiplyScalar(0.38).getStyle(),
          light: teamColor.clone().lerp(new THREE.Color(0xffffff), 0.42).getStyle()
        };
      } else if (tierKey === 'chain') {
        palette = { base: '#64748b', trim: '#94a3b8', light: '#e2e8f0', dark: '#334155' };
      } else if (tierKey === 'iron') {
        palette = { base: '#e2e8f0', trim: '#cbd5e1', light: '#ffffff', dark: '#64748b' };
      } else {
        palette = { base: '#22d3ee', trim: '#0891b2', light: '#a5f3fc', dark: '#0e7490' };
      }

      wrap.dataset.armorTier = tierKey;
      wrap.querySelectorAll('.inv-armor-slot').forEach((slotEl) => {
        const partName = partLabels[slotEl.dataset.armorPart] || 'Zırh';
        slotEl.title = `${partName} • ${tierLabel} (Seviye ${tierNum})`;
        slotEl.setAttribute('aria-label', `${partName}: ${tierLabel}`);
        slotEl.dataset.armorTier = tierKey;
        slotEl.querySelectorAll('[data-armor-fill]').forEach((shape) => {
          const role = shape.getAttribute('data-armor-fill');
          shape.setAttribute('fill', palette[role] || palette.base);
        });
      });
    },

    _renderInventoryModal() {
      const backpackGrid = document.getElementById('inv-backpack-grid');
      const hotbarGrid = document.getElementById('inv-hotbar-grid');
      if (!backpackGrid || !hotbarGrid) return;
      this._renderInventoryArmorSlots();
      backpackGrid.innerHTML = '';
      hotbarGrid.innerHTML = '';

      const createSlotCell = (i) => {
        const slot = this.inventory[i];
        const def = slot ? ITEM_DEFS[slot.id] : null;
        const isHotbar = i < 9;
        const isSelected = this.selectedInvSlot === i;

        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `inv-slot h-12 border flex flex-col items-center justify-center relative text-xs ${
          isSelected
            ? 'selected border-amber-400 bg-amber-500/20'
            : isHotbar
            ? 'border-sky-600/60 bg-slate-800'
            : 'border-slate-700 bg-slate-900'
        }`;

        if (slot && def) {
          const iconImg = document.createElement('img');
          iconImg.src = getItemIconSrc(slot.id);
          iconImg.alt = def.name;
          iconImg.style.width = '28px';
          iconImg.style.height = '28px';
          iconImg.style.imageRendering = 'pixelated';
          iconImg.style.pointerEvents = 'none';
          cell.appendChild(iconImg);

          if (slot.count > 1) {
            const cnt = document.createElement('span');
            cnt.className = 'slot-count absolute bottom-0.5 right-1 text-[10px] font-black text-white';
            cnt.textContent = String(slot.count);
            cell.appendChild(cnt);
          }
        } else if (isHotbar) {
          const lbl = document.createElement('span');
          lbl.className = 'text-[9px] text-slate-300';
          lbl.textContent = String(i + 1);
          cell.appendChild(lbl);
        }

        cell.addEventListener('click', () => {
          if (this.selectedInvSlot === null) {
            if (this.inventory[i]) {
              this.selectedInvSlot = i;
            }
          } else {
            const a = this.selectedInvSlot;
            const tmp = this.inventory[a];
            this.inventory[a] = this.inventory[i];
            this.inventory[i] = tmp;
            this.selectedInvSlot = null;
            this._cancelBowDraw();
            this._renderHotbar();
            this._updateFirstPersonHeldItem();
          }
          this._renderInventoryModal();
        });
        return cell;
      };

      // 27 yuvalık çanta: envanter indeksleri 9-35 (3 satır x 9 sütun)
      for (let i = 9; i < 36; i++) {
        backpackGrid.appendChild(createSlotCell(i));
      }

      // 9 yuvalık hızlı erişim: envanter indeksleri 0-8 (en altta 1 satır x 9 sütun)
      for (let i = 0; i < 9; i++) {
        hotbarGrid.appendChild(createSlotCell(i));
      }
    },

    _renderHearts() {
      const box = document.getElementById('hearts-container') || document.getElementById('hearts');
      if (!box) return;
      const hearts = Math.ceil(this.player.hp / 2);
      const maxHearts = Math.ceil(this.player.maxHp / 2);
      let str = '';
      for (let i = 0; i < maxHearts; i++) {
        str += i < hearts ? '❤️' : '🖤';
      }
      box.textContent = str;
    },

    _renderBedStatusHUD() {
      const list = document.getElementById('bed-status-list');
      if (!list) return;
      list.innerHTML = '';

      TEAM_IDS.forEach((tid) => {
        const info = getTeam(tid);
        const bedAlive = Boolean(window.BLOK.Map?.beds?.[tid]?.alive);
        const active = this.activeTeams[tid];

        const row = document.createElement('div');
        row.className = 'flex items-center justify-between gap-3 text-xs font-extrabold px-2 py-1 bg-slate-950/75 border-l-4';
        row.style.borderLeftColor = info.css;

        const name = document.createElement('span');
        name.style.color = info.css;
        name.textContent = `${info.name}${tid === this.myTeam ? ' (Sen)' : ''}`;

        const status = document.createElement('span');
        if (!active && !bedAlive) {
          status.className = 'text-slate-500';
          status.textContent = 'ELENDİ';
        } else if (bedAlive) {
          status.className = 'text-emerald-400';
          status.textContent = '🛏️ VAR';
        } else {
          status.className = 'text-amber-400';
          status.textContent = '⚠️ YOK';
        }

        row.appendChild(name);
        row.appendChild(status);
        list.appendChild(row);
      });
    },

    // =========================================================
    // 12. ÇOK OYUNCULU AĞ RIGLERİ, ZIRH EŞİTLEME VE TAKIM ELEME KONTROLÜ
    // =========================================================
    _broadcastLocalState(force = false) {
      if (!window.BLOK.Net) return;
      if (force) this.netSyncTimer = 0;

      const profile = window.BLOK.Net.getLocalProfile();
      const held = this.inventory[this.selectedSlot];
      const armorKey = normalizeArmorTier(this.armorTier);
      this.armor = armorKey;

      // Görünüm ve nadir değişen durum alanları: ilk yayında, zorlamada veya yalnızca değişince gönderilir
      const custom = profile.custom || null;
      const customKey = custom ? JSON.stringify(custom) : '';
      const heldItem = held ? held.id : null;
      const tracked = {
        nickname: profile.nickname,
        team: this.myTeam,
        armor: armorKey,
        heldItem,
        health: this.player.hp,
        alive: this.player.alive,
        spectator: this.player.spectator,
        sneaking: this.isSneaking,
        swinging: this.swingTimer > 0.2
      };
      const prev = this._lastNetSnapshot;

      // Konum ve bakış her senkronda gider; diğer alanlar değişmediyse pakete eklenmez
      const payload = {
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        yaw: this.player.yaw,
        pitch: this.player.pitch
      };

      if (force || !prev) {
        Object.assign(payload, tracked, { custom });
      } else {
        Object.keys(tracked).forEach((key) => {
          if (tracked[key] !== prev[key]) payload[key] = tracked[key];
        });
        if (customKey !== prev.customKey) payload.custom = custom;
      }

      this._lastNetSnapshot = { ...tracked, customKey };
      window.BLOK.Net.sendPlayerState(payload);
    },

    onPlayerLeave(playerId) {
      const entry = this.remoteRigs.get(playerId);
      if (entry) {
        this.scene.remove(entry.rig.root);
        this.remoteRigs.delete(playerId);
      }

      if (!this.inMatch || this.matchOver || this.soloTestMode) return;

      const lobbyPlayers = Object.values(window.BLOK.Net?.players || {});
      TEAM_IDS.forEach((tid) => {
        if (!this.activeTeams[tid]) return;
        const hasLocal = this.myTeam === tid;
        const hasRemote = lobbyPlayers.some((p) => p && p.team === tid);
        if (!hasLocal && !hasRemote) {
          window.BLOK.Map?.destroyBed?.(tid);
          this.activeTeams[tid] = false;
        }
      });

      this._renderBedStatusHUD();
      this._checkMatchWinner();
    },

    onRemotePlayerState(rp) {
      if (!this.inMatch) return;
      const tInfo = getTeam(rp.team);
      const armorKey = normalizeArmorTier(rp.armor);
      const nickname = (rp.nickname || 'Oyuncu').trim() || 'Oyuncu';

      let entry = this.remoteRigs.get(rp.id);
      if (!entry) {
        const rig = createCharacterMesh(rp.custom || {}, tInfo.hex, armorKey);
        const label = createNameSprite(nickname, tInfo.css);
        label.position.set(0, 2.22, 0);
        rig.root.add(label);
        rig.nameSprite = label;
        this.scene.add(rig.root);
        entry = {
          rig,
          walkPhase: 0,
          nickname,
          team: rp.team,
          armor: armorKey
        };
        this.remoteRigs.set(rp.id, entry);
      } else {
        if (entry.nickname !== nickname || entry.team !== rp.team) {
          updateNameSprite(entry.rig.nameSprite, nickname, tInfo.css);
          entry.nickname = nickname;
          entry.team = rp.team;
        }
        if (entry.armor !== armorKey || entry.rig.teamColorHex !== tInfo.hex) {
          updateCharacterArmor(entry.rig, armorKey, tInfo.hex);
          entry.armor = armorKey;
        }
      }

      entry.rig.root.visible = Boolean(rp.alive) && !rp.spectator;
      entry.rig.root.position.set(rp.x, rp.y, rp.z);
      entry.rig.root.rotation.y = (rp.yaw || 0) + Math.PI;
      if (entry.rig.headPivot) {
        entry.rig.headPivot.rotation.x = -(rp.pitch || 0);
      }
      entry.walkPhase += 0.18;
      animateRig(entry.rig, entry.walkPhase, rp.swinging ? 0.5 : 0, Boolean(rp.sneaking));

      if (rp.spectator || !rp.alive) {
        this._checkTeamEliminated(rp.team);
      }
    },

    onBedBreak(teamId) {
      this._renderBedStatusHUD();
      this._checkTeamEliminated(teamId);
    },

    onPlayerHit(msg) {
      const myId = window.BLOK.Net?.localId;
      if (msg.targetId && msg.targetId === myId) {
        const attackerName =
          window.BLOK.Net?.players?.[msg.attackerId]?.nickname ||
          window.BLOK.Net?.remotePlayers?.get(msg.attackerId)?.nickname ||
          'Rakip Oyuncu';
        this.takeDamage(msg.damage || 5, msg.knockback || null, attackerName, msg.attackerId || null);
      }
    },

    onPlayerKill(msg) {
      const myId = window.BLOK.Net?.localId;
      if (!msg || !myId || msg.killerId !== myId) return;
      this.player.kills = (this.player.kills || 0) + 1;
      this._renderKillsHUD();
      const victim = msg.victimName || 'Rakip';
      window.BLOK.Net?.addChatMessage?.(
        'Eleme',
        `⚔️ ${victim} elendi!${msg.isFinal ? ' (Son Eleme)' : ''}`,
        '#facc15',
        true
      );
    },

    onNetEvent() {},

    _clearRemoteRigs() {
      this.remoteRigs.forEach((entry) => {
        this.scene.remove(entry.rig.root);
      });
      this.remoteRigs.clear();
    },

    _checkTeamEliminated(teamId) {
      const bedAlive = Boolean(window.BLOK.Map?.beds?.[teamId]?.alive);
      if (bedAlive) return;

      let anyMemberAlive = false;
      if (this.myTeam === teamId && this.player.alive && !this.player.spectator) {
        anyMemberAlive = true;
      }

      const localId = window.BLOK.Net?.localId;
      const lobbyPlayers = Object.values(window.BLOK.Net?.players || {});
      for (let i = 0; i < lobbyPlayers.length; i++) {
        const p = lobbyPlayers[i];
        if (!p || p.id === localId || p.team !== teamId) continue;
        const rp = window.BLOK.Net?.remotePlayers?.get(p.id);
        if (!rp || (rp.alive && !rp.spectator)) {
          anyMemberAlive = true;
          break;
        }
      }

      if (!anyMemberAlive) {
        this.activeTeams[teamId] = false;
        this._renderBedStatusHUD();
        this._checkMatchWinner();
      }
    },

    _checkMatchWinner() {
      if (this.matchOver || this.soloTestMode) return;
      const aliveTeams = TEAM_IDS.filter((tid) => this.activeTeams[tid]);
      if (aliveTeams.length <= 1) {
        this.matchOver = true;
        this.resetInputs();
        this._setRespawnOverlayVisible(false);

        if (document.pointerLockElement) {
          try { document.exitPointerLock(); } catch (_) {}
        }

        const winTeam = aliveTeams[0];
        const endTitle = document.getElementById('end-title');
        const endSub = document.getElementById('end-subtitle');
        if (endTitle) {
          if (winTeam === this.myTeam) {
            endTitle.textContent = '🏆 ZAFER! MAÇI KAZANDIN!';
            endTitle.style.color = '#facc15';
          } else if (winTeam) {
            endTitle.textContent = `${getTeam(winTeam).name.toUpperCase()} TAKIM KAZANDI!`;
            endTitle.style.color = getTeam(winTeam).css;
          } else {
            endTitle.textContent = 'MAÇ SONA ERDİ';
          }
        }
        if (endSub) {
          endSub.textContent = `Toplam Skorun: ${this.player.kills} Eleme`;
        }
        document.getElementById('end-screen')?.classList.remove('hidden');
      }
    },

    // =========================================================
    // 13. ANA DÖNGÜ (RENDER & SİMÜLASYON)
    // =========================================================
    _updateSkyAndSun() {
      if (this.camera && this.skyDome) {
        this.skyDome.position.copy(this.camera.position);
      }
      if (this.sunLight && this.sunTarget) {
        const p = this.player;
        const sun = this.sunLight;
        // Gölge kapalı: ışık ve hedefi yalnızca oyuncuyla birlikte taşınır
        this.sunTarget.position.set(p.x, p.y, p.z);
        this.sunTarget.updateMatrixWorld();
        sun.position.copy(this.sunTarget.position).add(this.sunOffset);
        sun.updateMatrixWorld();
      }
    },

    _applyResolutionScale() {
      if (!this.renderer) return;
      const ratio = this._maxPixelRatio * this._resScale;
      if (Math.abs(this.renderer.getPixelRatio() - ratio) > 0.001) {
        this.renderer.setPixelRatio(ratio);
      }
    },

    _updateAdaptiveResolution(frameSeconds) {
      // İlk 1.5 saniyede harita derleme / shader ısınma takılmalarını ölçüme katma
      if (this._matchElapsed < 1.5) return;
      if (frameSeconds > 0.12) return; // sekme değişimi gibi tek seferlik sıçramaları yok say
      this._perfAccum += frameSeconds;
      this._perfFrames += 1;
      if (frameSeconds > 0.019) this._perfSlow += 1;
      if (this._perfAccum < 0.8) return;

      const avg = this._perfAccum / Math.max(1, this._perfFrames);
      const slowRatio = this._perfSlow / Math.max(1, this._perfFrames);
      this._perfAccum = 0;
      this._perfFrames = 0;
      this._perfSlow = 0;

      // Yaklaşık 46 FPS'in altına düşünce çözünürlüğü kademeli azalt...
      if (avg > 0.0215 && this._resScale > 0.62) {
        this._resScale = Math.max(0.62, this._resScale - 0.12);
        this._applyResolutionScale();
      } else if (this._resScale < 1 && avg < 0.0169 && slowRatio <= 0.02) {
        // ...ekran akıcılığı (60 FPS / vsync) neredeyse hiç bozulmadan korunuyorsa yavaşça geri yükselt
        this._resScale = Math.min(1, this._resScale + 0.05);
        this._applyResolutionScale();
      }
    },

    _loop(now) {
      requestAnimationFrame((t) => this._loop(t));
      const rawDt = Math.max(0.001, (now - this.lastFrameTime) / 1000);
      const dt = Math.min(0.05, rawDt);
      this.lastFrameTime = now;

      this._syncDevModeState();

      // FPS/Ping göstergesi: sadece maç sırasında ve görünürken; saniyede bir güncellenir
      if (this.inMatch && this.perfHudVisible) {
        this._updatePerfHud(rawDt);
      }

      if (!this.inMatch) {
        if (this.previewRig && !this.previewDragging) {
          this.previewYaw += dt * 0.6;
        }
        this._renderPreviewFrame();
        return;
      }

      if (this.shopOpen && this.activeNpcPos) {
        const d = Math.hypot(
          this.player.x - this.activeNpcPos.x,
          this.player.y - this.activeNpcPos.y,
          this.player.z - this.activeNpcPos.z
        );
        if (d > 5.5) this.closeShop();
      }

      this._matchElapsed += dt;
      this._updateZoom(dt);
      this._updateCombatEffects(dt);
      this._updateLocalPlayer(dt);
      this._updateTargetHighlight();
      this._updateNpcPrompt();
      this._updateMiningAndBedBreak(dt);
      this._updateThrownDrops(dt);
      this._collectNearbyPickups();
      this._updateEntities(dt);

      window.BLOK.Map?.updateGenerators?.(dt, this.scene);

      // Çok oyunculu durum yayını (20 Hz); değişmeyen görünüm alanları pakete eklenmez
      this.netSyncTimer += dt;
      if (this.netSyncTimer >= 0.05 && window.BLOK.Net) {
        this._broadcastLocalState(false);
      }

      this._updateSkyAndSun();
      this.renderer.render(this.scene, this.camera);
      // Envanter açıksa ortadaki kutuda karakter önizlemesini çiz; kapalıyken hiç çağrılmaz
      if (this.inventoryOpen) {
        this._renderInventoryPreview(dt);
      }
      this._updateAdaptiveResolution(rawDt);
    }
  };

  window.BLOK.Game = Game;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => Game.init());
  } else {
    Game.init();
  }
})();
