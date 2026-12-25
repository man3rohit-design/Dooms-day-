(() => {
  const canvas = document.querySelector('#incursion');
  const ctx = canvas.getContext('2d');
  const shell = document.querySelector('.experience');
  const playButton = document.querySelector('.play-control');
  const soundButton = document.querySelector('.sound-control');
  const expandButton = document.querySelector('.expand-control');
  const timeEl = document.querySelector('#time');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let width = 0;
  let height = 0;
  let scale = 1;
  let frame;
  let startedAt = performance.now();
  let pausedAt = 0;
  let isPaused = reducedMotion.matches;
  let audioContext;
  let oscillator;
  let gain;
  let isSoundOn = false;
  let ruptureAt = Number.NEGATIVE_INFINITY;

  const random = (seed) => {
    const value = Math.sin(seed * 97.31) * 43758.5453123;
    return value - Math.floor(value);
  };

  const resize = () => {
    const box = shell.getBoundingClientRect();
    scale = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.round(box.width);
    height = Math.round(box.height);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  };

  const gradient = (x0, y0, x1, y1, stops) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => g.addColorStop(at, color));
    return g;
  };

  function drawSky(time) {
    const seam = height * .5;
    const phase = Math.sin(time * .0002) * 0.08;
    ctx.fillStyle = gradient(0, 0, 0, seam, [
      [0, '#140c1f'], [.37, '#342144'], [.72, '#a75d64'], [1, '#f0a36f'],
    ]);
    ctx.fillRect(0, 0, width, seam);

    ctx.save();
    ctx.translate(0, height);
    ctx.scale(1, -1);
    ctx.fillStyle = gradient(0, 0, 0, seam, [
      [0, '#170b20'], [.37, '#352242'], [.72, '#a55d62'], [1, '#f5ad74'],
    ]);
    ctx.fillRect(0, 0, width, seam);
    ctx.restore();

    const glowX = width * (.83 + phase);
    const glow = ctx.createRadialGradient(glowX, seam - 10, 0, glowX, seam - 10, width * .72);
    glow.addColorStop(0, 'rgba(255, 218, 153, .74)');
    glow.addColorStop(.2, 'rgba(255, 166, 99, .3)');
    glow.addColorStop(1, 'rgba(255, 104, 82, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = 'rgba(255, 222, 180, .54)';
    for (let i = 0; i < 85; i++) {
      const x = random(i + 2) * width;
      const y = random(i + 83) * height * .47;
      const a = .25 + random(i + time * .0005) * .55;
      ctx.globalAlpha = a;
      ctx.fillRect(x, y, i % 7 === 0 ? 1.4 : .7, i % 7 === 0 ? 1.4 : .7);
    }
    ctx.globalAlpha = 1;
  }

  function drawMountain(y, flip, time) {
    const center = width * .49;
    const peak = y + (flip ? 178 : -178);
    const base = y + (flip ? -4 : 4);
    ctx.save();
    if (flip) {
      ctx.translate(0, y * 2);
      ctx.scale(1, -1);
    }
    const path = new Path2D();
    path.moveTo(-20, base);
    path.lineTo(width * .15, base - 20);
    path.lineTo(width * .32, base - 65);
    path.lineTo(center, peak);
    path.lineTo(width * .64, base - 70);
    path.lineTo(width * .86, base - 28);
    path.lineTo(width + 20, base);
    path.closePath();
    ctx.fillStyle = gradient(0, peak, 0, base, [[0, '#171e3b'], [.35, '#26304d'], [1, '#101225']]);
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    ctx.globalAlpha = .62;
    for (let i = 0; i < 125; i++) {
      const px = center + (random(i + 197) - .5) * width * .8;
      const py = peak + random(i + 351) * (base - peak);
      const len = 10 + random(i + 67) * 44;
      ctx.strokeStyle = i % 4 === 0 ? '#f8ba78' : '#6d5572';
      ctx.lineWidth = .45 + random(i) * .7;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (center - px) * .08, py + len);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  function drawCity(y, inverted, time) {
    const direction = inverted ? 1 : -1;
    const baseline = y;
    ctx.save();
    if (inverted) {
      ctx.translate(0, height);
      ctx.scale(1, -1);
      y = height - y;
    }
    const hue = 34 + Math.sin(time * .0004) * 7;
    for (let i = 0; i < 56; i++) {
      const x = i * (width / 54) - 6;
      const buildingW = 4 + random(i + 12) * 15;
      const buildingH = 16 + random(i + 3) * 68;
      const top = y - buildingH;
      ctx.fillStyle = `hsla(${hue}, 35%, ${12 + random(i) * 12}%, .93)`;
      ctx.fillRect(x, top, buildingW, buildingH);
      ctx.strokeStyle = 'rgba(255, 190, 112, .42)';
      ctx.lineWidth = .45;
      ctx.strokeRect(x + .2, top + .2, buildingW - .4, buildingH - .4);
      for (let row = 0; row < Math.floor(buildingH / 8); row++) {
        for (let col = 0; col < Math.floor(buildingW / 4); col++) {
          if (random(i * 59 + row * 5 + col + Math.floor(time / 780)) > .48) {
            ctx.fillStyle = `rgba(255, ${166 + Math.floor(random(i + col) * 68)}, 99, ${.26 + random(row + col) * .5})`;
            ctx.fillRect(x + 2 + col * 4, top + 4 + row * 8, 1.2, 1.7);
          }
        }
      }
      if (i % 8 === 0) {
        ctx.strokeStyle = 'rgba(255, 205, 130, .75)';
        ctx.beginPath();
        ctx.moveTo(x + buildingW * .5, top);
        ctx.lineTo(x + buildingW * .5, top - 11 - random(i) * 25);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = .38;
    ctx.strokeStyle = '#ffc378';
    ctx.lineWidth = .6;
    for (let j = 0; j < 9; j++) {
      const streetY = y - 7 - j * 9;
      ctx.beginPath();
      ctx.moveTo(0, streetY);
      ctx.lineTo(width, streetY + Math.sin(j * 2.4) * 3);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSeam(time) {
    const y = height * .5;
    const pulse = (Math.sin(time * .003) + 1) / 2;
    const sinceRupture = time - ruptureAt;
    const rupture = sinceRupture >= 0 ? Math.exp(-sinceRupture * .0018) : 0;
    const glow = ctx.createLinearGradient(0, y - 20, 0, y + 20);
    glow.addColorStop(0, 'rgba(255, 183, 104, 0)');
    glow.addColorStop(.46, `rgba(255, 204, 139, ${.36 + pulse * .22})`);
    glow.addColorStop(.5, `rgba(255, 245, 202, ${.85 + pulse * .15})`);
    glow.addColorStop(.54, `rgba(255, 177, 112, ${.32 + pulse * .2})`);
    glow.addColorStop(1, 'rgba(255, 155, 92, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, y - 26, width, 52);

    ctx.strokeStyle = `rgba(255, 237, 200, ${.5 + pulse * .45})`;
    ctx.lineWidth = 1.1 + pulse;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 5) {
      const jitter = Math.sin(x * .17 + time * .005) * (1.2 + rupture * 13);
      x === 0 ? ctx.moveTo(x, y + jitter) : ctx.lineTo(x, y + jitter);
    }
    ctx.stroke();

    for (let i = 0; i < 46; i++) {
      const x = random(i + 982) * width;
      const drift = (time * (.018 + random(i) * .06)) % 110;
      const yy = y + (i % 2 ? -1 : 1) * (4 + drift);
      ctx.fillStyle = i % 3 === 0 ? '#fff1c5' : '#f98d62';
      ctx.globalAlpha = (.22 + random(i) * .7) * (1 + rupture * .55);
      ctx.fillRect(x, yy, 1 + random(i + 1) * 2, 1 + random(i + 6) * 3);
    }
    ctx.globalAlpha = 1;
  }

  function drawFragments(time) {
    const y = height * .5;
    ctx.save();
    for (let i = 0; i < 120; i++) {
      const seed = i * 31;
      const x = random(seed) * width;
      const distance = 22 + random(seed + 3) * height * .47;
      const direction = i % 2 ? -1 : 1;
      const falling = (time * (.009 + random(seed + 10) * .035) + i * 19) % distance;
      const py = y + direction * (26 + falling);
      const size = .7 + random(seed + 9) * 3.8;
      ctx.save();
      ctx.translate(x, py);
      ctx.rotate(time * .001 * direction + seed);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 205, 129, .75)' : 'rgba(72, 91, 128, .55)';
      ctx.fillRect(-size, -size * .34, size * 2, size * .68);
      ctx.restore();
    }
    ctx.restore();
  }

  function render(now) {
    const elapsed = isPaused ? pausedAt : now - startedAt;
    // The inverted world completes its approach over one second, then holds
    // just above the convergence line.
    const approachProgress = Math.min(elapsed / 1000, 1);
    const approachEase = 1 - Math.pow(1 - approachProgress, 3);
    const upperWorldDrop = height * .145 * approachEase;
    ctx.clearRect(0, 0, width, height);
    drawSky(elapsed);

    // Keep the descending world above the seam while it closes the gap.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, height * .5);
    ctx.clip();
    ctx.translate(0, upperWorldDrop);
    drawMountain(height * .5 - 6, false, elapsed);
    drawCity(height * .11, true, elapsed);
    ctx.restore();

    drawMountain(height * .5 + 6, true, elapsed);
    drawCity(height * .89, false, elapsed);
    drawFragments(elapsed);
    drawSeam(elapsed);

    const seconds = Math.floor(elapsed / 1000);
    timeEl.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    if (!isPaused) frame = requestAnimationFrame(render);
  }

  function togglePause() {
    isPaused = !isPaused;
    playButton.setAttribute('aria-pressed', String(isPaused));
    playButton.setAttribute('aria-label', isPaused ? 'Play animation' : 'Pause animation');
    if (isPaused) {
      pausedAt = performance.now() - startedAt;
      cancelAnimationFrame(frame);
    } else {
      startedAt = performance.now() - pausedAt;
      frame = requestAnimationFrame(render);
    }
  }

  function toggleSound() {
    if (!audioContext) {
      audioContext = new AudioContext();
      oscillator = audioContext.createOscillator();
      gain = audioContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 43;
      gain.gain.value = 0;
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start();
    }
    isSoundOn = !isSoundOn;
    audioContext.resume();
    gain.gain.setTargetAtTime(isSoundOn ? .055 : 0, audioContext.currentTime, .08);
    soundButton.setAttribute('aria-pressed', String(isSoundOn));
    soundButton.setAttribute('aria-label', isSoundOn ? 'Turn ambient sound off' : 'Turn ambient sound on');
  }

  canvas.addEventListener('pointerdown', () => {
    ruptureAt = isPaused ? pausedAt : performance.now() - startedAt;
    shell.animate([
      { filter: 'brightness(1)' },
      { filter: 'brightness(1.3)' },
      { filter: 'brightness(1)' },
    ], { duration: 450, easing: 'ease-out' });
  });
  playButton.addEventListener('click', togglePause);
  soundButton.addEventListener('click', toggleSound);
  expandButton.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else shell.requestFullscreen?.();
  });
  reducedMotion.addEventListener('change', event => {
    if (event.matches && !isPaused) togglePause();
  });

  new ResizeObserver(resize).observe(shell);
  resize();
  if (!isPaused) frame = requestAnimationFrame(render);
  else render(0);
})();
