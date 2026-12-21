// The floor plan is shared by the renderer, range sensor, map and collision checks.
// Coordinates are metres in this fictional bay. Forward at the start points along -Z.
(() => {
  const el = id => document.getElementById(id),
    canvas = el('world'),
    station = el('station');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
    reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const boxes = [
    [-10, 3, 5, 2],
    [6, 3, 5, 2],
    [-3, -3, 2, 5],
    [11, -4, 3, 3],
    [-11, -7, 4, 2],
    [4, -8, 5, 2],
    [12, 8, 2, 3]
  ];
  const zones = [
    [-9, -2, 2.6, '#ffc260'],
    [8, -2, 2.4, '#c0d1dd'],
    [11, -9, 2.6, '#fa8392']
  ];
  const gates = [
      [1, 2],
      [3, -4]
    ],
    cameras = ['Chase', 'Onboard', 'Top', 'Orbit'];
  const terrain = (x, z) => .68 * clamp((2.4 - Math.abs(x + 5)) / 1.3) * clamp((2.7 - Math.abs(z - 6)) / 2);
  const hits = (x, z, r) => Math.abs(x) > 16 - r || Math.abs(z) > 10.5 - r || boxes.some(([a, b, w, h]) => Math
    .hypot(Math.max(0, Math.abs(x - a) - w / 2), Math.max(0, Math.abs(z - b) - h / 2)) <= r);
  const parts = {
    'Chassis': 'The frame supports the drivetrain, electronics and camera. Compare this illustration with the original CAD.',
    'Motors': 'Wheel motion changes the rover’s speed and direction. This simulation uses differential steering.',
    'Battery': 'Supplies electrical power. The voltage curve and discharge rate here are illustrative.',
    'ESP32': 'Coordinates sensor readings and drive commands over Wi-Fi.',
    'ESP32-CAM': 'Sends a forward video feed to the operator’s dashboard.',
    'Ultrasonic': 'Estimates distance from the time taken for an echo to return. Here a ray checks the floor plan.',
    'MQ-2': 'Responds to smoke and several gases. This display shows a relative index without concentration units.',
    'IMU': 'Measures motion. The simulated pitch and roll come from wheel contact heights.'
  };
  let s, view, visible = true,
    frame = 0,
    last = 0,
    dirty = true,
    keys = new Set(),
    stick = [0, 0],
    brake = false;
  const distance = (x, z) => Math.hypot(x - s.x, z - s.z);

  function reset() {
    s = {
      x: 0,
      z: 8,
      a: 0,
      v: 0,
      turn: 0,
      time: 0,
      travel: 0,
      battery: 100,
      wheel: [0, 0],
      mode: 0,
      inspect: false,
      part: 'Chassis',
      split: false,
      solo: false,
      run: false,
      trail: [],
      marks: [],
      history: [],
      level: 0,
      msg: '',
      goal: 0,
      passed: new Set(),
      nextSample: 0
    };
    el('stick').hidden = false;
    el('events').replaceChildren();
    el('inspection').hidden = true;
    el('inspect').textContent = 'Inspect rover';
    el('camera').textContent = 'Camera · Chase';
    el('start').textContent = 'Start simulation →';
    sense();
    select('Chassis');
    pause(true);
    mission();
    view?.reset();
  }
  const time = () => [Math.floor(s.time / 60), Math.floor(s.time % 60)].map(x => String(x).padStart(2, '0'))
    .join(':');

  function log(msg) {
    const li = document.createElement('li');
    li.textContent = time() + '  ' + msg;
    el('events').prepend(li);
    if (el('events').children.length > 12) el('events').lastChild.remove();
  }

  function mission() {
    const free = !el('route').selectedIndex;
    if (!free) {
      const met = [s.travel >= 4, s.gas >= 55, s.passed.size === 2, distance(0, 8) < 1.2];
      if (met[s.goal]) {
        log('Mission 0' + (++s.goal) + ' complete');
        s.passed.clear()
      }
    }
    const tasks = ['Drive 4 m to survey the bay', 'Find the gold zone to the west', 'Cross both purple gates (' +
      s.passed.size + '/2)', 'Return to green home base'
    ];
    el('objective').textContent = free ?
      'Explore at your own pace. Choose the inspection route for guided objectives.' : s.goal === 4 ?
      '4/4 complete · ' + time() + ' · ' + s.travel.toFixed(1) + ' m · ' + s.marks.length + ' alerts' : (s.goal +
        1) + '/4 · ' + tasks[s.goal];
  }
  el('route').onchange = () => {
    s.goal = 0;
    s.passed.clear();
    mission()
  };

  function sense() {
    const dx = -Math.sin(s.a),
      dz = -Math.cos(s.a);
    let r = .65;
    while (r < 8.65 && !hits(s.x + dx * r, s.z + dz * r, 0)) r += .05;
    s.range = Math.min(8, r - .65);
    s.gas = 5 + 93 * clamp(1 - distance(-9, -2) / 5);
    s.signal = clamp(100 - distance(0, 8) * 2.6 - 36 * clamp(1 - distance(11, -9) / 5), 2, 100);
    s.fog = clamp(1 - distance(8, -2) / 3);
    groundPose();
    const risks = [
      ['Gas', s.gas >= 75 ? 2 : s.gas >= 40 ? 1 : 0],
      ['Range', s.range < .35 ? 2 : s.range < 1.3 ? 1 : 0],
      ['Battery', s.battery < 8 ? 2 : s.battery < 22 ? 1 : 0],
      ['Wi-Fi', s.signal < 15 ? 2 : s.signal < 35 ? 1 : 0],
      ['Camera', s.fog > .2 ? 1 : 0],
      ['IMU', Math.abs(s.pitch) + Math.abs(s.roll) > .12 ? 1 : 0]
    ];
    s.risks = Object.fromEntries(risks);
    s.level = Math.max(...Object.values(s.risks));
    const msg = ['NORMAL', 'WARNING', 'CRITICAL'][s.level] + risks.filter(x => x[1]).map(x => ' · ' + x[0]).join(
      '');
    if (msg !== s.msg) {
      s.msg = msg;
      log(msg);
      if (s.level) {
        s.marks.push([s.x, s.z]);
        if (s.marks.length > 80) s.marks.shift();
        window.dispatchEvent(new Event('rover-alert'))
      }
    }
  }

  function groundPose() {
    s.height = terrain(s.x, s.z);
    const dx = -Math.sin(s.a),
      dz = -Math.cos(s.a);
    const slope = (x, z) => Math.atan(terrain(s.x + x * .5, s.z + z * .5) - terrain(s.x - x * .5, s.z - z * .5));
    s.pitch = slope(dx, dz);
    s.roll = slope(-dz, dx);
  }

  function step(dt) {
    const down = (...codes) => Number(codes.some(c => keys.has(c)));
    const stop = brake || down('Space') || !s.battery;
    const drive = clamp(down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown') + stick[1], -1, 1);
    const steer = clamp(down('KeyA', 'ArrowLeft') - down('KeyD', 'ArrowRight') - stick[0], -1, 1);
    s.v += ((stop ? 0 : drive * 3) - s.v) * (1 - Math.exp(-dt * (stop ? 19 : 3)));
    s.turn += ((stop ? 0 : steer * 1.65) - s.turn) * (1 - Math.exp(-dt * 7));
    s.a += s.turn * dt;
    let move = s.v * dt;
    const x = s.x - Math.sin(s.a) * move,
      z = s.z - Math.cos(s.a) * move;
    if (hits(x, z, .83)) {
      s.v = move = 0
    } else {
      s.x = x;
      s.z = z
    }
    s.time += dt;
    s.travel += Math.abs(move);
    // Update suspension every frame while sampling the instrument history at 10 Hz.
    groundPose();
    s.wheel[0] += move - s.turn * dt * .49;
    s.wheel[1] += move + s.turn * dt * .49;
    s.battery = Math.max(0, s.battery - dt * (.025 + .085 * Math.abs(s.v) + .04 * Math.abs(s.turn)));
    if (s.goal === 2) gates.forEach(([gx, gz], i) => {
      if (distance(gx, gz) < 1) s.passed.add(i)
    });
    if (s.time >= s.nextSample) {
      s.nextSample = s.time + .1;
      sense();
      s.history.push([s.gas / 100, s.range / 8]);
      if (s.history.length > 110) s.history.shift();
      if (!s.trail.length || distance(...s.trail.at(-1)) > .25) s.trail.push([s.x, s.z]);
      if (s.trail.length > 1800) s.trail.shift();
      mission();
      dashboard();
    }
  }
  const fields = ['Speed', 'Battery', 'Voltage', 'Range', 'Gas', 'IMU', 'Wi-Fi', 'Camera', 'Motors', 'Travel'];
  el('readings').innerHTML = fields.map(name => '<div>' + name + '<b></b><i></i></div>').join('');

  function dashboard() {
    const deg = x => Math.round(x * 180 / Math.PI) + '°';
    const values = [Math.abs(s.v).toFixed(1) + ' m/s', s.battery.toFixed(1) + '%', (9 + .036 * s.battery)
      .toFixed(2) + ' V', (s.range >= 8 ? '≥8' : s.range.toFixed(2)) + ' m', Math.round(s.gas) + ' / 100', deg(
        s.pitch) + ' / ' + deg(s.roll), Math.round(s.signal) + '%', s.fog > .2 ? 'Low visibility' : 'Online', !
      s.run ? 'Paused' : brake || keys.has('Space') ? 'Braking' : Math.abs(s.v) + Math.abs(s.turn) > .03 ?
      'Driving' : 'Idle', s.travel.toFixed(1) + ' m'
    ];
    const bars = [Math.abs(s.v) / 3, s.battery / 100, s.battery / 100, s.range / 8, s.gas / 100, Math.abs(s
      .pitch) + Math.abs(s.roll), s.signal / 100, 1 - s.fog, +s.run, s.travel / 50];
    fields.forEach((name, i) => {
      const row = el('readings').children[i];
      row.firstElementChild.textContent = values[i];
      row.firstElementChild.className = ['', 'warning', 'critical'][s.risks[name] || 0];
      row.lastElementChild.style.transform = 'scaleX(' + clamp(bars[i]) + ')'
    });
    el('clock').textContent = time();
    el('osd').textContent = (s.inspect ? 'INSPECTION' : view?.flat ? 'MAP' : s.mode === 1 ? 'ESP32-CAM · SIM' :
      cameras[s.mode].toUpperCase()) + ' / ' + time() + ' / ' + values[6] + ' Wi-Fi' + (view?.flat ?
      ' / 2D fallback' : '');
    el('alert').textContent = s.msg;
    el('alert').className = ['', 'warning', 'critical'][s.level];
    const g = el('graph').getContext('2d');
    g.clearRect(0, 0, 640, 96);
    ['#ffc260', '#65bbff'].forEach((color, j) => {
      g.beginPath();
      s.history.forEach((a, i) => g.lineTo(640 - (s.history.length - i) * 5.8, 92 - a[j] * 88));
      g.strokeStyle = color;
      g.lineWidth = 3;
      g.stroke()
    });
    drawMap(el('map'));
  }

  function drawMap(target) {
    const c = target.getContext('2d'),
      k = Math.min(target.width / 32, target.height / 21);
    c.setTransform(k, 0, 0, k, target.width / 2, target.height / 2);
    c.fillStyle = '#102338';
    c.fillRect(-16, -10.5, 32, 21);

    function dot(x, z, r, color) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, z, r, 0, Math.PI * 2);
      c.fill()
    }
    for (const [x, z, r, color] of zones) dot(x, z, r, color + '72');
    dot(0, 8, 1, '#4fd5a5');
    c.fillStyle = '#286ca5';
    c.fillRect(-7.4, 3.3, 4.8, 5.4);
    for (const [x, z] of gates) dot(x, z, 1, '#b293ff');
    c.strokeStyle = '#bed0de';
    c.lineWidth = .09;
    for (const [x, z, w, h] of boxes) c.strokeRect(x - w / 2, z - h / 2, w, h);
    c.beginPath();
    for (const [x, z] of s.trail) c.lineTo(x, z);
    c.strokeStyle = '#71dfff28';
    c.lineWidth = 2;
    c.stroke();
    c.strokeStyle = '#6aeaff';
    c.lineWidth = .1;
    c.stroke();
    s.marks.forEach(([x, z]) => dot(x, z, .18, '#ff6868'));
    c.translate(s.x, s.z);
    c.rotate(-s.a);
    c.fillStyle = 'white';
    c.beginPath();
    c.moveTo(0, -.84);
    c.lineTo(-.55, .65);
    c.lineTo(.55, .65);
    c.fill();
  }

  // Input is scoped to the focused canvas. Releasing focus clears all motion commands.
  function clear() {
    keys.clear();
    stick = [0, 0];
    brake = false;
    el('stick').firstElementChild.style.transform = 'none'
  }

  function pause(value) {
    clear();
    s.run = !value;
    el('pause').textContent = s.run ? 'Pause' : s.time ? 'Resume' : 'Start';
    el('startPanel').hidden = s.run || s.inspect;
    el('start').textContent = s.time ? 'Resume →' : 'Start simulation →';
    if (s.run) canvas.focus({
      preventScroll: true
    });
    dashboard();
    requestFrame();
  }

  function select(name) {
    s.part = name;
    el('partInfo').textContent = name + ' · ' + parts[name];
    for (const b of el('parts').children) b.setAttribute('aria-pressed', b.textContent === name);
    el('isolate').textContent = s.solo ? 'Show all' : 'Isolate';
    el('split').textContent = s.split ? 'Assemble' : 'Explode';
    requestFrame();
  }
  for (const name in parts) {
    const b = document.createElement('button');
    b.textContent = name;
    b.onclick = () => select(name);
    el('parts').append(b)
  }
  el('split').onclick = () => {
    s.split = !s.split;
    select(s.part)
  };
  el('isolate').onclick = () => {
    s.solo = !s.solo;
    select(s.part)
  };
  el('inspect').onclick = () => {
    s.inspect = !s.inspect;
    s.solo = s.split = false;
    el('inspection').hidden = !s.inspect;
    el('stick').hidden = s.inspect;
    el('inspect').textContent = s.inspect ? 'Exit inspection' : 'Inspect rover';
    view?.reset();
    pause(true);
    select(s.part);
  };
  el('start').onclick = el('pause').onclick = () => {
    if (s.inspect) el('inspect').click();
    pause(s.run)
  };
  el('camera').onclick = () => {
    if (s.inspect) el('inspect').click();
    s.mode = (s.mode + 1) % 4;
    el('camera').textContent = 'Camera · ' + cameras[s.mode];
    dashboard();
    if (s.run) canvas.focus({
      preventScroll: true
    });
    requestFrame()
  };
  el('reset').onclick = reset;
  el('full').onclick = async () => {
    if (station.classList.contains('expanded')) station.classList.remove('expanded');
    else try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await station.requestFullscreen()
    }
    catch {
      station.classList.add('expanded')
    }
    canvas.focus({
      preventScroll: true
    });
  };
  canvas.onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const action = {
      KeyC: 'camera',
      KeyF: 'full',
      KeyP: 'pause',
      KeyR: 'reset'
    } [e.code];
    if (action) {
      if (!e.repeat) {
        el(action).click();
        canvas.focus({
          preventScroll: true
        })
      }
      return
    }
    if (!s.run || !['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
      .includes(e.code)) return;
    e.preventDefault();
    keys.add(e.code);
  };
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') station.classList.remove('expanded')
  });
  window.addEventListener('keyup', e => keys.delete(e.code));
  canvas.onblur = clear;
  window.addEventListener('blur', () => {
    if (s.run) pause(true)
  });
  const pad = el('stick');
  pad.onpointerdown = e => {
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    pad.onpointermove(e)
  };
  pad.onpointermove = e => {
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const box = pad.getBoundingClientRect(),
      x = e.clientX - box.left - 48,
      y = e.clientY - box.top - 48,
      k = Math.max(30, Math.hypot(x, y));
    stick = [x / k, -y / k];
    pad.firstElementChild.style.transform = 'translate(' + 30 * x / k + 'px,' + 30 * y / k + 'px)';
  };
  pad.onlostpointercapture = () => {
    stick = [0, 0];
    pad.firstElementChild.style.transform = 'none'
  };
  el('brake').onpointerdown = e => {
    e.target.setPointerCapture(e.pointerId);
    brake = true
  };
  el('brake').onlostpointercapture = () => brake = false;
  el('brake').onclick = () => {
    s.v = s.turn = 0
  };

  function requestFrame() {
    dirty = true;
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }

  function tick(now) {
    frame = 0;
    if (!visible || document.hidden) return;
    const dt = Math.max(0, Math.min(.05, (now - last) / 1000));
    last = now;
    dirty = false;
    if (s.run) step(dt);
    view?.draw(dt);
    if (s.run || dirty) requestFrame();
  }
  new ResizeObserver(requestFrame).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestFrame();
    else if (s.run) pause(true)
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && s.run) pause(true);
    else requestFrame()
  });
  reset();

  function fallback() {
    const flat = document.createElement('canvas');
    flat.width = 800;
    flat.height = 525;
    flat.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;object-fit:contain';
    canvas.after(flat);
    view = {
      flat: true,
      draw: () => drawMap(flat),
      reset() {}
    };
    for (const id of ['camera', 'split', 'isolate']) el(id).hidden = true;
    el('inspection').querySelector('p').textContent = 'Map mode · use the notes below to explore components.';
    log('3D unavailable · using map');
    dashboard();
    requestFrame();
  }
  async function build() {
    const [T, {
      OrbitControls
    }] = await Promise.all([import('three'), import('three/addons/controls/OrbitControls.js')]);
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: true
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const V = (...a) => new T.Vector3(...a),
      scene = new T.Scene(),
      cam = new T.PerspectiveCamera(56, 1, .04, 95),
      orbit = new OrbitControls(cam, canvas);
    orbit.enabled = false;
    orbit.minDistance = 1;
    orbit.maxDistance = 14;
    orbit.maxPolarAngle = Math.PI * .49;
    orbit.addEventListener('change', requestFrame);
    scene.background = new T.Color(0x26394b);
    scene.fog = new T.FogExp2(0x8293a5, .018);
    const light = new T.DirectionalLight(0xfff1db, 2.6);
    light.position.set(-9, 19, 7);
    light.castShadow = true;
    Object.assign(light.shadow.camera, {
      left: -22,
      right: 22,
      top: 22,
      bottom: -22,
      near: .5,
      far: 55
    });
    light.shadow.camera.updateProjectionMatrix();
    light.shadow.mapSize.set(1536, 1536);
    light.shadow.normalBias = .012;
    scene.add(light, new T.HemisphereLight(0xd6ecff, 0x455365, 1.6));
    const bay = new T.Group(),
      bot = new T.Group();
    scene.add(bay, bot);
    const cube = new T.BoxGeometry(),
      drum = new T.CylinderGeometry(.5, .5, 1, 24),
      materials = new Map();

    function mesh(parent, geo, col, x, y, z, w, h, d) {
      if (!materials.has(col)) materials.set(col, new T.MeshStandardMaterial({
        color: col,
        metalness: .32,
        roughness: .54
      }));
      const obj = new T.Mesh(geo, materials.get(col));
      obj.scale.set(w, h, d);
      obj.position.set(x, y, z);
      obj.castShadow = h > .05;
      obj.receiveShadow = true;
      parent.add(obj);
      return obj;
    }
    const box = (p, ...args) => mesh(p, cube, ...args),
      steel = 0x506070,
      navy = 0x182936,
      gold = 0xf5ab32,
      blue = 0x289fea;
    // Grain and expansion joints repeat over the same surface used by the slope sensor.
    const tile = document.createElement('canvas');
    tile.width = tile.height = 256;
    const ctx = tile.getContext('2d');
    ctx.fillStyle = '#777f88';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#494f55';
    ctx.strokeRect(0, 0, 256, 256);
    for (let i = 0; i < 14000; i++) {
      ctx.fillStyle = i % 2 ? '#ffffff12' : '#00000012';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2)
    }
    const texture = new T.CanvasTexture(tile);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(16, 10.5);
    texture.colorSpace = T.SRGBColorSpace;
    const ground = new T.PlaneGeometry(32, 21, 320, 210);
    ground.rotateX(-Math.PI / 2);
    const pos = ground.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, terrain(pos.getX(i), pos.getZ(i)));
    ground.computeVertexNormals();
    const floor = new T.Mesh(ground, new T.MeshStandardMaterial({
      map: texture
    }));
    floor.receiveShadow = true;
    bay.add(floor);
    for (const sign of [-1, 1]) {
      box(bay, steel, 0, 2, sign * 10.6, 32, 4, .2);
      box(bay, steel, 16.1 * sign, 2, 0, .2, 4, 21);
      for (let x = -15; x < 16; x += 3) {
        box(bay, navy, x, 2, sign * 10.45, .18, 4, .2);
        box(bay, 0xc0efff, x, 3.5, sign * 10.28, 1.8, .09, .12)
      }
      for (let y of [2.2, 2.55]) mesh(bay, drum, y > 2.3 ? gold : navy, sign * 15.7, y, 0, .23, 21, .23)
        .rotation.x = Math.PI / 2;
      for (let z = -10; z < 10; z += 1.5) box(bay, 0xf2d2a0, sign * 1.65, .008, z, .08, .01, .8);
    }
    boxes.forEach(([x, z, w, d], i) => {
      const color = [0x315a7d, 0x9d5938, 0x3a6670][i % 3];
      box(bay, color, x, .85, z, w, 1.7, d);
      for (const sign of [-1, 1]) {
        for (let j = .16; j < w; j += .3) box(bay, color, x - w / 2 + j, .86, z + sign * d / 2, .07, 1.45,
          .08);
        for (const y of [.1, 1.6]) box(bay, navy, x, y, z + sign * d / 2, w, .12, .09);
        box(bay, steel, x + sign * w / 2, .8, z, .07, 1.5, d * .6);
        for (let k = 0; k < 6; k++) box(bay, navy, x + sign * (w / 2 + .04), .53 + k * .1, z, .04, .04, d *
          .45);
        box(bay, gold, x + sign * (w / 2 - .1), .88, z, .12, 1.7, d + .1);
      }
    });

    function ring(x, z, r, color) {
      const o = new T.Mesh(new T.RingGeometry(r - .1, r, 64), new T.MeshBasicMaterial({
        color
      }));
      o.rotation.x = -Math.PI / 2;
      o.position.set(x, .02, z);
      bay.add(o)
    }
    zones.forEach(a => ring(...a));
    gates.forEach(([x, z]) => ring(x, z, 1, 0xad76ff));
    ring(0, 8, 1, 0x49fabe);
    for (let j = 0; j < 18; j++) box(bay, gold, 9 + j * .3, .02, -6.7, .14, .02, .58).rotation.y = .55;
    for (let z = 3.6; z <= 8.4; z += .4) box(bay, blue, -5, terrain(-5, z) + .02, z, 1.9, .018, .06);
    // Each inspection group has a home position and a separate explode direction.
    const groups = {},
      wheels = [];

    function group(name, x, y, z) {
      const g = new T.Group();
      g.name = name;
      g.userData.offset = V(x, y, z);
      groups[name] = g;
      bot.add(g);
      return g;
    }
    const base = group('Chassis', 0, -.22, 0);
    box(base, navy, 0, .26, 0, .84, .16, 1.24);
    box(base, steel, 0, .37, 0, .87, .06, 1.17);
    const motors = group('Motors', 0, -.1, 0);
    for (const sign of [-1, 1]) {
      box(base, gold, .4 * sign, .41, 0, .06, .09, 1.09);
      for (const z of [-.42, .42]) {
        const w = new T.Group();
        motors.add(w);
        w.position.set(sign * .49, .2, z);
        wheels.push(w);
        mesh(w, drum, 0x10151a, 0, 0, 0, .38, .2, .38).rotation.z = Math.PI / 2;
        mesh(w, drum, steel, sign * .1, 0, 0, .24, .03, .24).rotation.z = Math.PI / 2;
        box(w, gold, sign * .12, 0, 0, .02, .05, .18);
        for (let i = 0; i < 14; i++) {
          const t = i * Math.PI / 7;
          box(w, 0x242831, 0, .19 * Math.cos(t), .19 * Math.sin(t), .2, .023, .05).rotation.x = t
        }
      }
    }
    box(group('Battery', 0, .2, .52), 0x273744, 0, .5, .29, .62, .18, .45);
    const board = group('ESP32', 0, .52, 0);
    box(board, 0x177668, 0, .46, -.15, .52, .09, .36);
    box(board, navy, 0, .53, -.15, .23, .07, .23);
    for (let i = 0; i < 9; i++) box(board, gold, -.2 + i * .05, .53, -.29, .02, .07, .02);
    const head = group('ESP32-CAM', 0, .75, -.25);
    box(head, steel, 0, .64, -.39, .08, .47, .08);
    box(head, navy, 0, .85, -.42, .33, .2, .17);
    mesh(head, drum, blue, 0, .85, -.54, .15, .12, .15).rotation.x = Math.PI / 2;
    const sonar = group('Ultrasonic', 0, .1, -.64);
    box(sonar, blue, 0, .36, -.62, .45, .2, .04);
    for (let x of [-.13, .13]) mesh(sonar, drum, 0xbccada, x, .36, -.67, .15, .1, .15).rotation.x = Math.PI /
    2;
    mesh(group('MQ-2', -.6, .38, 0), drum, 0xb2bac2, -.32, .54, -.15, .15, .24, .15);
    box(group('IMU', .65, .4, 0), blue, .32, .49, -.15, .14, .08, .2);
    const lamp = box(base, 0x46ffad, 0, .35, .63, .32, .045, .02);
    lamp.material.emissiveIntensity = 1.6;
    // Wall-mounted service pipes and valve wheels stay outside the driving lane.
    for (const sign of [-1, 1])
      for (const x of [-12, -6, 6, 12]) {
        const z = sign * 10.23;
        mesh(bay, drum, 0x9ba8ae, x, 1.56, z, .19, 3.12, .19);
        for (const y of [.45, 1.35, 1.68, 2.85]) mesh(bay, drum, navy, x, y, z, .28, .09, .28);
        mesh(bay, drum, steel, x, 1.52, z - sign * .13, .14, .3, .14).rotation.x = Math.PI / 2;
        const valve = new T.Mesh(new T.TorusGeometry(.22, .035, 8, 24), materials.get(gold));
        valve.position.set(x, 1.52, z - sign * .28);
        bay.add(valve);
        box(bay, gold, x, 1.52, z - sign * .28, .42, .04, .04);
        box(bay, gold, x, 1.52, z - sign * .28, .04, .42, .04);
      }
    // Batch repeated wall panels, container ribs and lane markings by material.
    // Keep every moving or selectable part of the rover independent.
    for (const material of materials.values()) {
      const panels = bay.children.filter(m => m.geometry === cube && m.material === material);
      if (panels.length < 4) continue;
      const batch = new T.InstancedMesh(cube, material, panels.length);
      panels.forEach((panel, i) => {
        panel.updateMatrix();
        batch.setMatrixAt(i, panel.matrix);
        bay.remove(panel);
      });
      batch.castShadow = panels.some(p => p.castShadow);
      batch.receiveShadow = true;
      bay.add(batch);
    }
    const ray = new T.Raycaster(),
      aim = V(),
      start = V();
    let previous = -1,
      spread = 0,
      entering = false;
    canvas.addEventListener('pointerdown', e => start.set(e.clientX, e.clientY, 0));
    canvas.addEventListener('pointerup', e => {
      if (!s.inspect || Math.hypot(start.x - e.clientX, start.y - e.clientY) > 6) return;
      const b = canvas.getBoundingClientRect();
      ray.setFromCamera({
        x: (e.clientX - b.left) / b.width * 2 - 1,
        y: 1 - (e.clientY - b.top) / b.height * 2
      }, cam);
      let obj = ray.intersectObjects(bot.children.filter(g => g.visible), true)[0]?.object;
      if (obj) {
        while (obj.parent !== bot) obj = obj.parent;
        select(obj.name)
      }
    });

    function draw(dt) {
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      if (!width || !height) return;
      if (cam.aspect !== width / height || canvas.width !== Math.floor(width * renderer.getPixelRatio())) {
        renderer.setSize(width, height, false);
        cam.aspect = width / height;
        cam.updateProjectionMatrix()
      }
      bot.position.set(s.x, s.height, s.z);
      bot.rotation.set(s.pitch, s.a, s.roll, 'YXZ');
      bay.visible = !s.inspect;
      scene.fog.density = s.inspect ? 0 : .016 + s.fog * .26;
      lamp.material.emissive.set([0x34eeaa, gold, 0xff3610][s.level]);
      const target = Number(s.inspect && s.split);
      spread = reduced ? target : spread + (target - spread) * Math.min(1, dt * 9);
      if (Math.abs(spread - target) > .004) requestFrame();
      else spread = target;
      for (const g of bot.children) {
        g.visible = !s.inspect || !s.solo || g.name === s.part;
        g.position.copy(g.userData.offset).multiplyScalar(spread)
      }
      wheels.forEach((w, i) => {
        w.rotation.x = -s.wheel[i >> 1] / .2;
        w.position.x = Math.sign(w.position.x) * (.49 + .45 * spread)
      });
      const mode = s.inspect ? 4 : s.mode,
        center = bot.position.clone().add(V(0, .47, 0));
      orbit.enabled = mode >= 3;
      if (orbit.enabled) {
        if (previous !== mode) {
          orbit.target.copy(center);
          entering = true
        }
        if (entering) {
          const dest = center.clone().add(V(1.8, 1.3, 2.2).multiplyScalar(s.inspect ? 1 : 1.7));
          cam.position.lerp(dest, reduced ? 1 : 1 - Math.exp(-dt * 10));
          if (cam.position.distanceTo(dest) > .005) requestFrame();
          else entering = false;
        } else if (!s.inspect) {
          cam.position.add(center.clone().sub(orbit.target));
          orbit.target.copy(center)
        }
        aim.copy(orbit.target);
        orbit.update();
      } else {
        const forward = V(-Math.sin(s.a), 0, -Math.cos(s.a)),
          eye = center.clone(),
          look = center.clone();
        if (mode === 0) {
          let back = .14;
          while (back < 3.5 && !hits(s.x - forward.x * back, s.z - forward.z * back, .12)) back += .1;
          eye.addScaledVector(forward, -back);
          eye.y += 2;
          look.addScaledVector(forward, 1.5);
        } else if (mode === 1) {
          eye.copy(bot.localToWorld(V(0, .85, -.65)));
          look.copy(bot.localToWorld(V(0, .66, -6)));
        } else {
          eye.add(V(0, 13, .01))
        }
        const t = reduced || previous < 0 ? 1 : 1 - Math.exp(-dt * 9);
        cam.position.lerp(eye, t);
        aim.lerp(look, t);
        cam.lookAt(aim);
        if (!s.run && cam.position.distanceTo(eye) > .002) requestFrame();
      }
      previous = mode;
      renderer.render(scene, cam);
    }
    view = {
      draw,
      reset() {
        previous = -1;
        requestFrame()
      }
    };
    window.addEventListener('pagehide', e => {
      if (e.persisted) return;
      cancelAnimationFrame(frame);
      orbit.dispose();
      scene.traverse(o => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        o.material?.dispose()
      });
      texture.dispose();
      renderer.dispose()
    });
    requestFrame();
  }
  if (window.WebGL2RenderingContext) build().catch(fallback);
  else fallback();
})();
