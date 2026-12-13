(function () {
  'use strict';
  var errBox = document.getElementById('err');
  window.addEventListener('error', function (e) {
    errBox.style.display = 'block';
    errBox.textContent = 'Terjadi kesalahan: ' + (e.message || e.type);
  });

  /* ============================== dasar ============================== */
  var container = document.getElementById('scene');
  var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7ec8f7);
  scene.fog = new THREE.Fog(0xa8dcf7, 48, 105);

  var camera = new THREE.PerspectiveCamera(46, 1, 0.1, 160);
  var portrait0 = window.innerWidth < window.innerHeight;
  camera.position.set(portrait0 ? 30 : 12.2, portrait0 ? 21 : 9.6, portrait0 ? 15.5 : 13.6);

  var controls = null;
  if (THREE.OrbitControls) {
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.8, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 5;
    controls.maxDistance = 62;
    controls.enablePan = false;
  } else {
    camera.lookAt(0, 0.8, 0);
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.8 ? 56 : 46;
    if (camera.aspect < 0.8) camera.setViewOffset(w, h, 0, Math.floor(h * 0.05), w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', resize);
  resize();

  /* ============================== cahaya cerah ============================== */
  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x9fd08a, 1.05));
  var sun = new THREE.DirectionalLight(0xfff6e0, 2.1);
  sun.position.set(-9, 15, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -15; sun.shadow.camera.right = 15;
  sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
  sun.shadow.camera.far = 45;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  var fill = new THREE.DirectionalLight(0xcfe8ff, 0.5);
  fill.position.set(10, 7, 11);
  scene.add(fill);

  /* ============================== tekstur halus ============================== */
  function canvasTex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function rnd(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  var floorTex = canvasTex(256, 256, function (g) {
    g.fillStyle = '#e9eef4'; g.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 ? '#e2e9f1' : '#eef2f7';
      g.fillRect(x * 64, y * 64, 64, 64);
    }
    g.strokeStyle = '#c9d4e2'; g.lineWidth = 3;
    for (var i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 256); g.stroke();
      g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64); g.stroke();
    }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 3);

  var carpetTex = canvasTex(512, 256, function (g) {
    g.fillStyle = '#2f7fd0'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#3588d8'; rr(g, 14, 14, 484, 228, 22); g.fill();
    g.strokeStyle = '#ffd32a'; g.lineWidth = 7; rr(g, 22, 22, 468, 212, 18); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.10)';
    for (var x = 48; x < 512; x += 48) for (var y = 40; y < 256; y += 40) {
      g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill();
    }
  });

  var skyTex = canvasTex(384, 256, function (g) {
    var grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#5db9f2'); grad.addColorStop(0.65, '#a5dcf7'); grad.addColorStop(1, '#e3f5ff');
    g.fillStyle = grad; g.fillRect(0, 0, 384, 256);
    g.fillStyle = '#ffd93b'; g.beginPath(); g.arc(322, 48, 27, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffe98a'; g.beginPath(); g.arc(322, 48, 19, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    [[70, 52], [180, 36], [262, 78]].forEach(function (p) {
      g.beginPath();
      g.arc(p[0], p[1], 20, 0, Math.PI * 2);
      g.arc(p[0] + 24, p[1] + 4, 16, 0, Math.PI * 2);
      g.arc(p[0] - 24, p[1] + 5, 15, 0, Math.PI * 2);
      g.fill();
    });
    var r = rnd(99);
    var cols = ['#8fb6d9', '#a9c8e2', '#7ba7cf', '#bcd6ec'];
    var x = -6;
    while (x < 384) {
      var bw = 34 + r() * 42, bh = 62 + r() * 96;
      g.fillStyle = cols[Math.floor(r() * 4)];
      rr(g, x, 256 - bh, bw, bh + 8, 6); g.fill();
      g.fillStyle = '#fff3b0';
      for (var wy = 256 - bh + 12; wy < 240; wy += 18)
        for (var wx = x + 8; wx < x + bw - 10; wx += 15)
          if (r() > 0.4) { rr(g, wx, wy, 8, 10, 2); g.fill(); }
      x += bw + 7;
    }
  });

  var signTex = canvasTex(1024, 128, function (g) {
    g.clearRect(0, 0, 1024, 128);
    g.fillStyle = '#1b6fd1'; rr(g, 8, 10, 1008, 108, 34); g.fill();
    g.fillStyle = '#2f8fe8'; rr(g, 8, 10, 1008, 52, 34); g.fill();
    /* ikon headset */
    g.strokeStyle = '#ffffff'; g.lineWidth = 15; g.lineCap = 'round';
    g.beginPath(); g.arc(96, 74, 38, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
    g.fillStyle = '#ffd32a';
    rr(g, 46, 66, 24, 40, 10); g.fill();
    rr(g, 122, 66, 24, 40, 10); g.fill();
    g.strokeStyle = '#ffd32a'; g.lineWidth = 11;
    g.beginPath(); g.moveTo(134, 102); g.quadraticCurveTo(128, 122, 100, 120); g.stroke();
    g.fillStyle = '#ffffff';
    g.font = '700 66px Fredoka, Nunito, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('RAYL CALL CENTER', 572, 68);
  });

  var boardTex = canvasTex(512, 320, function (g) {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#21304a'; g.font = '700 34px Fredoka, sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText('Target Hari Ini', 28, 48);
    g.fillStyle = '#ff4757'; rr(g, 28, 62, 150, 10, 5); g.fill();
    var bars = [70, 110, 88, 140, 122, 168];
    var cols = ['#1b9bf0', '#a55eea', '#ffa502', '#2ecc71', '#ff6b9d', '#ff4757'];
    bars.forEach(function (bh, i) {
      g.fillStyle = cols[i];
      rr(g, 36 + i * 52, 282 - bh, 36, bh, 8); g.fill();
    });
    g.fillStyle = '#c9d4e2'; g.fillRect(28, 282, 330, 5);
    g.strokeStyle = '#ff4757'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(46, 226); g.lineTo(140, 182); g.lineTo(232, 198); g.lineTo(332, 118); g.stroke();
    g.fillStyle = '#ffd32a'; rr(g, 392, 34, 96, 96, 10); g.fill();
    g.fillStyle = '#7a5c00'; g.font = '800 21px Nunito, sans-serif';
    g.fillText('SLA', 412, 72); g.fillText('95%+', 408, 102);
    g.fillStyle = '#a8f0c6'; rr(g, 392, 152, 96, 96, 10); g.fill();
    g.fillStyle = '#14663c';
    g.fillText('AHT', 414, 190); g.fillText('< 4 mnt', 402, 220);
  });

  var posterTex = canvasTex(256, 340, function (g) {
    g.fillStyle = '#21304a'; g.fillRect(0, 0, 256, 340);
    g.fillStyle = '#ffd32a'; g.font = '700 42px Fredoka, sans-serif'; g.textAlign = 'center';
    g.fillText('SEMANGAT!', 128, 66);
    g.fillStyle = '#ff6b9d'; g.font = '700 27px Fredoka, sans-serif';
    g.fillText('Senyum terdengar', 128, 112);
    g.fillText('di telepon', 128, 148);
    /* headset besar */
    g.strokeStyle = '#ffffff'; g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath(); g.arc(128, 238, 58, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
    g.fillStyle = '#2ecc71';
    rr(g, 52, 222, 34, 58, 13); g.fill();
    rr(g, 170, 222, 34, 58, 13); g.fill();
    g.strokeStyle = '#2ecc71'; g.lineWidth = 13;
    g.beginPath(); g.moveTo(187, 276); g.quadraticCurveTo(180, 308, 138, 306); g.stroke();
    g.fillStyle = '#ffd32a'; g.beginPath(); g.arc(132, 306, 11, 0, Math.PI * 2); g.fill();
  });

  /* ============================== material & helper ============================== */
  function mat(color, rough) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough == null ? 0.42 : rough, metalness: 0.0 });
  }
  function box(w, h, d, material, x, y, z, parent) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    (parent || scene).add(m);
    return m;
  }
  function cyl(rt, rb, h, material, x, y, z, parent, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 18), material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    (parent || scene).add(m);
    return m;
  }
  function ball(r, material, x, y, z, parent) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), material);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true; m.receiveShadow = true;
    (parent || scene).add(m);
    return m;
  }

  /* ============================== baseplate ala Roblox ============================== */
  var ROOM = { x: 9.2, z: 5.4, h: 5.0 };
  var base = box(25.5, 0.42, 17.5, mat(0x5cb85c, 0.6), 0, -0.56, 0);
  base.castShadow = false;
  box(25.5, 0.16, 17.5, mat(0x4da34d, 0.6), 0, -0.82, 0).castShadow = false;

  /* studs di sekeliling ruangan */
  (function studs() {
    var geo = new THREE.CylinderGeometry(0.15, 0.15, 0.09, 14);
    var positions = [];
    for (var x = -12; x <= 12.01; x += 0.8)
      for (var z = -8; z <= 8.01; z += 0.8)
        if (Math.abs(x) > ROOM.x + 0.55 || Math.abs(z) > ROOM.z + 0.55)
          positions.push([x, z]);
    var inst = new THREE.InstancedMesh(geo, mat(0x67c467, 0.55), positions.length);
    var dummy = new THREE.Object3D();
    positions.forEach(function (p, i) {
      dummy.position.set(p[0], -0.305, p[1]);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    });
    inst.receiveShadow = true;
    scene.add(inst);
  })();

  /* awan blocky + pohon kubus */
  var clouds = [];
  function cloud(x, y, z, s) {
    var g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); scene.add(g);
    var cm = new THREE.MeshBasicMaterial({ color: 0xf7fcff });
    [[0, 0, 0, 2.4, 0.85, 1.3], [-1.25, -0.12, 0.1, 1.4, 0.65, 1.1],
     [1.25, -0.1, -0.05, 1.5, 0.7, 1.15], [0.3, 0.42, 0, 1.4, 0.7, 1.1]].forEach(function (p) {
      var b = box(p[3], p[4], p[5], cm, p[0], p[1], p[2], g);
      b.castShadow = false; b.receiveShadow = false;
    });
    clouds.push(g);
    return g;
  }
  cloud(-11, 8.6, -9, 1.15); cloud(6, 9.8, -11, 1.4); cloud(13.5, 7.8, -6, 0.95);
  cloud(-15, 10.5, -3, 1.25); cloud(0, 11.5, -13, 1.6);

  function tree(x, z, s) {
    var g = new THREE.Group(); g.position.set(x, -0.35, z); g.scale.setScalar(s); scene.add(g);
    box(0.42, 1.5, 0.42, mat(0x8a5a33, 0.7), 0, 0.75, 0, g);
    var greens = [0x3fae4a, 0x4cbf57, 0x359544];
    [[0, 2.15, 0, 1.7], [-0.55, 1.65, 0.2, 1.05], [0.55, 1.7, -0.15, 1.1], [0, 2.95, 0, 1.05]]
      .forEach(function (p, i) {
        box(p[3], p[3], p[3], mat(greens[i % 3], 0.65), p[0], p[1], p[2], g).rotation.y = i * 0.5;
      });
    return g;
  }
  tree(-11.4, -6.9, 1.05); tree(11.5, -6.7, 0.9); tree(-11.6, 6.8, 0.85); tree(11.6, 6.9, 1.1);
  /* balok warna-warni di baseplate */
  [[-11, 3.4, 0xff4757, 0.4], [11.1, 2.6, 0xffd32a, -0.3], [-10.6, -3.2, 0x1b9bf0, 0.9], [10.8, -3.6, 0xa55eea, 0.2]]
    .forEach(function (p) {
      var b = box(0.85, 0.85, 0.85, mat(p[2], 0.45), p[0], 0.08, p[1]);
      b.rotation.y = p[3];
    });

  /* ============================== ruangan ============================== */
  var slabSide = mat(0x3f8fd2, 0.5);
  var floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 });
  var slab = new THREE.Mesh(new THREE.BoxGeometry(ROOM.x * 2 + 0.5, 0.35, ROOM.z * 2 + 0.5),
    [slabSide, slabSide, floorMat, slabSide, slabSide, slabSide]);
  slab.position.y = -0.175; slab.receiveShadow = true;
  scene.add(slab);

  var wallMat = mat(0xf4f8fc, 0.8);
  var backWall = box(ROOM.x * 2 + 0.5, ROOM.h, 0.25, wallMat, 0, ROOM.h / 2, -ROOM.z - 0.12);
  backWall.castShadow = false;
  var leftWall = box(0.25, ROOM.h, ROOM.z * 2 + 0.5, wallMat, -ROOM.x - 0.12, ROOM.h / 2, 0);
  leftWall.castShadow = false;
  /* lis warna cerah */
  box(ROOM.x * 2 + 0.5, 0.34, 0.07, mat(0x1b9bf0), 0, 0.17, -ROOM.z + 0.02).castShadow = false;
  box(0.07, 0.34, ROOM.z * 2 + 0.5, mat(0x1b9bf0), -ROOM.x + 0.02, 0.17, 0).castShadow = false;
  box(ROOM.x * 2 + 0.5, 0.2, 0.32, mat(0xffd32a), 0, ROOM.h - 0.1, -ROOM.z - 0.12).castShadow = false;
  box(0.32, 0.2, ROOM.z * 2 + 0.5, mat(0xffd32a), -ROOM.x - 0.12, ROOM.h - 0.1, 0).castShadow = false;
  box(ROOM.x * 2 + 0.5, 0.16, 0.05, mat(0xff6b9d), 0, 1.32, -ROOM.z + 0.01).castShadow = false;

  var rug = new THREE.Mesh(new THREE.BoxGeometry(17.6, 0.035, 6.1),
    new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.85 }));
  rug.position.set(0, 0.018, 0); rug.receiveShadow = true;
  scene.add(rug);

  /* papan nama */
  var sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.8),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
  sign.position.set(0, 4.48, -ROOM.z + 0.03);
  scene.add(sign);

  /* jendela */
  function windowUnit(cx) {
    var g = new THREE.Group(); g.position.set(cx, 2.8, -ROOM.z + 0.02); scene.add(g);
    var frame = mat(0xffffff, 0.35);
    var glass = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 2.0),
      new THREE.MeshBasicMaterial({ map: skyTex }));
    glass.position.z = 0.01; g.add(glass);
    box(3.48, 0.13, 0.09, frame, 0, 1.05, 0.03, g); box(3.48, 0.13, 0.09, frame, 0, -1.05, 0.03, g);
    box(0.13, 2.22, 0.09, frame, -1.7, 0, 0.03, g); box(0.13, 2.22, 0.09, frame, 1.7, 0, 0.03, g);
    box(0.08, 2.0, 0.07, frame, 0, 0, 0.03, g); box(3.3, 0.08, 0.07, frame, 0, 0, 0.03, g);
    box(3.65, 0.09, 0.26, frame, 0, -1.15, 0.09, g);
    cyl(0.11, 0.085, 0.17, mat(0xff7b54), -1.15, -1.02, 0.12, g, 12);
    ball(0.15, mat(0x3fae4a, 0.6), -1.15, -0.84, 0.12, g);
    cyl(0.11, 0.085, 0.17, mat(0x1b9bf0), 1.2, -1.02, 0.12, g, 12);
    ball(0.14, mat(0x4cbf57, 0.6), 1.2, -0.85, 0.12, g);
  }
  windowUnit(-6.85); windowUnit(6.85);

  /* wallboard antrian (dinamis) */
  var wbCanvas = document.createElement('canvas'); wbCanvas.width = 640; wbCanvas.height = 256;
  var wbCtx = wbCanvas.getContext('2d');
  var wbTex = new THREE.CanvasTexture(wbCanvas);
  wbTex.colorSpace = THREE.SRGBColorSpace;
  wbTex.magFilter = THREE.LinearFilter; wbTex.minFilter = THREE.LinearMipmapLinearFilter;
  var wbGroup = new THREE.Group(); wbGroup.position.set(0, 2.95, -ROOM.z + 0.05); scene.add(wbGroup);
  box(5.5, 2.3, 0.1, mat(0x21304a, 0.35), 0, 0, 0, wbGroup);
  var wbPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.12),
    new THREE.MeshBasicMaterial({ map: wbTex }));
  wbPlane.position.z = 0.06; wbGroup.add(wbPlane);

  var queueVal = 4, slaVal = 96, ahtSec = 214;
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
  function drawWallboard(nCall, nReady) {
    var g = wbCtx;
    g.fillStyle = '#16233a'; g.fillRect(0, 0, 640, 256);
    g.fillStyle = '#1e3357'; g.fillRect(0, 0, 640, 52);
    g.fillStyle = '#ffffff'; g.font = '700 30px Fredoka, sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('WALLBOARD', 24, 28);
    g.fillStyle = '#ff4757'; g.beginPath(); g.arc(596, 26, 11, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.font = '800 17px Nunito, sans-serif'; g.textAlign = 'right';
    g.fillText('LIVE', 576, 28);
    var cells = [
      { label: 'ANTRIAN', value: String(queueVal), color: queueVal >= 6 ? '#ff4757' : '#ffd32a' },
      { label: 'ON CALL', value: nCall + '/12', color: '#ff6b9d' },
      { label: 'READY', value: String(nReady), color: '#2ecc71' },
      { label: 'SLA', value: slaVal + '%', color: '#4cc9f0' }
    ];
    cells.forEach(function (c, i) {
      var x = 20 + i * 154;
      g.fillStyle = '#213a5f'; rr(g, x, 72, 140, 118, 16); g.fill();
      g.fillStyle = '#9fc3e8'; g.font = '800 19px Nunito, sans-serif'; g.textAlign = 'center';
      g.fillText(c.label, x + 70, 100);
      g.fillStyle = c.color; g.font = '700 54px Fredoka, sans-serif';
      g.fillText(c.value, x + 70, 152);
    });
    g.fillStyle = '#9fc3e8'; g.font = '800 21px Nunito, sans-serif'; g.textAlign = 'left';
    g.fillText('Rata-rata durasi call (AHT): ' + fmtTime(ahtSec), 24, 224);
    g.textAlign = 'right';
    g.fillText(queueVal >= 6 ? 'Antrian tinggi!' : 'Antrian terkendali', 616, 224);
    wbTex.needsUpdate = true;
  }

  /* jam dinding */
  var clockGroup = new THREE.Group(); clockGroup.position.set(-4.35, 4.35, -ROOM.z + 0.07); scene.add(clockGroup);
  var clockFace = cyl(0.42, 0.42, 0.08, mat(0xffffff, 0.35), 0, 0, 0, clockGroup, 28);
  clockFace.rotation.x = Math.PI / 2;
  var clockRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 32), mat(0xff4757, 0.4));
  clockRim.position.z = 0.03; clockGroup.add(clockRim);
  for (var ci = 0; ci < 12; ci++) {
    var ca = ci / 12 * Math.PI * 2;
    box(0.04, 0.1, 0.02, mat(0x21304a), Math.sin(ca) * 0.32, Math.cos(ca) * 0.32, 0.05, clockGroup)
      .rotation.z = -ca;
  }
  var hourHand = new THREE.Group(); hourHand.position.z = 0.07; clockGroup.add(hourHand);
  box(0.055, 0.22, 0.02, mat(0x21304a), 0, 0.09, 0, hourHand);
  var minHand = new THREE.Group(); minHand.position.z = 0.085; clockGroup.add(minHand);
  box(0.04, 0.33, 0.02, mat(0x1b9bf0), 0, 0.14, 0, minHand);
  ball(0.045, mat(0xff4757), 0, 0, 0.09, clockGroup);

  /* AC */
  var ac = new THREE.Group(); ac.position.set(4.5, 4.42, -ROOM.z + 0.2); scene.add(ac);
  box(1.6, 0.44, 0.32, mat(0xffffff, 0.35), 0, 0, 0, ac);
  for (var ai = 0; ai < 4; ai++) box(1.42, 0.04, 0.02, mat(0xc9d4e2), 0, -0.11 + ai * 0.075, 0.17, ac);
  box(0.09, 0.06, 0.02, new THREE.MeshBasicMaterial({ color: 0x2ecc71 }), 0.65, 0.14, 0.17, ac);

  /* poster dinding kiri */
  var poster = new THREE.Group();
  poster.position.set(-ROOM.x + 0.05, 2.95, 3.55); poster.rotation.y = Math.PI / 2; scene.add(poster);
  box(1.15, 1.53, 0.06, mat(0xffffff, 0.4), 0, 0, 0, poster);
  var posterPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.43),
    new THREE.MeshBasicMaterial({ map: posterTex }));
  posterPlane.position.z = 0.04; poster.add(posterPlane);

  /* whiteboard area huddle */
  var board = new THREE.Group();
  board.position.set(-ROOM.x + 0.07, 2.5, 0); board.rotation.y = Math.PI / 2; scene.add(board);
  box(3.3, 2.05, 0.07, mat(0xd7e3ee, 0.4), 0, 0, 0, board);
  var boardPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.14, 1.9),
    new THREE.MeshBasicMaterial({ map: boardTex }));
  boardPlane.position.z = 0.045; board.add(boardPlane);
  box(3.3, 0.07, 0.16, mat(0xb9cbdf), 0, -1.06, 0.06, board);
  box(0.26, 0.06, 0.06, mat(0xff4757), -0.8, -1.0, 0.09, board);
  box(0.26, 0.06, 0.06, mat(0x21304a), -0.4, -1.0, 0.09, board);

  /* rak + tanaman + sofa + printer */
  var shelf = new THREE.Group(); shelf.position.set(-8.35, 0, -4.85); scene.add(shelf);
  var shelfMat = mat(0xffa502, 0.5);
  box(0.09, 1.9, 0.55, shelfMat, -0.58, 0.95, 0, shelf);
  box(0.09, 1.9, 0.55, shelfMat, 0.58, 0.95, 0, shelf);
  [0.06, 0.68, 1.3, 1.9].forEach(function (y) { box(1.25, 0.08, 0.55, shelfMat, 0, y, 0, shelf); });
  var bookCols = [0xff4757, 0x1b9bf0, 0xffd32a, 0x2ecc71, 0xa55eea, 0xff6b9d, 0xff7b54];
  var br = rnd(31);
  [0.1, 0.72, 1.34].forEach(function (baseY) {
    var bx = -0.48;
    while (bx < 0.38) {
      var bw = 0.08 + br() * 0.06, bh = 0.34 + br() * 0.18;
      if (br() > 0.85) { bx += 0.15; continue; }
      box(bw, bh, 0.36, mat(bookCols[Math.floor(br() * bookCols.length)]), bx + bw / 2, baseY + bh / 2, 0, shelf);
      bx += bw + 0.02;
    }
  });

  var plants = [];
  function plant(x, z, s) {
    var g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); scene.add(g);
    cyl(0.27, 0.21, 0.44, mat(0xff7b54), 0, 0.22, 0, g, 14);
    cyl(0.05, 0.07, 0.5, mat(0x8a5a33, 0.7), 0, 0.64, 0, g, 8);
    var leaves = new THREE.Group(); leaves.position.y = 0.88; g.add(leaves);
    var greens = [0x3fae4a, 0x4cbf57, 0x359544];
    [[0, 0.36, 0, 0.42], [-0.3, 0.12, 0.1, 0.32], [0.3, 0.16, -0.08, 0.34],
     [0.05, 0.1, 0.3, 0.3], [-0.08, 0.62, -0.14, 0.3]].forEach(function (p, i) {
      ball(p[3], mat(greens[i % 3], 0.6), p[0], p[1], p[2], leaves);
    });
    plants.push(leaves);
    return g;
  }
  plant(-3.55, -4.8, 1.1); plant(3.55, -4.8, 1.1);
  plant(-8.55, 4.7, 0.95); plant(6.1, 4.85, 0.9);

  var sofa = new THREE.Group(); sofa.position.set(-6.55, 0, 4.72); sofa.rotation.y = Math.PI; scene.add(sofa);
  var sofaMat = mat(0x1b9bf0, 0.65);
  box(2.5, 0.44, 0.98, sofaMat, 0, 0.34, 0, sofa);
  box(2.5, 0.8, 0.26, sofaMat, 0, 0.78, 0.4, sofa);
  box(0.28, 0.66, 0.98, sofaMat, -1.24, 0.58, 0, sofa);
  box(0.28, 0.66, 0.98, sofaMat, 1.24, 0.58, 0, sofa);
  box(0.52, 0.44, 0.15, mat(0xffd32a, 0.7), -0.72, 0.74, 0.22, sofa).rotation.x = -0.18;
  box(0.52, 0.44, 0.15, mat(0xff6b9d, 0.7), 0.68, 0.74, 0.22, sofa).rotation.x = -0.18;
  var coffee = new THREE.Group(); coffee.position.set(-6.55, 0, 3.95); scene.add(coffee);
  box(1.35, 0.08, 0.68, mat(0xffffff, 0.4), 0, 0.44, 0, coffee);
  [[-0.58, -0.26], [0.58, -0.26], [-0.58, 0.26], [0.58, 0.26]].forEach(function (p) {
    box(0.08, 0.44, 0.08, mat(0xffa502), p[0], 0.22, p[1], coffee);
  });
  box(0.42, 0.05, 0.32, mat(0xff4757), -0.26, 0.51, 0, coffee).rotation.y = 0.3;
  cyl(0.065, 0.055, 0.11, mat(0xffffff, 0.35), 0.32, 0.54, 0.1, coffee, 12);

  var printer = new THREE.Group(); printer.position.set(7.95, 0, 4.55); printer.rotation.y = -0.45; scene.add(printer);
  box(0.98, 0.76, 0.72, mat(0xd7e3ee, 0.45), 0, 0.38, 0, printer);
  box(0.88, 0.34, 0.64, mat(0xffffff, 0.4), 0, 0.93, 0, printer);
  box(0.62, 0.06, 0.42, mat(0x21304a, 0.4), 0, 1.12, 0, printer);
  var printPaper = box(0.44, 0.02, 0.56, mat(0xffffff, 0.6), 0, 1.03, 0.44, printer);
  printPaper.rotation.x = 0.35;
  box(0.08, 0.06, 0.02, new THREE.MeshBasicMaterial({ color: 0x2ecc71 }), 0.31, 1.01, 0.33, printer);

  /* ============================== dispenser / pantry ============================== */
  var DISP = { x: 8.35, z: -4.55, standX: 8.35, standZ: -3.42 };
  var dispenser = new THREE.Group(); dispenser.position.set(DISP.x, 0, DISP.z); scene.add(dispenser);
  box(0.82, 1.28, 0.74, mat(0xffffff, 0.35), 0, 0.64, 0, dispenser);
  box(0.7, 0.52, 0.04, mat(0xdff2ff, 0.4), 0, 0.94, 0.38, dispenser);
  box(0.54, 0.36, 0.03, mat(0x21304a, 0.4), 0, 0.43, 0.38, dispenser);
  var gallonMat = new THREE.MeshStandardMaterial({
    color: 0x4cc3f7, roughness: 0.12, transparent: true, opacity: 0.68
  });
  cyl(0.31, 0.31, 0.64, gallonMat, 0, 1.62, 0, dispenser, 20);
  cyl(0.13, 0.25, 0.19, gallonMat, 0, 2.03, 0, dispenser, 16);
  cyl(0.1, 0.1, 0.11, mat(0x1273b5), 0, 2.16, 0, dispenser, 12);
  var bubbles = [];
  for (var bi = 0; bi < 7; bi++) {
    var bub = ball(0.035, new THREE.MeshBasicMaterial({ color: 0xeaf7ff, transparent: true, opacity: 0.9 }),
      (Math.random() - 0.5) * 0.36, 1.36 + Math.random() * 0.5, (Math.random() - 0.5) * 0.36, dispenser);
    bub.castShadow = false;
    bubbles.push(bub);
  }
  [[-0.17, 0xff4757], [0.17, 0x1b9bf0]].forEach(function (t) {
    box(0.14, 0.17, 0.13, mat(t[1], 0.35), t[0], 1.1, 0.43, dispenser);
    box(0.08, 0.11, 0.08, mat(0xb9cbdf, 0.3), t[0], 0.98, 0.45, dispenser);
  });
  box(0.58, 0.04, 0.22, mat(0xb9cbdf, 0.35), 0, 0.74, 0.43, dispenser);
  cyl(0.095, 0.075, 0.36, mat(0xffffff, 0.35), -0.56, 1.46, 0.08, dispenser, 12);
  cyl(0.25, 0.2, 0.56, mat(0xffa502), -0.62, 0.28, 0.42, dispenser, 14);
  var waterStream = cyl(0.02, 0.02, 0.26,
    new THREE.MeshBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.9 }),
    0.17, 0.84, 0.45, dispenser, 8);
  waterStream.visible = false; waterStream.castShadow = false;

  /* ============================== meja agent ============================== */
  var COLS = [-6.9, -4.15, -1.4, 1.4, 4.15, 6.9];
  var deskTopMat = mat(0xffffff, 0.38);
  var deskLegMat = mat(0x8fa6bd, 0.4);
  var chairCols = [0xff4757, 0x1b9bf0, 0x2ecc71, 0xffa502, 0xa55eea, 0xff6b9d,
                   0x00b8a9, 0xff7b54, 0x4361ee, 0xe84393, 0x20bf6b, 0xf7b731];
  var screens = [];

  function makeScreen(theme, idx) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 160;
    var tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    var s = { canvas: c, ctx: c.getContext('2d'), tex: tex, theme: theme, idx: idx, emp: null };
    screens.push(s);
    return s;
  }
  var MODE_UI = {
    ready:   { label: 'READY',       color: '#2ecc71' },
    ring:    { label: 'PANGGILAN MASUK', color: '#ffa502' },
    call:    { label: 'ON CALL',     color: '#ff4757' },
    acw:     { label: 'WRAP-UP',     color: '#f7b731' },
    help:    { label: 'ESKALASI',    color: '#a55eea' },
    stretch: { label: 'ISTIRAHAT SINGKAT', color: '#1b9bf0' },
    sip:     { label: 'READY',       color: '#2ecc71' },
    away:    { label: 'TIDAK DI MEJA', color: '#8fa6bd' }
  };
  function drawScreen(s, t) {
    var g = s.ctx, emp = s.emp;
    var mode = emp ? (emp.state === 'work' ? emp.mode : 'away') : 'ready';
    var ui = MODE_UI[mode] || MODE_UI.ready;
    g.fillStyle = '#f2f6fb'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = s.theme; g.fillRect(0, 0, 256, 30);
    g.fillStyle = '#ffffff'; g.font = '700 16px Fredoka, sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('CRM Agent', 12, 16);
    g.fillStyle = ui.color; rr(g, 140, 6, 104, 19, 9); g.fill();
    g.fillStyle = '#ffffff'; g.font = '800 11px Nunito, sans-serif'; g.textAlign = 'center';
    g.fillText(ui.label, 192, 16);
    /* profil pelanggan */
    g.fillStyle = '#ffffff'; rr(g, 10, 40, 104, 110, 10); g.fill();
    g.fillStyle = '#dbeafe'; g.beginPath(); g.arc(62, 74, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = s.theme; g.beginPath(); g.arc(62, 68, 10, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(62, 92, 15, Math.PI, Math.PI * 2); g.fill();
    g.fillStyle = '#c9d4e2';
    rr(g, 30, 106, 64, 8, 4); g.fill();
    rr(g, 40, 121, 44, 8, 4); g.fill();
    rr(g, 34, 136, 56, 8, 4); g.fill();
    /* panel kanan: timer / gelombang suara / catatan */
    g.fillStyle = '#ffffff'; rr(g, 124, 40, 122, 110, 10); g.fill();
    if (mode === 'call' || mode === 'help') {
      g.fillStyle = '#21304a'; g.font = '700 30px Fredoka, sans-serif'; g.textAlign = 'center';
      g.fillText(fmtTime(emp ? emp.modeElapsed : 0), 185, 68);
      for (var i = 0; i < 9; i++) {
        var h = 8 + Math.abs(Math.sin(t * 6 + i * 1.3 + s.idx)) * 26;
        g.fillStyle = i % 2 ? '#ff6b9d' : '#ff4757';
        rr(g, 140 + i * 11, 112 - h / 2, 7, h, 3); g.fill();
      }
    } else if (mode === 'ring') {
      var pulse = 1 + Math.sin(t * 10) * 0.12;
      g.save(); g.translate(185, 82); g.scale(pulse, pulse);
      g.fillStyle = '#ffa502'; g.beginPath(); g.arc(0, 0, 27, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff'; g.font = '700 26px Fredoka, sans-serif'; g.textAlign = 'center';
      g.fillText('!', 0, 2);
      g.restore();
      g.fillStyle = '#8a5a00'; g.font = '800 14px Nunito, sans-serif'; g.textAlign = 'center';
      g.fillText('Pelanggan menunggu…', 185, 132);
    } else if (mode === 'acw') {
      g.fillStyle = '#21304a'; g.font = '800 14px Nunito, sans-serif'; g.textAlign = 'left';
      g.fillText('Catatan tiket', 136, 58);
      var rows = 3 + (Math.floor(t * 1.4 + s.idx) % 3);
      for (var r2 = 0; r2 < rows; r2++) {
        g.fillStyle = '#d7e3ee';
        rr(g, 136, 72 + r2 * 17, 62 + ((s.idx * 13 + r2 * 29) % 36), 9, 4); g.fill();
      }
      g.fillStyle = '#2ecc71'; rr(g, 136, 126, 62, 17, 8); g.fill();
      g.fillStyle = '#ffffff'; g.font = '800 11px Nunito, sans-serif'; g.textAlign = 'center';
      g.fillText('SIMPAN', 167, 135);
    } else {
      g.fillStyle = '#21304a'; g.font = '700 20px Fredoka, sans-serif'; g.textAlign = 'center';
      g.fillText(mode === 'ready' || mode === 'sip' ? 'Siap menerima' : '—', 185, 72);
      g.fillStyle = '#7d8ea6'; g.font = '800 13px Nunito, sans-serif';
      g.fillText(mode === 'away' ? 'Agent sedang pergi' : 'panggilan berikutnya', 185, 98);
      g.fillStyle = ui.color; g.beginPath(); g.arc(185, 126, 9, 0, Math.PI * 2); g.fill();
    }
    s.tex.needsUpdate = true;
  }
  var screenThemes = ['#1b6fd1', '#7d3fc4', '#0e9f8a', '#e84393'];

  /* partisi kubikel */
  var partitionMat = new THREE.MeshStandardMaterial({
    color: 0xcfe4f7, roughness: 0.35, transparent: true, opacity: 0.82
  });
  var spine = box(16.7, 0.5, 0.12, partitionMat, 0, 1.08, 0);
  spine.castShadow = false;
  box(16.7, 0.07, 0.17, mat(0x1b9bf0), 0, 1.36, 0).castShadow = false;
  [-8.28, -5.525, -2.775, 0, 2.775, 5.525, 8.28].forEach(function (x) {
    var p = box(0.09, 0.5, 2.3, partitionMat, x, 1.08, 0);
    p.castShadow = false;
    box(0.14, 0.07, 2.3, mat(0xffd32a), x, 1.36, 0).castShadow = false;
  });

  function buildDesk(x, side, idx) {
    var g = new THREE.Group(); scene.add(g);
    var deskZ = side * 0.56;
    box(2.3, 0.09, 1.06, deskTopMat, x, 0.79, deskZ, g);
    box(2.3, 0.07, 0.06, mat(chairCols[idx]), x, 0.72, deskZ + side * 0.52, g);
    [[-1.02, -0.42], [1.02, -0.42], [-1.02, 0.42], [1.02, 0.42]].forEach(function (p) {
      box(0.09, 0.75, 0.09, deskLegMat, x + p[0], 0.375, deskZ + p[1], g);
    });
    box(0.54, 0.54, 0.82, mat(0xe8f0fa, 0.5), x + (idx % 2 ? -0.8 : 0.8), 0.46, deskZ, g);
    box(0.4, 0.045, 0.03, deskLegMat, x + (idx % 2 ? -0.8 : 0.8), 0.62, deskZ + side * 0.42, g);
    box(0.4, 0.045, 0.03, deskLegMat, x + (idx % 2 ? -0.8 : 0.8), 0.4, deskZ + side * 0.42, g);

    /* monitor CRM */
    var mon = new THREE.Group();
    mon.position.set(x - 0.14, 0.84, side * 0.3);
    mon.rotation.y = side < 0 ? 0 : Math.PI;
    g.add(mon);
    box(0.36, 0.04, 0.26, mat(0x21304a, 0.35), 0, 0.02, 0, mon);
    box(0.09, 0.32, 0.07, mat(0x21304a, 0.35), 0, 0.19, -0.04, mon);
    box(1.0, 0.62, 0.06, mat(0x21304a, 0.35), 0, 0.48, 0, mon);
    var scr = makeScreen(screenThemes[idx % 4], idx);
    var scrPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.54),
      new THREE.MeshBasicMaterial({ map: scr.tex }));
    scrPlane.position.set(0, 0.48, -0.033); scrPlane.rotation.y = Math.PI;
    mon.add(scrPlane);
    /* sticky notes di monitor */
    box(0.13, 0.13, 0.015, mat(0xffd32a, 0.7), 0.42, 0.66, -0.04, mon).rotation.z = 0.12;
    box(0.13, 0.13, 0.015, mat(0xff9ecb, 0.7), 0.42, 0.48, -0.04, mon).rotation.z = -0.1;

    /* keyboard + mouse + telepon */
    var kb = box(0.76, 0.04, 0.28, mat(0xffffff, 0.4), x - 0.14, 0.855, side * 0.8, g);
    kb.rotation.y = (idx % 3 - 1) * 0.04;
    for (var kr = 0; kr < 3; kr++)
      box(0.66, 0.014, 0.05, mat(0xc9d4e2, 0.45), x - 0.14, 0.878, side * 0.8 + (kr - 1) * 0.075, g);
    ball(0.065, mat(chairCols[idx], 0.35), x + 0.4, 0.86, side * 0.8, g).scale.y = 0.62;
    var phone = box(0.34, 0.07, 0.46, mat(0x21304a, 0.4), x + 0.82, 0.87, side * 0.52, g);
    phone.rotation.y = side < 0 ? -0.18 : Math.PI + 0.18;
    box(0.2, 0.03, 0.12, new THREE.MeshBasicMaterial({ color: 0x9fdcff }),
      x + 0.82, 0.915, side * 0.42, g);
    for (var pr = 0; pr < 3; pr++) for (var pc = 0; pc < 3; pc++)
      box(0.055, 0.02, 0.055, mat(0xe8f0fa, 0.4),
        x + 0.74 + pc * 0.085, 0.91, side * (0.56 + pr * 0.09), g);

    /* mug, notebook, pulpen, tanaman mini / foto */
    var mugCols = [0xff4757, 0xffd32a, 0x1b9bf0, 0x2ecc71, 0xff6b9d, 0xffa502];
    cyl(0.065, 0.055, 0.12, mat(mugCols[idx % 6], 0.35), x + 0.55, 0.895, side * 0.34, g, 14);
    var note = box(0.44, 0.025, 0.58, mat(0xffffff, 0.6), x - 0.78, 0.845, side * 0.68, g);
    note.rotation.y = (idx % 2 ? 0.16 : -0.12);
    box(0.44, 0.012, 0.1, mat(chairCols[idx], 0.5), x - 0.78, 0.862, side * 0.47, g).rotation.y = note.rotation.y;
    cyl(0.05, 0.045, 0.13, mat(0x4361ee), x - 0.98, 0.9, side * 0.32, g, 12);
    box(0.028, 0.2, 0.028, mat(0xffd32a), x - 0.99, 1.0, side * 0.32, g).rotation.z = 0.18;
    box(0.028, 0.18, 0.028, mat(0xff4757), x - 0.96, 0.99, side * 0.33, g).rotation.z = -0.15;
    if (idx % 2 === 0) {
      cyl(0.075, 0.06, 0.11, mat(0xff7b54), x + 0.98, 0.89, side * 0.86, g, 12);
      ball(0.1, mat(0x4cbf57, 0.6), x + 0.98, 1.03, side * 0.86, g);
    } else {
      var photo = box(0.26, 0.32, 0.035, mat(0xffa502), x + 0.98, 0.99, side * 0.86, g);
      photo.rotation.y = side < 0 ? 0.25 : Math.PI - 0.25;
      box(0.2, 0.26, 0.04, mat(0xbfe3ff, 0.5), x + 0.98, 0.99, side * 0.86, g).rotation.y = photo.rotation.y;
    }

    /* lampu status agent */
    cyl(0.028, 0.028, 0.72, mat(0x8fa6bd, 0.35), x - 1.02, 1.18, side * 0.22, g, 10);
    var lampMat = new THREE.MeshStandardMaterial({
      color: 0x2ecc71, emissive: 0x2ecc71, emissiveIntensity: 0.85, roughness: 0.3
    });
    var lamp = ball(0.095, lampMat, x - 1.02, 1.6, side * 0.22, g);
    lamp.castShadow = false;
    return { screen: scr, lampMat: lampMat, lamp: lamp };
  }

  function buildChair(x, side, idx) {
    var g = new THREE.Group();
    g.position.set(x, 0, side * 1.66);
    g.rotation.y = side < 0 ? 0 : Math.PI;
    scene.add(g);
    var cm = mat(chairCols[idx], 0.6);
    box(0.64, 0.11, 0.6, cm, 0, 0.57, 0, g);
    var back = box(0.62, 0.78, 0.11, cm, 0, 1.06, -0.3, g);
    back.rotation.x = -0.07;
    box(0.44, 0.2, 0.06, mat(0xffffff, 0.55), 0, 1.32, -0.34, g).rotation.x = -0.07;
    box(0.09, 0.5, 0.09, deskLegMat, 0, 0.3, 0, g);
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * Math.PI * 2;
      var spoke = box(0.36, 0.05, 0.08, deskLegMat, Math.cos(a) * 0.18, 0.08, Math.sin(a) * 0.18, g);
      spoke.rotation.y = -a;
      ball(0.06, mat(0x21304a, 0.4), Math.cos(a) * 0.35, 0.06, Math.sin(a) * 0.35, g);
    }
    box(0.08, 0.26, 0.08, deskLegMat, -0.37, 0.7, 0, g);
    box(0.08, 0.26, 0.08, deskLegMat, 0.37, 0.7, 0, g);
    box(0.1, 0.06, 0.44, cm, -0.37, 0.85, 0.02, g);
    box(0.1, 0.06, 0.44, cm, 0.37, 0.85, 0.02, g);
    return g;
  }

  /* ============================== agent blocky ============================== */
  var PEOPLE = [
    { name: 'Andi',   skin: 0xc68642, hair: 0x23232b, hairStyle: 0, shirt: 0x1b9bf0, pants: 0x2f4b7c },
    { name: 'Budi',   skin: 0xe0ac69, hair: 0x3a2a1a, hairStyle: 3, shirt: 0xff4757, pants: 0x3d405b, glasses: true },
    { name: 'Citra',  skin: 0xf1c27d, hair: 0x1a1410, hairStyle: 2, shirt: 0xff6b9d, pants: 0x5b3a8e },
    { name: 'Dewi',   skin: 0xffdbac, hair: 0x6b4423, hairStyle: 1, shirt: 0x00b8a9, pants: 0x7a5230 },
    { name: 'Eko',    skin: 0x8d5524, hair: 0x14141a, hairStyle: 4, shirt: 0xffd32a, pants: 0x2e7d43, beard: true },
    { name: 'Fitri',  skin: 0xe8b88a, hair: 0x8a5527, hairStyle: 5, shirt: 0xa55eea, pants: 0x1d3557 },
    { name: 'Gilang', skin: 0xd99e63, hair: 0x23232b, hairStyle: 3, shirt: 0x2ecc71, pants: 0x33415c },
    { name: 'Hana',   skin: 0xffd9b3, hair: 0x2b1c12, hairStyle: 2, shirt: 0xffa502, pants: 0x6c3483 },
    { name: 'Irfan',  skin: 0xb5773a, hair: 0x1a1a20, hairStyle: 0, shirt: 0x4361ee, pants: 0x2b2d42, glasses: true },
    { name: 'Joko',   skin: 0xe6b877, hair: 0x4a3220, hairStyle: 4, shirt: 0xff7b54, pants: 0x386641 },
    { name: 'Kirana', skin: 0xf6c99b, hair: 0x3d2314, hairStyle: 1, shirt: 0xe84393, pants: 0x22335e },
    { name: 'Lukman', skin: 0x9c6633, hair: 0x14141a, hairStyle: 5, shirt: 0x20bf6b, pants: 0x4a3a63 }
  ];

  function faceTexture(p, talking) {
    return canvasTex(192, 192, function (g) {
      g.fillStyle = '#' + p.skin.toString(16).padStart(6, '0');
      g.fillRect(0, 0, 192, 192);
      /* mata oval ala avatar blocky */
      g.fillStyle = '#26262e';
      g.beginPath(); g.ellipse(62, 84, 11, 17, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(130, 84, 11, 17, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(66, 77, 4, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(134, 77, 4, 0, Math.PI * 2); g.fill();
      /* alis */
      g.strokeStyle = '#' + p.hair.toString(16).padStart(6, '0');
      g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(46, 56); g.quadraticCurveTo(62, 48, 79, 55); g.stroke();
      g.beginPath(); g.moveTo(113, 55); g.quadraticCurveTo(130, 48, 146, 56); g.stroke();
      /* pipi */
      g.fillStyle = 'rgba(255,110,140,.5)';
      g.beginPath(); g.ellipse(36, 118, 15, 9, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(156, 118, 15, 9, 0, 0, Math.PI * 2); g.fill();
      /* mulut: senyum lebar / terbuka saat bicara */
      if (talking) {
        g.fillStyle = '#7a3428';
        g.beginPath(); g.ellipse(96, 134, 21, 17, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ffffff'; rr(g, 80, 120, 32, 10, 4); g.fill();
        g.fillStyle = '#ff8fa3';
        g.beginPath(); g.ellipse(96, 144, 13, 7, 0, 0, Math.PI * 2); g.fill();
      } else {
        g.strokeStyle = '#7a3b2e'; g.lineWidth = 9;
        g.beginPath(); g.arc(96, 116, 30, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
      }
      if (p.glasses) {
        g.strokeStyle = '#26262e'; g.lineWidth = 7;
        rr(g, 36, 62, 52, 46, 12); g.stroke();
        rr(g, 104, 62, 52, 46, 12); g.stroke();
        g.beginPath(); g.moveTo(88, 78); g.lineTo(104, 78); g.stroke();
      }
      if (p.beard) {
        g.fillStyle = '#' + p.hair.toString(16).padStart(6, '0');
        g.beginPath();
        g.moveTo(28, 104); g.lineTo(28, 192); g.lineTo(164, 192); g.lineTo(164, 104);
        g.quadraticCurveTo(140, 150, 96, 152);
        g.quadraticCurveTo(52, 150, 28, 104);
        g.closePath(); g.fill();
        g.fillStyle = '#a8573f';
        g.beginPath(); g.ellipse(96, 140, talking ? 15 : 18, talking ? 11 : 6, 0, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function buildPerson(p, idx) {
    var g = new THREE.Group();
    var skinM = mat(p.skin, 0.5), hairM = mat(p.hair, 0.65);
    var shirtM = mat(p.shirt, 0.5), pantsM = mat(p.pants, 0.55);
    var shoeM = mat(0xffffff, 0.4);
    var darkM = mat(0x26262e, 0.4);
    var accentM = mat(chairCols[idx], 0.4);

    var body = new THREE.Group(); g.add(body);
    /* torso blocky + kerah + stripe + ID badge */
    box(0.74, 0.7, 0.4, shirtM, 0, 1.25, 0, body);
    box(0.74, 0.13, 0.42, mat(0xffffff, 0.5), 0, 1.55, 0, body);
    box(0.76, 0.11, 0.42, accentM, 0, 1.02, 0, body);
    box(0.05, 0.3, 0.02, mat(0x21304a, 0.5), -0.1, 1.4, 0.21, body).rotation.z = 0.22;
    box(0.05, 0.3, 0.02, mat(0x21304a, 0.5), 0.1, 1.4, 0.21, body).rotation.z = -0.22;
    box(0.19, 0.25, 0.03, mat(0xffffff, 0.4), 0, 1.18, 0.22, body);
    box(0.13, 0.09, 0.035, accentM, 0, 1.24, 0.22, body);
    box(0.76, 0.13, 0.42, pantsM, 0, 0.9, 0, body);

    /* kepala kubus besar */
    var head = new THREE.Group(); head.position.set(0, 1.6, 0); body.add(head);
    var faceNormal = faceTexture(p, false);
    var faceTalk = faceTexture(p, true);
    var faceM = new THREE.MeshStandardMaterial({ map: faceNormal, roughness: 0.5 });
    var headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.64, 0.6),
      [skinM, skinM, hairM, skinM, faceM, hairM]);
    headMesh.position.y = 0.34; headMesh.castShadow = true;
    head.add(headMesh);

    /* rambut blocky */
    if (p.hairStyle === 0) {
      box(0.68, 0.18, 0.64, hairM, 0, 0.68, -0.02, head);
      box(0.68, 0.3, 0.1, hairM, 0, 0.52, -0.29, head);
      box(0.68, 0.14, 0.08, hairM, 0, 0.62, 0.29, head);
    } else if (p.hairStyle === 1) {
      box(0.68, 0.2, 0.64, hairM, 0, 0.68, -0.02, head);
      box(0.68, 0.44, 0.1, hairM, 0, 0.44, -0.29, head);
      ball(0.19, hairM, 0, 0.78, -0.24, head);
      ball(0.09, accentM, 0.24, 0.72, 0.2, head);
    } else if (p.hairStyle === 2) {
      box(0.7, 0.2, 0.66, hairM, 0, 0.69, -0.02, head);
      box(0.7, 0.95, 0.12, hairM, 0, 0.16, -0.3, head);
      box(0.11, 0.78, 0.56, hairM, -0.35, 0.28, -0.02, head);
      box(0.11, 0.78, 0.56, hairM, 0.35, 0.28, -0.02, head);
    } else if (p.hairStyle === 3) {
      [[0, 0.72, 0, 0.66], [-0.24, 0.62, 0.16, 0.38], [0.24, 0.62, 0.14, 0.38],
       [-0.22, 0.6, -0.2, 0.38], [0.22, 0.66, -0.18, 0.4], [0, 0.86, -0.06, 0.46]].forEach(function (b) {
        box(b[3], b[3] * 0.72, b[3], hairM, b[0], b[1], b[2], head);
      });
    } else if (p.hairStyle === 4) {
      box(0.67, 0.13, 0.63, hairM, 0, 0.68, -0.02, head);
    } else {
      box(0.68, 0.2, 0.64, hairM, 0, 0.68, -0.02, head);
      box(0.68, 0.4, 0.1, hairM, 0, 0.46, -0.29, head);
      var tail = box(0.2, 0.68, 0.2, hairM, 0, 0.28, -0.44, head);
      tail.rotation.x = 0.22;
      box(0.22, 0.1, 0.22, accentM, 0, 0.66, -0.34, head);
    }

    /* headset: band + ear cup + mic boom */
    var band = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.045, 10, 28, Math.PI), darkM);
    band.position.set(0, 0.36, 0); band.rotation.x = 0.12; band.castShadow = true;
    head.add(band);
    [-1, 1].forEach(function (sx) {
      var cup = cyl(0.15, 0.15, 0.11, darkM, sx * 0.38, 0.32, 0, head, 18);
      cup.rotation.z = Math.PI / 2;
      var ring = cyl(0.1, 0.1, 0.125, accentM, sx * 0.38, 0.32, 0, head, 18);
      ring.rotation.z = Math.PI / 2;
    });
    var boom = cyl(0.028, 0.028, 0.48, darkM, 0.3, 0.14, 0.24, head, 8);
    boom.rotation.x = 1.05; boom.rotation.z = 0.45;
    ball(0.06, darkM, 0.17, 0.06, 0.42, head);
    ball(0.035, new THREE.MeshBasicMaterial({ color: 0xff4757 }), 0.17, 0.06, 0.47, head).castShadow = false;

    /* lengan satu balok ala avatar klasik */
    function arm(sideX) {
      var sh = new THREE.Group(); sh.position.set(sideX * 0.47, 1.52, 0); body.add(sh);
      box(0.24, 0.52, 0.26, shirtM, 0, -0.24, 0, sh);
      box(0.22, 0.34, 0.24, skinM, 0, -0.64, 0, sh);
      return sh;
    }
    var armL = arm(-1), armR = arm(1);
    var cup = cyl(0.065, 0.052, 0.15, mat(0xeaf7ff, 0.25), 0, -0.86, 0.06, armR, 14);
    cup.visible = false;
    var cupWater = cyl(0.056, 0.056, 0.035, mat(0x4cc3f7, 0.2), 0, -0.81, 0.06, armR, 14);
    cupWater.visible = false;

    /* kaki satu balok + sepatu */
    function leg(sideX) {
      var hip = new THREE.Group(); hip.position.set(sideX * 0.19, 0.92, 0); body.add(hip);
      box(0.3, 0.78, 0.32, pantsM, 0, -0.38, 0, hip);
      box(0.32, 0.13, 0.44, shoeM, 0, -0.79, 0.05, hip);
      box(0.32, 0.06, 0.44, accentM, 0, -0.865, 0.05, hip);
      return hip;
    }
    var legL = leg(-1), legR = leg(1);

    g.scale.setScalar(0.9);
    return { group: g, body: body, head: head, armL: armL, armR: armR,
             legL: legL, legR: legR, cup: cup, cupWater: cupWater,
             faceMat: faceM, faceNormal: faceNormal, faceTalk: faceTalk, talkingFace: false };
  }

  /* label nama + status */
  function makeLabel() {
    var c = document.createElement('canvas'); c.width = 320; c.height = 84;
    var tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set(1.85, 0.49, 1); sp.renderOrder = 20;
    return { sprite: sp, canvas: c, ctx: c.getContext('2d'), tex: tex, last: '' };
  }
  var STATUS_COLORS = {
    call: '#ff4757', ready: '#2ecc71', acw: '#f7b731', away: '#1b9bf0', help: '#a55eea'
  };
  function drawLabel(emp) {
    var key = emp.name + '|' + emp.status + '|' + emp.statusKind;
    if (emp.label.last === key) return;
    emp.label.last = key;
    var g = emp.label.ctx;
    g.clearRect(0, 0, 320, 84);
    g.fillStyle = 'rgba(255,255,255,.95)'; rr(g, 6, 6, 308, 72, 20); g.fill();
    g.strokeStyle = 'rgba(33,48,74,.16)'; g.lineWidth = 3; rr(g, 6, 6, 308, 72, 20); g.stroke();
    g.fillStyle = STATUS_COLORS[emp.statusKind] || '#2ecc71';
    g.beginPath(); g.arc(34, 42, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(30, 38, 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#21304a'; g.font = '700 29px Fredoka, sans-serif';
    g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(emp.name, 56, 31);
    g.fillStyle = '#64748f'; g.font = '800 21px Nunito, sans-serif';
    g.fillText(emp.status, 56, 59);
    emp.label.tex.needsUpdate = true;
  }

  /* gelembung bicara */
  function makeBubble() {
    var c = document.createElement('canvas'); c.width = 420; c.height = 118;
    var tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    sp.scale.set(2.15, 0.6, 1); sp.renderOrder = 21; sp.visible = false;
    return { sprite: sp, canvas: c, ctx: c.getContext('2d'), tex: tex, last: '' };
  }
  function drawBubble(emp, text) {
    if (emp.bubble.last === text) { emp.bubble.sprite.visible = true; return; }
    emp.bubble.last = text;
    var g = emp.bubble.ctx;
    g.clearRect(0, 0, 420, 118);
    g.fillStyle = '#ffffff'; rr(g, 8, 6, 404, 84, 26); g.fill();
    g.strokeStyle = 'rgba(33,48,74,.2)'; g.lineWidth = 4; rr(g, 8, 6, 404, 84, 26); g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(178, 88); g.lineTo(212, 88); g.lineTo(190, 114); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(33,48,74,.2)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(178, 88); g.lineTo(190, 114); g.lineTo(212, 88); g.stroke();
    g.fillStyle = '#21304a';
    var size = text.length > 25 ? 26 : text.length > 20 ? 30 : 35;
    g.font = '800 ' + size + 'px Nunito, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 210, 49);
    emp.bubble.tex.needsUpdate = true;
    emp.bubble.sprite.visible = true;
  }
  function hideBubble(emp) {
    emp.bubble.sprite.visible = false;
    emp.bubble.last = '';
  }

  /* ============================== susun 12 agent ============================== */
  var employees = [];
  var seats = [];
  COLS.forEach(function (x) { seats.push({ x: x, side: -1 }); });
  COLS.forEach(function (x) { seats.push({ x: x, side: 1 }); });

  seats.forEach(function (seat, i) {
    var desk = buildDesk(seat.x, seat.side, i);
    var chair = buildChair(seat.x, seat.side, i);
    var parts = buildPerson(PEOPLE[i], i);
    var facing = seat.side < 0 ? 0 : Math.PI;
    parts.group.position.set(seat.x, 0, seat.side * 1.56);
    parts.group.rotation.y = facing;
    scene.add(parts.group);
    var emp = {
      idx: i, name: PEOPLE[i].name, parts: parts, chair: chair,
      seat: seat, facing: facing, screen: desk.screen,
      lampMat: desk.lampMat, lamp: desk.lamp,
      state: 'work', activity: 'work', status: 'Ready', statusKind: 'ready',
      mode: 'ready', modeT: 4, modeElapsed: 0,
      sit: 1, walkPhase: Math.random() * 6, speed: 1.7 + Math.random() * 0.3,
      queue: [], action: null, actionT: 0,
      seatedTime: Math.random() * 8,
      phase: Math.random() * 10, partner: null, chatSpot: null,
      label: makeLabel(), bubble: makeBubble()
    };
    desk.screen.emp = emp;
    emp.label.sprite.position.set(0, 2.78, 0);
    parts.group.add(emp.label.sprite);
    emp.bubble.sprite.position.set(0.3, 3.42, 0);
    parts.group.add(emp.bubble.sprite);
    parts.group.traverse(function (o) { o.userData.emp = emp; });
    employees.push(emp);
    drawLabel(emp);
    drawScreen(desk.screen, 0);
  });

  /* ============================== mode kerja agent ============================== */
  var MODE_INFO = {
    ready:   { status: 'Ready', kind: 'ready', lamp: 0x2ecc71 },
    ring:    { status: 'Panggilan masuk…', kind: 'acw', lamp: 0xffa502 },
    call:    { status: 'On call', kind: 'call', lamp: 0xff4757 },
    acw:     { status: 'Wrap-up (ACW)', kind: 'acw', lamp: 0xf7b731 },
    help:    { status: 'Butuh bantuan!', kind: 'help', lamp: 0xa55eea },
    stretch: { status: 'Peregangan', kind: 'away', lamp: 0x1b9bf0 },
    sip:     { status: 'Minum sebentar', kind: 'ready', lamp: 0x2ecc71 }
  };
  function setStatus(emp, status, kind) {
    emp.status = status;
    if (kind) emp.statusKind = kind;
    drawLabel(emp);
  }
  function setMode(emp, mode, dur) {
    emp.mode = mode;
    emp.modeT = dur;
    emp.modeElapsed = 0;
    var info = MODE_INFO[mode];
    emp.lampMat.color.setHex(info.lamp);
    emp.lampMat.emissive.setHex(info.lamp);
    setStatus(emp, mode === 'call' ? 'On call 00:00' : info.status, info.kind);
    if (mode !== 'call' && mode !== 'help' && mode !== 'ring') hideBubble(emp);
  }
  function nextMode(emp) {
    var m = emp.mode;
    if (m === 'ready' || m === 'sip' || m === 'stretch') {
      setMode(emp, 'ring', 1.5);
    } else if (m === 'ring') {
      setMode(emp, 'call', 10 + Math.random() * 10);
      queueVal = Math.max(0, queueVal - 1);
    } else if (m === 'call') {
      if (Math.random() < 0.16) setMode(emp, 'help', 3.5 + Math.random() * 2);
      else setMode(emp, 'acw', 3.5 + Math.random() * 3.5);
    } else if (m === 'help') {
      setMode(emp, 'acw', 3 + Math.random() * 3);
    } else if (m === 'acw') {
      var roll = Math.random();
      if (roll < 0.14) setMode(emp, 'stretch', 2.6);
      else if (roll < 0.26) setMode(emp, 'sip', 2.4);
      else setMode(emp, 'ready', Math.max(1.6, 6.5 - queueVal * 0.55) + Math.random() * 3.5);
    }
  }

  /* ============================== rute jalan ============================== */
  var AISLE = 3.05;
  var CHAT_SPOTS = [
    { x: -8.3, z: -0.68, face: 0 },
    { x: -8.3, z: 0.68, face: Math.PI }
  ];

  function routeFromSeat(emp, dest) {
    var side = emp.seat.side, sx = emp.seat.x;
    var pts = [{ x: sx, z: side * AISLE }];
    if (dest.approach === 'corridor') {
      pts.push({ x: dest.corrX, z: side * AISLE });
      pts.push({ x: dest.corrX, z: dest.z });
      pts.push({ x: dest.x, z: dest.z });
    } else {
      if (Math.sign(dest.aisleZ) !== side) {
        var corr = dest.x >= 0 ? 8.35 : -8.35;
        pts.push({ x: corr, z: side * AISLE });
        pts.push({ x: corr, z: dest.aisleZ });
      }
      pts.push({ x: dest.x, z: dest.aisleZ });
      pts.push({ x: dest.x, z: dest.z });
    }
    return pts;
  }
  function routeHome(emp) {
    var side = emp.seat.side, sx = emp.seat.x;
    var pos = emp.parts.group.position;
    var pts = [];
    var curAisle = (pos.z >= 0 ? 1 : -1) * AISLE;
    if (Math.abs(pos.x) > 7.7 && Math.abs(pos.z) < AISLE - 0.2) {
      pts.push({ x: pos.x, z: curAisle });
    } else {
      pts.push({ x: Math.max(-8.35, Math.min(8.35, pos.x)), z: curAisle });
    }
    if (Math.sign(curAisle) !== side) {
      var corr = pos.x >= 0 ? 8.35 : -8.35;
      pts.push({ x: corr, z: curAisle });
      pts.push({ x: corr, z: side * AISLE });
    }
    pts.push({ x: sx, z: side * AISLE });
    pts.push({ x: sx, z: side * 2.06 });
    return pts;
  }

  /* ============================== manajer aktivitas ============================== */
  var dispenserBy = null, chatPair = null;
  var dispCooldown = 0, chatCooldown = 0;
  var toast = document.getElementById('toast');
  var toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2700);
  }

  function sendToBreak(emp, announce) {
    if (emp.state !== 'work' || dispenserBy) return false;
    dispenserBy = emp;
    emp.activity = 'drink';
    emp.lampMat.color.setHex(0x1b9bf0); emp.lampMat.emissive.setHex(0x1b9bf0);
    hideBubble(emp);
    emp.queue = [
      { type: 'stand' },
      { type: 'walk', pts: routeFromSeat(emp, { x: DISP.standX, z: DISP.standZ, approach: 'aisle', aisleZ: -AISLE }),
        face: Math.PI, status: 'Istirahat ke pantry' },
      { type: 'drink', dur: 5.4 },
      { type: 'walk', pts: null, home: true, status: 'Kembali ke meja' },
      { type: 'sit' }
    ];
    emp.action = null;
    setStatus(emp, 'Istirahat', 'away');
    if (announce) showToast(emp.name + ' istirahat sebentar ke dispenser.');
    return true;
  }

  function sendToHuddle(a, b, announce) {
    if (chatPair || a.state !== 'work' || b.state !== 'work') return false;
    chatPair = [a, b];
    a.partner = b; b.partner = a;
    [a, b].forEach(function (emp, i) {
      var spot = CHAT_SPOTS[i];
      emp.chatSpot = spot;
      emp.activity = 'chat';
      emp.lampMat.color.setHex(0x1b9bf0); emp.lampMat.emissive.setHex(0x1b9bf0);
      hideBubble(emp);
      emp.queue = [
        { type: 'stand' },
        { type: 'walk', pts: routeFromSeat(emp, { x: spot.x, z: spot.z, approach: 'corridor', corrX: -8.3 }),
          face: spot.face, status: 'Menuju huddle' },
        { type: 'chatWait' },
        { type: 'walk', pts: null, home: true, status: 'Kembali ke meja' },
        { type: 'sit' }
      ];
      emp.action = null;
      setStatus(emp, 'Huddle', 'away');
    });
    if (announce) showToast(a.name + ' dan ' + b.name + ' huddle di dekat whiteboard.');
    return true;
  }

  function releaseSlots(emp) {
    if (dispenserBy === emp) { dispenserBy = null; dispCooldown = 6 + Math.random() * 7; }
    if (chatPair && chatPair.indexOf(emp) >= 0) {
      chatPair = null; chatCooldown = 8 + Math.random() * 8;
    }
  }

  function forceReturn(emp, announce) {
    if (emp.state === 'work' || emp.state === 'sit') return false;
    var partner = (chatPair && chatPair.indexOf(emp) >= 0) ? emp.partner : null;
    releaseSlots(emp);
    emp.partner = null; emp.chatSpot = null;
    emp.parts.cup.visible = false; emp.parts.cupWater.visible = false;
    waterStream.visible = false;
    hideBubble(emp);
    if (emp.state === 'stand') {
      emp.queue = [{ type: 'sit' }];
    } else {
      emp.queue = [
        { type: 'walk', pts: null, home: true, status: 'Kembali ke meja' },
        { type: 'sit' }
      ];
    }
    emp.action = null;
    emp.activity = 'work';
    setStatus(emp, 'Kembali ke meja', 'away');
    if (partner && partner.state !== 'work') forceReturn(partner, false);
    if (announce) showToast(emp.name + ' kembali ke mejanya.');
    return true;
  }

  function seatedAgents() {
    return employees.filter(function (e) { return e.state === 'work'; });
  }
  /* kandidat pergi: yang sedang Ready/Wrap-up dan paling lama duduk */
  function breakCandidates(exclude) {
    var list = seatedAgents().filter(function (e) {
      return (e.mode === 'ready' || e.mode === 'acw' || e.mode === 'sip') &&
        (!exclude || exclude.indexOf(e) < 0);
    });
    list.sort(function (a, b) { return b.seatedTime - a.seatedTime; });
    return list;
  }

  function managerTick(dt) {
    dispCooldown -= dt; chatCooldown -= dt;
    var seated = seatedAgents().length;
    if (!dispenserBy && dispCooldown <= 0 && seated >= 9) {
      var cand = breakCandidates(null)[0];
      if (cand && cand.seatedTime > 26) sendToBreak(cand, false);
    }
    if (!chatPair && chatCooldown <= 0 && seated >= 10) {
      var pair = breakCandidates(dispenserBy ? [dispenserBy] : null);
      if (pair.length >= 2 && pair[0].seatedTime > 20 && pair[1].seatedTime > 14) {
        sendToHuddle(pair[0], pair[1], false);
      }
    }
    if (chatPair) {
      var a = chatPair[0], b = chatPair[1];
      if (a.state === 'chatWait' && b.state === 'chatWait') {
        var dur = 9 + Math.random() * 5;
        [a, b].forEach(function (emp) {
          emp.state = 'chat'; emp.actionT = 0; emp.action = { type: 'chat', dur: dur };
          setStatus(emp, 'Huddle', 'away');
        });
      }
    }
  }

  /* ============================== gerak & pose ============================== */
  function angleLerp(a, b, t) {
    var d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }
  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function startNextAction(emp) {
    emp.action = emp.queue.shift() || null;
    emp.actionT = 0;
    if (!emp.action) {
      emp.state = 'work';
      emp.activity = 'work';
      emp.seatedTime = 0;
      setMode(emp, 'ready', 2.5 + Math.random() * 3.5);
      return;
    }
    var act = emp.action;
    if (act.type === 'stand') { emp.state = 'stand'; }
    else if (act.type === 'sit') { emp.state = 'sit'; setStatus(emp, 'Duduk', 'away'); }
    else if (act.type === 'walk') {
      emp.state = 'walk';
      if (act.home) act.pts = routeHome(emp);
      act.i = 0;
      setStatus(emp, act.status || 'Berjalan', 'away');
    }
    else if (act.type === 'drink') { emp.state = 'drink'; setStatus(emp, 'Minum di pantry', 'away'); }
    else if (act.type === 'chatWait') { emp.state = 'chatWait'; setStatus(emp, 'Menunggu rekan', 'away'); }
  }

  var CALL_LINES = [
    'Halo, selamat pagi!', 'Ada yang bisa saya bantu?', 'Baik, saya bantu cek ya',
    'Mohon ditunggu sebentar', 'Sudah saya catat, Kak', 'Kendalanya di bagian apa?',
    'Siap, saya proses sekarang', 'Terima kasih sudah menghubungi'
  ];
  var HUDDLE_LINES = ['SLA kita aman?', 'AHT mulai turun!', 'Catat ya, penting', 'Semangat, tim!', 'Siap, Kak!', 'Antrian terkendali'];

  function updateEmployee(emp, dt, t) {
    var g = emp.parts.group;
    if (emp.state === 'work') {
      emp.seatedTime += dt;
      emp.modeElapsed += dt;
      emp.modeT -= dt;
      if (emp.mode === 'call') {
        var label = 'On call ' + fmtTime(emp.modeElapsed);
        if (emp.status !== label) setStatus(emp, label, 'call');
        var cycle = (t + emp.phase) % 4.2;
        if (cycle < 3.1) {
          var lineIdx = Math.floor((t + emp.phase) / 4.2) + emp.idx;
          drawBubble(emp, CALL_LINES[lineIdx % CALL_LINES.length]);
        } else hideBubble(emp);
      } else if (emp.mode === 'ring') {
        drawBubble(emp, 'Kring! Kring!');
      } else if (emp.mode === 'help') {
        drawBubble(emp, 'Butuh bantuan, Kak!');
      }
      if (emp.modeT <= 0 && !emp.queue.length) nextMode(emp);
      if (emp.queue.length) { hideBubble(emp); startNextAction(emp); }
    } else if (!emp.action) {
      startNextAction(emp);
    } else {
      emp.actionT += dt;
      var act = emp.action;
      if (act.type === 'stand') {
        var k = clamp01(emp.actionT / 0.7);
        emp.sit = 1 - k;
        g.position.z = emp.seat.side * (1.56 + 0.5 * k);
        g.rotation.y = angleLerp(g.rotation.y, emp.facing, Math.min(1, dt * 8));
        if (k >= 1) emp.action = null;
      } else if (act.type === 'sit') {
        var k2 = clamp01(emp.actionT / 0.7);
        emp.sit = k2;
        g.position.x += (emp.seat.x - g.position.x) * Math.min(1, dt * 6);
        g.position.z = emp.seat.side * (2.06 - 0.5 * k2);
        g.rotation.y = angleLerp(g.rotation.y, emp.facing, Math.min(1, dt * 8));
        if (k2 >= 1) { emp.sit = 1; emp.action = null; }
      } else if (act.type === 'walk') {
        var target = act.pts[act.i];
        if (!target) {
          if (act.face != null) {
            g.rotation.y = angleLerp(g.rotation.y, act.face, Math.min(1, dt * 7));
            var diff = Math.abs(((act.face - g.rotation.y) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
            if (diff < 0.06) emp.action = null;
          } else emp.action = null;
        } else {
          var dx = target.x - g.position.x, dz = target.z - g.position.z;
          var dist = Math.sqrt(dx * dx + dz * dz);
          if (dist < 0.07) {
            act.i++;
          } else {
            var step = Math.min(dist, emp.speed * dt);
            g.position.x += dx / dist * step;
            g.position.z += dz / dist * step;
            emp.walkPhase += dt * emp.speed * 4.6;
            g.rotation.y = angleLerp(g.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 9));
          }
        }
      } else if (act.type === 'drink') {
        g.rotation.y = angleLerp(g.rotation.y, Math.PI, Math.min(1, dt * 7));
        var ph = emp.actionT;
        emp.parts.cup.visible = ph > 0.5 && ph < 4.8;
        emp.parts.cupWater.visible = ph > 1.3 && ph < 3.5;
        waterStream.visible = ph > 0.8 && ph < 1.5;
        if (ph > 1.7 && ph < 4.5) drawBubble(emp, 'Segar! Siap lanjut');
        else if (ph >= 4.5) hideBubble(emp);
        if (ph >= act.dur) {
          emp.parts.cup.visible = false; emp.parts.cupWater.visible = false;
          waterStream.visible = false;
          hideBubble(emp);
          releaseSlots(emp);
          emp.action = null;
        }
      } else if (act.type === 'chatWait') {
        if (emp.chatSpot) g.rotation.y = angleLerp(g.rotation.y, emp.chatSpot.face, Math.min(1, dt * 7));
        if (emp.actionT > 16) forceReturn(emp, false);
      } else if (act.type === 'chat') {
        if (emp.chatSpot) g.rotation.y = angleLerp(g.rotation.y, emp.chatSpot.face, Math.min(1, dt * 7));
        var turn = Math.floor((t + (emp.idx % 2) * 1.8) / 1.8) % 2 === 0;
        if (turn) drawBubble(emp, HUDDLE_LINES[Math.floor(t / 3.6 + emp.idx) % HUDDLE_LINES.length]);
        else hideBubble(emp);
        if (emp.actionT >= act.dur) {
          hideBubble(emp);
          var wasPair = chatPair && chatPair.indexOf(emp) >= 0;
          emp.action = null;
          emp.partner = null; emp.chatSpot = null;
          if (wasPair) releaseSlots(emp);
        }
      }
    }
    pose(emp, dt, t);
    /* kursi bergeser saat agent berdiri */
    var out = 1 - emp.sit;
    emp.chair.position.x = emp.seat.x + 0.55 * out;
    emp.chair.position.z = emp.seat.side * (1.66 + 0.18 * out);
    emp.chair.rotation.y = emp.facing + 0.35 * out * emp.seat.side;
    /* lampu berkedip saat ringing / minta bantuan */
    var blink = emp.state === 'work' && (emp.mode === 'ring' || emp.mode === 'help');
    emp.lampMat.emissiveIntensity = blink ? (Math.sin(t * 11 + emp.phase) > 0 ? 1.6 : 0.15) : 0.85;
    var lampScale = blink ? 1 + Math.max(0, Math.sin(t * 11 + emp.phase)) * 0.35 : 1;
    emp.lamp.scale.setScalar(lampScale);
    /* mulut bergerak saat bicara di telepon / huddle */
    var speaking = (emp.state === 'work' && emp.mode === 'call' && emp.bubble.sprite.visible) ||
      (emp.state === 'chat' && emp.bubble.sprite.visible);
    var mouthOpen = speaking && Math.sin(t * 10 + emp.phase * 3) > -0.1;
    if (mouthOpen !== emp.parts.talkingFace) {
      emp.parts.talkingFace = mouthOpen;
      emp.parts.faceMat.map = mouthOpen ? emp.parts.faceTalk : emp.parts.faceNormal;
      emp.parts.faceMat.needsUpdate = true;
    }
  }

  function pose(emp, dt, t) {
    var P = emp.parts, sit = emp.sit;
    var ph = emp.phase;
    var target = {
      armLX: 0, armRX: 0, armLZ: 0.1, armRZ: -0.1,
      headX: 0, headY: 0, headZ: 0, bodyX: 0, bodyY: 0,
      legLX: 0, legRX: 0
    };
    var bob = 0;

    if (emp.state === 'walk') {
      /* jalan kaku ala avatar blocky */
      var s = Math.sin(emp.walkPhase);
      target.legLX = s * 0.66; target.legRX = -s * 0.66;
      target.armLX = -s * 0.6; target.armRX = s * 0.6;
      target.bodyX = 0.05;
      bob = Math.abs(Math.cos(emp.walkPhase)) * 0.05;
      target.headY = Math.sin(t * 0.7 + ph) * 0.1;
    } else if (emp.state === 'work' || emp.state === 'sit' || emp.state === 'stand') {
      var mode = emp.state === 'work' ? emp.mode : 'ready';
      var tap = Math.sin(t * 11 + ph * 3), tap2 = Math.sin(t * 11 + ph * 3 + Math.PI);
      if (mode === 'call') {
        /* bicara: angguk, miringkan kepala, tangan bergestur / mencatat bergantian */
        var gesturing = Math.sin(t * 0.55 + ph) > -0.25;
        target.armLX = -1.0 + tap * 0.07;
        target.armLZ = 0.18;
        if (gesturing) {
          target.armRX = -0.75 + Math.sin(t * 5.6 + ph) * 0.3;
          target.armRZ = -0.42 + Math.cos(t * 4.4 + ph) * 0.18;
        } else {
          target.armRX = -1.0 + tap2 * 0.1;
          target.armRZ = -0.18;
        }
        target.headX = 0.1 + Math.abs(Math.sin(t * 2.8 + ph)) * 0.13;
        target.headY = Math.sin(t * 0.8 + ph) * 0.16;
        target.headZ = Math.sin(t * 0.6 + ph) * 0.07;
        target.bodyX = 0.08;
        bob = Math.abs(Math.sin(t * 2.8 + ph)) * 0.012;
      } else if (mode === 'ring') {
        /* kaget, pegang headset, siap angkat */
        target.armRX = -2.35; target.armRZ = -0.85;
        target.armLX = -0.95; target.armLZ = 0.2;
        target.headX = 0.22; target.bodyX = 0.14;
        bob = Math.abs(Math.sin(t * 13 + ph)) * 0.02;
      } else if (mode === 'help') {
        /* angkat tangan minta bantuan supervisor */
        target.armRX = -2.95; target.armRZ = -0.25 + Math.sin(t * 7 + ph) * 0.28;
        target.armLX = -0.9; target.armLZ = 0.2;
        target.headY = Math.sin(t * 2.2 + ph) * 0.4;
        target.headX = -0.08; target.bodyX = -0.03;
        bob = Math.abs(Math.sin(t * 7 + ph)) * 0.025;
      } else if (mode === 'acw') {
        /* wrap-up: mengetik cepat */
        target.armLX = -1.05 + tap * 0.16;
        target.armRX = -1.05 + tap2 * 0.16;
        target.armLZ = 0.16; target.armRZ = -0.16;
        target.headX = 0.24 + Math.sin(t * 1.1 + ph) * 0.04;
        target.headY = Math.sin(t * 0.5 + ph) * 0.1;
        target.bodyX = 0.12;
      } else if (mode === 'stretch') {
        target.armLX = -2.9; target.armRX = -2.9;
        target.armLZ = 0.5; target.armRZ = -0.5;
        target.headX = -0.32; target.bodyX = -0.09;
      } else if (mode === 'sip') {
        target.armRX = -2.2; target.armRZ = -0.35;
        target.armLX = -0.85; target.armLZ = 0.18;
        target.headX = -0.24; target.bodyX = 0.04;
      } else {
        /* ready: santai menunggu, lihat sekitar, kaki mengetuk */
        target.armLX = -0.88 + Math.sin(t * 1.4 + ph) * 0.05;
        target.armRX = -0.88 + Math.cos(t * 1.2 + ph) * 0.05;
        target.armLZ = 0.2; target.armRZ = -0.2;
        target.headY = Math.sin(t * 0.55 + ph) * 0.42;
        target.headX = 0.06 + Math.sin(t * 0.9 + ph) * 0.05;
        target.bodyX = 0.05;
        bob = Math.sin(t * 2 + ph) * 0.008;
      }
      var footTap = mode === 'ready' ? Math.abs(Math.sin(t * 6 + ph)) * 0.1 : Math.sin(t * 3 + ph) * 0.04;
      target.legLX = -Math.PI / 2 * sit + footTap * sit;
      target.legRX = -Math.PI / 2 * sit - footTap * 0.5 * sit;
    } else if (emp.state === 'drink') {
      var p = emp.actionT;
      if (p < 1.5) {
        target.armRX = -1.25; target.armLX = 0.05;
        target.headX = 0.3; target.bodyX = 0.12;
      } else if (p < 4.0) {
        target.armRX = -2.4 + Math.sin(t * 2.4) * 0.06;
        target.armRZ = -0.3;
        target.armLX = -0.35; target.armLZ = 0.32;
        target.headX = -0.4; target.bodyX = -0.04;
      } else {
        target.armRX = -0.5; target.armLX = 0.1;
        target.headX = -0.12; bob = Math.sin(t * 3) * 0.014;
      }
      target.headY = Math.sin(t * 0.6 + ph) * 0.1;
    } else if (emp.state === 'chat' || emp.state === 'chatWait') {
      var speaking = emp.state === 'chat' && emp.bubble.sprite.visible;
      if (speaking) {
        target.armRX = -0.85 + Math.sin(t * 6.5 + ph) * 0.38;
        target.armRZ = -0.4 + Math.cos(t * 5.2 + ph) * 0.22;
        target.armLX = -0.42 + Math.sin(t * 5.6 + ph) * 0.24;
        target.headX = Math.sin(t * 7 + ph) * 0.08;
        bob = Math.abs(Math.sin(t * 6.5 + ph)) * 0.022;
      } else if (emp.state === 'chat') {
        target.armLX = -0.25; target.armRX = -0.25;
        target.armLZ = 0.38; target.armRZ = -0.38;
        target.headX = 0.1 + Math.abs(Math.sin(t * 2.6 + ph)) * 0.15;
        bob = Math.abs(Math.sin(t * 5 + ph)) * 0.013;
      } else {
        target.armLZ = 0.8; target.armRZ = -0.8;
        target.armLX = -0.32; target.armRX = -0.32;
        target.headY = Math.sin(t * 0.8 + ph) * 0.55;
        target.bodyY = Math.sin(t * 0.8 + ph) * 0.1;
      }
      target.legLX = 0.07; target.legRX = -0.07;
    }

    var k = 1 - Math.exp(-dt * 13);
    function L(cur, tgt) { return cur + (tgt - cur) * k; }
    P.armL.rotation.x = L(P.armL.rotation.x, target.armLX);
    P.armR.rotation.x = L(P.armR.rotation.x, target.armRX);
    P.armL.rotation.z = L(P.armL.rotation.z, target.armLZ);
    P.armR.rotation.z = L(P.armR.rotation.z, target.armRZ);
    P.head.rotation.x = L(P.head.rotation.x, target.headX);
    P.head.rotation.y = L(P.head.rotation.y, target.headY);
    P.head.rotation.z = L(P.head.rotation.z, target.headZ);
    P.body.rotation.x = L(P.body.rotation.x, target.bodyX);
    P.body.rotation.y = L(P.body.rotation.y, target.bodyY);
    P.legL.rotation.x = L(P.legL.rotation.x, target.legLX);
    P.legR.rotation.x = L(P.legR.rotation.x, target.legRX);
    P.group.position.y = -0.23 * sit + bob;
  }

  /* ============================== interaksi ============================== */
  var paused = false, speedMul = 1;
  var btnPause = document.getElementById('btnPause');
  btnPause.addEventListener('click', function () {
    paused = !paused;
    btnPause.textContent = paused ? 'Lanjut' : 'Jeda';
    btnPause.classList.toggle('on', paused);
  });
  var speeds = [1, 2, 3, 0.5], speedIdx = 0;
  var btnSpeed = document.getElementById('btnSpeed');
  btnSpeed.addEventListener('click', function () {
    speedIdx = (speedIdx + 1) % speeds.length;
    speedMul = speeds[speedIdx];
    btnSpeed.textContent = 'Kecepatan ' + speedMul + 'x';
  });

  document.getElementById('btnCall').addEventListener('click', function () {
    var ready = employees.filter(function (e) { return e.state === 'work' && e.mode === 'ready'; });
    if (!ready.length) { showToast('Tidak ada agent Ready — semua sedang sibuk.'); return; }
    var emp = ready[Math.floor(Math.random() * ready.length)];
    queueVal = Math.min(12, queueVal + 1);
    setMode(emp, 'ring', 1.5);
    showToast('Panggilan masuk untuk ' + emp.name + '!');
  });
  document.getElementById('btnHelp').addEventListener('click', function () {
    var onCall = employees.filter(function (e) { return e.state === 'work' && e.mode === 'call'; });
    if (!onCall.length) { showToast('Belum ada agent yang sedang On Call.'); return; }
    var emp = onCall[Math.floor(Math.random() * onCall.length)];
    setMode(emp, 'help', 4.5);
    showToast(emp.name + ' mengangkat tangan — butuh bantuan supervisor!');
  });
  document.getElementById('btnBreak').addEventListener('click', function () {
    if (dispenserBy) { showToast(dispenserBy.name + ' sedang istirahat. Tunggu giliran berikutnya.'); return; }
    var cand = breakCandidates(null)[0];
    if (!cand) { showToast('Semua agent sedang On Call — belum bisa istirahat.'); return; }
    dispCooldown = 0;
    sendToBreak(cand, true);
  });
  document.getElementById('btnHuddle').addEventListener('click', function () {
    if (chatPair) { showToast(chatPair[0].name + ' dan ' + chatPair[1].name + ' sedang huddle.'); return; }
    var pair = breakCandidates(null);
    if (pair.length < 2) { showToast('Butuh dua agent yang tidak sedang On Call.'); return; }
    chatCooldown = 0;
    sendToHuddle(pair[0], pair[1], true);
  });
  document.getElementById('btnHome').addEventListener('click', function () {
    var any = false;
    employees.slice().forEach(function (e) { if (forceReturn(e, false)) any = true; });
    showToast(any ? 'Semua agent kembali ke meja masing-masing.' : 'Semua agent sudah di meja.');
  });
  var labelsOn = true;
  var btnLabels = document.getElementById('btnLabels');
  btnLabels.addEventListener('click', function () {
    labelsOn = !labelsOn;
    btnLabels.classList.toggle('on', labelsOn);
    employees.forEach(function (e) { e.label.sprite.visible = labelsOn; });
  });

  /* preset kamera */
  var camTween = null;
  var CAMS = {
    iso:       { pos: [12.2, 9.6, 13.6], tgt: [0, 0.8, 0] },
    front:     { pos: [0, 4.2, 18.5], tgt: [0, 1.2, -0.5] },
    top:       { pos: [0.01, 23, 7.5], tgt: [0, 0, 0] },
    dispenser: { pos: [4.2, 3.8, 1.8], tgt: [8.3, 1.1, -4.2] }
  };
  function goCam(name) {
    var c = CAMS[name];
    var portrait = window.innerWidth < window.innerHeight;
    var portraitMul = { iso: 1, front: 1.9, top: 1.5, dispenser: 1.3 };
    var distMul = portrait ? (portraitMul[name] || 1.6) : 1;
    var isoPortrait = portrait && name === 'iso';
    camTween = {
      t: 0, dur: 1.1,
      fromPos: camera.position.clone(),
      toPos: isoPortrait ? new THREE.Vector3(30, 21, 15.5)
        : new THREE.Vector3(c.pos[0] * distMul, c.pos[1] * (name === 'top' ? distMul : 1), c.pos[2] * distMul),
      fromTgt: controls ? controls.target.clone() : new THREE.Vector3(0, 0.8, 0),
      toTgt: new THREE.Vector3(c.tgt[0], c.tgt[1], c.tgt[2])
    };
  }
  document.querySelectorAll('.camBtn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.camBtn').forEach(function (b) { b.classList.remove('on'); });
      btn.classList.add('on');
      goCam(btn.getAttribute('data-cam'));
    });
  });

  /* klik agent */
  var raycaster = new THREE.Raycaster();
  var downPos = null;
  renderer.domElement.addEventListener('pointerdown', function (e) { downPos = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', function (e) {
    if (!downPos) return;
    var moved = Math.hypot(e.clientX - downPos[0], e.clientY - downPos[1]);
    downPos = null;
    if (moved > 7) return;
    var ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1,
                                -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    var hits = raycaster.intersectObjects(employees.map(function (em) { return em.parts.group; }), true);
    if (!hits.length) return;
    var emp = hits[0].object.userData.emp;
    if (!emp) return;
    if (emp.state !== 'work') { forceReturn(emp, true); return; }
    if (emp.mode === 'ready' || emp.mode === 'sip' || emp.mode === 'stretch') {
      queueVal = Math.min(12, queueVal + 1);
      setMode(emp, 'ring', 1.5);
      showToast('Panggilan masuk untuk ' + emp.name + '!');
    } else if (emp.mode === 'call') {
      setMode(emp, 'help', 4.5);
      showToast(emp.name + ' butuh bantuan supervisor!');
    } else if (emp.mode === 'help') {
      setMode(emp, 'call', 8 + Math.random() * 6);
      showToast('Supervisor membantu — ' + emp.name + ' lanjut On Call.');
    } else if (emp.mode === 'acw') {
      setMode(emp, 'ready', 1.2);
      showToast(emp.name + ' selesai wrap-up, siap terima panggilan.');
    } else if (emp.mode === 'ring') {
      showToast(emp.name + ' sedang mengangkat telepon…');
    }
  });

  /* ============================== adegan awal langsung hidup ============================== */
  var initialModes = ['call', 'ready', 'call', 'acw', 'call', 'ready',
                      'call', 'acw', 'ready', 'call', 'call', 'ready'];
  employees.forEach(function (emp, i) {
    var m = initialModes[i];
    var dur = m === 'call' ? 9 + Math.random() * 11
      : m === 'acw' ? 3 + Math.random() * 4
      : 2.5 + Math.random() * 5;
    setMode(emp, m, dur);
    emp.seatedTime = 6 + Math.random() * 14;
  });
  /* 1 istirahat, 2 huddle, 9 di meja (campuran On Call / Ready / Wrap-up) */
  sendToBreak(employees[7], false);
  sendToHuddle(employees[1], employees[11], false);
  drawWallboard(5, 3);

  /* ============================== loop ============================== */
  var simMinutes = 9 * 60;
  var clockEl = document.getElementById('clock');
  var nCall = document.getElementById('nCall'), nReady = document.getElementById('nReady');
  var nAcw = document.getElementById('nAcw'), nBreak = document.getElementById('nBreak');
  var nQueue = document.getElementById('nQueue');
  var last = performance.now(), hudT = 0, screenT = 0, wbT = 0, queueT = 0, simT = 0;

  function counts() {
    var c = { call: 0, ready: 0, acw: 0, away: 0 };
    employees.forEach(function (e) {
      if (e.state !== 'work') { c.away++; return; }
      if (e.mode === 'call' || e.mode === 'ring' || e.mode === 'help') c.call++;
      else if (e.mode === 'acw') c.acw++;
      else c.ready++;
    });
    return c;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var dt = paused ? 0 : rawDt * speedMul;
    simT += dt;

    if (dt > 0) {
      managerTick(dt);
      employees.forEach(function (emp) { updateEmployee(emp, dt, simT); });

      simMinutes += dt;
      if (simMinutes >= 17 * 60) simMinutes = 9 * 60;
      var hh = Math.floor(simMinutes / 60), mm = Math.floor(simMinutes % 60);
      hourHand.rotation.z = -((hh % 12) + mm / 60) / 12 * Math.PI * 2;
      minHand.rotation.z = -(mm / 60) * Math.PI * 2;

      bubbles.forEach(function (b, i) {
        b.position.y += dt * (0.1 + i * 0.015);
        if (b.position.y > 1.9) b.position.y = 1.34;
      });
      plants.forEach(function (p, i) { p.rotation.z = Math.sin(simT * 1.1 + i * 2) * 0.03; });
      printPaper.position.z = 0.44 + Math.max(0, Math.sin(simT * 0.35)) * 0.12;
      clouds.forEach(function (c, i) {
        c.position.x += dt * (0.14 + i * 0.03);
        if (c.position.x > 19) c.position.x = -19;
      });

      /* antrian & metrik wallboard bergerak pelan */
      queueT += dt;
      if (queueT > 2.6) {
        queueT = 0;
        queueVal = Math.max(0, Math.min(11, queueVal + (Math.random() < 0.52 ? 1 : -1)));
        slaVal = Math.max(91, Math.min(99, slaVal + (Math.random() < 0.5 ? 1 : -1)));
        ahtSec = Math.max(165, Math.min(285, ahtSec + Math.floor(Math.random() * 17) - 8));
      }

      screenT += dt;
      if (screenT > 0.5) {
        screenT = 0;
        screens.forEach(function (s) { drawScreen(s, simT); });
      }
      wbT += dt;
      if (wbT > 0.7) {
        wbT = 0;
        var wc = counts();
        drawWallboard(wc.call, wc.ready);
      }
      hudT += dt;
      if (hudT > 0.25) {
        hudT = 0;
        var c = counts();
        clockEl.textContent = String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
        nCall.textContent = c.call;
        nReady.textContent = c.ready;
        nAcw.textContent = c.acw;
        nBreak.textContent = c.away;
        nQueue.textContent = queueVal;
      }
    }

    if (camTween) {
      camTween.t += rawDt;
      var k = clamp01(camTween.t / camTween.dur);
      var ease = k * k * (3 - 2 * k);
      camera.position.lerpVectors(camTween.fromPos, camTween.toPos, ease);
      var tgt = new THREE.Vector3().lerpVectors(camTween.fromTgt, camTween.toTgt, ease);
      if (controls) controls.target.copy(tgt); else camera.lookAt(tgt);
      if (k >= 1) camTween = null;
    }
    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
})();
