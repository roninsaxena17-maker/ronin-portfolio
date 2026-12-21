// Page enhancements are independent of the simulator and its rendering library.
(() => {
  const q = s => document.querySelector(s),
    body = document.body;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const flow = q('.flow');
  if (flow) {
    const nodes = [...flow.querySelectorAll('button')],
      svg = flow.querySelector('svg');
    const edges = flow.dataset.edges.split(' ');
    // Read the actual positions so the paths follow the responsive grid.
    function connect() {
      const width = flow.clientWidth,
        height = flow.clientHeight;
      const boxes = nodes.map(n => ({
        x: n.offsetLeft,
        y: n.offsetTop,
        w: n.offsetWidth,
        h: n.offsetHeight
      }));
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      svg.innerHTML =
        '<defs><marker id="arrowhead" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#549cde"/></marker></defs>';
      for (const edge of edges) {
        const [a, b] = [boxes[edge[0]], boxes[edge[1]]];
        let d;
        if (a.y === b.y) {
          const right = b.x > a.x;
          d = 'M' + (a.x + (right ? a.w : 0)) + ' ' + (a.y + a.h / 2) + ' H' + (b.x + (right ? 0 : b.w));
        } else if (a.x === b.x && Math.abs(a.y - b.y) < a.h * 2) {
          const down = b.y > a.y;
          d = 'M' + (a.x + a.w / 2) + ' ' + (a.y + (down ? a.h : 0)) + ' V' + (b.y + (down ? 0 : b.h));
        } else if (b.y < a.y && a.x !== b.x) {
          d = 'M' + (a.x + a.w / 2) + ' ' + (a.y + a.h) + ' v10 H3 V' + (b.y + b.h / 2) + ' H' + b.x;
        } else if (a.x !== b.x) {
          const mid = (a.y + a.h + b.y) / 2;
          d = 'M' + (a.x + a.w / 2) + ' ' + (a.y + a.h) + ' V' + mid + ' H' + (b.x + b.w / 2) + ' V' + b.y;
        } else {
          const right = a.x > width / 2 && b.x > width / 2;
          d = 'M' + (a.x + (right ? a.w : 0)) + ' ' + (a.y + a.h / 2) + ' H' + (right ? width - 3 : 3) + ' V' + (
            b.y + b.h / 2) + ' H' + (b.x + (right ? b.w : 0));
        }
        svg.insertAdjacentHTML('beforeend', '<path data-edge="' + edge + '" d="' + d +
          '" fill="none" marker-end="url(#arrowhead)"/>');
      }
      light();
    }
    let index = 0;

    function light() {
      svg.querySelectorAll('[data-edge]').forEach(p => p.classList.toggle('current', p.dataset.edge.includes(
        String(index))));
    }

    function show(i) {
      index = i;
      nodes.forEach((n, j) => n.setAttribute('aria-pressed', i === j));
      q('.explain').textContent = nodes[i].dataset.note;
      light();
    }
    nodes.forEach((n, i) => n.onclick = () => show(i));
    show(0);
    connect();
    new ResizeObserver(connect).observe(flow);
    new IntersectionObserver(([entry]) => flow.classList.toggle('running', entry.isIntersecting)).observe(flow);
    const content = [...document.querySelectorAll(
      '.feature p,.rows p,.rows h2,main .instrument>p:not(.explain)')];

    function reading() {
      const text = content.filter(p => p.getClientRects().length).map(p => p.innerText).join(' ');
      q('#reading').textContent = Math.max(1, Math.ceil(text.trim().split(/\s+/).length / 200)) + ' min read';
    }
    const observer = new MutationObserver(reading);
    content.forEach(p => observer.observe(p, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true
    }));
    reading();
  }
  const load = q('.load-model');
  if (load) load.onclick = () => {
    const frame = document.createElement('iframe');
    frame.title = 'Blueprint to 3D assembly';
    frame.src = '../assembly.html?exp=cad&embed=1&model=' + load.dataset.model;
    load.replaceWith(frame);
    frame.focus();
  };
  // Static QR files point to the production URL even in a local preview.
  const share = q('[data-share]');
  if (share) share.onclick = () => {
    const name = share.dataset.share,
      home = name === 'portfolio';
    const url = 'https://ronin-portfolio-phi.vercel.app' + (home ? '' : '/projects/' + name + '.html');
    const path = (home ? '' : '../') + 'assets/qr/' + name;
    const dialog = document.createElement('dialog');
    dialog.className = 'share-card';
    dialog.setAttribute('aria-label', 'Share link');
    dialog.innerHTML = '<button class="btn close-share">Close ×</button><h2>Ronin Saxena</h2>' +
      '<img src="' + path + '.png" width="240" height="240" alt="QR code for the link below"><a href="' + url +
      '">' + url + '</a>' +
      '<div class="actions"><button class="btn primary copy">Copy link</button><a class="btn" download href="' +
      path + '.png">PNG ↓</a><a class="btn" download href="' + path +
      '.svg">SVG ↓</a></div><p role="status"></p>';
    body.append(dialog);
    dialog.onclose = () => dialog.remove();
    dialog.querySelector('.close-share').onclick = () => dialog.close();
    dialog.querySelector('.copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(url);
        dialog.querySelector('p').textContent = 'Link copied'
      } catch {
        dialog.querySelector('p').textContent = 'Select the link above to copy it.'
      }
    };
    if (navigator.share) {
      const b = document.createElement('button');
      b.className = 'btn';
      b.textContent = 'Share…';
      b.onclick = () => navigator.share({
        url,
        title: document.title
      }).catch(e => {
        if (e.name !== 'AbortError') dialog.querySelector('p').textContent = 'Use Copy link instead.'
      });
      dialog.querySelector('.actions').append(b);
    }
    dialog.showModal();
  };
  // Temporary overlays leave the saved appearance preference unchanged.
  let meter, x = 0,
    y = 0,
    last = 0,
    frames = 0,
    anim, typed = -Infinity;

  function pointer(e) {
    x = Math.round(e.clientX);
    y = Math.round(e.clientY)
  }

  function measure(t) {
    frames++;
    if (t - last >= 500) {
      meter.textContent = 'ENGINEER MODE · ' + Math.round(1000 * frames / (t - last)) + ' FPS · ' + innerWidth +
        ' × ' + innerHeight + ' · X ' + x + ' Y ' + y + ' · motion ' + (reduced.matches ? 'reduced' : 'enabled');
      frames = 0;
      last = t;
    }
    anim = requestAnimationFrame(measure);
  }

  function engineer() {
    if (body.classList.toggle('engineer')) {
      meter = document.createElement('output');
      meter.textContent = 'ENGINEER MODE';
      meter.setAttribute('aria-live', 'off');
      body.append(meter);
      addEventListener('pointermove', pointer);
      last = performance.now();
      frames = 0;
      anim = requestAnimationFrame(measure);
    } else {
      meter.remove();
      removeEventListener('pointermove', pointer);
      cancelAnimationFrame(anim)
    }
  }
  const blueprint = () => body.classList.toggle('blueprint');
  addEventListener('toggle-engineer', engineer);
  addEventListener('toggle-blueprint', blueprint);

  function activate() {
    if (q('.rs-secret')) return;
    const chip = document.createElement('div');
    chip.className = 'rs-secret';
    chip.setAttribute('aria-hidden', 'true');
    chip.innerHTML = '<i></i><b>RS</b>';
    body.append(chip);
    const circuit = q('.circuit');
    if (!reduced.matches) circuit?.classList.add('energised');
    setTimeout(() => {
      chip.remove();
      circuit?.classList.remove('energised')
    }, 2200);
  }
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.target
      .isContentEditable ||
      e.target.closest('input,textarea,select,dialog,[role=textbox],#station,.shell')) return;
    if (e.key === 'Escape') {
      if (body.classList.contains('engineer')) engineer();
      body.classList.remove('blueprint');
      q('.rs-secret')?.remove();
    }
    if (e.shiftKey && e.code === 'KeyE') engineer();
    if (e.shiftKey && e.code === 'KeyB') blueprint();
    if (e.code === 'KeyS' && performance.now() - typed < 950) activate();
    typed = e.code === 'KeyR' ? performance.now() : -Infinity;
  });
})();
