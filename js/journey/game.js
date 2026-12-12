(() => {
  const SCROLL_PER_LEVEL_VH = 220; // Tune how many viewport heights each chapter takes to explore.
  const NO_PARTICLES = [];
  const game = document.querySelector("#journey-game");
  const hud = game && game.querySelector(".journey-game-hud");
  const canvas = document.querySelector("#journey-canvas");
  const levelNumber = document.querySelector("#game-level-number");
  const levelName = document.querySelector("#game-level-name");
  const progress = document.querySelector("#game-progress");
  const progressFill = document.querySelector("#game-progress-fill");
  const actionHint = document.querySelector("#game-action");
  const liveRegion = document.querySelector("#journey-live");
  const restartButton = document.querySelector("#game-restart");
  const finishScreen = document.querySelector("#game-finish");
  const replayButton = document.querySelector("#game-replay");
  const content = window.JOURNEY_CONTENT;
  const worlds = window.JOURNEY_WORLDS;
  const Player = window.JourneyGirl;
  const playerSize = window.JOURNEY_PLAYER_SIZE;

  if (!game || !hud || !canvas || !levelNumber || !levelName || !progress || !progressFill || !actionHint || !liveRegion || !restartButton || !finishScreen || !replayButton || !content || !worlds || !Player || !playerSize) {
    throw new Error("Journey game is missing required markup or game data.");
  }
  const gameMain = game.parentElement;
  gameMain.style.height = `${100 + worlds.length * SCROLL_PER_LEVEL_VH}svh`;
  if (!Array.isArray(content.levels) || content.levels.length !== 4 || worlds.length !== content.levels.length || content.levels.some((level, index) => level.id !== worlds[index].id)) {
    throw new Error("Journey game content and world definitions must contain the same four levels in order.");
  }

  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Journey game requires a browser with 2D canvas support.");

  const levelCard = levelName.closest(".journey-game-level");
  if (!levelCard) throw new Error("Journey game requires its chapter card.");

  const captionPill = document.createElement("div");
  captionPill.className = "journey-game-caption";
  captionPill.hidden = true;
  captionPill.setAttribute("aria-live", "polite");
  captionPill.setAttribute("aria-atomic", "true");
  restartButton.insertAdjacentElement("afterend", captionPill);

  const captionBubble = document.createElement("div");
  captionBubble.className = "journey-object-bubble";
  captionBubble.setAttribute("role", "status");
  captionBubble.setAttribute("aria-live", "polite");
  captionBubble.setAttribute("aria-atomic", "true");
  captionBubble.setAttribute("aria-hidden", "true");
  const captionBubbleText = document.createElement("span");
  captionBubbleText.className = "journey-object-bubble-text";
  captionBubble.append(captionBubbleText);
  game.append(captionBubble);

  const itemCount = document.createElement("small");
  itemCount.className = "journey-game-item-count";
  itemCount.hidden = true;
  levelCard.append(itemCount);

  const contactLink = document.createElement("a");
  contactLink.className = "journey-game-home";
  contactLink.href = "about.html#contact";
  contactLink.textContent = "Get in touch";
  finishScreen.insertBefore(contactLink, replayButton);

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const approach = (value, target, amount) => value + (target - value) * Math.min(1, amount);
  const discoveredItems = new Set();
  const achievementTimes = new Map();
  const particles = [];
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const player = new Player();
  let reducedMotion = reducedMotionQuery.matches;
  let viewWidth = 1;
  let viewHeight = 1;
  let pixelRatio = 1;
  let groundY = 1;
  let journeyTop = 0;
  let currentCaption = "";
  let cameraX = 0;
  let lastFrameTime = 0;
  let lastCanvasX = NaN;
  let lastCanvasLevel = -1;
  let lastCanvasQuality = "";
  let animationId = 0;
  let levelIndex = 0;
  let scrollTargetX = 130;
  let levelProgress = 0;
  let activeItemId = null;
  let activeItemStartedAt = 0;
  let captionRevision = 0;
  let activeBubbleId = null;
  let captionBubbleWidth = 0;
  let captionBubbleHeight = 0;
  let captionBubbleNeedsMeasure = true;
  let captionSafeTop = 0;
  let transition = null;
  let completed = false;
  let celebrationUntil = 0;
  let previousPlayerX = 0;

  const state = {
    playerX: 130,
    velocityX: 0
  };

  const currentLevel = () => content.levels[levelIndex];
  const currentWorld = () => worlds[levelIndex];

  const announce = (message) => {
    liveRegion.textContent = "";
    window.requestAnimationFrame(() => {
      liveRegion.textContent = message;
    });
  };

  const captionForLevel = () => {
    const level = currentLevel();
    if (level.captionMode !== "hud") return { text: "" };
    return { text: level.achievement || level.title };
  };

  const updateCaptionRow = () => {
    if (currentLevel().captionMode !== "hud") {
      if (currentCaption || !captionPill.hidden) {
        currentCaption = "";
        captionRevision += 1;
        captionPill.hidden = true;
        captionPill.replaceChildren();
        captionPill.classList.remove("is-changing", "is-theatre-caption");
        captionPill.removeAttribute("aria-label");
      }
      return;
    }

    const caption = captionForLevel();
    const nextCaption = caption.title ? `${caption.title} · ${caption.detail}` : caption.text;
    if (nextCaption === currentCaption) return;
    currentCaption = nextCaption;
    const revision = ++captionRevision;
    captionPill.classList.add("is-changing");
    if (nextCaption) captionPill.hidden = false;
    window.requestAnimationFrame(() => {
      if (revision !== captionRevision) return;
      if (caption.title) {
        const title = document.createElement("span");
        title.className = "journey-game-caption-title";
        title.textContent = caption.title;
        const detail = document.createElement("span");
        detail.className = "journey-game-caption-detail";
        detail.textContent = caption.detail;
        captionPill.replaceChildren(title, detail);
        captionPill.classList.add("is-theatre-caption");
      } else {
        captionPill.textContent = caption.text;
        captionPill.classList.remove("is-theatre-caption");
      }
      if (nextCaption) {
        captionPill.setAttribute("aria-label", nextCaption);
        captionPill.classList.remove("is-changing");
      } else {
        captionPill.replaceChildren();
        window.setTimeout(() => {
          if (revision !== captionRevision || currentCaption) return;
          captionPill.hidden = true;
          captionPill.classList.remove("is-changing");
          captionPill.removeAttribute("aria-label");
        }, 300);
      }
    });
  };

  const sentenceCase = (text) => {
    if (text !== text.toUpperCase()) return text;
    return text.toLowerCase().replace(/^i\b/, "I");
  };

  const findCaptionTarget = () => {
    const level = currentLevel();
    if (level.captionMode !== "bubble" || transition || completed) return null;
    const targets = [
      ...(Array.isArray(level.captionObjects) ? level.captionObjects : []),
      ...(Array.isArray(level.items) ? level.items : [])
    ];
    const playerCenter = state.playerX + playerSize.width / 2;
    return targets
      .map((target) => ({
        target,
        distance: Math.abs(playerCenter - target.position * currentWorld().width)
      }))
      .filter(({ target, distance }) => (target.caption || level[target.captionKey]) && distance <= 250)
      .sort((left, right) => left.distance - right.distance)[0]?.target || null;
  };

  const updateCaptionBubble = () => {
    const level = currentLevel();
    const target = findCaptionTarget();
    if (!target) {
      if (activeBubbleId !== null) {
        activeBubbleId = null;
        captionBubble.classList.remove("is-visible");
        captionBubble.setAttribute("aria-hidden", "true");
      }
      return;
    }

    const id = `${level.id}:${target.id}`;
    if (activeBubbleId !== id) {
      activeBubbleId = id;
      captionBubble.classList.remove("is-visible");
      captionBubbleText.textContent = sentenceCase(target.caption || level[target.captionKey]);
      captionBubble.setAttribute("aria-label", captionBubbleText.textContent);
      captionBubble.setAttribute("aria-hidden", "false");
      captionBubbleNeedsMeasure = true;
      window.requestAnimationFrame(() => {
        if (activeBubbleId === id) captionBubble.classList.add("is-visible");
      });
    }

    if (captionBubbleNeedsMeasure) {
      captionBubbleWidth = captionBubble.offsetWidth;
      captionBubbleHeight = captionBubble.offsetHeight;
      captionBubbleNeedsMeasure = false;
    }

    const anchor = target.anchor || { x: 0, y: -168 };
    const parallax = Number.isFinite(target.parallax) ? target.parallax : 1;
    const anchorX = target.position * currentWorld().width - cameraX * parallax + (anchor.x || 0);
    const anchorY = anchor.origin === "canvas"
      ? viewHeight * (anchor.yFraction || 0) + (anchor.y || 0)
      : groundY + (anchor.y || 0);
    const left = clamp(anchorX - captionBubbleWidth / 2, 12, Math.max(12, viewWidth - captionBubbleWidth - 12));
    const pointerX = clamp(anchorX - left, 12, Math.max(12, captionBubbleWidth - 12));
    const top = Math.max(captionSafeTop, anchorY - captionBubbleHeight - 20);

    captionBubble.style.left = `${left}px`;
    captionBubble.style.top = `${top}px`;
    captionBubble.style.setProperty("--journey-bubble-pointer", `${pointerX}px`);
  };

  const setActionHint = (message) => {
    if (actionHint.textContent === message && !actionHint.hidden) return;
    actionHint.textContent = message;
    actionHint.hidden = !message;
  };

  const updateHud = () => {
    const world = currentWorld();
    const fraction = (levelIndex + clamp(state.playerX / world.width, 0, 1)) / worlds.length;
    levelNumber.textContent = `CHAPTER ${String(levelIndex + 1).padStart(2, "0")} / ${String(worlds.length).padStart(2, "0")}`;
    levelName.textContent = currentLevel().title;
    const level = currentLevel();
    const personalItems = Array.isArray(level.items) ? level.items : [];
    levelCard.classList.toggle("is-personal", level.id === "personal");
    itemCount.hidden = level.id !== "personal";
    if (level.id === "personal") {
      const collectedCount = personalItems.reduce((count, item) => count + Number(discoveredItems.has(item.id)), 0);
      itemCount.textContent = `${collectedCount}/${personalItems.length}`;
      itemCount.setAttribute("aria-label", `${collectedCount} of ${personalItems.length} hobbies explored`);
    }
    progress.setAttribute("aria-valuenow", String(Math.round(fraction * 100)));
    progressFill.style.transform = `scaleX(${fraction})`;
    updateCaptionRow();
    updateCaptionBubble();
  };

  const resizeCanvas = () => {
    const bounds = game.getBoundingClientRect();
    viewWidth = Math.max(1, bounds.width);
    viewHeight = Math.max(1, bounds.height);
    journeyTop = gameMain.getBoundingClientRect().top + window.scrollY;
    captionSafeTop = hud.offsetTop + hud.offsetHeight + 12;
    captionBubbleNeedsMeasure = true;
    const quality = window.SiteQuality ? window.SiteQuality.level : "medium";
    const maxPixelRatio = quality === "low" ? 1 : quality === "medium" ? 1.25 : 2;
    pixelRatio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    groundY = viewHeight * .84;
    canvas.width = Math.round(viewWidth * pixelRatio);
    canvas.height = Math.round(viewHeight * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    cameraX = clamp(cameraX, 0, Math.max(0, currentWorld().width - viewWidth));
    if (!animationId) render(performance.now());
  };

  const spawnCelebration = (worldX, worldY, colors) => {
    if (reducedMotion || window.SiteQuality && window.SiteQuality.level === "low") return;
    for (let index = 0; index < 48; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 65 + Math.random() * 210;
      const life = .75 + Math.random() * .85;
      particles.push({
        x: worldX,
        y: worldY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80,
        size: 2 + Math.random() * 3.5,
        life,
        maxLife: life,
        color: colors[index % colors.length]
      });
    }
  };

  const triggerAchievement = (timestamp, marker) => {
    const level = currentLevel();
    if (!level.achievement || achievementTimes.has(level.id)) return;
    achievementTimes.set(level.id, timestamp);
    celebrationUntil = timestamp + 1550;
    spawnCelebration(marker, groundY * .25, ["#5ee7e0", "#b698ff", "#ffb8df", "#ffe4a3"]);
    announce(level.achievement);
  };

  const updateActionPrompt = () => {
    if (completed || transition) {
      setActionHint("");
      return;
    }
    const world = currentWorld();
    if (levelIndex > 0 && state.playerX < world.startDoorX + 190) {
      setActionHint("Scroll up to return to the previous chapter");
    } else if (state.playerX > world.exitDoorX - 220) {
      setActionHint(levelIndex === worlds.length - 1 ? "Scroll down to complete the journey" : "Keep scrolling to enter the next chapter");
    } else {
      setActionHint("");
    }
  };

  const queueScrollDelta = (delta) => {
    void delta;
  };

  const startTransition = (direction, timestamp) => {
    if (transition || completed) return;
    const targetIndex = levelIndex + direction;
    if (targetIndex < 0) return;
    if (targetIndex >= worlds.length) {
      completed = true;
      state.velocityX = 0;
      scrollTargetX = state.playerX;
      finishScreen.hidden = false;
      finishScreen.setAttribute("aria-hidden", "false");
      announce("Journey complete.");
      setActionHint("");
      return;
    }
    state.velocityX = 0;
    scrollTargetX = state.playerX;
    transition = { direction, targetIndex, startedAt: timestamp, switched: false };
    updateActionPrompt();
  };

  const finishTransitionIfReady = (timestamp) => {
    if (!transition) return;
    const elapsed = timestamp - transition.startedAt;
    if (elapsed >= 450 && !transition.switched) {
      levelIndex = transition.targetIndex;
      const world = currentWorld();
      state.playerX = transition.direction > 0 ? 160 : world.width - 255;
      state.velocityX = 0;
      activeItemId = null;
      activeItemStartedAt = 0;
      scrollTargetX = state.playerX;
      player.carryingBook = currentLevel().carriesBook === true;
      cameraX = clamp(state.playerX - viewWidth * .32, 0, Math.max(0, world.width - viewWidth));
      previousPlayerX = state.playerX;
      transition.switched = true;
      updateHud();
      announce(`Chapter ${levelIndex + 1}: ${currentLevel().title}.`);
    }
    if (elapsed >= 900) transition = null;
  };

  const updateParticles = (deltaSeconds) => {
    for (let index = particles.length - 1; index >= 0; index -= 1) {
      const particle = particles[index];
      particle.life -= deltaSeconds;
      particle.x += particle.vx * deltaSeconds;
      particle.y += particle.vy * deltaSeconds;
      particle.vy += 190 * deltaSeconds;
      particle.vx *= Math.max(0, 1 - deltaSeconds * .42);
      if (particle.life <= 0) particles.splice(index, 1);
    }
  };

  const update = (timestamp, deltaSeconds) => {
    const viewportHeight = window.innerHeight || viewHeight;
    const journeyProgress = clamp(
      (window.scrollY - journeyTop) / (viewportHeight * SCROLL_PER_LEVEL_VH / 100),
      0,
      worlds.length
    );
    const previousLevelIndex = levelIndex;
    levelIndex = Math.min(Math.floor(journeyProgress), worlds.length - 1);
    levelProgress = journeyProgress >= worlds.length ? 1 : journeyProgress - levelIndex;
    completed = journeyProgress >= worlds.length;
    const oldX = state.playerX;
    const world = currentWorld();

    if (!transition) {
      const startX = levelIndex === 0 ? 130 : 160;
      scrollTargetX = startX + (world.exitDoorX - startX - 18) * levelProgress;
      state.playerX = clamp(scrollTargetX, 18, world.width - playerSize.width - 18);
      state.velocityX = previousLevelIndex === levelIndex && deltaSeconds > 0
        ? (state.playerX - oldX) / deltaSeconds
        : 0;
      finishScreen.hidden = !completed;
      finishScreen.setAttribute("aria-hidden", String(!completed));

      const achievementPosition = world.id === "sat"
        ? world.width * .52
        : world.id === "university"
          ? world.width * .48
          : null;
      if (achievementPosition !== null && previousPlayerX < achievementPosition && state.playerX >= achievementPosition) {
        triggerAchievement(timestamp, achievementPosition);
      }

      const level = currentLevel();
      const personalItems = Array.isArray(level.items) ? level.items : [];
      const activeItem = personalItems.find((item) => {
        const itemX = item.position * world.width;
        return Math.abs(state.playerX + playerSize.width / 2 - itemX) <= 250;
      }) || null;
      if (activeItem && !discoveredItems.has(activeItem.id)) {
        discoveredItems.add(activeItem.id);
        announce(`${activeItem.label} discovered. ${discoveredItems.size} of ${personalItems.length} explored.`);
      }

      const nextActiveItemId = activeItem ? activeItem.id : null;
      if (activeItemId !== nextActiveItemId) {
        activeItemId = nextActiveItemId;
        activeItemStartedAt = activeItem ? timestamp : 0;
      }
      updateParticles(deltaSeconds);
      cameraX = clamp(state.playerX - viewWidth * .34, 0, Math.max(0, world.width - viewWidth));
      previousPlayerX = state.playerX;
    } else {
      updateParticles(deltaSeconds);
    }

    if (oldX !== state.playerX || previousLevelIndex !== levelIndex) {
      updateHud();
      updateActionPrompt();
    }
  };

  const render = (timestamp) => {
    const world = currentWorld();
    const level = currentLevel();
    const quality = window.SiteQuality ? window.SiteQuality.level : "medium";
    const time = reducedMotion ? 0 : timestamp;
    const visualTime = quality === "low" ? 0 : quality === "medium" ? Math.floor(time / 33.333) * 33.333 : time;
    const scene = {
      width: viewWidth,
      height: viewHeight,
      pixelRatio,
      quality,
      groundY,
      world,
      level,
      cameraX,
      playerX: state.playerX,
      timestamp: visualTime,
      reducedMotion: reducedMotion || quality === "low",
      particles: quality === "low" ? NO_PARTICLES : particles,
      discoveredItems,
      activeItemId,
      activeItemElapsed: activeItemId ? timestamp - activeItemStartedAt : 0,
      exitOpening: clamp((levelProgress - .88) / .12, 0, 1),
      entryOpening: levelIndex > 0 ? 1 - clamp(levelProgress / .12, 0, 1) : 0
    };

    context.clearRect(0, 0, viewWidth, viewHeight);
    context.imageSmoothingEnabled = true;
    window.JourneyLevelRenderer.render(context, scene);
    const characterX = state.playerX - cameraX;
    const isWalking = Math.abs(state.velocityX) > 20;
    player.draw(
      context,
      characterX,
      groundY,
      Math.sign(state.velocityX) || player.facing,
      isWalking,
      time,
      reducedMotion,
      timestamp < celebrationUntil,
      Math.min(1.25, Math.abs(state.velocityX) / 285),
      quality
    );

    const transitionFade = levelProgress < .05
      ? (1 - levelProgress / .05) * .35
      : levelProgress > .95
        ? ((levelProgress - .95) / .05) * .35
        : 0;
    if (transitionFade > 0) {
      context.fillStyle = `rgba(6, 8, 18, ${transitionFade})`;
      context.fillRect(0, 0, viewWidth, viewHeight);
    }
  };

  const frame = (timestamp) => {
    animationId = 0;
    if (document.hidden) return;
    const quality = window.SiteQuality ? window.SiteQuality.level : "medium";
    if (quality === "low" && lastFrameTime && timestamp - lastFrameTime < 1000 / 30) {
      animationId = window.requestAnimationFrame(frame);
      return;
    }
    const deltaSeconds = lastFrameTime ? clamp((timestamp - lastFrameTime) / 1000, 0, .034) : 0;
    lastFrameTime = timestamp;
    update(timestamp, deltaSeconds);
    if (quality !== "low" || state.playerX !== lastCanvasX || levelIndex !== lastCanvasLevel || quality !== lastCanvasQuality || Math.abs(state.velocityX) > 20) {
      render(timestamp);
      lastCanvasX = state.playerX;
      lastCanvasLevel = levelIndex;
      lastCanvasQuality = quality;
    }
    if (window.SiteQuality) window.SiteQuality.recordFrame(timestamp);
    animationId = window.requestAnimationFrame(frame);
  };

  const start = () => {
    if (!animationId && !document.hidden) animationId = window.requestAnimationFrame(frame);
  };

  const reset = () => {
    window.scrollTo({ top: gameMain.offsetTop, behavior: "auto" });
    levelIndex = 0;
    levelProgress = 0;
    state.playerX = 130;
    state.velocityX = 0;
    scrollTargetX = state.playerX;
    cameraX = 0;
    previousPlayerX = 0;
    player.carryingBook = false;
    discoveredItems.clear();
    achievementTimes.clear();
    particles.length = 0;
    activeItemId = null;
    activeItemStartedAt = 0;
    transition = null;
    completed = false;
    celebrationUntil = 0;
    finishScreen.hidden = true;
    finishScreen.setAttribute("aria-hidden", "true");
    updateHud();
    updateActionPrompt();
    announce("The journey begins.");
  };

  game.addEventListener("wheel", (event) => {
    let delta = event.deltaY;
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) delta *= 40;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) delta *= viewHeight;
    queueScrollDelta(delta);
  }, { passive: true });

  restartButton.addEventListener("click", reset);
  replayButton.addEventListener("click", () => {
    reset();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (animationId) window.cancelAnimationFrame(animationId);
      animationId = 0;
      lastFrameTime = 0;
    } else {
      lastFrameTime = 0;
      start();
    }
  });

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("qualitychange", () => {
    particles.length = 0;
    resizeCanvas();
  });
  if (typeof ResizeObserver === "function") {
    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(game);
  }
  if (typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", (event) => {
      reducedMotion = event.matches;
    });
  } else {
    reducedMotionQuery.addListener((event) => {
      reducedMotion = event.matches;
    });
  }

  window.journeyGame = {
    getState: () => ({
      levelIndex,
      levelId: currentLevel().id,
      playerX: state.playerX,
      scrollTargetX,
      velocityX: state.velocityX,
      worldWidth: currentWorld().width,
      doorX: currentWorld().exitDoorX,
      completed,
      discoveredItems: Array.from(discoveredItems)
    }),
    reset
  };

  resizeCanvas();
  updateHud();
  updateActionPrompt();
  announce("The journey begins. Scroll down to travel forward and scroll up to retrace your path.");
  start();
})();
