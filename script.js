(function () {
  // --- Same-page tab switching with URL hash sync ---
  var tabButtons = document.querySelectorAll('.tab-link');
  var tabPanels = document.querySelectorAll('.tab-panel');
  var validTabs = [];

  tabButtons.forEach(function (btn) {
    var name = btn.getAttribute('data-tab');
    if (name) validTabs.push(name);
  });

  function activateTab(tabName, updateHash) {
    var target = validTabs.indexOf(tabName) !== -1 ? tabName : 'about';

    tabButtons.forEach(function (btn) {
      var isActive = btn.getAttribute('data-tab') === target;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    tabPanels.forEach(function (panel) {
      var isMatch = panel.id === 'panel-' + target;
      panel.hidden = !isMatch;
    });

    if (updateHash) {
      var nextHash = target === 'about' ? '' : '#' + target;
      if (window.location.hash !== nextHash) {
        if (nextHash) {
          window.history.replaceState(null, '', nextHash);
        } else {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }
    }
  }

  tabButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activateTab(btn.getAttribute('data-tab'), true);
    });
  });

  function syncFromHash() {
    var hash = window.location.hash.replace(/^#/, '').toLowerCase();
    activateTab(hash || 'about', false);
  }

  window.addEventListener('hashchange', syncFromHash);
  syncFromHash();

  // --- Left-rail subtopic switching ---
  document.querySelectorAll('.tab-panel-rail').forEach(function (panel) {
    var railLinks = panel.querySelectorAll('.subtopic-link');
    var subPanels = panel.querySelectorAll('.subtopic-panel');

    railLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        var target = link.getAttribute('data-subtopic');
        railLinks.forEach(function (item) {
          var isActive = item === link;
          item.classList.toggle('active', isActive);
          if (isActive) item.setAttribute('aria-current', 'true');
          else item.removeAttribute('aria-current');
        });
        subPanels.forEach(function (sub) {
          sub.hidden = sub.getAttribute('data-subtopic-panel') !== target;
        });
      });
    });
  });

  // --- Subtle ambient starfield + shooting stars + distant drifting spacecraft ---
  var canvas = document.getElementById('space-canvas');
  var ctx = canvas ? canvas.getContext('2d') : null;
  var motionBtn = document.getElementById('motion-toggle');
  var motionLabel = document.getElementById('motion-label');

  var prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var paused = prefersReduced;

  var width = 0;
  var height = 0;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var stars = [];
  var meteors = [];
  var ship = null;
  var nextMeteorAt = 0;
  var nextShipAt = 0;
  var rafId = null;

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function resize() {
    if (!canvas || !ctx) return;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
    if (paused) drawFrame(performance.now(), 0);
  }

  function buildStars() {
    var count = Math.max(55, Math.min(130, Math.round((width * height) / 11500)));
    stars = [];
    for (var i = 0; i < count; i++) {
      var tintRoll = Math.random();
      var color =
        tintRoll < 0.14
          ? '235, 206, 158'
          : tintRoll < 0.36
          ? '185, 208, 240'
          : '232, 238, 246';
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: rand(0.45, 1.45),
        baseAlpha: rand(0.22, 0.78),
        twinkleAmp: rand(0.08, 0.28),
        twinkleSpeed: rand(0.0005, 0.0018),
        phase: Math.random() * Math.PI * 2,
        driftX: rand(-0.008, -0.002),
        driftY: rand(-0.002, 0.002),
        color: color
      });
    }
  }

  function spawnMeteor(now) {
    var angle = rand(2.38, 2.62);
    var speed = rand(0.32, 0.48);
    meteors.push({
      x: rand(width * 0.25, width * 0.95),
      y: rand(0, height * 0.38),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      len: rand(70, 120),
      born: now,
      life: rand(650, 950)
    });
    nextMeteorAt = now + rand(7500, 14000);
  }

  function spawnShip(now) {
    var fromLeft = Math.random() < 0.6;
    var speed = rand(0.032, 0.048);
    ship = {
      x: fromLeft ? -48 : width + 48,
      y: rand(height * 0.14, height * 0.56),
      vx: fromLeft ? speed : -speed,
      vy: rand(-0.004, 0.004),
      dir: fromLeft ? 1 : -1,
      scale: rand(0.78, 1.0),
      bobPhase: Math.random() * Math.PI * 2
    };
    nextShipAt = now + rand(20000, 32000);
  }

  function drawShip(s, now) {
    var bob = Math.sin(now * 0.0011 + s.bobPhase) * 3;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.scale(s.dir * s.scale, s.scale);
    ctx.globalAlpha = 0.55;

    var grad = ctx.createLinearGradient(-34, 0, -9, 0);
    grad.addColorStop(0, 'rgba(169, 196, 226, 0)');
    grad.addColorStop(0.75, 'rgba(217, 181, 124, 0.28)');
    grad.addColorStop(1, 'rgba(232, 238, 246, 0.55)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-9, 0);
    ctx.stroke();

    ctx.fillStyle = 'rgba(222, 230, 242, 0.78)';
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(-2, -3.5);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-7, -2);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-7, 2);
    ctx.lineTo(-10, 7);
    ctx.lineTo(-2, 3.5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(217, 181, 124, 0.85)';
    ctx.beginPath();
    ctx.arc(3.5, 0, 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawFrame(now, dt) {
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      if (!paused && dt) {
        st.x += st.driftX * dt;
        st.y += st.driftY * dt;
        if (st.x < -2) st.x = width + 2;
        if (st.x > width + 2) st.x = -2;
        if (st.y < -2) st.y = height + 2;
        if (st.y > height + 2) st.y = -2;
      }
      var twinkle = paused ? 0 : Math.sin(now * st.twinkleSpeed + st.phase) * st.twinkleAmp;
      var alpha = Math.max(0.08, Math.min(0.9, st.baseAlpha + twinkle));
      ctx.fillStyle = 'rgba(' + st.color + ',' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (paused) return;

    if (now >= nextMeteorAt) spawnMeteor(now);
    for (var m = meteors.length - 1; m >= 0; m--) {
      var mt = meteors[m];
      var age = now - mt.born;
      if (age >= mt.life) {
        meteors.splice(m, 1);
        continue;
      }
      if (dt) {
        mt.x += mt.vx * dt;
        mt.y += mt.vy * dt;
      }
      var fade = Math.sin((age / mt.life) * Math.PI);
      var mag = Math.hypot(mt.vx, mt.vy) || 1;
      var tx = mt.x - (mt.vx / mag) * mt.len;
      var ty = mt.y - (mt.vy / mag) * mt.len;

      var mg = ctx.createLinearGradient(tx, ty, mt.x, mt.y);
      mg.addColorStop(0, 'rgba(232, 238, 246, 0)');
      mg.addColorStop(1, 'rgba(232, 238, 246, ' + (fade * 0.55).toFixed(3) + ')');
      ctx.strokeStyle = mg;
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(mt.x, mt.y);
      ctx.stroke();
    }

    if (!ship && now >= nextShipAt) spawnShip(now);
    if (ship) {
      if (dt) {
        ship.x += ship.vx * dt;
        ship.y += ship.vy * dt;
      }
      drawShip(ship, now);
      if (ship.x < -70 || ship.x > width + 70) {
        ship = null;
      }
    }
  }

  var lastTime = 0;
  function tick(now) {
    if (paused) return;
    var dt = lastTime ? Math.min(48, now - lastTime) : 16;
    lastTime = now;
    drawFrame(now, dt);
    rafId = window.requestAnimationFrame(tick);
  }

  function updateToggleUI() {
    if (!motionBtn || !motionLabel) return;
    motionBtn.setAttribute('aria-pressed', String(paused));
    motionLabel.textContent = paused ? 'Sky: Off' : 'Sky: On';
  }

  function startLoop() {
    paused = false;
    updateToggleUI();
    lastTime = performance.now();
    if (!nextMeteorAt) nextMeteorAt = lastTime + 2200;
    if (!nextShipAt) nextShipAt = lastTime + 3600;
    rafId = window.requestAnimationFrame(tick);
  }

  function stopLoop() {
    paused = true;
    updateToggleUI();
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    meteors = [];
    ship = null;
    drawFrame(performance.now(), 0);
  }

  if (canvas && ctx) {
    resize();
    window.addEventListener('resize', resize);
    updateToggleUI();
    if (!paused) startLoop();
    if (motionBtn) {
      motionBtn.addEventListener('click', function () {
        if (paused) startLoop();
        else stopLoop();
      });
    }
  }
})();
