(() => {
  const levels = ["high", "medium", "low"];
  const params = new URLSearchParams(window.location.search);
  const forcedLevel = levels.includes(params.get("quality")) ? params.get("quality") : null;
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const limitedHardware = navigator.hardwareConcurrency <= 4
    || (navigator.deviceMemory && navigator.deviceMemory <= 4)
    || motionQuery.matches;
  let level = forcedLevel || (limitedHardware ? "low" : "medium");
  let windowStart = 0;
  let frameCount = 0;
  let slowWindows = 0;
  let fps = 0;
  let debugOutput = null;

  const updateDebug = () => {
    if (debugOutput) debugOutput.textContent = `${fps} FPS · ${level.toUpperCase()}`;
  };
  const setLevel = (nextLevel) => {
    if (nextLevel === level) return;
    const previousLevel = level;
    level = nextLevel;
    document.documentElement.classList.toggle("lite", level === "low");
    window.dispatchEvent(new CustomEvent("qualitychange", {
      detail: { previousLevel, level }
    }));
    updateDebug();
  };
  const attachDebug = () => {
    if (params.get("debug") !== "1") return;
    debugOutput = document.querySelector("#journey-debug");
    if (debugOutput) debugOutput.hidden = false;
    updateDebug();
  };

  document.documentElement.classList.toggle("lite", level === "low");
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attachDebug, { once: true });
  } else {
    attachDebug();
  }

  window.SiteQuality = {
    get level() { return level; },
    get fps() { return fps; },
    recordFrame(timestamp) {
      if (!windowStart) windowStart = timestamp;
      frameCount += 1;
      const elapsed = timestamp - windowStart;
      if (elapsed < 1000) return;
      fps = Math.round(frameCount * 1000 / elapsed);
      frameCount = 0;
      windowStart = timestamp;
      if (!forcedLevel) {
        slowWindows = fps < 45 ? slowWindows + 1 : 0;
        if (slowWindows >= 2) {
          setLevel(level === "high" ? "medium" : "low");
          slowWindows = 0;
        }
      }
      updateDebug();
    }
  };
})();
