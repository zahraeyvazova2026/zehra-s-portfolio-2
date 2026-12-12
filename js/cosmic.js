(() => {
  const atmosphere = document.querySelector(".cosmic-atmosphere");
  const heroArt = document.querySelector(".home-art");
  const tiltCards = [...document.querySelectorAll("[data-tilt]")];
  const timelines = [...document.querySelectorAll("[data-scroll-timeline]")];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!atmosphere) return;

  if (!reducedMotion.matches) {
    let pointerFrame = 0;
    let pointerX = 0;
    let pointerY = 0;

    const updatePointer = () => {
      pointerFrame = 0;
      const x = pointerX / window.innerWidth;
      const y = pointerY / window.innerHeight;
      atmosphere.style.setProperty("--pointer-x", `${(x * 100).toFixed(1)}%`);
      atmosphere.style.setProperty("--pointer-y", `${(y * 100).toFixed(1)}%`);

      if (heroArt) {
        heroArt.style.setProperty("--parallax-x", `${((x - .5) * 9).toFixed(2)}px`);
        heroArt.style.setProperty("--parallax-y", `${((y - .5) * 7).toFixed(2)}px`);
      }
    };

    window.addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse") return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (!pointerFrame) pointerFrame = window.requestAnimationFrame(updatePointer);
    }, { passive: true });

    window.addEventListener("pointerleave", () => {
      atmosphere.style.setProperty("--pointer-x", "52%");
      atmosphere.style.setProperty("--pointer-y", "32%");
      if (heroArt) {
        heroArt.style.setProperty("--parallax-x", "0px");
        heroArt.style.setProperty("--parallax-y", "0px");
      }
    });

    tiltCards.forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        if (event.pointerType !== "mouse") return;
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width;
        const y = (event.clientY - bounds.top) / bounds.height;
        card.style.setProperty("--tilt-x", `${((.5 - y) * 5).toFixed(2)}deg`);
        card.style.setProperty("--tilt-y", `${((x - .5) * 5).toFixed(2)}deg`);
      }, { passive: true });

      card.addEventListener("pointerleave", () => {
        card.style.removeProperty("--tilt-x");
        card.style.removeProperty("--tilt-y");
      });
    });
  }

  if (timelines.length) {
    if (reducedMotion.matches) {
      timelines.forEach((timeline) => timeline.style.setProperty("--scroll-progress", "1"));
    } else {
      let scrollFrame = 0;
      const updateTimelines = () => {
        scrollFrame = 0;
        timelines.forEach((timeline) => {
          const bounds = timeline.getBoundingClientRect();
          const start = window.innerHeight * .78;
          const progress = Math.max(0, Math.min(1, (start - bounds.top) / (bounds.height + window.innerHeight * .22)));
          timeline.style.setProperty("--scroll-progress", progress.toFixed(3));
        });
      };
      const scheduleTimelineUpdate = () => {
        if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateTimelines);
      };

      window.addEventListener("scroll", scheduleTimelineUpdate, { passive: true });
      window.addEventListener("resize", scheduleTimelineUpdate, { passive: true });
      scheduleTimelineUpdate();
    }
  }
})();
