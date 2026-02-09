(function () {
  const data = window.HPSPixelPetData || {};
  const options = data.options || {};
  const isLoggedIn = Boolean(data.isLoggedIn);
  const restUrl = data.restUrl;
  const nonce = data.nonce;

  const defaultState = {
    hunger: 80,
    hygiene: 80,
    fun: 80,
    energy: 80,
    mood: 80,
    poop: false,
    sleeping: false,
    lastUpdate: Date.now(),
  };

  const decay = {
    hunger: Number(options.decay_hunger || 1),
    hygiene: Number(options.decay_hygiene || 0.8),
    fun: Number(options.decay_fun || 1),
    energy: Number(options.decay_energy || 0.7),
    mood: Number(options.decay_mood || 0.5),
  };

  const LOCAL_KEY = 'hps_pixel_pet_state';
  let pendingSave = null;
  let lastServerSave = 0;

  function clamp(value) {
    return Math.max(0, Math.min(100, value));
  }

  function loadLocal() {
    try {
      const raw = window.localStorage.getItem(LOCAL_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (err) {
      return null;
    }
    return null;
  }

  function saveLocal(state) {
    try {
      window.localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
    } catch (err) {
      return;
    }
  }

  function fetchServerState() {
    if (!isLoggedIn || !restUrl) {
      return Promise.resolve(null);
    }
    return fetch(restUrl, {
      headers: {
        'X-WP-Nonce': nonce,
      },
    })
      .then((res) => res.json())
      .catch(() => null);
  }

  function saveServerState(state, immediate = false) {
    if (!isLoggedIn || !restUrl) {
      return;
    }
    const now = Date.now();
    if (!immediate && now - lastServerSave < 4000) {
      if (pendingSave) {
        clearTimeout(pendingSave);
      }
      pendingSave = setTimeout(() => saveServerState(state, true), 4000);
      return;
    }
    lastServerSave = now;
    fetch(restUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-WP-Nonce': nonce,
      },
      body: JSON.stringify(state),
    }).catch(() => null);
  }

  function mergeState(base, incoming) {
    const next = { ...base };
    if (incoming && typeof incoming === 'object') {
      Object.keys(base).forEach((key) => {
        if (incoming[key] !== undefined) {
          next[key] = incoming[key];
        }
      });
    }
    return next;
  }

  function applyDecay(state) {
    const now = Date.now();
    const elapsed = Math.max(0, (now - state.lastUpdate) / 1000);
    if (elapsed === 0) {
      return state;
    }
    const updated = { ...state };
    if (updated.sleeping) {
      updated.energy = clamp(updated.energy + elapsed * 6);
      updated.mood = clamp(updated.mood + elapsed * 0.3);
    } else {
      updated.hunger = clamp(updated.hunger - elapsed * decay.hunger);
      updated.hygiene = clamp(updated.hygiene - elapsed * decay.hygiene);
      updated.fun = clamp(updated.fun - elapsed * decay.fun);
      updated.energy = clamp(updated.energy - elapsed * decay.energy);
      updated.mood = clamp(updated.mood - elapsed * decay.mood);
    }
    updated.lastUpdate = now;
    return updated;
  }

  function createWidget(container) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const menuButton = document.createElement('button');
    const menu = document.createElement('div');
    const buttonList = document.createElement('div');

    menuButton.className = 'hps-pixel-pet__burger';
    menuButton.type = 'button';
    menuButton.textContent = '≡';
    menuButton.setAttribute('aria-label', (data.i18n && data.i18n.burgerLabel) || 'Menu');

    canvas.className = 'hps-pixel-pet__canvas';
    canvas.setAttribute('aria-label', (data.i18n && data.i18n.canvasLabel) || 'Pixel pet');
    canvas.setAttribute('role', 'img');

    menu.className = 'hps-pixel-pet__menu';
    buttonList.className = 'hps-pixel-pet__menu-list';

    const labels = data.i18n || {};
    const actions = [
      { key: 'feed', label: labels.feed || '🍖 Feed' },
      { key: 'play', label: labels.play || '⚽ Play' },
      { key: 'clean', label: labels.clean || '🧹 Clean' },
      { key: 'sleep', label: labels.sleep || '💤 Sleep' },
      { key: 'close', label: labels.close || '✖ Close' },
    ];

    actions.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hps-pixel-pet__menu-item';
      btn.textContent = item.label;
      btn.addEventListener('click', () => handleMenuAction(item.key));
      buttonList.appendChild(btn);
    });

    menu.appendChild(buttonList);
    container.appendChild(canvas);
    container.appendChild(menuButton);
    container.appendChild(menu);

    menuButton.addEventListener('click', () => {
      menu.classList.toggle('is-open');
    });
    canvas.addEventListener('click', () => {
      menu.classList.toggle('is-open');
    });

    return { canvas, ctx, menu, menuButton };
  }

  function getThoughtBubble(state) {
    if (!options.thought_bubbles) {
      return '';
    }
    if (state.sleeping) {
      return 'Zz';
    }
    if (state.poop) {
      return '💩';
    }
    if (state.hunger < 40) {
      return '🍖';
    }
    if (state.fun < 40) {
      return '⚽';
    }
    if (state.energy < 30) {
      return 'Zz';
    }
    return '';
  }

  function handleMenuAction(action) {
    if (action === 'close') {
      currentWidget.menu.classList.remove('is-open');
      return;
    }
    if (action === 'feed') {
      state.hunger = clamp(state.hunger + 25);
      state.mood = clamp(state.mood + 5);
      state.poop = Math.random() > 0.6;
    }
    if (action === 'play') {
      state.fun = clamp(state.fun + 25);
      state.energy = clamp(state.energy - 12);
      state.mood = clamp(state.mood + 8);
    }
    if (action === 'clean') {
      state.hygiene = clamp(state.hygiene + 30);
      state.mood = clamp(state.mood + 6);
      state.poop = false;
    }
    if (action === 'sleep') {
      state.sleeping = !state.sleeping;
      state.mood = clamp(state.mood + 2);
    }
    state.lastUpdate = Date.now();
    saveLocal(state);
    saveServerState(state, true);
  }

  function drawPixelSprite(ctx, sprite, x, y, pixelSize, palette) {
    sprite.forEach((row, rowIndex) => {
      row.split('').forEach((cell, colIndex) => {
        if (cell === '.') {
          return;
        }
        ctx.fillStyle = palette[cell] || palette.main;
        ctx.fillRect(x + colIndex * pixelSize, y + rowIndex * pixelSize, pixelSize, pixelSize);
      });
    });
  }

  function drawBattery(ctx, x, y, width, height, value, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);
    const fillWidth = Math.max(0, Math.floor((width - 2) * (value / 100)));
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, fillWidth, height - 2);
    ctx.fillRect(x + width, y + height / 3, 2, height / 3);
  }

  const spriteRight = [
    '........................',
    '........................',
    '...........rrr..........',
    '.........rrrrrrr........',
    '........rrrrrrrrr.......',
    '.......rrr...rrrrr......',
    '......rrr....rrrrr......',
    '......rrr....rrrrr......',
    '......rrr....rrrrr......',
    '......rrrrrrrrrrrr......',
    '......rrrbbrrrrrbb......',
    '......rrrbbrrrrrbb......',
    '......rrrrrrrrrrrr......',
    '........rrr..rrr........',
    '.......rrr....rrr.......',
    '......rrr......rrr......',
    '.....rrr........rrr.....',
    '....rrr..........rrr....',
    '...rrr............rrr...',
    '...rrr............rrr...',
    '...rrr.....bb.....rrr...',
    '....rrr....bb....rrr....',
    '.....rrr........rrr.....',
    '......rrr......rrr......',
  ];

  const spriteLeft = spriteRight.map((row) => row.split('').reverse().join(''));

  let state = mergeState(defaultState, loadLocal());
  let currentWidget = null;
  let direction = 1;
  let positionX = 0;
  let velocity = 0.4;
  let lastFrame = 0;
  let frame = 0;

  function setupWidget(container) {
    const size = Number(container.dataset.size || options.default_size || 250);
    const color = container.dataset.color || options.accent_color || '#f91942';
    const widget = createWidget(container);
    widget.canvas.width = size;
    widget.canvas.height = size;

    if (container.dataset.mode === 'overlay') {
      container.style.setProperty('--hps-offset-x', `${container.dataset.offsetX || options.offset_x || 16}px`);
      container.style.setProperty('--hps-offset-y', `${container.dataset.offsetY || options.offset_y || 16}px`);
      container.dataset.position = container.dataset.position || options.position || 'bottom-left';
    }

    return { ...widget, size, color };
  }

  function updateState() {
    state = applyDecay(state);
    saveLocal(state);
    saveServerState(state);
  }

  function drawWidget(widget, timestamp) {
    const ctx = widget.ctx;
    const size = widget.size;
    const pixel = Math.floor(size / 32);
    const scale = pixel > 0 ? pixel : 1;
    const originY = Math.floor(size * 0.45);
    const bubble = getThoughtBubble(state);

    ctx.clearRect(0, 0, size, size);

    if (timestamp - lastFrame > 1000 / 30) {
      frame += 1;
      lastFrame = timestamp;
      if (!state.sleeping) {
        positionX += direction * velocity * (state.energy > 20 ? 1 : 0.5);
      }
      if (positionX < 0) {
        positionX = 0;
        direction = 1;
      }
      if (positionX > size - 24 * scale) {
        positionX = size - 24 * scale;
        direction = -1;
      }
      if (Math.random() < 0.005) {
        direction *= -1;
      }
    }

    const stepOffset = state.sleeping ? 0 : Math.sin(frame / 5) * scale;
    const sprite = direction === 1 ? spriteRight : spriteLeft;
    const palette = {
      r: widget.color,
      b: '#000000',
      main: widget.color,
    };
    drawPixelSprite(ctx, sprite, positionX, originY + stepOffset, scale, palette);

    if (bubble) {
      ctx.fillStyle = widget.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(positionX + 12 * scale, originY - 12 * scale, 12 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.font = `${12 * scale}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(bubble, positionX + 12 * scale, originY - 7 * scale);
    }

    if (state.sleeping) {
      const zOffset = (timestamp / 300) % (8 * scale);
      ctx.fillStyle = widget.color;
      ctx.font = `${10 * scale}px sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText('Z', positionX + 18 * scale, originY - 20 * scale - zOffset);
      ctx.fillText('Z', positionX + 24 * scale, originY - 30 * scale - zOffset * 1.4);
    }

    drawBattery(ctx, 8, 8, 40, 10, state.energy, widget.color);
  }

  function loop(timestamp) {
    if (!currentWidget) {
      return;
    }
    drawWidget(currentWidget, timestamp);
    if (timestamp % 1000 < 17) {
      updateState();
    }
    window.requestAnimationFrame(loop);
  }

  function init() {
    const containers = document.querySelectorAll('.hps-pixel-pet');
    if (!containers.length) {
      return;
    }

    Promise.resolve(fetchServerState()).then((serverState) => {
      state = mergeState(state, serverState);
      state = applyDecay(state);
      saveLocal(state);

      containers.forEach((container) => {
        currentWidget = setupWidget(container);
        container.classList.add(`hps-pixel-pet--${container.dataset.position || options.position}`);
      });

      window.requestAnimationFrame(loop);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
