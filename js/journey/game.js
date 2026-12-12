(() => {
  const experience = document.querySelector("#journey-experience");
  const canvas = document.querySelector("#journey-canvas");
  const levelContainer = document.querySelector("#journey-levels");
  const activeLevelCard = document.querySelector("#active-level-card");
  const hudLevelNumber = document.querySelector("#hud-level-number");
  const hudLevelName = document.querySelector("#hud-level-name");
  const hudCount = document.querySelector("#hud-count");
  const progressBar = document.querySelector("#scroll-progress");
  const progressFill = document.querySelector("#scroll-progress-fill");
  const itemCard = document.querySelector("#journey-item-card");
  const itemLevelLabel = document.querySelector("#item-level-label");
  const itemTitle = document.querySelector("#item-title");
  const itemFacts = document.querySelector("#item-facts");
  const itemDescription = document.querySelector("#item-description");
  const caption = document.querySelector("#journey-caption");
  const captionText = document.querySelector("#journey-caption-text");
  const scoreBadge = document.querySelector("#journey-score-badge");
  const contactCard = document.querySelector("#journey-contact-card");
  const githubLink = document.querySelector("#github-link");
  const githubLabel = document.querySelector("#github-label");
  const emailLink = document.querySelector("#email-link");
  const soundToggle = document.querySelector("#sound-toggle");
  const soundLabel = document.querySelector("#sound-label");
  const resumeToggle = document.querySelector("#resume-toggle");
  const resumeContent = document.querySelector("#resume-content");
  const journeyStatus = document.querySelector("#journey-status");
  const scrollHint = document.querySelector("#scroll-hint");
  const content = window.JOURNEY_CONTENT;
  const themes = window.JOURNEY_LEVEL_THEMES;
  const levelFlow = window.JOURNEY_LEVEL_FLOW;
  const Girl = window.JourneyGirl;

  if (!experience || !canvas || !levelContainer || !activeLevelCard || !content || !themes || !levelFlow || !Girl || !progressBar || !soundToggle || !resumeContent || !caption || !captionText || !scoreBadge) {
    throw new Error("Journey page is missing required game markup or data.");
  }
  if (!Array.isArray(content.levels) || content.levels.length !== themes.length || content.levels.length !== levelFlow.length || content.levels.some((level, index) => level.id !== themes[index].id || level.id !== levelFlow[index].id)) {
    throw new Error("Journey content and level theme definitions must have matching IDs and order.");
  }
  const invalidFlow = levelFlow.some((flow, index) => {
    const levelCaptions = content.levels[index].captions || [];
    if (!Array.isArray(flow.captions) || !Array.isArray(levelCaptions)) return true;
    if (!Number.isFinite(flow.doorPosition) || flow.doorPosition < 0 || flow.doorPosition > 1 || !Number.isFinite(flow.startDoorPosition) || flow.startDoorPosition < 0 || flow.startDoorPosition > 1) return true;
    if (levelCaptions.some((entry) => !entry || typeof entry.text !== "string" || entry.text.length > 60)) return true;
    return flow.captions.some((entry) => !entry || !Number.isFinite(entry.position) || entry.position < 0 || entry.position > 1 || !levelCaptions.some((text) => text.id === entry.id));
  });
  if (invalidFlow) throw new Error("Journey door and caption positions must be 0–1, with captions no longer than 60 characters.");

  const context = canvas.getContext("2d");
  const sceneBuffers = [document.createElement("canvas"), document.createElement("canvas")];
  const bufferContexts = sceneBuffers.map((buffer) => buffer.getContext("2d"));
  if (!context) {
    journeyStatus.textContent = "Canvas is unavailable in this browser. The full resume is still available below.";
    soundToggle.disabled = true;
  }

  const levelCount = content.levels.length;
  const segmentWidth = 1200;
  const worldWidth = levelCount * segmentWidth;
  const startMargin = 96;
  const totalWorldWidth = worldWidth + startMargin * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const smoothStep = (value) => value * value * (3 - 2 * value);
  const smoothLocalProgress = (value) => smoothStep(clamp(value, 0, 1));
  const items = content.levels.flatMap((level, levelIndex) =>
    level.items.map((item) => ({
      ...item,
      levelId: level.id,
      levelTitle: level.title,
      levelIndex,
      progress: (levelIndex + smoothLocalProgress(item.position)) / levelCount
    }))
  );
  const studyBook = items.find((item) => item.carryBook);
  const adaLevelIndex = content.levels.findIndex((level) => level.id === "ada-university");
  const pianoPlatforms = themes[0].pianoPlatforms || [];
  const collectedItems = new Set();
  const player = new Girl();
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reducedMotion = reducedMotionQuery.matches;
  let viewWidth = 1;
  let viewHeight = 1;
  let pixelRatio = 1;
  let groundY = 1;
  let experienceStart = 0;
  let targetProgress = 0;
  let smoothedProgress = 0;
  let previousPathProgress = 0;
  let levelIndex = 0;
  let lastScrollDirection = 1;
  let animationId = 0;
  let itemCardTimer = 0;
  let soundOn = false;
  let audioContext = null;
  let audioStarting = false;
  let contactCardVisible = false;

  const absoluteProgress = (index, localProgress) => (index + localProgress) / levelCount;

  const createText = (tagName, className, text) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text;
    return element;
  };

  const renderLevelSections = () => {
    const spacers = content.levels.map(() => {
      const spacer = document.createElement("div");
      spacer.className = "journey-level-spacer";
      return spacer;
    });

    levelContainer.replaceChildren(...spacers);
  };

  const renderActiveLevel = (index) => {
    const level = content.levels[index];
    const card = document.createDocumentFragment();
    card.append(
      createText("p", "level-overline", `LEVEL ${String(index + 1).padStart(2, "0")} / ${String(levelCount).padStart(2, "0")}`),
      createText("h2", "", level.title)
    );

    if (level.facts.length) {
      const facts = document.createElement("ul");
      facts.className = "level-facts";
      level.facts.forEach((fact) => facts.appendChild(createText("li", "", fact)));
      card.appendChild(facts);
    }

    if (level.note) card.appendChild(createText("p", "level-note", level.note));

    if (level.id === "skills") {
      const skillList = document.createElement("ul");
      skillList.className = "skill-list";
      skillList.setAttribute("aria-label", "Skills collected in this level");
      level.items.forEach((item) => {
        const skill = createText("li", "", item.title);
        skill.dataset.skillId = item.id;
        if (collectedItems.has(item.id)) skill.classList.add("is-collected");
        skillList.appendChild(skill);
      });
      card.appendChild(skillList);
    }

    activeLevelCard.replaceChildren(card);
  };

  const renderResume = () => {
    const sections = content.levels.map((level) => {
      const section = document.createElement("section");
      section.className = "resume-level";
      section.appendChild(createText("h3", "", level.title));

      (level.captions || []).forEach((entry) => {
        section.appendChild(createText("p", "resume-caption", entry.text));
      });

      if (level.facts.length) {
        const facts = document.createElement("ul");
        level.facts.forEach((fact) => facts.appendChild(createText("li", "", fact)));
        section.appendChild(facts);
      }
      if (level.note) section.appendChild(createText("p", "resume-personal", level.note));

      level.items.forEach((item) => {
        const itemHeading = createText("p", "", item.title);
        const itemFacts = document.createElement("ul");
        item.facts.forEach((fact) => itemFacts.appendChild(createText("li", "", fact)));
        section.append(itemHeading, itemFacts, createText("p", "resume-personal", item.description));
      });

      if (level.id === "skills") {
        section.appendChild(createText("p", "", "Skills shown in this level:"));
        const skills = document.createElement("ul");
        level.items.forEach((item) => skills.appendChild(createText("li", "", item.title)));
        section.appendChild(skills);
      }
      return section;
    });

    const contact = document.createElement("section");
    contact.className = "resume-level";
    contact.appendChild(createText("h3", "", "Contact"));
    contact.appendChild(createText("p", "", content.contact.githubLabel));
    if (content.contact.email) contact.appendChild(createText("p", "", content.contact.email));
    resumeContent.replaceChildren(...sections, contact);
  };

  const setupContactLinks = () => {
    githubLabel.textContent = content.contact.githubLabel;
    const githubUrl = content.contact.githubUrl;
    githubLink.href = /^https:\/\/github\.com\/[A-Za-z0-9-]+\/?$/.test(githubUrl) ? githubUrl : "https://github.com/";
    if (content.contact.email) {
      emailLink.href = `mailto:${content.contact.email}`;
      emailLink.textContent = content.contact.email;
      emailLink.hidden = false;
    }
  };

  const setProgressDisplay = () => {
    const percentage = Math.round(smoothedProgress * 100);
    progressBar.setAttribute("aria-valuenow", String(percentage));
    progressFill.style.transform = `scaleX(${smoothedProgress})`;
    hudCount.textContent = `${collectedItems.size} / ${items.length} items`;
  };

  const showItemCard = (item) => {
    itemLevelLabel.textContent = `LEVEL ${String(item.levelIndex + 1).padStart(2, "0")} / ${item.levelTitle}`;
    itemTitle.textContent = item.title;
    itemFacts.replaceChildren(...item.facts.map((fact) => createText("li", "", fact)));
    itemDescription.textContent = item.description;
    itemCard.setAttribute("aria-hidden", "false");
    itemCard.classList.remove("is-visible");
    window.clearTimeout(itemCardTimer);
    window.requestAnimationFrame(() => itemCard.classList.add("is-visible"));
    itemCardTimer = window.setTimeout(() => {
      itemCard.classList.remove("is-visible");
      itemCard.setAttribute("aria-hidden", "true");
    }, 5200);
    journeyStatus.textContent = `Reached ${item.title}. ${item.description}`;
  };

  const updateCollectedSkill = (item) => {
    if (item.icon !== "skill") return;
    const skill = document.querySelector(`[data-skill-id="${CSS.escape(item.id)}"]`);
    if (skill) skill.classList.add("is-collected");
  };

  const updateCaption = (currentIndex, localProgress) => {
    const config = levelFlow[currentIndex];
    const activeConfig = config.captions.filter((entry) => entry.position <= localProgress).slice(-1)[0];
    const activeContent = activeConfig && (content.levels[currentIndex].captions || []).find((entry) => entry.id === activeConfig.id);
    if (!activeContent) {
      caption.classList.remove("is-visible");
      caption.setAttribute("aria-hidden", "true");
      captionText.textContent = "";
      scoreBadge.hidden = true;
      delete caption.dataset.captionId;
      return;
    }

    captionText.textContent = activeContent.text.slice(0, 60);
    scoreBadge.textContent = activeContent.badge || "";
    scoreBadge.hidden = !activeContent.badge;
    caption.setAttribute("aria-hidden", "false");
    if (caption.dataset.captionId !== activeContent.id) {
      caption.dataset.captionId = activeContent.id;
      caption.classList.remove("is-visible");
      window.requestAnimationFrame(() => caption.classList.add("is-visible"));
    }
  };

  const crossed = (from, to, point) => (from < point && to >= point) || (from > point && to <= point);

  const playTone = (frequency) => {
    if (!soundOn || !audioContext || audioContext.state !== "running") return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const startTime = audioContext.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(.11, startTime + .025);
    gain.gain.exponentialRampToValueAtTime(.0001, startTime + .24);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + .25);
  };

  const playPianoPlatforms = (from, to) => {
    const notes = [261.63, 293.66, 329.63, 392];
    pianoPlatforms.forEach((position, index) => {
      if (crossed(from, to, absoluteProgress(0, smoothLocalProgress(position)))) playTone(notes[index % notes.length]);
    });
  };

  const collectCrossedItems = (from, to) => {
    items.forEach((item) => {
      if (!crossed(from, to, item.progress)) return;
      if (!collectedItems.has(item.id)) {
        collectedItems.add(item.id);
        updateCollectedSkill(item);
        setProgressDisplay();
      }
      if (item.carryBook && to > from) player.pickUpBook(performance.now(), reducedMotion);
      else player.hop(performance.now(), reducedMotion);
      showItemCard(item);
    });
  };

  const updateContactCard = (currentIndex, localProgress) => {
    const shouldShow = currentIndex === levelCount - 1 && localProgress >= .57;
    if (shouldShow === contactCardVisible) return;
    contactCardVisible = shouldShow;
    if (shouldShow) {
      contactCard.hidden = false;
      contactCard.setAttribute("aria-hidden", "false");
      window.requestAnimationFrame(() => contactCard.classList.add("is-visible"));
      journeyStatus.textContent = "The final door is open. Contact links are available.";
    } else {
      contactCard.classList.remove("is-visible");
      contactCard.setAttribute("aria-hidden", "true");
      window.setTimeout(() => {
        if (!contactCardVisible) contactCard.hidden = true;
      }, 380);
    }
  };

  const getTransition = (scaledProgress) => {
    const span = window.JOURNEY_TRANSITION_SPAN;
    for (let boundary = 1; boundary < levelCount; boundary += 1) {
      const offset = scaledProgress - boundary;
      if (Math.abs(offset) <= span) {
        return {
          fromIndex: boundary - 1,
          toIndex: boundary,
          offset,
          blend: smoothStep((offset + span) / (span * 2))
        };
      }
    }
    return null;
  };

  const renderLevelBuffer = (bufferIndex, levelIndex, localProgress, startDoorOpen, exitDoorOpen, cameraX, timestamp) => {
    const bufferContext = bufferContexts[bufferIndex];
    bufferContext.clearRect(0, 0, viewWidth, viewHeight);
    window.JourneyLevelRenderer.render(bufferContext, {
      width: viewWidth,
      height: viewHeight,
      groundY,
      cameraX,
      levelIndex,
      localProgress,
      segmentWidth,
      startMargin,
      startDoorOpen,
      exitDoorOpen,
      items,
      collectedItems,
      timestamp,
      reducedMotion
    });
  };

  const drawTransitionLight = (transition, characterX) => {
    const intensity = Math.sin(transition.blend * Math.PI);
    if (intensity <= 0) return;

    context.save();
    context.fillStyle = `rgba(255, 174, 89, ${intensity * .12})`;
    context.fillRect(0, 0, viewWidth, viewHeight);

    const centerX = characterX + window.JOURNEY_CHARACTER_CONFIG.width / 2;
    const doorWidth = Math.min(112, viewWidth * .28);
    const doorHeight = Math.min(190, groundY * .48);
    const doorTop = groundY - doorHeight;
    context.beginPath();
    context.moveTo(centerX - doorWidth / 2, groundY);
    context.lineTo(centerX - doorWidth / 2, doorTop + doorWidth / 2);
    context.quadraticCurveTo(centerX, doorTop - doorWidth / 2, centerX + doorWidth / 2, doorTop + doorWidth / 2);
    context.lineTo(centerX + doorWidth / 2, groundY);
    context.closePath();
    context.clip();

    const light = context.createRadialGradient(centerX, doorTop + doorHeight * .42, 4, centerX, doorTop + doorHeight * .42, doorHeight);
    light.addColorStop(0, `rgba(255, 244, 194, ${intensity * .82})`);
    light.addColorStop(.58, `rgba(255, 183, 103, ${intensity * .48})`);
    light.addColorStop(1, "rgba(255, 151, 75, 0)");
    context.fillStyle = light;
    context.fillRect(centerX - doorWidth, doorTop - doorWidth, doorWidth * 2, doorHeight + doorWidth * 2);
    context.restore();
  };

  const resizeCanvas = () => {
    const bounds = canvas.getBoundingClientRect();
    viewWidth = Math.max(1, bounds.width);
    viewHeight = Math.max(1, bounds.height);
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    groundY = viewHeight - Math.max(48, viewHeight * .11);
    if (context) {
      canvas.width = Math.round(viewWidth * pixelRatio);
      canvas.height = Math.round(viewHeight * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      sceneBuffers.forEach((buffer, index) => {
        buffer.width = Math.round(viewWidth * pixelRatio);
        buffer.height = Math.round(viewHeight * pixelRatio);
        bufferContexts[index].setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      });
    }
    experienceStart = experience.getBoundingClientRect().top + window.scrollY;
    targetProgress = clamp((window.scrollY - experienceStart) / (levelCount * window.innerHeight), 0, 1);
    if (context && !animationId) renderFrame(performance.now());
  };

  const updateScene = (timestamp) => {
    const difference = targetProgress - smoothedProgress;
    const smoothing = reducedMotion ? 1 : .2;
    smoothedProgress = Math.abs(difference) < .00002 ? targetProgress : smoothedProgress + difference * smoothing;
    const scaledRawProgress = smoothedProgress * levelCount;
    const currentIndex = Math.min(levelCount - 1, Math.floor(scaledRawProgress));
    const rawLocalProgress = currentIndex === levelCount - 1 && smoothedProgress === 1
      ? 1
      : scaledRawProgress - currentIndex;
    const localProgress = smoothLocalProgress(rawLocalProgress);
    const pathProgress = (currentIndex + localProgress) / levelCount;
    const movement = pathProgress - previousPathProgress;

    if (Math.abs(movement) > .00001) {
      lastScrollDirection = movement > 0 ? 1 : -1;
      player.facing = lastScrollDirection;
    }

    if (currentIndex !== levelIndex) {
      levelIndex = currentIndex;
      player.hop(timestamp, reducedMotion);
      renderActiveLevel(currentIndex);
      journeyStatus.textContent = `Entered level ${levelIndex + 1}: ${content.levels[levelIndex].title}.`;
    }

    collectCrossedItems(previousPathProgress, pathProgress);
    playPianoPlatforms(previousPathProgress, pathProgress);
    player.carryingBook = Boolean(studyBook && adaLevelIndex >= 0 && collectedItems.has(studyBook.id) && pathProgress >= studyBook.progress && currentIndex < adaLevelIndex);
    updateContactCard(currentIndex, localProgress);
    updateCaption(currentIndex, localProgress);

    hudLevelNumber.textContent = `LEVEL ${String(currentIndex + 1).padStart(2, "0")} / ${String(levelCount).padStart(2, "0")}`;
    hudLevelName.textContent = content.levels[currentIndex].title;
    setProgressDisplay();

    const worldX = startMargin + pathProgress * worldWidth;
    const cameraX = clamp(worldX - viewWidth * .32, 0, totalWorldWidth - viewWidth);
    const characterX = worldX - cameraX;
    const isScrolling = Math.abs(movement) > .000015;
    const time = reducedMotion ? 0 : timestamp;

    if (context) {
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, viewWidth, viewHeight);
      const transition = getTransition(pathProgress * levelCount);
      if (transition) {
        const fromLocal = clamp(1 + transition.offset, 1 - window.JOURNEY_TRANSITION_SPAN, 1);
        const toLocal = clamp(transition.offset, 0, window.JOURNEY_TRANSITION_SPAN);
        renderLevelBuffer(0, transition.fromIndex, fromLocal, 0, transition.blend, cameraX, time);
        renderLevelBuffer(1, transition.toIndex, toLocal, 1 - transition.blend, 0, cameraX, time);
        context.globalAlpha = 1 - transition.blend;
        context.drawImage(sceneBuffers[0], 0, 0, viewWidth, viewHeight);
        context.globalAlpha = transition.blend;
        context.drawImage(sceneBuffers[1], 0, 0, viewWidth, viewHeight);
        context.globalAlpha = 1;
        drawTransitionLight(transition, characterX);
      } else {
        renderLevelBuffer(0, currentIndex, localProgress, 0, 0, cameraX, time);
        context.drawImage(sceneBuffers[0], 0, 0, viewWidth, viewHeight);
      }

      player.draw(context, characterX, groundY, lastScrollDirection, isScrolling, time, reducedMotion);
    }
    previousPathProgress = pathProgress;
  };

  const renderFrame = (timestamp) => {
    animationId = 0;
    if (document.hidden) return;
    updateScene(timestamp);
    animationId = window.requestAnimationFrame(renderFrame);
  };

  const startAnimation = () => {
    if (context && !animationId && !document.hidden) animationId = window.requestAnimationFrame(renderFrame);
  };

  const updateTargetProgress = () => {
    targetProgress = clamp((window.scrollY - experienceStart) / (levelCount * window.innerHeight), 0, 1);
    if (window.scrollY > 24) scrollHint.classList.add("is-hidden");
  };

  const onReducedMotionChange = (event) => {
    reducedMotion = event.matches;
  };

  soundToggle.addEventListener("click", () => {
    if (soundOn) {
      soundOn = false;
      soundToggle.setAttribute("aria-pressed", "false");
      soundToggle.setAttribute("aria-label", "Turn sound on");
      soundLabel.textContent = "Sound off";
      journeyStatus.textContent = "Sound is off.";
      return;
    }

    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      soundToggle.disabled = true;
      journeyStatus.textContent = "Sound is unavailable in this browser.";
      return;
    }
    if (audioStarting) return;
    if (!audioContext) audioContext = new AudioContextConstructor();
    audioStarting = true;
    soundToggle.disabled = true;
    audioContext.resume().then(() => {
      soundOn = true;
      audioStarting = false;
      soundToggle.disabled = false;
      soundToggle.setAttribute("aria-pressed", "true");
      soundToggle.setAttribute("aria-label", "Turn sound off");
      soundLabel.textContent = "Sound on";
      journeyStatus.textContent = "Sound is on. Piano keys will play soft notes.";
    }).catch(() => {
      audioStarting = false;
      soundToggle.disabled = false;
      journeyStatus.textContent = "The browser could not start audio. Scroll and try the sound toggle again.";
    });
  });

  resumeToggle.addEventListener("click", () => {
    const isExpanded = resumeToggle.getAttribute("aria-expanded") === "true";
    resumeToggle.setAttribute("aria-expanded", String(!isExpanded));
    resumeContent.classList.toggle("is-expanded", !isExpanded);
    if (!isExpanded) {
      resumeContent.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      resumeContent.focus({ preventScroll: true });
    }
  });

  window.addEventListener("scroll", updateTargetProgress, { passive: true });
  window.addEventListener("resize", resizeCanvas);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (animationId) window.cancelAnimationFrame(animationId);
      animationId = 0;
    } else {
      updateTargetProgress();
      startAnimation();
    }
  });

  if (typeof ResizeObserver === "function") {
    const resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvas);
  }
  if (typeof reducedMotionQuery.addEventListener === "function") reducedMotionQuery.addEventListener("change", onReducedMotionChange);
  else reducedMotionQuery.addListener(onReducedMotionChange);

  renderLevelSections();
  renderActiveLevel(levelIndex);
  renderResume();
  setupContactLinks();
  hudCount.textContent = `0 / ${items.length} items`;
  resizeCanvas();
  if (context) startAnimation();
})();
