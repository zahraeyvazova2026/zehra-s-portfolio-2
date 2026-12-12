(() => {
  const LEVEL_THEMES = [
    { id: "music-school", top: "#281b2d", bottom: "#633b45", ground: "#281e2c", line: "#ffcb81", accent: "#ffd39a", glow: "#db7180", pianoPlatforms: [.26, .44, .62, .8] },
    { id: "sat", top: "#34435c", bottom: "#a16d63", ground: "#242d3b", line: "#ddc194", accent: "#f1d29a", glow: "#e5aa72" },
    { id: "ada-university", top: "#0a2039", bottom: "#1d546b", ground: "#0a1a2a", line: "#56dce8", accent: "#81eff0", glow: "#268bb0" },
    { id: "projects", top: "#10152d", bottom: "#33244f", ground: "#111a31", line: "#8e81ff", accent: "#ad9dff", glow: "#a84dff" },
    { id: "skills", top: "#050b20", bottom: "#16284c", ground: "#071426", line: "#58dcef", accent: "#85f2ff", glow: "#436cff" },
    { id: "contact", top: "#101a32", bottom: "#41405d", ground: "#111b2c", line: "#a8e8ec", accent: "#caf8ed", glow: "#f6c981" }
  ];

  // Move door positions toward 1 (exit) or 0 (entrance); caption positions use the same local 0–1 scroll scale.
  const LEVEL_FLOW = [
    { id: "music-school", doorPosition: .97, startDoorPosition: .03, captions: [{ id: "music-sat-study", position: .84 }] },
    { id: "sat", doorPosition: .97, startDoorPosition: .03, captions: [{ id: "sat-study", position: .16 }, { id: "sat-score", position: .58 }] },
    { id: "ada-university", doorPosition: .97, startDoorPosition: .03, captions: [{ id: "ada-acceptance", position: .18 }, { id: "ada-program", position: .46 }, { id: "ada-excitement", position: .72 }] },
    { id: "projects", doorPosition: .97, startDoorPosition: .03, captions: [{ id: "projects-highlight", position: .2 }] },
    { id: "skills", doorPosition: .97, startDoorPosition: .03, captions: [{ id: "skills-highlight", position: .24 }] },
    { id: "contact", doorPosition: .97, startDoorPosition: .03, captions: [{ id: "contact-caption", position: .2 }] }
  ];
  const TRANSITION_SPAN = .14;

  const drawMusicWorld = (context, startX, cameraX, groundY, width, timestamp, pianoPlatforms) => {
    const parallax = cameraX * .24;
    for (let index = 0; index < 5; index += 1) {
      const x = startX + index * 235 - parallax;
      if (x < -180 || x > width + 140) continue;
      const lamp = context.createRadialGradient(x, 0, 4, x, 0, 310);
      lamp.addColorStop(0, "rgba(255,195,126,.19)");
      lamp.addColorStop(1, "rgba(255,195,126,0)");
      context.fillStyle = lamp;
      context.fillRect(x - 310, 0, 620, groundY);
      context.fillStyle = "rgba(83, 37, 54, .38)";
      context.beginPath();
      context.moveTo(x - 72, 0);
      context.lineTo(x + 45, 0);
      context.lineTo(x + 14, groundY - 38);
      context.lineTo(x - 38, groundY - 38);
      context.fill();
    }

    context.font = "30px Georgia, serif";
    context.textAlign = "center";
    ["♪", "♫", "♬", "♪", "♫"].forEach((note, index) => {
      const x = startX + 140 + index * 195 - cameraX * .42;
      const y = 110 + Math.sin(timestamp / 600 + index * 1.7) * 13 + (index % 2) * 45;
      if (x > -40 && x < width + 40) {
        context.fillStyle = "rgba(255, 215, 160, .72)";
        context.fillText(note, x, y);
      }
    });

    const pianoX = startX + 520 - cameraX * .46;
    const pianoY = groundY - 78;
    if (pianoX + 190 > -40 && pianoX < width + 40) {
      context.fillStyle = "#34222c";
      context.fillRect(pianoX, pianoY + 10, 166, 35);
      context.fillStyle = "#9c5e47";
      context.fillRect(pianoX + 3, pianoY + 7, 157, 8);
      context.fillRect(pianoX + 18, pianoY + 42, 5, 28);
      context.fillRect(pianoX + 145, pianoY + 42, 5, 28);
      context.fillStyle = "#f4e3c2";
      context.fillRect(pianoX + 14, pianoY + 22, 126, 16);
      context.fillStyle = "#35232a";
      for (let key = 0; key < 14; key += 1) context.fillRect(pianoX + 15 + key * 9, pianoY + 22, 1, 16);
      for (const key of [1, 2, 4, 5, 7, 9, 10, 12]) {
        context.fillRect(pianoX + 12 + key * 9, pianoY + 22, 5, 9);
      }

      const personX = pianoX - 40;
      context.fillStyle = "#30202a";
      context.fillRect(personX + 8, pianoY - 15, 20, 20);
      context.fillStyle = "#d8a07f";
      context.fillRect(personX + 12, pianoY - 11, 13, 14);
      context.fillStyle = "#593b38";
      context.fillRect(personX + 10, pianoY - 16, 18, 6);
      context.fillStyle = "#315c59";
      context.fillRect(personX + 8, pianoY + 4, 26, 29);
      context.fillStyle = "#d8a07f";
      context.fillRect(personX + 31, pianoY + 12, 24, 4);
      context.fillRect(personX + 48, pianoY + 10, 5, 5);
      context.fillStyle = "#1c2940";
      context.fillRect(personX + 11, pianoY + 33, 25, 10);
      context.fillRect(personX + 21, pianoY + 29, 20, 5);
    }

    for (const local of pianoPlatforms) {
      const x = startX + local * 1000 - cameraX;
      if (x < -90 || x > width + 90) continue;
      const y = groundY - 24;
      context.fillStyle = "#f7e3bd";
      context.fillRect(x, y, 82, 20);
      context.fillStyle = "#241c2a";
      for (let key = 0; key < 7; key += 1) {
        context.fillRect(x + key * 12, y, 1, 20);
      }
      for (const key of [1, 2, 4, 5, 6]) {
        context.fillStyle = "#362334";
        context.fillRect(x + key * 12 - 4, y, 7, 11);
      }
    }
  };

  const drawSatWorld = (context, startX, cameraX, groundY, width, timestamp) => {
    const horizon = groundY * .58;
    context.fillStyle = "rgba(248, 203, 140, .22)";
    context.beginPath();
    context.arc(width * .78, horizon * .55, 39, 0, Math.PI * 2);
    context.fill();

    for (let layer = 0; layer < 3; layer += 1) {
      const baseY = horizon + layer * 31;
      const parallax = cameraX * (.09 + layer * .07);
      context.fillStyle = ["#5e6572", "#71666b", "#8b706a"][layer];
      context.beginPath();
      context.moveTo(0, groundY);
      for (let index = -1; index < 7; index += 1) {
        const x = startX + index * 260 - parallax;
        const y = baseY - (index % 2 === 0 ? 72 : 30);
        context.lineTo(x, y);
        context.lineTo(x + 170, baseY + 45);
      }
      context.lineTo(width, groundY);
      context.closePath();
      context.fill();
    }

    const roadY = horizon + 115;
    context.fillStyle = "#5b4b4d";
    context.fillRect(0, roadY, width, 88);
    context.fillStyle = "rgba(221, 193, 148, .48)";
    context.fillRect(0, roadY + 4, width, 2);
    context.fillRect(0, roadY + 80, width, 2);
    context.fillStyle = "rgba(241, 220, 182, .52)";
    for (let index = 0; index < 9; index += 1) {
      const x = ((index * 150 - cameraX * .3) % 1500 + 1500) % 1500;
      context.fillRect(x, roadY + 43, 62, 3);
    }

    const cars = [
      { offset: 100, speed: .075, parallax: .13, color: "#59b5c3" },
      { offset: 560, speed: .11, parallax: .18, color: "#e19a63" },
      { offset: 1030, speed: .06, parallax: .1, color: "#8797d8" },
      { offset: 1370, speed: .09, parallax: .15, color: "#d9c06e" }
    ];
    cars.forEach((car, index) => {
      const cycle = 1600;
      const drive = timestamp * car.speed * .04;
      const x = ((startX + car.offset - cameraX * car.parallax + drive) % cycle + cycle) % cycle - 100;
      const y = roadY + 18 + index % 2 * 26;
      const scale = index % 2 === 0 ? .8 : 1;
      context.save();
      context.translate(x, y);
      context.scale(scale, scale);
      context.fillStyle = car.color;
      context.fillRect(0, 9, 62, 16);
      context.fillRect(10, 2, 35, 12);
      context.fillStyle = "#263549";
      context.fillRect(16, 5, 11, 7);
      context.fillRect(30, 5, 11, 7);
      context.fillStyle = "#25252f";
      context.fillRect(8, 21, 12, 8);
      context.fillRect(45, 21, 12, 8);
      context.fillStyle = "#d9e8dd";
      context.fillRect(11, 23, 5, 4);
      context.fillRect(48, 23, 5, 4);
      context.restore();
    });

    context.fillStyle = "rgba(225, 194, 151, .35)";
    context.fillRect(0, roadY + 90, width, 14);
  };

  const drawCampusWorld = (context, startX, cameraX, groundY, width) => {
    const buildings = [
      { local: .08, width: 280, height: 190 },
      { local: .47, width: 220, height: 143 },
      { local: .76, width: 275, height: 210 }
    ];
    for (const building of buildings) {
      const x = startX + building.local * 1000 - cameraX * .32;
      if (x + building.width < -20 || x > width + 20) continue;
      const y = groundY - building.height;
      context.fillStyle = "rgba(7, 34, 54, .82)";
      context.fillRect(x, y, building.width, building.height);
      context.fillStyle = "rgba(72, 216, 225, .36)";
      context.fillRect(x, y, building.width, 4);
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 5; col += 1) {
          context.fillStyle = (row + col) % 3 === 0 ? "rgba(112, 224, 227, .48)" : "rgba(57, 134, 168, .34)";
          context.fillRect(x + 18 + col * 45, y + 24 + row * 37, 20, 15);
        }
      }
    }

    for (let index = 0; index < 6; index += 1) {
      const x = startX + 95 + index * 155 - cameraX * .58;
      if (x < -80 || x > width + 80) continue;
      context.fillStyle = index % 2 ? "#37bfce" : "#6e91ff";
      context.fillRect(x, groundY - 32, 30, 24);
      context.fillStyle = "#0e2842";
      context.fillRect(x + 5, groundY - 37, 30, 24);
      context.fillStyle = "#bedee6";
      context.fillRect(x + 9, groundY - 33, 22, 3);
    }

    context.font = "14px Consolas, monospace";
    ["</>", "{ }", "01", "=>", "[ ]"].forEach((symbol, index) => {
      const x = startX + 80 + index * 190 - cameraX * .45;
      if (x > -50 && x < width + 50) {
        context.fillStyle = "rgba(129, 238, 236, .48)";
        context.fillText(symbol, x, 115 + index % 2 * 45);
      }
    });
  };

  const drawProjectWorld = (context, startX, cameraX, groundY, width, timestamp) => {
    context.strokeStyle = "rgba(127, 116, 255, .16)";
    context.lineWidth = 1;
    for (let index = 0; index < 9; index += 1) {
      const x = index * 58 - (cameraX * .36 % 58);
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, groundY);
      context.stroke();
    }
    for (let row = 0; row < 7; row += 1) {
      const y = row * 48 + 28;
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(width, y);
      context.stroke();
    }

    for (let index = 0; index < 4; index += 1) {
      const x = startX + 130 + index * 255 - cameraX * .28;
      if (x < -100 || x > width + 100) continue;
      const height = 94 + (index % 2) * 28;
      context.fillStyle = "rgba(18, 30, 58, .92)";
      context.fillRect(x, groundY - height, 94, height);
      context.strokeStyle = index % 2 ? "rgba(72, 228, 230, .7)" : "rgba(163, 128, 255, .75)";
      context.strokeRect(x + 7, groundY - height + 8, 80, height - 19);
      context.fillStyle = `rgba(94, 213, 244, ${.28 + .2 * Math.sin(timestamp / 180 + index)})`;
      context.fillRect(x + 20, groundY - height + 24, 8, 8);
      context.fillRect(x + 36, groundY - height + 24, 8, 8);
      context.fillStyle = "rgba(106, 95, 188, .68)";
      context.fillRect(x + 18, groundY - 17, 58, 5);
    }
  };

  const drawSkillsWorld = (context, startX, cameraX, groundY, width, timestamp, reducedMotion) => {
    for (let index = 0; index < 40; index += 1) {
      const x = (index * 97 - cameraX * .12) % width;
      const y = 24 + (index * 59) % Math.max(50, groundY - 70);
      const flicker = reducedMotion ? .6 : .32 + .3 * Math.sin(timestamp / 650 + index);
      context.fillStyle = `rgba(154, 231, 255, ${flicker})`;
      context.fillRect(x < 0 ? x + width : x, y, index % 9 === 0 ? 2 : 1, index % 9 === 0 ? 2 : 1);
    }

    for (let index = 0; index < 8; index += 1) {
      const x = startX + 80 + index * 135 - cameraX * .3;
      const y = groundY - 80 - (index % 3) * 34;
      if (x < -50 || x > width + 50) continue;
      context.strokeStyle = "rgba(97, 171, 238, .28)";
      context.beginPath();
      context.arc(x, y, 14 + (index % 2) * 5, 0, Math.PI * 2);
      context.stroke();
      context.fillStyle = "rgba(72, 206, 245, .12)";
      context.beginPath();
      context.arc(x, y, 8, 0, Math.PI * 2);
      context.fill();
    }
  };

  const drawDoor = (context, doorX, groundY, progress, accent, reducedMotion) => {
    const doorY = groundY - 134;
    context.save();
    context.shadowColor = accent;
    context.shadowBlur = 17;
    context.fillStyle = "rgba(246, 201, 129, .16)";
    context.fillRect(doorX - 9, doorY - 9, 92, 143);
    context.shadowBlur = 0;
    context.strokeStyle = accent;
    context.lineWidth = 3;
    context.strokeRect(doorX - 4, doorY - 4, 82, 140);
    context.fillStyle = "#18243b";
    context.fillRect(doorX, doorY, 74, 134);
    context.fillStyle = accent;
    context.fillRect(doorX, doorY, 74, 4);
    context.save();
    context.translate(doorX + 3, doorY + 4);
    const openness = Math.max(0, Math.min(1, progress));
    if (reducedMotion) context.globalAlpha = 1 - openness;
    else context.rotate(-openness * 1.05);
    context.fillStyle = "#344663";
    context.fillRect(0, 0, 68, 128);
    context.strokeStyle = "rgba(210, 242, 240, .7)";
    context.strokeRect(8, 10, 52, 48);
    context.strokeRect(8, 68, 52, 48);
    context.fillStyle = "#f6d893";
    context.beginPath();
    context.arc(55, 66, 3, 0, Math.PI * 2);
    context.fill();
    context.restore();
    if (reducedMotion && openness > 0) {
      context.fillStyle = `rgba(255, 220, 159, ${openness * .42})`;
      context.fillRect(doorX + 5, doorY + 5, 64, 124);
    }
    context.restore();
  };

  const drawCollectible = (context, item, x, groundY, timestamp, collected) => {
    const float = Math.sin(timestamp / 360 + item.position * 9) * 5;
    const y = groundY - 57 - float;
    const centerX = x + 17;
    context.save();
    context.shadowColor = "#6be9f5";
    context.shadowBlur = collected ? 5 : 20;

    if (item.icon === "piano") {
      context.fillStyle = "#18202d";
      context.fillRect(x, y + 8, 37, 24);
      context.fillStyle = "#f6ead2";
      context.fillRect(x + 3, y + 11, 31, 16);
      context.fillStyle = "#1a1b29";
      for (const key of [1, 2, 4, 5, 6]) context.fillRect(x + 4 + key * 4, y + 11, 3, 9);
      context.fillStyle = "#a96849";
      context.fillRect(x + 5, y + 29, 3, 5);
      context.fillRect(x + 29, y + 29, 3, 5);
    } else if (item.icon === "book") {
      context.fillStyle = "#f1be74";
      context.fillRect(x + 3, y + 5, 30, 30);
      context.fillStyle = "#14526d";
      context.fillRect(x + 7, y + 8, 22, 24);
      context.fillStyle = "#a5eff0";
      context.fillRect(x + 10, y + 13, 16, 2);
      context.fillRect(x + 10, y + 19, 12, 2);
    } else if (item.icon === "project") {
      context.fillStyle = "#8ce9ef";
      context.fillRect(x + 2, y + 8, 32, 22);
      context.fillStyle = "#17233c";
      context.fillRect(x + 5, y + 11, 26, 15);
      context.fillStyle = "#cfb3ff";
      context.font = "bold 11px Consolas, monospace";
      context.textAlign = "center";
      context.fillText(item.glyph || "</>", centerX, y + 22);
      context.fillStyle = "#78cfdc";
      context.fillRect(x, y + 31, 36, 3);
    } else {
      const gradient = context.createRadialGradient(centerX, y + 18, 1, centerX, y + 18, 20);
      gradient.addColorStop(0, "#e5ffff");
      gradient.addColorStop(.28, "#62eeef");
      gradient.addColorStop(1, "rgba(57, 143, 255, .1)");
      context.fillStyle = gradient;
      context.beginPath();
      context.arc(centerX, y + 18, collected ? 11 : 15, 0, Math.PI * 2);
      context.fill();
    }

    if (collected) {
      context.shadowBlur = 0;
      context.fillStyle = "#f3ffff";
      context.font = "bold 16px Consolas, monospace";
      context.textAlign = "center";
      context.fillText("✓", centerX, y - 2);
    }
    context.restore();

    if (item.icon === "skill") {
      context.fillStyle = "#dcfaff";
      context.font = "10px Consolas, monospace";
      context.textAlign = "center";
      context.fillText(item.title, centerX, y + 47);
    }
  };

  const smoothStep = (value) => value * value * (3 - 2 * value);

  const render = (context, scene) => {
    const { width, height, groundY, cameraX, levelIndex, localProgress, items, collectedItems, timestamp, reducedMotion } = scene;
    const theme = LEVEL_THEMES[levelIndex];
    const levelStart = scene.startMargin + levelIndex * scene.segmentWidth;
    const sky = context.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, theme.top);
    sky.addColorStop(1, theme.bottom);
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);

    const glowX = width * (.72 - localProgress * .12);
    const glow = context.createRadialGradient(glowX, groundY * .48, 5, glowX, groundY * .48, width * .48);
    glow.addColorStop(0, `${theme.glow}45`);
    glow.addColorStop(1, `${theme.glow}00`);
    context.fillStyle = glow;
    context.fillRect(0, 0, width, groundY);

    if (theme.id === "music-school") drawMusicWorld(context, levelStart, cameraX, groundY, width, timestamp, theme.pianoPlatforms);
    if (theme.id === "sat") drawSatWorld(context, levelStart, cameraX, groundY, width, timestamp);
    if (theme.id === "ada-university") drawCampusWorld(context, levelStart, cameraX, groundY, width);
    if (theme.id === "projects") drawProjectWorld(context, levelStart, cameraX, groundY, width, timestamp);
    if (theme.id === "skills") drawSkillsWorld(context, levelStart, cameraX, groundY, width, timestamp, reducedMotion);
    if (theme.id === "contact") drawSkillsWorld(context, levelStart, cameraX, groundY, width, timestamp, reducedMotion);

    context.fillStyle = theme.ground;
    context.fillRect(0, groundY, width, height - groundY);
    context.fillStyle = theme.line;
    context.fillRect(0, groundY, width, 3);
    context.fillStyle = "rgba(206, 244, 249, .18)";
    for (let index = 0; index < width / 56 + 2; index += 1) {
      const x = ((index * 56 - cameraX) % 56 + 56) % 56;
      context.fillRect(x, groundY + 18, 25, 2);
    }

    const flow = LEVEL_FLOW[levelIndex];
    drawDoor(context, levelStart + flow.startDoorPosition * scene.segmentWidth - cameraX, groundY, scene.startDoorOpen || 0, theme.accent, reducedMotion);
    drawDoor(context, levelStart + flow.doorPosition * scene.segmentWidth - cameraX, groundY, scene.exitDoorOpen || 0, theme.accent, reducedMotion);

    items.forEach((item) => {
      const itemX = scene.startMargin + item.levelIndex * scene.segmentWidth + smoothStep(item.position) * scene.segmentWidth - cameraX;
      if ((!item.hideWhenCollected || !collectedItems.has(item.id)) && itemX > -80 && itemX < width + 80) {
        drawCollectible(context, item, itemX, groundY, timestamp, collectedItems.has(item.id));
      }
    });
  };

  window.JOURNEY_LEVEL_THEMES = LEVEL_THEMES;
  window.JOURNEY_LEVEL_FLOW = LEVEL_FLOW;
  window.JOURNEY_TRANSITION_SPAN = TRANSITION_SPAN;
  window.JourneyLevelRenderer = { render };
})();
