(() => {
  'use strict';

  window.BLOK = window.BLOK || {};

  const TEAM_CONFIG = {
    red:    { id: 'red',    name: 'Kırmızı', hex: 0xef4444, css: '#ef4444', rot: 2 }, // -Z
    blue:   { id: 'blue',   name: 'Mavi',    hex: 0x3b82f6, css: '#3b82f6', rot: 0 }, // +Z
    green:  { id: 'green',  name: 'Yeşil',   hex: 0x22c55e, css: '#22c55e', rot: 3 }, // -X
    yellow: { id: 'yellow', name: 'Sarı',    hex: 0xeab308, css: '#eab308', rot: 1 }  // +X
  };

  const TEAM_IDS = ['red', 'blue', 'green', 'yellow'];
  const MAX_GLOBAL_DROPS = 40;
  const DROP_DESPAWN_SECONDS = 45;

  // Ada yerleşimi: merkez kale (0,0) etrafında sabit kalır; elmas ve takım adaları merkezden ~1.5 kat uzağa taşındı.
  // Elmas adaları: eski (±36, ±36) → yeni (±54, ±54) (36.5 × 1.5 ≈ 54.75)
  const DIAMOND_ISLAND_OFFSET = 54;
  // (fiziksel merkezler ±54.5, ±54.5 olacak şekilde negatif yön -OFFSET-1 ile aynalanır)
  // Takım adası (kanonik mavi/+Z yönü): platform z in [62..82], merkez z = 72.5
  // (eski: z in [38..58], merkez z = 48.5 → 72.5 / 48.5 ≈ 1.495 kat)
  // Yatak, tüccar, ocak jeneratörü, doğma noktası ve süsler platformla birlikte +24 blok kaydırıldı.
  // Oyuncu blokları için yatay inşa sınırı (eski 105; adalar uzaklaştığı için genişletildi)
  const BUILD_LIMIT = 130;

  // Paylaşılan 1x1x1 küp geometrisi
  const UNIT_BOX_GEO = new THREE.BoxGeometry(1, 1, 1);
  // Oyuncu bloklarının toplu çiziminde kullanılan geçici nesne
  const _playerBatchDummy = new THREE.Object3D();
  const PLAYER_BLOCK_BATCH_INITIAL_CAP = 32;

  const keyOf = (x, y, z) => `${x},${y},${z}`;

  // Tam sayı hücre koordinatını (0,0) etrafında 90° adımlarla döndür
  function rotateCell(x, z, rot) {
    const r = ((rot % 4) + 4) % 4;
    if (r === 0) return [x, z];
    if (r === 1) return [z, -x - 1];
    if (r === 2) return [-x - 1, -z - 1];
    return [-z - 1, x];
  }

  // Sürekli dünya noktasını (0,0) etrafında 90° adımlarla döndür
  function rotatePoint(px, pz, rot) {
    const r = ((rot % 4) + 4) % 4;
    if (r === 0) return [px, pz];
    if (r === 1) return [pz, -px];
    if (r === 2) return [-px, -pz];
    return [-pz, px];
  }

  const DECOR_FALLBACK_MATERIALS = {
    lantern: new THREE.MeshLambertMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72
    }),
    mossy_cobblestone: new THREE.MeshLambertMaterial({ color: 0x6f7f63 }),
    flower_red: new THREE.MeshLambertMaterial({ color: 0xef4444 }),
    flower_yellow: new THREE.MeshLambertMaterial({ color: 0xfacc15 })
  };

  function getMaterialForType(type) {
    const mats = window.BLOK.Materials || {};
    return (
      mats[type] ||
      DECOR_FALLBACK_MATERIALS[type] ||
      mats.stone_bricks ||
      new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    );
  }

  // Envanterdeki blok eşya kimliklerinin, ortak malzeme havuzundaki blok türlerine eşlenmesi.
  // (Örn. 'wood' eşyası 'oak_planks', 'wool' eşyası takıma göre 'wool_red/blue/green/yellow' malzemesini kullanır.)
  const DROP_BLOCK_MATERIAL_TYPES = {
    wool: 'wool',
    wood: 'oak_planks',
    cobblestone: 'cobblestone',
    endstone: 'endstone',
    blast_glass: 'blast_glass',
    obsidian: 'obsidian',
    ladder: 'ladder',
    tnt: 'tnt'
  };

  function getDropBlockMaterialType(itemType, teamId = null) {
    const mapped = DROP_BLOCK_MATERIAL_TYPES[itemType];
    if (!mapped) return null;
    if (mapped === 'wool') {
      const fallbackTeam = window.BLOK.Game && window.BLOK.Game.myTeam;
      const tid = teamId && TEAM_CONFIG[teamId]
        ? teamId
        : (fallbackTeam && TEAM_CONFIG[fallbackTeam] ? fallbackTeam : 'red');
      return `wool_${tid}`;
    }
    return mapped;
  }

  // Yüzen metin etiketi (NPC isimleri ve jeneratör sayaçları)
  function createSpriteLabel(text, textColor = '#ffffff', borderColor = '#334155') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 56;
    const ctx = canvas.getContext('2d');

    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(2.5, 0.55, 1);

    sprite.userData.updateText = (newText, newColor = textColor) => {
      if (sprite.userData.lastText === newText && sprite.userData.lastColor === newColor) return;
      sprite.userData.lastText = newText;
      sprite.userData.lastColor = newColor;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(9, 13, 22, 0.84)';
      ctx.fillRect(8, 6, canvas.width - 16, canvas.height - 12);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 3;
      ctx.strokeRect(8, 6, canvas.width - 16, canvas.height - 12);

      ctx.font = 'bold 22px "Segoe UI", sans-serif';
      ctx.fillStyle = newColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(newText, canvas.width / 2, canvas.height / 2 + 1);
      texture.needsUpdate = true;
    };

    sprite.userData.updateText(text, textColor);
    return sprite;
  }

  // 3D Tüccar NPC Modeli
  function buildMerchantMesh(shopType, title) {
    const group = new THREE.Group();
    const isItemShop = shopType === 'item_shop';

    const robeMat = new THREE.MeshLambertMaterial({ color: isItemShop ? 0x92400e : 0x0369a1 });
    const trimMat = new THREE.MeshLambertMaterial({ color: isItemShop ? 0xf59e0b : 0x38bdf8 });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d });
    const eyeMat  = new THREE.MeshLambertMaterial({ color: 0x0f172a });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.78, 0.32), robeMat);
    body.position.y = 0.78;
    group.add(body);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.34), trimMat);
    belt.position.y = 0.68;
    group.add(belt);

    const legGeo = new THREE.BoxGeometry(0.22, 0.42, 0.24);
    const leftLeg = new THREE.Mesh(legGeo, robeMat);
    leftLeg.position.set(0.14, 0.21, 0);
    const rightLeg = new THREE.Mesh(legGeo, robeMat);
    rightLeg.position.set(-0.14, 0.21, 0);
    group.add(leftLeg, rightLeg);

    const arms = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.26), robeMat);
    arms.position.set(0, 0.92, 0.12);
    group.add(arms);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.46), skinMat);
    head.position.y = 1.41;
    group.add(head);

    const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat);
    leftEye.position.set(0.11, 1.44, 0.23);
    const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat);
    rightEye.position.set(-0.11, 1.44, 0.23);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.1), skinMat);
    nose.position.set(0, 1.35, 0.26);
    group.add(leftEye, rightEye, nose);

    if (isItemShop) {
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.68), trimMat);
      brim.position.y = 1.66;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.18, 0.44), robeMat);
      crown.position.y = 1.76;
      group.add(brim, crown);
    } else {
      const circlet = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.5), trimMat);
      circlet.position.y = 1.66;
      const gem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.06), new THREE.MeshLambertMaterial({ color: 0x22d3ee }));
      gem.position.set(0, 1.68, 0.25);
      group.add(circlet, gem);
    }

    const label = createSpriteLabel(
      title,
      isItemShop ? '#fbbf24' : '#38bdf8',
      isItemShop ? '#d97706' : '#0284c7'
    );
    label.position.set(0, 2.25, 0);
    group.add(label);

    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });

    return group;
  }

  // Tam 1.0 x 2.0 Blok Boyutunda (0.56 Yükseklik) Voxel Yatak
  function buildBedMesh(teamId, cellFoot, cellHead) {
    const minX = Math.min(cellFoot[0], cellHead[0]);
    const maxX = Math.max(cellFoot[0], cellHead[0]) + 1;
    const minZ = Math.min(cellFoot[2], cellHead[2]);
    const maxZ = Math.max(cellFoot[2], cellHead[2]) + 1;

    const width = maxX - minX;
    const depth = maxZ - minZ;
    const height = 0.56;

    const group = new THREE.Group();
    group.position.set(minX + width * 0.5, cellFoot[1], minZ + depth * 0.5);

    const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const blanketMat = new THREE.MeshLambertMaterial({ color: TEAM_CONFIG[teamId].hex });
    const pillowMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });

    const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.22, depth), woodMat);
    base.position.y = 0.11;
    group.add(base);

    const blanket = new THREE.Mesh(new THREE.BoxGeometry(width * 0.98, 0.34, depth * 0.98), blanketMat);
    blanket.position.y = 0.39;
    group.add(blanket);

    const dirX = Math.sign(cellHead[0] - cellFoot[0]);
    const dirZ = Math.sign(cellHead[2] - cellFoot[2]);
    const alongZ = depth > width;
    const pillowGeo = alongZ
      ? new THREE.BoxGeometry(width * 0.88, 0.08, 0.52)
      : new THREE.BoxGeometry(0.52, 0.08, depth * 0.88);
    const pillow = new THREE.Mesh(pillowGeo, pillowMat);
    pillow.position.set(dirX * 0.68, 0.53, dirZ * 0.68);
    group.add(pillow);

    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });

    return {
      group,
      minX,
      minY: cellFoot[1],
      minZ,
      maxX,
      maxY: cellFoot[1] + height,
      maxZ
    };
  }

  // Yere Düşen Kaynak / Eşya Görseli
  function createPickupMesh(type, teamId = null) {
    const group = new THREE.Group();
    if (type === 'iron') {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.14, 0.2),
        new THREE.MeshLambertMaterial({ color: 0xf1f5f9, emissive: 0x475569, emissiveIntensity: 0.25 })
      );
      group.add(m);
    } else if (type === 'gold') {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.14, 0.2),
        new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.35 })
      );
      group.add(m);
    } else if (type === 'diamond') {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshLambertMaterial({ color: 0x22d3ee, emissive: 0x0891b2, emissiveIntensity: 0.45 })
      );
      group.add(m);
    } else if (type === 'emerald') {
      const m = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshLambertMaterial({ color: 0x10b981, emissive: 0x047857, emissiveIntensity: 0.45 })
      );
      group.add(m);
    } else {
      // Blok eşyaları kendi blok türlerinin ortak malzemesini paylaşır (taş görünümüne düşmez)
      const materialType = getDropBlockMaterialType(type, teamId) || type;
      const mat = getMaterialForType(materialType);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), mat);
      group.add(m);
    }
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = false;
        obj.receiveShadow = false;
      }
    });
    return group;
  }

  // =========================================================
  // ANA HARİTA YÖNETİCİSİ (window.BLOK.Map)
  // =========================================================
  const MapManager = {
    scene: null,
    blocks: new Map(),
    worldGroup: new THREE.Group(),
    staticMeshes: {},
    _staticBuckets: {},
    _playerBlockBatches: {},
    _isBuildingMap: false,
    beds: {},
    npcs: [],
    generators: [],
    droppedItems: [],
    spawns: {},
    _dropIdCounter: 1,

    init(scene) {
      this.scene = scene;
      this.clearAll();
      scene.add(this.worldGroup);

      this._isBuildingMap = true;
      this._staticBuckets = {};

      this._buildCentralCastle();
      this._buildDiamondIslands();
      this._buildTeamIslands();

      this._flushStaticBatches();
      this._isBuildingMap = false;
    },

    clearAll() {
      this.blocks.clear();
      while (this.worldGroup.children.length > 0) {
        this.worldGroup.remove(this.worldGroup.children[0]);
      }
      this.staticMeshes = {};
      this._staticBuckets = {};
      this._playerBlockBatches = {};
      this.beds = {};
      this.npcs.length = 0;
      this.generators.length = 0;
      this.droppedItems.length = 0;
      this.spawns = {};
    },

    _flushStaticBatches() {
      const dummy = new THREE.Object3D();
      Object.entries(this._staticBuckets).forEach(([type, positions]) => {
        if (!positions || positions.length === 0) return;
        const instMesh = new THREE.InstancedMesh(
          UNIT_BOX_GEO,
          getMaterialForType(type),
          positions.length
        );
        instMesh.frustumCulled = false;
        instMesh.castShadow = false;
        instMesh.receiveShadow = false;

        const isFlower = type === 'flower_red' || type === 'flower_yellow';
        // Çiçek, fener ve TNT gibi özel bloklar hariç hafif ton varyasyonu uygula
        const allowTint = !isFlower && type !== 'lantern' && type !== 'tnt';
        const tintColor = new THREE.Color();

        for (let i = 0; i < positions.length; i++) {
          const p = positions[i];
          if (isFlower) {
            dummy.position.set(p.x + 0.5, p.y + 0.16, p.z + 0.5);
            dummy.rotation.set(0, ((p.x * 73 + p.z * 37) & 3) * 0.4, 0);
            dummy.scale.set(0.34, 0.32, 0.34);
          } else {
            dummy.position.set(p.x + 0.5, p.y + 0.5, p.z + 0.5);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(1, 1, 1);
          }
          dummy.updateMatrix();
          instMesh.setMatrixAt(i, dummy.matrix);
          if (allowTint) {
            // Tek düze görünümü kıran çok hafif, deterministik parlaklık farkı (0.93 - 1.03)
            const h = ((p.x * 73856093) ^ (p.y * 19349663) ^ (p.z * 83492791)) >>> 0;
            const shade = 0.93 + ((h % 1000) / 1000) * 0.10;
            tintColor.setRGB(shade, shade, shade);
            instMesh.setColorAt(i, tintColor);
          }
        }
        instMesh.instanceMatrix.needsUpdate = true;
        if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
        this.worldGroup.add(instMesh);
        this.staticMeshes[type] = instMesh;
      });
      this._staticBuckets = {};
    },

    // Oyuncu blokları: tür başına tek InstancedMesh (toplu çizim).
    // Şeffaf malzemeler (ör. blast_glass) sıralama görünümü korunsun diye bireysel Mesh kalır.
    _isTransparentBlockMaterial(mat) {
      if (!mat) return false;
      if (Array.isArray(mat)) return mat.some((m) => m && m.transparent);
      return Boolean(mat.transparent);
    },

    _resetPlayerBlockBatches() {
      const batches = this._playerBlockBatches || {};
      Object.keys(batches).forEach((type) => {
        const batch = batches[type];
        if (batch && batch.mesh) {
          this.worldGroup.remove(batch.mesh);
          if (typeof batch.mesh.dispose === 'function') batch.mesh.dispose();
        }
      });
      this._playerBlockBatches = {};
    },

    _createPlayerBlockBatchMesh(material, capacity) {
      const mesh = new THREE.InstancedMesh(UNIT_BOX_GEO, material, capacity);
      mesh.frustumCulled = false;
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      // Statik harita yığınları setColorAt ile tonlandırılır (instanceColor tamponu oluşur) ve aynı
      // materyal dizisini paylaşır. Three.js r128, önbellekteki USE_INSTANCING_COLOR programını
      // instanceColor'ı null olan InstancedMesh'te de kullanır; bu yüzden oyuncu yığınına da
      // beyaz bir instanceColor tamponu verip program uyumunu garanti ediyoruz.
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3).fill(1), 3);
      return mesh;
    },

    _addPlayerBlockToBatch(k, ix, iy, iz, type) {
      let batch = this._playerBlockBatches[type];
      if (!batch) {
        const capacity = PLAYER_BLOCK_BATCH_INITIAL_CAP;
        const mesh = this._createPlayerBlockBatchMesh(getMaterialForType(type), capacity);
        mesh.count = 0;
        mesh.visible = false;
        this.worldGroup.add(mesh);
        batch = {
          type,
          mesh,
          capacity,
          count: 0,
          keys: [],
          slotByKey: new Map()
        };
        this._playerBlockBatches[type] = batch;
      }

      if (batch.count >= batch.capacity) {
        this._growPlayerBlockBatch(batch);
      }

      const index = batch.count;
      _playerBatchDummy.position.set(ix + 0.5, iy + 0.5, iz + 0.5);
      _playerBatchDummy.rotation.set(0, 0, 0);
      _playerBatchDummy.scale.set(1, 1, 1);
      _playerBatchDummy.updateMatrix();
      batch.mesh.setMatrixAt(index, _playerBatchDummy.matrix);
      batch.keys[index] = k;
      batch.slotByKey.set(k, index);
      batch.count = index + 1;
      batch.mesh.count = batch.count;
      batch.mesh.visible = true;
      batch.mesh.instanceMatrix.needsUpdate = true;
      if (batch.mesh.instanceColor) batch.mesh.instanceColor.needsUpdate = true;
    },

    _growPlayerBlockBatch(batch) {
      const oldMesh = batch.mesh;
      const nextCapacity = batch.capacity * 2;
      const nextMesh = this._createPlayerBlockBatchMesh(oldMesh.material, nextCapacity);
      nextMesh.count = batch.count;
      nextMesh.visible = batch.count > 0;
      // Eski örnek matrislerini ve renk tamponunu yeni, daha büyük tampona kopyala
      nextMesh.instanceMatrix.array.set(oldMesh.instanceMatrix.array);
      nextMesh.instanceMatrix.needsUpdate = true;
      if (oldMesh.instanceColor && nextMesh.instanceColor) {
        nextMesh.instanceColor.array.set(oldMesh.instanceColor.array);
        nextMesh.instanceColor.needsUpdate = true;
      }
      this.worldGroup.remove(oldMesh);
      if (typeof oldMesh.dispose === 'function') oldMesh.dispose();
      this.worldGroup.add(nextMesh);
      batch.mesh = nextMesh;
      batch.capacity = nextCapacity;
    },

    _removePlayerBlockFromBatch(k, type) {
      const batch = this._playerBlockBatches[type];
      if (!batch) return;
      const index = batch.slotByKey.get(k);
      if (index === undefined) return;

      const lastIndex = batch.count - 1;
      if (index !== lastIndex) {
        // Son örneği boşalan yuvaya taşı (diziyi kaydırmadan O(1) silme)
        const arr = batch.mesh.instanceMatrix.array;
        const src = lastIndex * 16;
        const dst = index * 16;
        for (let i = 0; i < 16; i++) arr[dst + i] = arr[src + i];
        const movedKey = batch.keys[lastIndex];
        batch.keys[index] = movedKey;
        batch.slotByKey.set(movedKey, index);
      }
      batch.keys.length = lastIndex;
      batch.slotByKey.delete(k);
      batch.count = lastIndex;
      batch.mesh.count = batch.count;
      batch.mesh.visible = batch.count > 0;
      batch.mesh.instanceMatrix.needsUpdate = true;
    },

    _removePlayerBlockEntry(k, entry) {
      if (!entry) return;
      if (entry.mesh) {
        this.worldGroup.remove(entry.mesh);
      } else {
        this._removePlayerBlockFromBatch(k, entry.type);
      }
      this.blocks.delete(k);
    },

    clearPlayerBlocks() {
      for (const [k, entry] of this.blocks.entries()) {
        if (!entry.isMapBlock) {
          if (entry.mesh) this.worldGroup.remove(entry.mesh);
          this.blocks.delete(k);
        }
      }
      this._resetPlayerBlockBatches();
      for (let i = this.droppedItems.length - 1; i >= 0; i--) {
        if (this.droppedItems[i].mesh) this.worldGroup.remove(this.droppedItems[i].mesh);
        this.droppedItems.splice(i, 1);
      }
      for (let i = 0; i < this.generators.length; i++) {
        const gen = this.generators[i];
        if (gen.type === 'forge') {
          gen.forgeLevel = 0;
          gen.timer = 1.0;
          gen.goldTimer = 4.0;
          gen.emeraldTimer = 14.0;
        }
      }
      this.resetBeds();
    },

    resetBeds() {
      TEAM_IDS.forEach((teamId) => {
        const bed = this.beds[teamId];
        if (!bed) return;
        bed.alive = true;
        if (bed.mesh && !bed.mesh.parent) {
          this.worldGroup.add(bed.mesh);
        }
        bed.cells.forEach(([bx, by, bz]) => {
          const k = keyOf(bx, by, bz);
          if (!this.blocks.has(k)) {
            this.blocks.set(k, {
              x: bx, y: by, z: bz,
              type: 'bed',
              teamId,
              isMapBlock: true,
              isBed: true,
              mesh: bed.mesh
            });
          }
        });
      });
    },

    destroyBed(teamId) {
      const bed = this.beds[teamId];
      if (!bed || !bed.alive) return false;
      bed.alive = false;
      if (bed.mesh) this.worldGroup.remove(bed.mesh);
      bed.cells.forEach(([bx, by, bz]) => {
        this.blocks.delete(keyOf(bx, by, bz));
      });
      return true;
    },

    getBlock(x, y, z) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      return this.blocks.get(keyOf(ix, iy, iz)) || null;
    },

    hasSolidAt(x, y, z) {
      const b = this.getBlock(x, y, z);
      return Boolean(b && !b.isBed && !b.isDecor);
    },

    placeBlock(x, y, z, type, isMapBlock = false) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      const k = keyOf(ix, iy, iz);

      if (this.blocks.has(k)) return false;
      if (iy < -6 || iy > 36 || Math.abs(ix) > BUILD_LIMIT || Math.abs(iz) > BUILD_LIMIT) return false;

      const isDecor = type === 'flower_red' || type === 'flower_yellow';

      // Harita inşası sırasında statik blokları InstancedMesh yığınlarına ekle (sıfır gecikme)
      if (isMapBlock && this._isBuildingMap) {
        if (!this._staticBuckets[type]) {
          this._staticBuckets[type] = [];
        }
        this._staticBuckets[type].push({ x: ix, y: iy, z: iz });
        this.blocks.set(k, {
          x: ix,
          y: iy,
          z: iz,
          type,
          isMapBlock: true,
          isDecor,
          mesh: null
        });
        return true;
      }

      const rawMat = getMaterialForType(type);

      // Şeffaf bloklar (ör. patlamaya dayanıklı cam) bireysel Mesh olarak kalır
      if (this._isTransparentBlockMaterial(rawMat)) {
        const mesh = new THREE.Mesh(UNIT_BOX_GEO, rawMat);
        mesh.position.set(ix + 0.5, iy + 0.5, iz + 0.5);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.userData = { x: ix, y: iy, z: iz, type, isMapBlock };
        this.worldGroup.add(mesh);

        this.blocks.set(k, {
          x: ix,
          y: iy,
          z: iz,
          type,
          isMapBlock,
          isDecor,
          mesh
        });
        return true;
      }

      // Opak oyuncu blokları tür başına tek InstancedMesh ile toplu çizilir
      this._addPlayerBlockToBatch(k, ix, iy, iz, type);
      this.blocks.set(k, {
        x: ix,
        y: iy,
        z: iz,
        type,
        isMapBlock,
        isDecor
      });
      return true;
    },

    removeBlock(x, y, z) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const iz = Math.floor(z);
      const k = keyOf(ix, iy, iz);
      const entry = this.blocks.get(k);

      if (!entry || entry.isMapBlock) return false;

      this._removePlayerBlockEntry(k, entry);
      return true;
    },

    clearRadius(cx, cy, cz, radius = 3.5) {
      const minX = Math.floor(cx - radius);
      const maxX = Math.ceil(cx + radius);
      const minY = Math.floor(cy - radius);
      const maxY = Math.ceil(cy + radius);
      const minZ = Math.floor(cz - radius);
      const maxZ = Math.ceil(cz + radius);
      const rSq = radius * radius;
      let removed = 0;

      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          for (let z = minZ; z <= maxZ; z++) {
            const dx = (x + 0.5) - cx;
            const dy = (y + 0.5) - cy;
            const dz = (z + 0.5) - cz;
            if (dx * dx + dy * dy + dz * dz > rSq) continue;

            const k = keyOf(x, y, z);
            const entry = this.blocks.get(k);
            // Dayanıklı cam (blast_glass), TNT'yi kuran oyuncudaki davranışla aynı şekilde korunur
            if (!entry || entry.isMapBlock || entry.type === 'obsidian' || entry.type === 'blast_glass') continue;

            this._removePlayerBlockEntry(k, entry);
            removed++;
          }
        }
      }
      return removed;
    },

    // =========================================================
    // 1. DEV ORTA VOXEL KALESİ (42x42 BLOK)
    // =========================================================
    _buildCentralCastle() {
      // 42x42 Ana Zemin: x in [-21..20], z in [-21..20]
      for (let x = -21; x <= 20; x++) {
        for (let z = -21; z <= 20; z++) {
          const onCrossRoad = Math.abs(x + 0.5) <= 3.5 || Math.abs(z + 0.5) <= 3.5;
          const isCenterPlaza = Math.abs(x + 0.5) <= 8.5 && Math.abs(z + 0.5) <= 8.5;
          const hash = Math.abs((x * 37 + z * 91) ^ (x * 13));

          let topType = ((x + z) & 1) === 0 ? 'stone_bricks' : 'grass';
          if (onCrossRoad) topType = 'oak_planks';
          else if (isCenterPlaza) topType = (hash % 5 === 0) ? 'mossy_cobblestone' : 'cobblestone';
          else if (topType === 'grass' && hash % 4 === 0) topType = 'mossy_cobblestone';

          this.placeBlock(x, 0, z, topType, true);

          // Avlu çimlerinde küçük voxel çiçek detayları
          if (topType === 'grass' && Math.abs(x) <= 14 && Math.abs(z) <= 14 && hash % 7 === 0) {
            this.placeBlock(x, 1, z, (hash & 1) === 0 ? 'flower_red' : 'flower_yellow', true);
          }

          const edge1 = x === -21 || x === 20 || z === -21 || z === 20;
          if (edge1 || (Math.abs(x + 0.5) < 17 && Math.abs(z + 0.5) < 17 && (x === -17 || x === 16 || z === -17 || z === 16))) {
            this.placeBlock(x, -1, z, 'cobblestone', true);
          }
          if (Math.abs(x + 0.5) < 12 && Math.abs(z + 0.5) < 12 && (x === -12 || x === 11 || z === -12 || z === 11)) {
            this.placeBlock(x, -2, z, 'stone_bricks', true);
          }
        }
      }

      // Dış Kale Surları (y = 1..5), 4 Kemerli Kapı Geçidi, Sıcak Fenerler ve Mazgallar
      for (let i = -21; i <= 20; i++) {
        const isGateway = i >= -3 && i <= 2;
        const isGateFlank = i === -4 || i === 3;

        for (let y = 1; y <= 5; y++) {
          if (isGateway && y <= 4) continue;
          let blockMat = y === 5 ? 'oak_log' : 'stone_bricks';
          if (isGateFlank && y === 3) {
            blockMat = 'lantern';
          }
          this.placeBlock(i, y, -21, blockMat, true);
          this.placeBlock(i, y, 20,  blockMat, true);
          this.placeBlock(-21, y, i, blockMat, true);
          this.placeBlock(20, y, i,  blockMat, true);
        }

        if (!isGateway && (i & 1) === 0) {
          this.placeBlock(i, 6, -21, 'stone_bricks', true);
          this.placeBlock(i, 6, 20,  'stone_bricks', true);
          this.placeBlock(-21, 6, i, 'stone_bricks', true);
          this.placeBlock(20, 6, i,  'stone_bricks', true);
        }
      }

      // Yürünebilir Üst Sur Yolu (y = 5, 2 blok iç genişlik)
      for (let x = -20; x <= 19; x++) {
        for (let z = -20; z <= 19; z++) {
          const onWalkway = x <= -19 || x >= 18 || z <= -19 || z >= 18;
          if (!onWalkway) continue;
          const isStairHole = (z === -19 && x >= -14 && x <= -10) || (z === 18 && x >= 9 && x <= 13);
          if (!isStairHole) {
            this.placeBlock(x, 5, z, 'oak_planks', true);
          }
        }
      }

      // Avludan Üst Surlara Çıkan 2 Taş Merdiven
      for (let step = 0; step < 5; step++) {
        this.placeBlock(-10 - step, 1 + step, -19, 'stone_bricks', true);
        this.placeBlock(9 + step,   1 + step, 18,  'stone_bricks', true);
      }

      // 4 Köşe Kulesi (6x6 taban, y = 1..10)
      const towerCorners = [
        [-21, -21],
        [15, -21],
        [-21, 15],
        [15, 15]
      ];
      towerCorners.forEach(([tx0, tz0]) => {
        for (let dx = 0; dx < 6; dx++) {
          for (let dz = 0; dz < 6; dz++) {
            const x = tx0 + dx;
            const z = tz0 + dz;
            const onEdge = dx === 0 || dx === 5 || dz === 0 || dz === 5;
            const isPillar = (dx === 0 || dx === 5) && (dz === 0 || dz === 5);

            for (let y = 1; y <= 8; y++) {
              const isDoor =
                ((tx0 < 0 && dx === 5) || (tx0 > 0 && dx === 0)) &&
                (dz === 2 || dz === 3) &&
                y <= 2;
              if (onEdge && !isDoor) {
                this.placeBlock(x, y, z, isPillar ? 'oak_log' : 'stone_bricks', true);
              }
            }

            this.placeBlock(x, 9, z, 'oak_planks', true);
            if (onEdge && ((dx + dz) & 1) === 0) {
              this.placeBlock(x, 10, z, 'stone_bricks', true);
            }
          }
        }
      });

      // Merkez Zümrüt Tapınağı Sütunları (4 köşe sütun, sıcak fenerli, açık tavan)
      [[-4, -4], [3, -4], [-4, 3], [3, 3]].forEach(([px, pz]) => {
        for (let y = 1; y <= 5; y++) {
          const mat = y === 5 ? 'oak_log' : (y === 3 ? 'lantern' : 'stone_bricks');
          this.placeBlock(px, y, pz, mat, true);
        }
      });

      // 2 Zümrüt Jeneratörü (Her 50 saniyede 1 Zümrüt, yerde maks. 3)
      [[-7, 0], [6, 0]].forEach(([gx, gz]) => {
        this.placeBlock(gx, 1, gz, 'emerald_block', true);
        this._registerGenerator({
          id: `emerald_${gx}_${gz}`,
          type: 'emerald',
          x: gx + 0.5,
          y: 2.15,
          z: gz + 0.5,
          interval: 50,
          timer: 50,
          maxGround: 3,
          teamId: null,
          labelPrefix: 'Zümrüt',
          labelColor: '#34d399',
          borderColor: '#059669'
        });
      });
    },

    // =========================================================
    // 2. DÖRT SİMETRİK ELMAS ADASI (HER TAKIM ÇİFTİ İÇİN BİR ROTA)
    //    Merkezden ~1.5 kat uzağa taşındı: (±54, ±54) — eski: (±36, ±36)
    //    Kale köşesi → elmas adası ~42 blok, elmas adası → komşu takım adası ~42 blok (dengeli aralıklar)
    // =========================================================
    _buildDiamondIslands() {
      const D = DIAMOND_ISLAND_OFFSET;
      // Pozitif yönde D, negatif yönde -D-1 kullanılır: böylece adaların fiziksel merkezleri
      // tam simetrik olarak (±54.5, ±54.5) olur (blok (x) [x, x+1] aralığını kaplar).
      const coords = [
        [D, D, 1],
        [-D - 1, -D - 1, -1],
        [-D - 1, D, 1],
        [D, -D - 1, -1]
      ];

      coords.forEach(([ix, iz, dirSign]) => {
        for (let dx = -4; dx <= 4; dx++) {
          for (let dz = -4; dz <= 4; dz++) {
            if (Math.abs(dx) + Math.abs(dz) > 6) continue;
            const onRim = Math.abs(dx) === 4 || Math.abs(dz) === 4 || Math.abs(dx) + Math.abs(dz) === 6;
            const hash = Math.abs(dx * 19 + dz * 43);

            let topType = onRim ? 'stone_bricks' : 'grass';
            if (!onRim && hash % 4 === 0) topType = 'mossy_cobblestone';

            // Üst yüzey kenarlara kadar tamamen düz (y = 0)
            this.placeBlock(ix + dx, 0, iz + dz, topType, true);

            if (topType === 'grass' && Math.abs(dx) <= 2 && Math.abs(dz) <= 2 && (dx !== 0 || dz !== 0) && hash % 5 === 0) {
              this.placeBlock(ix + dx, 1, iz + dz, (hash & 1) === 0 ? 'flower_red' : 'flower_yellow', true);
            }

            if (Math.abs(dx) <= 2 && Math.abs(dz) <= 2) {
              this.placeBlock(ix + dx, -1, iz + dz, 'cobblestone', true);
            }
          }
        }

        // Dış köşede atmosferik harabe taş kemer (iç köprü kenarı tamamen düz kalır)
        const archOff = dirSign * 3;
        const p1x = ix + archOff;
        const p1z = iz - dirSign * 1;
        const p2x = ix - dirSign * 1;
        const p2z = iz + archOff;

        this.placeBlock(p1x, 1, p1z, 'mossy_cobblestone', true);
        this.placeBlock(p1x, 2, p1z, 'stone_bricks', true);
        this.placeBlock(p1x, 3, p1z, 'lantern', true);

        this.placeBlock(p2x, 1, p2z, 'stone_bricks', true);
        this.placeBlock(p2x, 2, p2z, 'mossy_cobblestone', true);
        this.placeBlock(p2x, 3, p2z, 'stone_bricks', true);
        this.placeBlock(p2x, 4, p2z, 'mossy_cobblestone', true);

        // Kırık üst kemer taşları
        this.placeBlock(ix + dirSign * 2, 4, iz + dirSign * 1, 'stone_bricks', true);
        this.placeBlock(ix + dirSign * 1, 4, iz + dirSign * 2, 'mossy_cobblestone', true);

        // Elmas Blok Kaidesi ve Elmas Jeneratörü (Her 28 saniyede 1 Elmas, yerde maks. 4)
        this.placeBlock(ix, 1, iz, 'diamond_block', true);
        this._registerGenerator({
          id: `diamond_${ix}_${iz}`,
          type: 'diamond',
          x: ix + 0.5,
          y: 2.15,
          z: iz + 0.5,
          interval: 28,
          timer: 28,
          maxGround: 4,
          teamId: null,
          labelPrefix: 'Elmas',
          labelColor: '#38bdf8',
          borderColor: '#0284c7'
        });
      });
    },

    // =========================================================
    // 3. DÖRT KOMPAKT TAKIM ADASI (16x21 BLOK, MERKEZDEN ~72.5 BLOK UZAKTA, DUVARSIZ)
    //    Kanonik (mavi/+Z) platform z in [62..82], merkez z = 72.5 (eski: [38..58], merkez 48.5 → ~1.5 kat)
    //    Yatak, tüccar, ocak jeneratörü, doğma noktası ve tüm süsler platformla birlikte +24 blok kaydırıldı.
    // =========================================================
    _buildTeamIslands() {
      TEAM_IDS.forEach((teamId) => {
        const cfg = TEAM_CONFIG[teamId];
        const rot = cfg.rot;

        const placeRot = (cx, y, cz, type) => {
          const [rx, rz] = rotateCell(cx, cz, rot);
          this.placeBlock(rx, y, rz, type, true);
        };

        // A. 16x21 Kompakt Ana Ada Platformu (Kanonik: x in [-8..7], z in [62..82], merkez z = 72.5)
        // Dış kenarlar tamamen düz ve duvarsız — her yöne kolay köprü kurulabilir!
        for (let x = -8; x <= 7; x++) {
          for (let z = 62; z <= 82; z++) {
            const isFrontApron = z <= 64 && x >= -2 && x <= 1;
            const isCenterPath = x >= -2 && x <= 1 && z >= 62 && z <= 76;
            const isBedCarpet = x >= -2 && x <= 1 && z >= 70 && z <= 73;
            const isLeftNpcPad = x >= -7 && x <= -5 && z >= 70 && z <= 72;
            const isRightNpcPad = x >= 4 && x <= 6 && z >= 70 && z <= 72;
            const hash = Math.abs(x * 29 + z * 53);

            let surfaceType = 'grass';
            if (isFrontApron || isCenterPath) surfaceType = 'oak_planks';
            else if (isBedCarpet || isLeftNpcPad) surfaceType = `wool_${teamId}`;
            else if (isRightNpcPad) surfaceType = 'wool_white';
            else if (hash % 5 === 0) surfaceType = 'mossy_cobblestone';

            placeRot(x, 0, z, surfaceType);

            // Çim alanlarda küçük voxel çiçek vurguları (ön köprü kenarından uzak)
            if (surfaceType === 'grass' && z >= 65 && z <= 75 && (x <= -4 || x >= 3) && hash % 6 === 0) {
              placeRot(x, 1, z, (hash & 1) === 0 ? 'flower_red' : 'flower_yellow');
            }

            // Alt ada konisi (y = -1 ve y = -2)
            if (x >= -6 && x <= 5 && z >= 64 && z <= 80) {
              if (x === -6 || x === 5 || z === 64 || z === 80) {
                placeRot(x, -1, z, 'dirt');
              }
            }
            if (x >= -4 && x <= 3 && z >= 66 && z <= 78) {
              if (x === -4 || x === 3 || z === 66 || z === 78) {
                placeRot(x, -2, z, 'cobblestone');
              }
            }
          }
        }

        // A2. Ön Köprü Girişinin İki Yanında İnce Uzun Takım Sancak Sütunları (z = 62 ön kenarı tamamen açık)
        [-4, 3].forEach((bx) => {
          placeRot(bx, 1, 63, 'oak_log');
          placeRot(bx, 2, 63, `wool_${teamId}`);
          placeRot(bx, 3, 63, `wool_${teamId}`);
          placeRot(bx, 4, 63, `wool_${teamId}`);
          placeRot(bx, 5, 63, 'lantern');
        });

        // B. Tam 1.0 x 2.0 Blok Yatak (Merkezde, z = 71..72, üzeri tamamen açık gökyüzü)
        const cellFoot = [rotateCell(0, 71, rot)[0], 1, rotateCell(0, 71, rot)[1]];
        const cellHead = [rotateCell(0, 72, rot)[0], 1, rotateCell(0, 72, rot)[1]];
        const bedBuilt = buildBedMesh(teamId, cellFoot, cellHead);
        this.worldGroup.add(bedBuilt.group);

        this.beds[teamId] = {
          teamId,
          alive: true,
          mesh: bedBuilt.group,
          cells: [cellFoot, cellHead],
          minX: bedBuilt.minX,
          minY: bedBuilt.minY,
          minZ: bedBuilt.minZ,
          maxX: bedBuilt.maxX,
          maxY: bedBuilt.maxY,
          maxZ: bedBuilt.maxZ,
          box: new THREE.Box3(
            new THREE.Vector3(bedBuilt.minX, bedBuilt.minY, bedBuilt.minZ),
            new THREE.Vector3(bedBuilt.maxX, bedBuilt.maxY, bedBuilt.maxZ)
          )
        };

        [cellFoot, cellHead].forEach(([bx, by, bz]) => {
          this.blocks.set(keyOf(bx, by, bz), {
            x: bx, y: by, z: bz,
            type: 'bed',
            teamId,
            isMapBlock: true,
            isBed: true,
            mesh: bedBuilt.group
          });
        });

        // C. Yatağın 4 Blok Arkasında Geniş ve Aydınlık Demir/Altın Ocağı (z in [77..80])
        for (let fx = -3; fx <= 2; fx++) {
          for (let fz = 77; fz <= 80; fz++) {
            const isCornerPillar = (fx === -3 || fx === 2) && (fz === 77 || fz === 80);
            if (isCornerPillar) {
              for (let fy = 1; fy <= 3; fy++) {
                // Ön köşe sütunlarında sıcak fener blokları
                const pillarMat = (fz === 77 && fy === 2) ? 'lantern' : 'oak_log';
                placeRot(fx, fy, fz, pillarMat);
              }
            }
            placeRot(fx, 4, fz, 'oak_planks');
          }
        }
        placeRot(-1, 1, 79, 'furnace');
        placeRot(0, 1, 79, 'furnace');

        const [fgx, fgz] = rotatePoint(0, 78.2, rot);
        this._registerGenerator({
          id: `forge_${teamId}`,
          type: 'forge',
          x: fgx,
          y: 1.35,
          z: fgz,
          forgeLevel: 0,
          interval: 2.5,
          timer: 1.0,
          goldInterval: 8.0,
          goldTimer: 4.0,
          emeraldTimer: 14.0,
          maxIron: 16,
          maxGold: 8,
          maxEmerald: 4,
          teamId,
          labelPrefix: null
        });

        // D. Ana Platformun Açık ve Aydınlık Sol/Sağ Yanlarında Tüccar NPC'ler
        const openMerchants = [
          { px: -5.5, pz: 71.5, baseYaw: Math.PI * 0.5,  type: 'item_shop',    title: 'Eşya Marketi' },
          { px: 5.5,  pz: 71.5, baseYaw: -Math.PI * 0.5, type: 'upgrade_shop', title: 'Takım Yükseltmeleri' }
        ];

        openMerchants.forEach((m) => {
          const [nx, nz] = rotatePoint(m.px, m.pz, rot);
          const npcMesh = buildMerchantMesh(m.type, m.title);
          npcMesh.position.set(nx, 1, nz);
          npcMesh.rotation.y = m.baseYaw + rot * Math.PI * 0.5;
          this.worldGroup.add(npcMesh);

          this.npcs.push({
            x: nx,
            y: 1,
            z: nz,
            type: m.type,
            title: m.title,
            teamId,
            mesh: npcMesh
          });
        });

        // E. Takım Doğuş Noktası (Yatak ile ön köprü arasında güvenli alan)
        const [sx, sz] = rotatePoint(0, 67.5, rot);
        this.spawns[teamId] = {
          x: sx,
          y: 1.05,
          z: sz,
          yaw: rot * Math.PI * 0.5
        };
      });
    },

    // =========================================================
    // 4. KAYNAK JENERATÖRLERİ, EŞYA LİMİTLERİ VE OTO-SİLME (45s)
    // =========================================================
    _registerGenerator(cfg) {
      let crystal = null;
      let sprite = null;

      if (cfg.type === 'diamond' || cfg.type === 'emerald') {
        const col = cfg.type === 'diamond' ? 0x22d3ee : 0x10b981;
        const em = cfg.type === 'diamond' ? 0x0e7490 : 0x047857;
        crystal = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.38, 0),
          new THREE.MeshLambertMaterial({ color: col, emissive: em, emissiveIntensity: 0.45 })
        );
        crystal.position.set(cfg.x, cfg.y + 0.35, cfg.z);
        crystal.castShadow = false;
        this.worldGroup.add(crystal);

        sprite = createSpriteLabel(
          `${cfg.labelPrefix}: ${Math.ceil(cfg.timer)}s`,
          cfg.labelColor,
          cfg.borderColor
        );
        sprite.position.set(cfg.x, cfg.y + 1.15, cfg.z);
        this.worldGroup.add(sprite);
      }

      this.generators.push({
        ...cfg,
        crystal,
        sprite
      });
    },

    spawnDroppedItem(type, count, x, y, z, teamId = null) {
      for (let i = 0; i < this.droppedItems.length; i++) {
        const existing = this.droppedItems[i];
        if (existing.type === type && existing.count < 64) {
          const dist = Math.hypot(existing.x - x, existing.y - y, existing.z - z);
          if (dist < 1.35) {
            existing.count += count;
            existing.age = 0;
            return existing;
          }
        }
      }

      // Küresel maksimum 40 yer eşyası sınırı (en eski eşyayı önce kaldır)
      while (this.droppedItems.length >= MAX_GLOBAL_DROPS) {
        let oldestIdx = 0;
        for (let i = 1; i < this.droppedItems.length; i++) {
          if (this.droppedItems[i].age > this.droppedItems[oldestIdx].age) {
            oldestIdx = i;
          }
        }
        const oldest = this.droppedItems[oldestIdx];
        if (oldest && oldest.mesh && oldest.mesh.parent) {
          oldest.mesh.parent.remove(oldest.mesh);
        }
        this.droppedItems.splice(oldestIdx, 1);
      }

      const mesh = createPickupMesh(type, teamId);
      const ox = x + (Math.random() - 0.5) * 0.35;
      const oz = z + (Math.random() - 0.5) * 0.35;
      mesh.position.set(ox, y, oz);
      this.worldGroup.add(mesh);

      const item = {
        id: this._dropIdCounter++,
        type,
        count,
        x: ox,
        y,
        z: oz,
        baseY: y,
        mesh,
        age: 0,
        pickupDelay: 0.25
      };
      this.droppedItems.push(item);
      return item;
    },

    updateGenerators(dt, scene) {
      const targetGroup = this.worldGroup.parent ? this.worldGroup : (scene || this.worldGroup);

      for (let i = 0; i < this.generators.length; i++) {
        const gen = this.generators[i];

        if (gen.crystal) {
          gen.crystal.rotation.y += dt * 1.9;
          gen.crystal.position.y = gen.y + 0.35 + Math.sin(performance.now() * 0.003 + i) * 0.08;
        }

        if (gen.type === 'forge') {
          const teamUpgrades =
            window.BLOK.Game &&
            window.BLOK.Game.teamUpgrades &&
            gen.teamId
              ? window.BLOK.Game.teamUpgrades[gen.teamId]
              : null;
          const rawLevel =
            teamUpgrades && teamUpgrades.forge !== undefined
              ? teamUpgrades.forge
              : gen.forgeLevel;
          const forgeLevel = Math.max(0, Math.min(4, Math.floor(Number(rawLevel) || 0)));
          gen.forgeLevel = forgeLevel;

          // Seviye 0: 1.0x (2.5s / 8s), Seviye 1: 1.5x (+50%), Seviye 2: 2.0x (+100%), Seviye 3: 2.5x (+150%), Seviye 4: 3.0x (+200%)
          const speedMult = 1 + forgeLevel * 0.5;
          const baseIronInterval = gen.interval || 2.5;
          const baseGoldInterval = gen.goldInterval || 8.0;

          const maxIron = gen.maxIron || 16;
          const maxGold = gen.maxGold || 8;
          const maxEmerald = gen.maxEmerald || 4;

          gen.timer -= dt * speedMult;
          if (gen.timer <= 0) {
            gen.timer = baseIronInterval;
            if (this._countNearbyDrops(gen.x, gen.y, gen.z, 'iron', 3.0) < maxIron) {
              this.spawnDroppedItem('iron', 1, gen.x, gen.y, gen.z);
            }
          }

          gen.goldTimer -= dt * speedMult;
          if (gen.goldTimer <= 0) {
            gen.goldTimer = baseGoldInterval;
            if (this._countNearbyDrops(gen.x, gen.y, gen.z, 'gold', 3.0) < maxGold) {
              this.spawnDroppedItem('gold', 1, gen.x, gen.y, gen.z);
            }
          }

          if (forgeLevel >= 3) {
            const emeraldInterval = forgeLevel >= 4 ? 9.0 : 14.0;
            if (typeof gen.emeraldTimer !== 'number' || Number.isNaN(gen.emeraldTimer)) {
              gen.emeraldTimer = emeraldInterval;
            } else if (gen.emeraldTimer > emeraldInterval) {
              gen.emeraldTimer = emeraldInterval;
            }

            gen.emeraldTimer -= dt;
            if (gen.emeraldTimer <= 0) {
              gen.emeraldTimer = emeraldInterval;
              if (this._countNearbyDrops(gen.x, gen.y, gen.z, 'emerald', 3.0) < maxEmerald) {
                this.spawnDroppedItem('emerald', 1, gen.x, gen.y, gen.z);
              }
            }
          } else {
            gen.emeraldTimer = 14.0;
          }
        } else {
          const groundCount = this._countNearbyDrops(gen.x, gen.y, gen.z, gen.type, 2.5);
          if (groundCount >= gen.maxGround) {
            if (gen.sprite) {
              gen.sprite.userData.updateText(`${gen.labelPrefix}: DOLU (${groundCount}/${gen.maxGround})`, '#facc15');
            }
          } else {
            gen.timer -= dt;
            if (gen.timer <= 0) {
              gen.timer = gen.interval;
              this.spawnDroppedItem(gen.type, 1, gen.x, gen.y, gen.z);
            }
            if (gen.sprite) {
              const secs = Math.max(1, Math.ceil(gen.timer));
              gen.sprite.userData.updateText(`${gen.labelPrefix}: ${secs}s`, gen.labelColor);
            }
          }
        }
      }

      const now = performance.now() * 0.003;
      for (let i = this.droppedItems.length - 1; i >= 0; i--) {
        const drop = this.droppedItems[i];
        drop.age += dt;
        if (drop.pickupDelay > 0) drop.pickupDelay = Math.max(0, drop.pickupDelay - dt);

        if (drop.age >= DROP_DESPAWN_SECONDS) {
          if (drop.mesh && drop.mesh.parent) {
            drop.mesh.parent.remove(drop.mesh);
          } else if (drop.mesh) {
            targetGroup.remove(drop.mesh);
          }
          this.droppedItems.splice(i, 1);
          continue;
        }

        drop.mesh.rotation.y += dt * 2.4;
        drop.mesh.position.y = drop.baseY + Math.sin(now + drop.id) * 0.08;
      }
    },

    _countNearbyDrops(x, y, z, type, radius) {
      let total = 0;
      for (let i = 0; i < this.droppedItems.length; i++) {
        const d = this.droppedItems[i];
        if (d.type === type && Math.hypot(d.x - x, d.y - y, d.z - z) <= radius) {
          total += d.count;
        }
      }
      return total;
    }
  };

  window.BLOK.TEAM_CONFIG = TEAM_CONFIG;
  window.BLOK.Map = MapManager;
})();
