(() => {
  const WORLDS = [
    { id: "theatre", width: 2700, startDoorX: 34, exitDoorX: 2530, top: "#100f20", bottom: "#633340", ground: "#241a28", accent: "#ffd39a", glow: "#ffb36b" },
    { id: "sat", width: 2700, startDoorX: 34, exitDoorX: 2530, top: "#202944", bottom: "#a66b68", ground: "#222736", accent: "#f4ce91", glow: "#ffb973" },
    { id: "university", width: 2700, startDoorX: 34, exitDoorX: 2530, top: "#08192e", bottom: "#286078", ground: "#0d1b2c", accent: "#65e8e5", glow: "#46bfe2" },
    { id: "personal", width: 2700, startDoorX: 34, exitDoorX: 2530, top: "#0a1028", bottom: "#36275a", ground: "#11172e", accent: "#c5a5ff", glow: "#7c72ff" }
  ];

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const smooth = (value) => {
    const t = clamp(value, 0, 1);
    return t * t * (3 - 2 * t);
  };

  const lightingLayers = new Map();
  const colorWithAlpha = (hex, alpha) => {
    const value = hex.slice(1);
    const channels = value.length === 3
      ? value.split("").map((channel) => parseInt(channel + channel, 16))
      : [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16));
    return `rgba(${channels[0]}, ${channels[1]}, ${channels[2]}, ${alpha})`;
  };

  const getLightingLayer = (scene) => {
    const { width, height, groundY, world } = scene;
    const ratio = scene.pixelRatio || 1;
    const key = `${world.id}:${width}:${height}:${groundY}:${ratio}:${scene.quality || "high"}`;
    if (lightingLayers.has(key)) return lightingLayers.get(key);

    const layer = typeof OffscreenCanvas === "function"
      ? new OffscreenCanvas(Math.ceil(width * ratio), Math.ceil(height * ratio))
      : document.createElement("canvas");
    layer.width = Math.ceil(width * ratio);
    layer.height = Math.ceil(height * ratio);
    const light = layer.getContext("2d");
    light.setTransform(ratio, 0, 0, ratio, 0, 0);

    const sourceX = width * (world.id === "theatre" ? .56 : world.id === "sat" ? .72 : world.id === "university" ? .42 : .64);
    const warm = world.id === "theatre" ? "#ffd7a0" : world.id === "university" ? "#fff0d6" : world.glow;
    const softSatLight = world.id === "sat";
    light.save();
    light.globalCompositeOperation = "screen";

    const ambientRadius = Math.max(width, groundY) * .78;
    const ambient = light.createRadialGradient(width * .5, groundY * .48, 0, width * .5, groundY * .48, ambientRadius);
    ambient.addColorStop(0, colorWithAlpha(world.glow, .12));
    ambient.addColorStop(.48, colorWithAlpha(world.glow, .055));
    ambient.addColorStop(1, colorWithAlpha(world.glow, 0));
    light.fillStyle = ambient;
    light.fillRect(0, 0, width, height);

    if (world.id !== "theatre" && world.id !== "personal") {
      light.save();
      light.translate(sourceX, 0);
      light.scale(.72, 1);
      const beamRadius = groundY * 1.28;
      const beam = light.createRadialGradient(0, 0, 0, 0, 0, beamRadius);
      beam.addColorStop(0, colorWithAlpha(warm, softSatLight ? .08 : .16));
      beam.addColorStop(.34, colorWithAlpha(warm, softSatLight ? .055 : .11));
      beam.addColorStop(.72, colorWithAlpha(warm, softSatLight ? .02 : .035));
      beam.addColorStop(1, colorWithAlpha(warm, 0));
      light.fillStyle = beam;
      light.fillRect(-beamRadius, 0, beamRadius * 2, beamRadius * 1.35);
      light.restore();

      light.save();
      light.translate(sourceX, groundY - 5);
      light.scale(2.25, .34);
      const pool = light.createRadialGradient(0, 0, 0, 0, 0, 135);
      pool.addColorStop(0, colorWithAlpha(warm, softSatLight ? .1 : .19));
      pool.addColorStop(.45, colorWithAlpha(warm, softSatLight ? .04 : .075));
      pool.addColorStop(1, colorWithAlpha(warm, 0));
      light.fillStyle = pool;
      light.fillRect(-135, -135, 270, 270);
      light.restore();
    }
    light.restore();

    const vignetteRadius = Math.hypot(width, height) * .72;
    const vignette = light.createRadialGradient(width * .5, height * .44, Math.min(width, height) * .25, width * .5, height * .44, vignetteRadius);
    vignette.addColorStop(0, "rgba(4, 6, 16, 0)");
    vignette.addColorStop(.68, `rgba(4, 6, 16, ${softSatLight ? .025 : .08})`);
    vignette.addColorStop(1, `rgba(4, 6, 16, ${softSatLight ? .14 : .5})`);
    light.fillStyle = vignette;
    light.fillRect(0, 0, width, height);

    if (lightingLayers.size > 8) lightingLayers.clear();
    lightingLayers.set(key, layer);
    return layer;
  };

  const roundedRect = (context, x, y, width, height, radius) => {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + width - r, y);
    context.quadraticCurveTo(x + width, y, x + width, y + r);
    context.lineTo(x + width, y + height - r);
    context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    context.lineTo(x + r, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
  };

  const THEATRE_BACKDROP_PARALLAX = .42;
  const theatreLayers = new Map();
  const createLayerCanvas = (width, height, ratio) => {
    const canvas = typeof OffscreenCanvas === "function"
      ? new OffscreenCanvas(Math.ceil(width * ratio), Math.ceil(height * ratio))
      : document.createElement("canvas");
    canvas.width = Math.ceil(width * ratio);
    canvas.height = Math.ceil(height * ratio);
    const context = canvas.getContext("2d");
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { canvas, context };
  };

  const drawTheatreBackdrop = (context, scene) => {
    const { width, height, groundY } = scene;
    let wallColor = "#120d1b";
    if (scene.quality !== "low") {
      const wall = context.createLinearGradient(0, 0, width * .18, groundY);
      wall.addColorStop(0, "#120d1b");
      wall.addColorStop(.48, "#35202d");
      wall.addColorStop(1, "#1a1424");
      wallColor = wall;
    }
    context.fillStyle = wallColor;
    context.fillRect(0, 0, width, groundY);

    let curtainColor = "#421b2d";
    if (scene.quality !== "low") {
      const curtain = context.createLinearGradient(0, 0, 0, groundY * .68);
      curtain.addColorStop(0, "#67273b");
      curtain.addColorStop(.28, "#421b2d");
      curtain.addColorStop(1, "#1d1424");
      curtainColor = curtain;
    }
    context.fillStyle = curtainColor;
    context.fillRect(0, 0, width, groundY * .7);

    let valanceColor = "#341827";
    if (scene.quality !== "low") {
      const valance = context.createLinearGradient(0, 0, 0, groundY * .2);
      valance.addColorStop(0, "#170e1b");
      valance.addColorStop(.32, "#713147");
      valance.addColorStop(1, "#341827");
      valanceColor = valance;
    }
    context.fillStyle = valanceColor;
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(width, 0);
    context.lineTo(width, groundY * .16);
    for (let x = width; x >= 0; x -= 80) {
      context.quadraticCurveTo(x - 38, groundY * .25, x - 80, groundY * .16);
    }
    context.closePath();
    context.fill();

    for (let x = -24; x < width + 70; x += 70) {
      const fold = context.createLinearGradient(x - 28, 0, x + 30, 0);
      fold.addColorStop(0, "rgba(9, 8, 17, 0)");
      fold.addColorStop(.32, "rgba(9, 8, 17, .3)");
      fold.addColorStop(.55, "rgba(232, 127, 125, .1)");
      fold.addColorStop(.74, "rgba(250, 190, 151, .045)");
      fold.addColorStop(1, "rgba(9, 8, 17, 0)");
      context.fillStyle = fold;
      context.fillRect(x - 29, groundY * .13, 60, groundY * .57);
      context.save();
      context.strokeStyle = "rgba(255, 193, 159, .12)";
      context.lineWidth = 1.2;
      context.shadowColor = "rgba(255, 169, 141, .35)";
      context.shadowBlur = scene.quality === "high" ? 8 : 0;
      context.beginPath();
      context.moveTo(x - 12, groundY * .17);
      context.bezierCurveTo(x - 21, groundY * .34, x - 4, groundY * .48, x - 14, groundY * .67);
      context.stroke();
      context.restore();
    }

    const audienceColors = ["#100e19", "#17121c", "#211824", "#271c26", "#19141f"];
    context.save();
    if (scene.quality === "high") context.filter = "blur(1px)";
    for (let row = 0; row < 2; row += 1) {
      const radius = row ? 17 : 14;
      const spacing = row ? 66 : 58;
      const y = groundY - 132 - row * 48;
      for (let index = -1; index < Math.ceil(width / spacing) + 1; index += 1) {
        const x = index * spacing + (row ? 20 : 0);
        const head = radius * (.86 + (index % 3) * .08);
        const colorIndex = Math.abs(index * 7 + row * 3) % audienceColors.length;
        context.fillStyle = audienceColors[colorIndex];
        context.beginPath();
        context.moveTo(x - head * 1.8, y + 28);
        context.quadraticCurveTo(x - head * 1.65, y + 7, x - head * .82, y + 4);
        context.quadraticCurveTo(x, y - 4, x + head * .82, y + 4);
        context.quadraticCurveTo(x + head * 1.7, y + 8, x + head * 1.8, y + 28);
        context.closePath();
        context.fill();
        context.beginPath();
        context.ellipse(x, y, head, head * 1.13, 0, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = "rgba(255, 205, 161, .11)";
        context.lineWidth = 1;
        context.beginPath();
        context.ellipse(x - head * .16, y - head * .24, head * .77, head * .75, -.16, Math.PI * 1.15, Math.PI * 1.82);
        context.stroke();
      }
    }
    context.restore();

    let floorColor = "#2a1c24";
    if (scene.quality !== "low") {
      const floor = context.createLinearGradient(0, groundY, 0, height);
      floor.addColorStop(0, "#39272a");
      floor.addColorStop(.16, "#2a1c24");
      floor.addColorStop(1, "#130f1b");
      floorColor = floor;
    }
    context.fillStyle = floorColor;
    context.fillRect(0, groundY, width, height - groundY);

    let frontColor = "#3a232c";
    if (scene.quality !== "low") {
      const front = context.createLinearGradient(0, groundY + 24, 0, groundY + 62);
      front.addColorStop(0, "#513039");
      front.addColorStop(.18, "#3a232c");
      front.addColorStop(1, "#20151f");
      frontColor = front;
    }
    context.fillStyle = frontColor;
    context.fillRect(0, groundY + 21, width, 38);
    context.fillStyle = "rgba(255, 210, 160, .42)";
    context.fillRect(0, groundY + 22, width, 1.5);
    context.fillStyle = "rgba(3, 5, 13, .52)";
    context.fillRect(0, groundY + 58, width, height - groundY - 58);

    context.save();
    context.strokeStyle = "rgba(242, 190, 143, .14)";
    context.lineWidth = 1;
    for (let row = 1; row <= 4; row += 1) {
      const y = groundY + row * row * 8;
      if (y < height) {
        context.beginPath();
        context.moveTo(0, y);
        context.lineTo(width, y);
        context.stroke();
      }
    }
    const vanishingX = width * .56;
    for (let index = -1; index <= width / 100 + 1; index += 1) {
      const endX = index * 100;
      const startX = vanishingX + (endX - vanishingX) * .13;
      context.beginPath();
      context.moveTo(startX, groundY + 2);
      context.lineTo(endX, height);
      context.stroke();
    }
    context.restore();
  };

  const getTheatreBackdrop = (scene) => {
    const { width, height, groundY, world } = scene;
    const ratio = scene.pixelRatio || 1;
    const maxOffset = Math.max(0, world.width - width) * THEATRE_BACKDROP_PARALLAX;
    const backdropWidth = width + maxOffset;
    const key = `${width}:${height}:${groundY}:${ratio}:${world.width}:${scene.quality || "high"}`;
    if (theatreLayers.has(key)) return theatreLayers.get(key);
    const layer = createLayerCanvas(backdropWidth, height, ratio);
    drawTheatreBackdrop(layer.context, { ...scene, width: backdropWidth });
    if (theatreLayers.size > 4) theatreLayers.clear();
    theatreLayers.set(key, layer.canvas);
    return layer.canvas;
  };

  const drawSoftSpotlight = (context, x, groundY) => {
    const radius = groundY * 1.22;
    context.save();
    context.globalCompositeOperation = "screen";
    context.translate(x, 0);
    context.scale(.76, 1);
    const beam = context.createRadialGradient(0, 0, 0, 0, 0, radius);
    beam.addColorStop(0, "rgba(255, 221, 165, .27)");
    beam.addColorStop(.3, "rgba(255, 211, 153, .15)");
    beam.addColorStop(.72, "rgba(255, 193, 145, .055)");
    beam.addColorStop(1, "rgba(255, 193, 145, 0)");
    context.fillStyle = beam;
    context.fillRect(-radius, 0, radius * 2, radius * 1.3);
    context.restore();

    context.save();
    context.globalCompositeOperation = "screen";
    context.translate(x, groundY - 4);
    context.scale(2.05, .32);
    const pool = context.createRadialGradient(0, 0, 0, 0, 0, 142);
    pool.addColorStop(0, "rgba(255, 222, 169, .21)");
    pool.addColorStop(.48, "rgba(255, 205, 151, .08)");
    pool.addColorStop(1, "rgba(255, 190, 142, 0)");
    context.fillStyle = pool;
    context.fillRect(-142, -142, 284, 284);
    context.restore();
  };

  const drawPianist = (context, pianoX, groundY, timestamp, reveal, reducedMotion) => {
    const sway = reducedMotion ? 0 : Math.sin(timestamp / 620) * 1.5;
    const fingers = reducedMotion ? 0 : Math.sin(timestamp / 95) * 2;
    const x = pianoX + 49 + sway;
    const headY = groundY - 169 + sway;
    const jacket = context.createLinearGradient(x - 18, headY + 20, x + 29, groundY - 38);
    jacket.addColorStop(0, "#876150");
    jacket.addColorStop(.5, "#51404a");
    jacket.addColorStop(1, "#292630");

    context.save();
    context.globalAlpha = .84;
    context.fillStyle = "rgba(2, 3, 8, .42)";
    context.beginPath();
    context.ellipse(x + 11, groundY - 5, 64, 10, 0, 0, Math.PI * 2);
    context.fill();

    const stool = context.createLinearGradient(x - 24, groundY - 48, x - 24, groundY - 4);
    stool.addColorStop(0, "#49323a");
    stool.addColorStop(.24, "#1c1721");
    stool.addColorStop(1, "#080910");
    context.fillStyle = stool;
    context.fillRect(x - 25, groundY - 47, 49, 7);
    context.fillRect(x - 21, groundY - 40, 4, 36);
    context.fillRect(x + 12, groundY - 40, 4, 36);
    context.strokeStyle = "rgba(255, 213, 171, .18)";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x - 23, groundY - 46);
    context.lineTo(x + 20, groundY - 46);
    context.stroke();

    context.fillStyle = "#090910";
    context.beginPath();
    context.moveTo(x - 19, headY + 20);
    context.quadraticCurveTo(x - 3, headY + 10, x + 16, headY + 23);
    context.lineTo(x + 32, groundY - 42);
    context.lineTo(x - 25, groundY - 42);
    context.closePath();
    context.fill();
    context.beginPath();
    context.ellipse(x, headY, 14, 17, .1, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.moveTo(x - 15, headY - 2);
    context.quadraticCurveTo(x - 22, headY - 22, x - 5, headY - 26);
    context.quadraticCurveTo(x + 14, headY - 29, x + 17, headY - 8);
    context.lineTo(x + 10, headY - 12);
    context.lineTo(x + 1, headY - 20);
    context.lineTo(x - 7, headY - 7);
    context.closePath();
    context.fill();

    context.strokeStyle = "#090910";
    context.lineWidth = 10;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(x - 15, headY + 31);
    context.quadraticCurveTo(x - 21, headY + 54, pianoX + 105, groundY - 80 + fingers);
    context.moveTo(x + 12, headY + 31);
    context.quadraticCurveTo(x + 38, headY + 48, pianoX + 185, groundY - 78 - fingers);
    context.stroke();

    if (reveal > 0) {
      context.globalAlpha = reveal;
      context.fillStyle = jacket;
      context.beginPath();
      context.moveTo(x - 19, headY + 20);
      context.quadraticCurveTo(x - 3, headY + 10, x + 16, headY + 23);
      context.lineTo(x + 32, groundY - 42);
      context.lineTo(x - 25, groundY - 42);
      context.closePath();
      context.fill();
      context.strokeStyle = "rgba(231, 195, 164, .65)";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x + 1, headY + 25);
      context.lineTo(x + 4, groundY - 45);
      context.stroke();

      context.fillStyle = "#4a2d25";
      context.beginPath();
      context.moveTo(x - 15, headY - 6);
      context.quadraticCurveTo(x - 21, headY - 29, x - 3, headY - 31);
      context.quadraticCurveTo(x + 15, headY - 34, x + 17, headY - 10);
      context.lineTo(x + 10, headY - 14);
      context.lineTo(x + 1, headY - 23);
      context.lineTo(x - 7, headY - 8);
      context.closePath();
      context.fill();
      const face = context.createLinearGradient(x - 9, headY - 3, x + 11, headY + 10);
      face.addColorStop(0, "#f2c9a7");
      face.addColorStop(1, "#d69876");
      context.fillStyle = face;
      context.beginPath();
      context.ellipse(x + 2, headY + 1, 10, 13, .04, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#402821";
      context.beginPath();
      context.arc(x - 5, headY - 8, 2.8, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#f0bf9d";
      context.beginPath();
      context.moveTo(x + 10, headY + 1);
      context.lineTo(x + 15, headY + 4);
      context.lineTo(x + 10, headY + 6);
      context.fill();
      context.fillStyle = "#281d20";
      context.fillRect(x + 5, headY + 1, 1.5, 1.5);

      context.strokeStyle = "#c98b68";
      context.lineWidth = 7.5;
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(x - 15, headY + 31);
      context.quadraticCurveTo(x - 21, headY + 54, pianoX + 105, groundY - 80 + fingers);
      context.moveTo(x + 12, headY + 31);
      context.quadraticCurveTo(x + 38, headY + 48, pianoX + 185, groundY - 78 - fingers);
      context.stroke();
      context.fillStyle = "#e7b58f";
      context.beginPath();
      context.ellipse(pianoX + 105, groundY - 78 + fingers, 6, 3, 0, 0, Math.PI * 2);
      context.ellipse(pianoX + 185, groundY - 76 - fingers, 6, 3, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
  };

  const drawGrandPianoLid = (context, x, y) => {
    const lid = context.createLinearGradient(x + 56, y - 114, x + 226, y - 10);
    lid.addColorStop(0, "#39414d");
    lid.addColorStop(.24, "#111722");
    lid.addColorStop(.75, "#05070d");
    lid.addColorStop(1, "#202735");
    context.fillStyle = lid;
    context.beginPath();
    context.moveTo(x + 48, y - 2);
    context.lineTo(x + 145, y - 108);
    context.quadraticCurveTo(x + 179, y - 128, x + 243, y - 113);
    context.lineTo(x + 186, y + 6);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(204, 218, 228, .36)";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(x + 145, y - 108);
    context.quadraticCurveTo(x + 179, y - 128, x + 243, y - 113);
    context.stroke();
    context.strokeStyle = "#0a0c12";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x + 121, y - 5);
    context.lineTo(x + 171, y - 94);
    context.stroke();
  };

  const drawGrandPianoBody = (context, x, groundY, timestamp, reducedMotion) => {
    const y = groundY - 82;
    const shimmer = reducedMotion ? 0 : Math.sin(timestamp / 460) * .035;
    const reflection = context.createRadialGradient(x + 132, groundY + 9, 3, x + 132, groundY + 9, 155);
    reflection.addColorStop(0, "rgba(255, 202, 143, .095)");
    reflection.addColorStop(.58, "rgba(255, 188, 143, .035)");
    reflection.addColorStop(1, "rgba(255, 188, 143, 0)");
    context.fillStyle = reflection;
    context.beginPath();
    context.ellipse(x + 132, groundY + 8, 155, 15, 0, 0, Math.PI * 2);
    context.fill();

    const shadow = context.createRadialGradient(x + 132, groundY - 1, 4, x + 132, groundY - 1, 150);
    shadow.addColorStop(0, "rgba(2, 3, 9, .45)");
    shadow.addColorStop(.65, "rgba(2, 3, 9, .21)");
    shadow.addColorStop(1, "rgba(2, 3, 9, 0)");
    context.fillStyle = shadow;
    context.beginPath();
    context.ellipse(x + 132, groundY - 2, 150, 15, 0, 0, Math.PI * 2);
    context.fill();

    const body = context.createLinearGradient(x, y - 12, x + 30, y + 64);
    body.addColorStop(0, "#252d39");
    body.addColorStop(.18, "#080b12");
    body.addColorStop(.52, "#1a202b");
    body.addColorStop(1, "#05070c");
    context.fillStyle = body;
    context.beginPath();
    context.moveTo(x + 4, y + 2);
    context.quadraticCurveTo(x + 28, y - 14, x + 88, y - 12);
    context.lineTo(x + 244, y - 8);
    context.quadraticCurveTo(x + 256, y - 4, x + 246, y + 14);
    context.lineTo(x + 221, y + 60);
    context.quadraticCurveTo(x + 209, y + 69, x + 189, y + 66);
    context.lineTo(x + 29, y + 60);
    context.quadraticCurveTo(x - 1, y + 55, x - 8, y + 35);
    context.closePath();
    context.fill();
    context.strokeStyle = `rgba(201, 218, 234, ${.24 + shimmer})`;
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(x + 9, y + 3);
    context.quadraticCurveTo(x + 38, y - 7, x + 80, y - 5);
    context.lineTo(x + 235, y - 2);
    context.stroke();

    const keyBed = context.createLinearGradient(0, y + 8, 0, y + 35);
    keyBed.addColorStop(0, "#ddcfb3");
    keyBed.addColorStop(.16, "#fff8e9");
    keyBed.addColorStop(1, "#998d7c");
    context.fillStyle = keyBed;
    context.beginPath();
    context.moveTo(x + 14, y + 8);
    context.lineTo(x + 192, y + 8);
    context.lineTo(x + 185, y + 34);
    context.lineTo(x + 23, y + 34);
    context.closePath();
    context.fill();
    for (let key = 0; key < 20; key += 1) {
      const keyX = x + 18 + key * 8.45;
      context.strokeStyle = "rgba(36, 34, 33, .6)";
      context.lineWidth = .65;
      context.beginPath();
      context.moveTo(keyX, y + 9);
      context.lineTo(keyX - .25, y + 33);
      context.stroke();
    }
    for (const key of [1, 2, 4, 5, 7, 8, 10, 12, 13, 15, 16, 18]) {
      const keyX = x + 17 + key * 8.45;
      context.fillStyle = "#10131a";
      context.beginPath();
      context.moveTo(keyX, y + 8);
      context.lineTo(keyX + 5.3, y + 8);
      context.lineTo(keyX + 4.8, y + 22);
      context.lineTo(keyX - .3, y + 22);
      context.closePath();
      context.fill();
      context.fillStyle = "rgba(255,255,255,.17)";
      context.fillRect(keyX + .7, y + 9, .7, 11);
    }

    const leg = context.createLinearGradient(x + 30, y + 42, x + 38, groundY);
    leg.addColorStop(0, "#202632");
    leg.addColorStop(.45, "#07090f");
    leg.addColorStop(1, "#161b23");
    context.fillStyle = leg;
    context.beginPath();
    context.moveTo(x + 31, y + 44);
    context.lineTo(x + 42, y + 46);
    context.lineTo(x + 38, groundY - 3);
    context.lineTo(x + 28, groundY - 3);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(x + 198, y + 46);
    context.lineTo(x + 210, y + 43);
    context.lineTo(x + 216, groundY - 3);
    context.lineTo(x + 205, groundY - 3);
    context.closePath();
    context.fill();
    context.fillStyle = "#11141b";
    context.fillRect(x + 24, groundY - 4, 18, 3);
    context.fillRect(x + 202, groundY - 4, 18, 3);
  };

  const drawPianoNotes = (context, pianoX, groundY, timestamp, reducedMotion) => {
    if (reducedMotion) return;
    context.save();
    context.textAlign = "center";
    context.font = '600 19px "Syne", sans-serif';
    for (let index = 0; index < 4; index += 1) {
      const elapsed = (timestamp / 1000 + index * .57) % 2.5;
      const x = pianoX + 104 + index * 32 + Math.sin(timestamp / 540 + index) * 8;
      const y = groundY - 106 - elapsed * 42;
      context.globalAlpha = Math.max(0, 1 - elapsed / 2.5) * .58;
      context.fillStyle = index % 2 ? "#ffe0ae" : "#d9c2ff";
      context.fillText(index % 2 ? "♪" : "♫", x, y);
    }
    context.restore();
  };

  const drawPianistHands = (context, pianoX, groundY, timestamp, reveal, reducedMotion) => {
    const motion = reducedMotion ? 0 : Math.sin(timestamp / 95) * 2;
    context.save();
    context.globalAlpha = .45 + reveal * .55;
    context.fillStyle = reveal > .3 ? "#e7b58f" : "#090910";
    for (const [x, offset] of [[pianoX + 105, motion], [pianoX + 185, -motion]]) {
      context.beginPath();
      context.ellipse(x, groundY - 77 + offset, 6, 3.2, 0, 0, Math.PI * 2);
      context.fill();
      if (reveal > .3) {
        context.strokeStyle = "rgba(255, 232, 207, .8)";
        context.lineWidth = .75;
        context.beginPath();
        context.moveTo(x - 2, groundY - 77 + offset);
        context.lineTo(x - 3, groundY - 72 + offset);
        context.moveTo(x + 1, groundY - 77 + offset);
        context.lineTo(x + 1, groundY - 71 + offset);
        context.stroke();
      }
    }
    context.restore();
  };

  const drawTheatre = (context, scene) => {
    const { width, height, groundY, cameraX, playerX, timestamp, reducedMotion } = scene;
    const backdrop = getTheatreBackdrop(scene);
    const ratio = scene.pixelRatio || 1;
    const backdropWidth = backdrop.width / ratio;
    const backdropOffset = clamp(cameraX * THEATRE_BACKDROP_PARALLAX, 0, backdropWidth - width) * ratio;
    context.drawImage(backdrop, backdropOffset, 0, width * ratio, height * ratio, 0, 0, width, height);

    const pianoX = 740 - cameraX * .9;
    const pianoY = groundY - 82;
    const pianistReveal = smooth((playerX - 330) / 620);
    const lightX = pianoX + 135;
    drawSoftSpotlight(context, lightX, groundY);
    drawGrandPianoLid(context, pianoX, pianoY);
    drawPianist(context, pianoX, groundY, timestamp, pianistReveal, reducedMotion);
    drawGrandPianoBody(context, pianoX, groundY, timestamp, reducedMotion);
    drawPianistHands(context, pianoX, groundY, timestamp, pianistReveal, reducedMotion);
    drawPianoNotes(context, pianoX, groundY, timestamp, reducedMotion);
  };

  const SAT_FAR_PARALLAX = .2;
  const SAT_MID_PARALLAX = .4;
  const SAT_CLOUDS = [
    { offset: 85, y: .18, scale: .84, speed: 4 },
    { offset: 430, y: .29, scale: 1.08, speed: 6 },
    { offset: 860, y: .14, scale: .72, speed: 3 },
    { offset: 1240, y: .24, scale: .96, speed: 5 }
  ];
  const SAT_CARS = [
    { offset: 210, speed: 29, direction: 1, parallax: .56, color: "#E5534B", width: 178, lane: -192 },
    { offset: 680, speed: 24, direction: -1, parallax: .68, color: "#2BB5A8", width: 166, lane: -154 },
    { offset: 1160, speed: 35, direction: 1, parallax: .75, color: "#F2B84B", width: 182, lane: -192 },
    { offset: 1650, speed: 22, direction: -1, parallax: .62, color: "#8B5A8C", width: 170, lane: -154 },
    { offset: 2180, speed: 27, direction: 1, parallax: .8, color: "#F4F4F4", width: 176, lane: -192 }
  ];
  const satSceneLayers = new Map();
  const getSatSceneLayers = (scene) => {
    const { width, height, groundY, world } = scene;
    const ratio = scene.pixelRatio || 1;
    const maxCameraX = Math.max(0, world.width - width);
    const skyWidth = width + maxCameraX * .1;
    const farWidth = width + maxCameraX * SAT_FAR_PARALLAX;
    const midWidth = width + maxCameraX * SAT_MID_PARALLAX;
    const key = `${width}:${height}:${groundY}:${ratio}:${world.width}:${scene.quality || "high"}`;
    if (satSceneLayers.has(key)) return satSceneLayers.get(key);

    const sky = createLayerCanvas(skyWidth, height, ratio);
    if (scene.quality === "low") {
      sky.context.fillStyle = "#B8E1F1";
    } else {
      const skyGradient = sky.context.createLinearGradient(0, 0, 0, groundY * .88);
      skyGradient.addColorStop(0, "#83C9EA");
      skyGradient.addColorStop(.62, "#B8E1F1");
      skyGradient.addColorStop(.9, "#F6E2C2");
      skyGradient.addColorStop(1, "#F3D3A3");
      sky.context.fillStyle = skyGradient;
    }
    sky.context.fillRect(0, 0, skyWidth, height);

    const far = createLayerCanvas(farWidth, height, ratio);
    const horizon = groundY * .53;
    far.context.fillStyle = "#A8CE9C";
    far.context.beginPath();
    far.context.moveTo(0, horizon + 86);
    for (let x = 0; x <= farWidth + 180; x += 180) {
      far.context.quadraticCurveTo(x + 86, horizon + 8 + (x % 3) * 13, x + 180, horizon + 78);
    }
    far.context.lineTo(farWidth, groundY);
    far.context.lineTo(0, groundY);
    far.context.closePath();
    far.context.fill();

    for (let index = -1, x = -100; x < farWidth + 180; index += 1, x += 174) {
      const buildingWidth = 112 + (index % 3) * 22;
      const buildingHeight = 92 + ((index * 37 + 490) % 78);
      const buildingY = horizon + 60 - buildingHeight;
      far.context.fillStyle = index % 2 ? "#B7C7DA" : "#9FB4CC";
      far.context.fillRect(x, buildingY, buildingWidth, buildingHeight);
      far.context.fillStyle = "rgba(255, 255, 255, .28)";
      far.context.fillRect(x, buildingY, buildingWidth, 5);
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          far.context.fillStyle = (row + col + index) % 3
            ? "rgba(255, 241, 195, .7)"
            : "rgba(235, 248, 255, .72)";
          far.context.fillRect(x + 15 + col * 30, buildingY + 18 + row * 25, 12, 13);
        }
      }
    }

    far.context.fillStyle = "#8FC17D";
    far.context.beginPath();
    far.context.moveTo(0, horizon + 118);
    for (let x = 0; x <= farWidth + 220; x += 220) {
      far.context.quadraticCurveTo(x + 106, horizon + 53 + (x % 2) * 12, x + 220, horizon + 122);
    }
    far.context.lineTo(farWidth, groundY);
    far.context.lineTo(0, groundY);
    far.context.closePath();
    far.context.fill();

    const mid = createLayerCanvas(midWidth, height, ratio);
    for (let index = -1, x = -60; x < midWidth + 170; index += 1, x += 286) {
      const baseY = groundY - 257;
      mid.context.fillStyle = "#7B9C58";
      mid.context.fillRect(x + 26, baseY - 62, 10, 62);
      mid.context.fillStyle = index % 2 ? "#73A765" : "#679B60";
      mid.context.beginPath();
      mid.context.arc(x + 31, baseY - 74, 34, 0, Math.PI * 2);
      mid.context.arc(x + 8, baseY - 55, 24, 0, Math.PI * 2);
      mid.context.arc(x + 54, baseY - 55, 24, 0, Math.PI * 2);
      mid.context.fill();

      const hedgeX = x + 112;
      mid.context.fillStyle = "#7EAE68";
      roundedRect(mid.context, hedgeX, baseY - 39, 114, 39, 16);
      mid.context.fill();
      mid.context.fillStyle = "rgba(205, 235, 165, .62)";
      mid.context.beginPath();
      mid.context.arc(hedgeX + 28, baseY - 31, 8, 0, Math.PI * 2);
      mid.context.arc(hedgeX + 72, baseY - 34, 7, 0, Math.PI * 2);
      mid.context.fill();
    }

    const benchSprite = createLayerCanvas(210, 174, ratio);
    const benchContext = benchSprite.context;
    benchContext.fillStyle = "rgba(45, 70, 72, .18)";
    benchContext.beginPath();
    benchContext.ellipse(100, 171, 92, 8, 0, 0, Math.PI * 2);
    benchContext.fill();
    benchContext.fillStyle = "#647D86";
    benchContext.fillRect(55, 72, 9, 94);
    benchContext.fillRect(136, 72, 9, 94);
    benchContext.fillRect(46, 18, 108, 48);
    benchContext.fillStyle = "#D6A96F";
    benchContext.fillRect(40, 65, 120, 13);
    benchContext.fillStyle = "#F0C789";
    benchContext.fillRect(45, 67, 110, 3);
    benchContext.fillStyle = "#E5534B";
    roundedRect(benchContext, 147, 55, 52, 10, 2);
    benchContext.fill();
    benchContext.fillStyle = "#2BB5A8";
    roundedRect(benchContext, 142, 46, 49, 10, 2);
    benchContext.fill();
    benchContext.fillStyle = "#F2B84B";
    roundedRect(benchContext, 148, 37, 43, 10, 2);
    benchContext.fill();
    benchContext.fillStyle = "rgba(255,255,255,.62)";
    benchContext.fillRect(152, 39, 32, 2);
    benchContext.fillRect(147, 48, 36, 2);
    benchContext.fillRect(152, 57, 37, 2);

    const scoreSignSprite = createLayerCanvas(196, 250, ratio);
    const scoreContext = scoreSignSprite.context;
    scoreContext.fillStyle = "rgba(54, 81, 85, .2)";
    scoreContext.beginPath();
    scoreContext.ellipse(98, 246, 30, 5, 0, 0, Math.PI * 2);
    scoreContext.fill();
    scoreContext.fillStyle = "#738792";
    roundedRect(scoreContext, 91, 69, 14, 177, 6);
    scoreContext.fill();
    scoreContext.fillStyle = "#607985";
    scoreContext.fillRect(95, 78, 3, 153);
    scoreContext.fillStyle = "#E8F7F7";
    roundedRect(scoreContext, 12, 17, 172, 62, 12);
    scoreContext.fill();
    scoreContext.strokeStyle = "#2BB5A8";
    scoreContext.lineWidth = 5;
    roundedRect(scoreContext, 12, 17, 172, 62, 12);
    scoreContext.stroke();
    scoreContext.strokeStyle = "rgba(103, 226, 211, .8)";
    scoreContext.lineWidth = 1.5;
    roundedRect(scoreContext, 18, 23, 160, 50, 8);
    scoreContext.stroke();
    scoreContext.fillStyle = "#245C65";
    scoreContext.textAlign = "center";
    scoreContext.textBaseline = "middle";
    scoreContext.font = '800 21px "DM Sans", sans-serif';
    scoreContext.fillText("SAT 1550", 98, 48);
    scoreContext.fillStyle = "#F2B84B";
    scoreContext.beginPath();
    scoreContext.arc(159, 32, 4, 0, Math.PI * 2);
    scoreContext.fill();

    const exitWallSprite = createLayerCanvas(310, 270, ratio);
    const wallContext = exitWallSprite.context;
    wallContext.fillStyle = "#E8F0F2";
    wallContext.fillRect(0, 0, 310, 270);
    wallContext.fillStyle = "#B7CDD5";
    wallContext.fillRect(0, 0, 310, 12);
    wallContext.fillStyle = "#D2E3E7";
    wallContext.fillRect(0, 200, 310, 70);
    wallContext.fillStyle = "#91B1BF";
    wallContext.fillRect(0, 196, 310, 5);
    [[28, 54], [220, 54]].forEach(([x, y]) => {
      wallContext.fillStyle = "#9CC9D8";
      roundedRect(wallContext, x, y, 62, 96, 7);
      wallContext.fill();
      wallContext.strokeStyle = "#7398A8";
      wallContext.lineWidth = 4;
      roundedRect(wallContext, x, y, 62, 96, 7);
      wallContext.stroke();
      wallContext.strokeStyle = "rgba(244, 251, 250, .88)";
      wallContext.lineWidth = 2;
      wallContext.beginPath();
      wallContext.moveTo(x + 31, y + 5);
      wallContext.lineTo(x + 31, y + 91);
      wallContext.moveTo(x + 5, y + 49);
      wallContext.lineTo(x + 57, y + 49);
      wallContext.stroke();
    });

    if (satSceneLayers.size > 4) satSceneLayers.clear();
    const layers = {
      sky: sky.canvas,
      skyWidth,
      far: far.canvas,
      farWidth,
      mid: mid.canvas,
      midWidth,
      bench: benchSprite.canvas,
      scoreSign: scoreSignSprite.canvas,
      exitWall: exitWallSprite.canvas
    };
    satSceneLayers.set(key, layers);
    return layers;
  };

  const drawSatClouds = (context, scene) => {
    const { width, cameraX, timestamp, reducedMotion } = scene;
    SAT_CLOUDS.forEach((cloud, index) => {
      const drift = reducedMotion ? 0 : timestamp * cloud.speed / 1000;
      const loop = width + 280;
      const x = ((cloud.offset + drift - cameraX * .1) % loop + loop) % loop - 140;
      const y = scene.groundY * cloud.y;
      if (x < -140 || x > width + 140) return;
      context.save();
      context.translate(x, y);
      context.scale(cloud.scale, cloud.scale);
      context.fillStyle = index % 2 ? "rgba(255, 255, 255, .86)" : "rgba(248, 253, 255, .92)";
      context.beginPath();
      context.arc(0, 8, 19, Math.PI, 0);
      context.arc(20, 2, 25, Math.PI, 0);
      context.arc(48, 9, 17, Math.PI, 0);
      context.lineTo(65, 17);
      context.lineTo(-19, 17);
      context.closePath();
      context.fill();
      context.restore();
    });
  };

  const drawSatCar = (context, car, x, y) => {
    context.save();
    if (car.direction < 0) {
      context.translate(x + car.width, 0);
      context.scale(-1, 1);
    } else {
      context.translate(x, 0);
    }

    context.fillStyle = "rgba(40, 67, 74, .18)";
    context.beginPath();
    context.ellipse(car.width / 2, y + 4, car.width * .47, 7, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = car.color;
    roundedRect(context, 0, y - 34, car.width, 29, 11);
    context.fill();
    context.beginPath();
    context.moveTo(car.width * .17, y - 33);
    context.lineTo(car.width * .3, y - 53);
    context.quadraticCurveTo(car.width * .34, y - 58, car.width * .43, y - 58);
    context.lineTo(car.width * .68, y - 58);
    context.quadraticCurveTo(car.width * .76, y - 58, car.width * .81, y - 48);
    context.lineTo(car.width * .91, y - 33);
    context.closePath();
    context.fill();

    context.fillStyle = "#CDE9F2";
    context.beginPath();
    context.moveTo(car.width * .34, y - 51);
    context.lineTo(car.width * .43, y - 55);
    context.lineTo(car.width * .53, y - 55);
    context.lineTo(car.width * .53, y - 36);
    context.lineTo(car.width * .28, y - 36);
    context.closePath();
    context.fill();
    context.beginPath();
    context.moveTo(car.width * .57, y - 55);
    context.lineTo(car.width * .67, y - 55);
    context.quadraticCurveTo(car.width * .72, y - 55, car.width * .76, y - 47);
    context.lineTo(car.width * .82, y - 36);
    context.lineTo(car.width * .57, y - 36);
    context.closePath();
    context.fill();

    context.fillStyle = "#35485A";
    context.beginPath();
    context.arc(car.width * .24, y - 5, 11, 0, Math.PI * 2);
    context.arc(car.width * .77, y - 5, 11, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#E8EEF1";
    context.beginPath();
    context.arc(car.width * .24, y - 5, 5, 0, Math.PI * 2);
    context.arc(car.width * .77, y - 5, 5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#FFF4C7";
    roundedRect(context, car.width - 11, y - 26, 7, 8, 3);
    context.fill();
    context.restore();
  };

  const drawSatScene = (context, scene) => {
    const { width, groundY, cameraX, timestamp, reducedMotion } = scene;
    const ratio = scene.pixelRatio || 1;
    const layers = getSatSceneLayers(scene);
    const drawParallax = (canvas, parallax, layerWidth) => {
      const offset = clamp(cameraX * parallax, 0, layerWidth - width) * ratio;
      context.drawImage(canvas, offset, 0, width * ratio, scene.height * ratio, 0, 0, width, scene.height);
    };

    drawParallax(layers.sky, .1, layers.skyWidth);
    drawSatClouds(context, scene);
    drawParallax(layers.far, SAT_FAR_PARALLAX, layers.farWidth);
    drawParallax(layers.mid, SAT_MID_PARALLAX, layers.midWidth);

    const roadTop = groundY - 252;
    const roadBottom = groundY - 112;
    context.fillStyle = "#6F7785";
    context.fillRect(0, roadTop, width, roadBottom - roadTop);
    context.fillStyle = "#8993A0";
    context.fillRect(0, roadTop, width, 5);
    context.fillStyle = "#596471";
    context.fillRect(0, roadBottom - 4, width, 4);

    const roadOffset = -cameraX * .6;
    for (let index = -2; index < width / 94 + 3; index += 1) {
      const x = ((index * 94 + roadOffset) % (width + 94) + width + 94) % (width + 94) - 47;
      context.fillStyle = index % 2 ? "#FFF9E6" : "#F2C247";
      context.fillRect(x, groundY - 191, 44, 5);
    }

    SAT_CARS.forEach((car) => {
      const loopWidth = width + car.width * 2 + 200;
      const travel = car.offset + (reducedMotion ? 0 : timestamp * car.speed / 1000);
      const offset = ((travel - cameraX * car.parallax) % loopWidth + loopWidth) % loopWidth;
      const x = car.direction > 0
        ? offset - car.width - 100
        : width + 100 - ((travel + cameraX * car.parallax) % loopWidth + loopWidth) % loopWidth;
      if (x + car.width > 0 && x < width) drawSatCar(context, car, x, groundY + car.lane);
    });
  };

  const drawSatSidewalk = (context, scene) => {
    const { width, height, groundY, cameraX, world } = scene;
    const layers = getSatSceneLayers(scene);
    const grassTop = groundY - 112;
    const curbTop = groundY - 78;
    const pathTop = groundY - 62;

    context.fillStyle = "#7FB05A";
    context.fillRect(0, grassTop, width, curbTop - grassTop);
    context.fillStyle = "#8FC66A";
    context.fillRect(0, grassTop, width, 5);
    context.fillStyle = "#9CA7AA";
    context.fillRect(0, curbTop, width, pathTop - curbTop);
    context.fillStyle = "#E7E8DE";
    context.fillRect(0, curbTop, width, 4);

    context.fillStyle = "#CFC8BA";
    context.fillRect(0, pathTop, width, height - pathTop);
    context.fillStyle = "rgba(255, 255, 255, .18)";
    context.fillRect(0, pathTop, width, 2);
    const tileWidth = 68;
    const tileHeight = 34;
    const offset = cameraX % tileWidth;
    context.strokeStyle = "rgba(169, 162, 148, .56)";
    context.lineWidth = 1;
    context.beginPath();
    for (let y = pathTop + tileHeight; y < height + tileHeight; y += tileHeight) {
      context.moveTo(0, y);
      context.lineTo(width, y);
    }
    for (let row = 0, y = pathTop; y < height; row += 1, y += tileHeight) {
      const stagger = row % 2 ? tileWidth / 2 : 0;
      for (let x = -tileWidth - offset + stagger; x < width + tileWidth; x += tileWidth) {
        context.moveTo(x, y);
        context.lineTo(x, Math.min(height, y + tileHeight));
      }
    }
    context.stroke();

    const bookBenchX = world.width * .2 - cameraX;
    if (bookBenchX > -110 && bookBenchX < width + 110) {
      context.drawImage(layers.bench, bookBenchX - 100, groundY - 174, 210, 174);
    }
    const scoreSignX = world.width * .4 - cameraX;
    if (scoreSignX > -110 && scoreSignX < width + 110) {
      context.drawImage(layers.scoreSign, scoreSignX - 98, groundY - 250, 196, 250);
    }
  };

  const drawSatExitWall = (context, scene) => {
    const { width, groundY, cameraX, playerX, world } = scene;
    if (playerX < world.width * .55) return;
    const x = world.exitDoorX - cameraX - 110;
    if (x > width + 310 || x < -310) return;
    const layers = getSatSceneLayers(scene);
    context.drawImage(layers.exitWall, x, groundY - 270, 310, 270);
  };

  const ADA_WAVE_WINDOW_X = 476;
  const campusLayers = new Map();
  const drawCampusWindowPerson = (context, x, y) => {
    const centerX = x + 22;

    context.fillStyle = "#5B8DEF";
    roundedRect(context, centerX - 12, y + 39, 25, 30, 7);
    context.fill();
    context.fillStyle = "#E8F0FF";
    context.beginPath();
    context.moveTo(centerX - 4, y + 40);
    context.lineTo(centerX, y + 46);
    context.lineTo(centerX + 4, y + 40);
    context.fill();

    context.fillStyle = "#D6A181";
    context.fillRect(centerX - 3, y + 31, 7, 10);
    context.beginPath();
    context.ellipse(centerX, y + 24, 8, 10, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#2D201C";
    context.beginPath();
    context.ellipse(centerX, y + 20, 9, 8, -.08, Math.PI, Math.PI * 2);
    context.fill();
    context.fillRect(centerX - 9, y + 19, 4, 8);
    context.fillRect(centerX + 5, y + 19, 4, 8);

    context.fillStyle = "#2D201C";
    context.beginPath();
    context.arc(centerX - 3, y + 24, 1, 0, Math.PI * 2);
    context.arc(centerX + 3, y + 24, 1, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#805548";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(centerX, y + 27, 2, .15, Math.PI - .15);
    context.stroke();

    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#5B8DEF";
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(centerX - 8, y + 44);
    context.lineTo(centerX - 14, y + 31);
    context.stroke();
    context.strokeStyle = "#D6A181";
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(centerX - 14, y + 31);
    context.lineTo(centerX - 13, y + 17);
    context.stroke();
  };

  const drawCampusWave = (context, scene) => {
    const { width, groundY, cameraX, playerX, timestamp, reducedMotion } = scene;
    const windowX = ADA_WAVE_WINDOW_X - cameraX * .3;
    const windowY = groundY - 365 + 103;
    const handX = windowX + 9;
    const distance = Math.abs(playerX - cameraX - (windowX + 22));
    if (distance > 400 || windowX > width || windowX + 72 < 0) return;

    context.save();
    context.translate(handX, windowY + 17);
    context.rotate(reducedMotion ? 0 : Math.sin(timestamp * Math.PI * 2 / 1000) * .32);
    context.fillStyle = "#D6A181";
    context.beginPath();
    context.ellipse(0, 2, 4, 5, -.2, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#D6A181";
    context.lineCap = "round";
    context.lineWidth = 2.2;
    for (let finger = -1; finger <= 1; finger += 1) {
      context.beginPath();
      context.moveTo(finger * 2.2, -1);
      context.lineTo(finger * 2.6, -7 - (finger === 0 ? 1 : 0));
      context.stroke();
    }
    context.restore();

    const pillWidth = 38;
    const pillHeight = 20;
    const pillX = clamp(handX + 8, 8, width - pillWidth - 8);
    const pillY = Math.max(windowY + 5, width < 900 ? 240 : 176);
    context.save();
    context.shadowColor = "rgba(45, 122, 132, .24)";
    context.shadowBlur = 7;
    roundedRect(context, pillX, pillY, pillWidth, pillHeight, 10);
    context.fillStyle = "rgba(248, 251, 244, .96)";
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(79, 143, 150, .52)";
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = "#385E63";
    context.font = '600 10px "DM Sans", sans-serif';
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("hi!", pillX + pillWidth / 2, pillY + pillHeight / 2);
    context.restore();
  };

  const getCampusLayers = (scene) => {
    const { width, height, groundY, world } = scene;
    const ratio = scene.pixelRatio || 1;
    const maxCameraX = Math.max(0, world.width - width);
    const skyWidth = width + maxCameraX * .1;
    const buildingWidth = width + maxCameraX * .3;
    const key = `${width}:${height}:${groundY}:${ratio}:${skyWidth}:${buildingWidth}:${scene.quality || "high"}`;
    if (campusLayers.has(key)) return campusLayers.get(key);

    const sky = createLayerCanvas(skyWidth, height, ratio);
    if (scene.quality === "low") {
      sky.context.fillStyle = "#B8DCEC";
    } else {
      const skyGradient = sky.context.createLinearGradient(0, 0, 0, groundY);
      skyGradient.addColorStop(0, "#7FC4E8");
      skyGradient.addColorStop(1, "#B8DCEC");
      sky.context.fillStyle = skyGradient;
    }
    sky.context.fillRect(0, 0, skyWidth, height);

    const building = createLayerCanvas(buildingWidth, height, ratio);
    const buildingContext = building.context;
    const buildingTop = groundY - 365;
    const buildingHeight = groundY - buildingTop - 14;
    buildingContext.fillStyle = "#F1E8D8";
    buildingContext.fillRect(0, buildingTop, buildingWidth, buildingHeight);
    buildingContext.fillStyle = "#DCCFB8";
    buildingContext.fillRect(0, buildingTop, buildingWidth, 12);
    buildingContext.fillStyle = "#2BB5A8";
    buildingContext.fillRect(0, buildingTop + 40, buildingWidth, 36);
    buildingContext.fillStyle = "rgba(210, 255, 247, .25)";
    buildingContext.fillRect(0, buildingTop + 42, buildingWidth, 3);

    buildingContext.fillStyle = "#D8D0C2";
    [buildingTop + 88, buildingTop + 183, buildingTop + 278].forEach((y) => {
      buildingContext.fillRect(0, y, buildingWidth, 4);
    });

    for (let row = 0; row < 2; row += 1) {
      const y = buildingTop + 103 + row * 95;
      for (let x = 28; x < buildingWidth - 24; x += 112) {
        buildingContext.fillStyle = "#8CCBE3";
        buildingContext.fillRect(x, y, 72, 64);
        if (row === 0 && x === ADA_WAVE_WINDOW_X) drawCampusWindowPerson(buildingContext, x, y);
        buildingContext.strokeStyle = "#7895A1";
        buildingContext.lineWidth = 3;
        buildingContext.strokeRect(x, y, 72, 64);
        buildingContext.strokeStyle = "rgba(241, 248, 243, .65)";
        buildingContext.lineWidth = 2;
        buildingContext.beginPath();
        buildingContext.moveTo(x + 36, y + 2);
        buildingContext.lineTo(x + 36, y + 62);
        buildingContext.moveTo(x + 2, y + 32);
        buildingContext.lineTo(x + 70, y + 32);
        buildingContext.stroke();
      }
    }

    const groundFloorY = buildingTop + 278;
    buildingContext.fillStyle = "#4F8F96";
    buildingContext.fillRect(0, groundFloorY, buildingWidth, groundY - groundFloorY - 14);
    for (let x = 24; x < buildingWidth - 20; x += 112) {
      buildingContext.fillStyle = "#A5D3D7";
      buildingContext.fillRect(x, groundFloorY + 13, 74, 62);
      buildingContext.fillStyle = "rgba(46, 103, 113, .2)";
      buildingContext.fillRect(x + 4, groundFloorY + 17, 66, 54);
      buildingContext.strokeStyle = "#C7D9D4";
      buildingContext.lineWidth = 3;
      buildingContext.strokeRect(x, groundFloorY + 13, 74, 62);
    }

    buildingContext.fillStyle = "#7FB05A";
    buildingContext.fillRect(0, groundY - 17, buildingWidth, 17);
    buildingContext.fillStyle = "rgba(228, 242, 184, .65)";
    buildingContext.fillRect(0, groundY - 17, buildingWidth, 3);

    const drawCampusTree = (x, scale) => {
      const base = groundY - 17;
      buildingContext.save();
      buildingContext.translate(x, base);
      buildingContext.scale(scale, scale);
      buildingContext.fillStyle = "#8A6149";
      buildingContext.fillRect(-8, -82, 16, 82);
      buildingContext.fillStyle = "#8B5A8C";
      [[-21, -103, 24], [7, -113, 26], [-4, -139, 23], [25, -94, 20]].forEach(([cx, cy, radius]) => {
        buildingContext.beginPath();
        buildingContext.arc(cx, cy, radius, 0, Math.PI * 2);
        buildingContext.fill();
      });
      buildingContext.fillStyle = "rgba(218, 172, 210, .28)";
      buildingContext.beginPath();
      buildingContext.arc(4, -137, 11, 0, Math.PI * 2);
      buildingContext.fill();
      buildingContext.restore();
    };

    const drawCampusLamp = (x) => {
      const base = groundY - 17;
      buildingContext.strokeStyle = "#768A8C";
      buildingContext.lineWidth = 6;
      buildingContext.beginPath();
      buildingContext.moveTo(x, base);
      buildingContext.lineTo(x, base - 118);
      buildingContext.lineTo(x + 22, base - 132);
      buildingContext.stroke();
      buildingContext.fillStyle = "#D8E0C8";
      buildingContext.beginPath();
      buildingContext.ellipse(x + 25, base - 132, 17, 8, 0, 0, Math.PI * 2);
      buildingContext.fill();
      buildingContext.fillStyle = "rgba(255, 247, 205, .42)";
      buildingContext.beginPath();
      buildingContext.ellipse(x + 25, base - 120, 22, 7, 0, 0, Math.PI);
      buildingContext.fill();
    };

    [buildingWidth * .19, buildingWidth * .52, buildingWidth * .81].forEach((x, index) => {
      drawCampusTree(x, index === 1 ? .9 : 1);
    });
    drawCampusLamp(buildingWidth * .67);

    if (campusLayers.size > 4) campusLayers.clear();
    const layers = { sky: sky.canvas, building: building.canvas };
    campusLayers.set(key, layers);
    return layers;
  };

  const drawCampusCloud = (context, x, y, scale) => {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = "rgba(255, 255, 255, .86)";
    context.beginPath();
    context.ellipse(0, 8, 48, 16, 0, 0, Math.PI * 2);
    context.ellipse(-20, 2, 22, 18, 0, 0, Math.PI * 2);
    context.ellipse(6, -7, 25, 24, 0, 0, Math.PI * 2);
    context.ellipse(31, 3, 21, 17, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };

  const drawCampusLabel = (context, scene) => {
    const { width, groundY, cameraX, playerX, level } = scene;
    const label = `${level.title} · ${level.program}`;
    const centerX = clamp(playerX - cameraX, 126, width - 126);
    const top = groundY - 100 * 1.28 - 37;
    context.save();
    context.font = '600 11px "DM Sans", sans-serif';
    const labelWidth = Math.min(width - 20, Math.max(216, context.measureText(label).width + 26));
    const labelX = clamp(centerX - labelWidth / 2, 10, width - labelWidth - 10);
    context.shadowColor = "rgba(37, 132, 131, .35)";
    context.shadowBlur = 10;
    roundedRect(context, labelX, top, labelWidth, 26, 13);
    context.fillStyle = "rgba(244, 240, 223, .95)";
    context.fill();
    context.shadowBlur = 0;
    context.strokeStyle = "rgba(79, 143, 150, .58)";
    context.lineWidth = 1;
    context.stroke();
    context.fillStyle = "#385E63";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(label, centerX, top + 13, labelWidth - 18);
    context.restore();
  };

  const drawCampus = (context, scene) => {
    const { width, height, groundY, cameraX, timestamp, reducedMotion, level } = scene;
    const ratio = scene.pixelRatio || 1;
    const layers = getCampusLayers(scene);
    const skyWidth = layers.sky.width / ratio;
    const buildingWidth = layers.building.width / ratio;
    const skyOffset = clamp(cameraX * .1, 0, skyWidth - width) * ratio;
    const buildingOffset = clamp(cameraX * .3, 0, buildingWidth - width) * ratio;
    context.drawImage(layers.sky, skyOffset, 0, width * ratio, height * ratio, 0, 0, width, height);

    const clouds = [110, 510, 970, 1450, 1920, 2380, 2750];
    const drift = reducedMotion ? 0 : timestamp * .004;
    clouds.forEach((worldX, index) => {
      const x = worldX - cameraX * .1 - drift;
      if (x > -110 && x < width + 110) drawCampusCloud(context, x, 72 + (index % 3) * 56, .64 + (index % 2) * .17);
    });

    context.drawImage(layers.building, buildingOffset, 0, width * ratio, height * ratio, 0, 0, width, height);

    context.fillStyle = "rgba(255, 241, 218, .035)";
    context.fillRect(0, 0, width, height);
    drawCampusWave(context, scene);
  };

  const PERSONAL_ITEM_WIDTH = 176;
  const PERSONAL_ITEM_HEIGHT = 168;
  const personalLayers = new Map();
  const createPersonalItemSprite = (item, ratio) => {
    const sprite = createLayerCanvas(PERSONAL_ITEM_WIDTH, PERSONAL_ITEM_HEIGHT, ratio);
    const context = sprite.context;
    const ink = "#58647F";
    const edge = "#8994AA";
    const dark = "#343B56";
    const glass = "#66738F";

    context.fillStyle = "rgba(4, 5, 16, .34)";
    context.beginPath();
    context.ellipse(88, 158, 53, 6, 0, 0, Math.PI * 2);
    context.fill();

    if (item.id === "reading") {
      context.fillStyle = dark;
      context.fillRect(61, 119, 7, 37);
      context.fillRect(108, 119, 7, 37);
      context.fillStyle = ink;
      roundedRect(context, 54, 111, 68, 11, 3);
      context.fill();
      context.fillStyle = edge;
      context.fillRect(58, 112, 60, 2);
      context.fillStyle = "#49536F";
      context.beginPath();
      context.moveTo(58, 88);
      context.lineTo(86, 82);
      context.lineTo(88, 103);
      context.lineTo(60, 108);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(118, 88);
      context.lineTo(90, 82);
      context.lineTo(88, 103);
      context.lineTo(116, 108);
      context.closePath();
      context.fill();
      context.strokeStyle = edge;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(88, 84);
      context.lineTo(88, 104);
      context.stroke();
    } else if (item.id === "singing") {
      context.strokeStyle = ink;
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(88, 55);
      context.lineTo(88, 143);
      context.stroke();
      context.fillStyle = dark;
      context.beginPath();
      context.ellipse(88, 147, 26, 6, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = edge;
      roundedRect(context, 77, 26, 22, 38, 10);
      context.fill();
      context.fillStyle = glass;
      roundedRect(context, 81, 31, 14, 23, 7);
      context.fill();
      context.strokeStyle = ink;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(82, 65);
      context.quadraticCurveTo(68, 71, 72, 82);
      context.stroke();
    } else if (item.id === "drawing") {
      context.strokeStyle = ink;
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(60, 40);
      context.lineTo(46, 151);
      context.moveTo(116, 40);
      context.lineTo(130, 151);
      context.moveTo(60, 40);
      context.lineTo(116, 40);
      context.stroke();
      context.fillStyle = "#4A526E";
      roundedRect(context, 52, 33, 72, 62, 4);
      context.fill();
      context.fillStyle = "#77829A";
      roundedRect(context, 58, 39, 60, 50, 2);
      context.fill();
      context.strokeStyle = edge;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(88, 95);
      context.lineTo(88, 151);
      context.stroke();
    } else if (item.id === "coding") {
      context.fillStyle = dark;
      context.fillRect(37, 112, 102, 9);
      context.fillStyle = ink;
      context.fillRect(47, 120, 7, 34);
      context.fillRect(122, 120, 7, 34);
      context.fillStyle = "#434B67";
      context.beginPath();
      context.moveTo(56, 53);
      context.lineTo(120, 53);
      context.lineTo(128, 104);
      context.lineTo(48, 104);
      context.closePath();
      context.fill();
      context.fillStyle = "#29314C";
      context.beginPath();
      context.moveTo(61, 59);
      context.lineTo(115, 59);
      context.lineTo(121, 97);
      context.lineTo(55, 97);
      context.closePath();
      context.fill();
      context.fillStyle = edge;
      context.beginPath();
      context.moveTo(48, 104);
      context.lineTo(128, 104);
      context.lineTo(139, 112);
      context.lineTo(37, 112);
      context.closePath();
      context.fill();
      context.strokeStyle = "#59627B";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(52, 108);
      context.lineTo(124, 108);
      context.stroke();
    }

    return sprite.canvas;
  };

  const getPersonalLayers = (scene) => {
    const { width, height, groundY, world } = scene;
    const ratio = scene.pixelRatio || 1;
    const maxCameraX = Math.max(0, world.width - width);
    const skyWidth = width + maxCameraX * .05;
    const farStarWidth = width + maxCameraX * .1;
    const nearStarWidth = width + maxCameraX * .2;
    const hillWidth = width + maxCameraX * .3;
    const itemKey = scene.level.items.map((item) => `${item.id}:${item.position}`).join(",");
    const key = `${width}:${height}:${groundY}:${ratio}:${skyWidth}:${farStarWidth}:${nearStarWidth}:${hillWidth}:${itemKey}:${scene.quality || "high"}`;
    if (personalLayers.has(key)) return personalLayers.get(key);

    const sky = createLayerCanvas(skyWidth, height, ratio);
    if (scene.quality === "low") {
      sky.context.fillStyle = "#1B1834";
    } else {
      const skyGradient = sky.context.createLinearGradient(0, 0, 0, groundY);
      skyGradient.addColorStop(0, "#111226");
      skyGradient.addColorStop(.58, "#1B1834");
      skyGradient.addColorStop(1, "#29203F");
      sky.context.fillStyle = skyGradient;
    }
    sky.context.fillRect(0, 0, skyWidth, height);

    const moon = createLayerCanvas(skyWidth, height, ratio);
    const moonX = Math.min(world.width * .27, width * .72);
    const moonY = groundY * .23;
    moon.context.fillStyle = "#E8DFF7";
    moon.context.beginPath();
    moon.context.arc(moonX, moonY, 37, 0, Math.PI * 2);
    moon.context.fill();
    moon.context.globalCompositeOperation = "destination-out";
    moon.context.beginPath();
    moon.context.arc(moonX + 20, moonY - 12, 34, 0, Math.PI * 2);
    moon.context.fill();
    moon.context.globalCompositeOperation = "source-over";

    const createStars = (layer, count, seed, maxY) => {
      let randomSeed = seed;
      const random = () => {
        randomSeed = (randomSeed * 1664525 + 1013904223) >>> 0;
        return randomSeed / 4294967296;
      };
      const stars = [];
      for (let index = 0; index < count; index += 1) {
        const x = random() * (layer.canvas.width / ratio);
        const y = 18 + random() * maxY;
        const radius = .6 + random() * 1.15;
        const phase = random() * Math.PI * 2;
        const twinkle = index % 3 === 0;
        layer.context.fillStyle = `rgba(220, 218, 255, ${.28 + random() * .46})`;
        layer.context.beginPath();
        layer.context.arc(x, y, radius, 0, Math.PI * 2);
        layer.context.fill();
        stars.push({ x, y, radius, phase, twinkle });
      }
      return stars;
    };

    const farStars = createLayerCanvas(farStarWidth, height, ratio);
    const farStarPoints = createStars(farStars, Math.ceil(farStarWidth / 14), 7182, groundY * .72);
    const nearStars = createLayerCanvas(nearStarWidth, height, ratio);
    const nearStarPoints = createStars(nearStars, Math.ceil(nearStarWidth / 12), 17421, groundY * .67);

    const hill = createLayerCanvas(hillWidth, height, ratio);
    hill.context.fillStyle = "#211A38";
    hill.context.beginPath();
    hill.context.moveTo(0, groundY * .76);
    hill.context.bezierCurveTo(hillWidth * .19, groundY * .59, hillWidth * .31, groundY * .82, hillWidth * .5, groundY * .72);
    hill.context.bezierCurveTo(hillWidth * .7, groundY * .59, hillWidth * .84, groundY * .8, hillWidth, groundY * .68);
    hill.context.lineTo(hillWidth, groundY);
    hill.context.lineTo(0, groundY);
    hill.context.closePath();
    hill.context.fill();

    const itemSprites = new Map();
    scene.level.items.forEach((item) => {
      itemSprites.set(item.id, createPersonalItemSprite(item, ratio));
    });

    const layers = {
      sky: sky.canvas,
      moon: moon.canvas,
      farStars: farStars.canvas,
      farStarPoints,
      nearStars: nearStars.canvas,
      nearStarPoints,
      hill: hill.canvas,
      itemSprites,
      skyWidth,
      farStarWidth,
      nearStarWidth,
      hillWidth
    };
    if (personalLayers.size > 4) personalLayers.clear();
    personalLayers.set(key, layers);
    return layers;
  };

  const drawStarTwinkles = (context, points, cameraOffset, timestamp, reducedMotion, width) => {
    if (reducedMotion) return;
    points.forEach((star) => {
      if (!star.twinkle) return;
      const x = star.x - cameraOffset;
      if (x < -4 || x > width + 4) return;
      const alpha = .2 + (Math.sin(timestamp / 390 + star.phase) + 1) * .27;
      context.fillStyle = `rgba(232, 224, 255, ${alpha})`;
      context.beginPath();
      context.arc(x, star.y, star.radius * 1.4, 0, Math.PI * 2);
      context.fill();
    });
  };

  const drawShootingStar = (context, scene) => {
    if (scene.reducedMotion) return;
    const cycle = scene.timestamp % 8000;
    if (cycle > 700) return;
    const progress = cycle / 700;
    const x = scene.width * (.83 - progress * .38);
    const y = scene.groundY * (.15 + progress * .18);
    const alpha = Math.sin(progress * Math.PI) * .8;
    const trail = context.createLinearGradient(x, y, x + 48, y - 22);
    trail.addColorStop(0, `rgba(226, 216, 255, ${alpha})`);
    trail.addColorStop(1, "rgba(226, 216, 255, 0)");
    context.save();
    context.strokeStyle = trail;
    context.lineWidth = 2;
    context.shadowColor = "#d8c6ff";
    context.shadowBlur = 9;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + 48, y - 22);
    context.stroke();
    context.restore();
  };

  const drawMusicNote = (context, x, y, scale) => {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    context.fillStyle = "#E8DAFF";
    context.beginPath();
    context.ellipse(0, 0, 4, 2.8, -.3, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = "#E8DAFF";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(3, -1);
    context.lineTo(3, -17);
    context.quadraticCurveTo(10, -14, 8, -9);
    context.stroke();
    context.restore();
  };

  const drawPersonalItemEffects = (context, scene, item, x) => {
    const { groundY, timestamp, reducedMotion, activeItemElapsed } = scene;
    const elapsed = Math.max(0, activeItemElapsed);
    const pulse = reducedMotion ? 1 : .82 + Math.sin(timestamp / 300) * .18;
    const colors = {
      reading: "#FFC97D",
      singing: "#CE9CFF",
      drawing: "#A99AFF",
      coding: "#74E5D2"
    };
    const glow = context.createRadialGradient(x, groundY - 76, 4, x, groundY - 76, 100);
    glow.addColorStop(0, `${colors[item.id]}${Math.round(.34 * pulse * 255).toString(16).padStart(2, "0")}`);
    glow.addColorStop(.52, `${colors[item.id]}${Math.round(.13 * pulse * 255).toString(16).padStart(2, "0")}`);
    glow.addColorStop(1, `${colors[item.id]}00`);
    context.save();
    context.globalCompositeOperation = "screen";
    context.fillStyle = glow;
    context.fillRect(x - 100, groundY - 176, 200, 190);
    context.restore();

    if (item.id === "reading") {
      const bookY = groundY - 72;
      context.save();
      context.fillStyle = "#F5E9CE";
      context.beginPath();
      context.moveTo(x, bookY + 10);
      context.quadraticCurveTo(x - 15, bookY + 2, x - 31, bookY + 6);
      context.lineTo(x - 31, bookY - 15);
      context.quadraticCurveTo(x - 13, bookY - 20, x, bookY - 10);
      context.closePath();
      context.fill();
      context.beginPath();
      context.moveTo(x, bookY + 10);
      context.quadraticCurveTo(x + 15, bookY + 2, x + 31, bookY + 6);
      context.lineTo(x + 31, bookY - 15);
      context.quadraticCurveTo(x + 13, bookY - 20, x, bookY - 10);
      context.closePath();
      context.fill();
      context.strokeStyle = "#B99B72";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(x, bookY - 10);
      context.lineTo(x, bookY + 10);
      context.moveTo(x - 24, bookY - 8);
      context.lineTo(x - 8, bookY - 7);
      context.moveTo(x + 8, bookY - 7);
      context.lineTo(x + 24, bookY - 8);
      context.stroke();
      if (!reducedMotion) {
        for (let page = 0; page < 3; page += 1) {
          const phase = ((elapsed / 650 + page / 3) % 1);
          const pageX = x + Math.sin(phase * Math.PI * 2 + page) * 28;
          const pageY = bookY - 25 - phase * 58;
          context.save();
          context.globalAlpha = 1 - phase;
          context.translate(pageX, pageY);
          context.rotate(Math.sin(phase * Math.PI * 2) * .34);
          context.fillStyle = "#FFF3D6";
          roundedRect(context, -5, -8, 10, 15, 2);
          context.fill();
          context.restore();
        }
      }
      context.restore();
    } else if (item.id === "singing") {
      context.save();
      context.shadowColor = colors.singing;
      context.shadowBlur = 14 * pulse;
      context.strokeStyle = "#E5CEFF";
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(x, groundY - 125, 15, 22, 0, 0, Math.PI * 2);
      context.stroke();
      context.restore();
      for (let note = 0; note < 3; note += 1) {
        const phase = reducedMotion ? .6 : ((elapsed / 1350 + note / 3) % 1);
        const sway = reducedMotion ? 0 : Math.sin(elapsed / 220 + note) * 9;
        drawMusicNote(context, x + (note - 1) * 22 + sway, groundY - 92 - phase * 76, .72 + note * .08);
      }
    } else if (item.id === "drawing") {
      const points = [
        [x, groundY - 116],
        [x + 9, groundY - 95],
        [x + 32, groundY - 91],
        [x + 15, groundY - 75],
        [x + 20, groundY - 53],
        [x, groundY - 65],
        [x - 20, groundY - 53],
        [x - 15, groundY - 75],
        [x - 32, groundY - 91],
        [x - 9, groundY - 95],
        [x, groundY - 116]
      ];
      const progress = reducedMotion ? 1 : Math.min(1, elapsed / 1150);
      const segmentCount = (points.length - 1) * progress;
      context.save();
      context.strokeStyle = "#E1D2FF";
      context.lineWidth = 2.5;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.shadowColor = colors.drawing;
      context.shadowBlur = 9;
      context.beginPath();
      context.moveTo(points[0][0], points[0][1]);
      for (let index = 0; index < Math.floor(segmentCount); index += 1) {
        context.lineTo(points[index + 1][0], points[index + 1][1]);
      }
      if (segmentCount < points.length - 1) {
        const part = segmentCount % 1;
        const start = points[Math.floor(segmentCount)];
        const end = points[Math.floor(segmentCount) + 1];
        context.lineTo(start[0] + (end[0] - start[0]) * part, start[1] + (end[1] - start[1]) * part);
      }
      context.stroke();
      const tipIndex = Math.min(points.length - 2, Math.floor(segmentCount));
      const tipPart = segmentCount >= points.length - 1 ? 1 : segmentCount % 1;
      const tipStart = points[tipIndex];
      const tipEnd = points[tipIndex + 1];
      const tipX = tipStart[0] + (tipEnd[0] - tipStart[0]) * tipPart;
      const tipY = tipStart[1] + (tipEnd[1] - tipStart[1]) * tipPart;
      context.fillStyle = "#FFF3C9";
      context.beginPath();
      context.arc(tipX, tipY, reducedMotion ? 2 : 2 + (Math.sin(timestamp / 90) + 1) * .8, 0, Math.PI * 2);
      context.fill();
      context.restore();
    } else if (item.id === "coding") {
      const screenX = x - 28;
      const screenY = groundY - 109;
      context.fillStyle = "#1D2C40";
      roundedRect(context, screenX, screenY, 56, 37, 3);
      context.fill();
      const lineOffset = reducedMotion ? 0 : (elapsed / 55) % 11;
      for (let line = 0; line < 5; line += 1) {
        const y = screenY + 7 + ((line * 9 - lineOffset) % 31 + 31) % 31;
        context.fillStyle = ["#73DCCB", "#A9A2FF", "#E1D1FF", "#77C8F1", "#8FE0B9"][line];
        context.globalAlpha = .7 + (line % 2) * .2;
        context.fillRect(screenX + 6, y, 13 + (line * 7) % 28, 2);
      }
      context.globalAlpha = 1;
      const tags = ["HTML", "CSS", "JavaScript", "Git"];
      const tagOffsets = [-72, -24, 34, 84];
      const shownTags = reducedMotion ? tags.length : Math.min(tags.length, Math.floor(elapsed / 380) + 1);
      tags.slice(0, shownTags).forEach((tag, index) => {
        const tagWidth = tag === "JavaScript" ? 56 : 42;
        const tagX = x + tagOffsets[index] - tagWidth / 2;
        const tagY = groundY - 194 - (reducedMotion ? 0 : Math.min(1, elapsed / 180) * 4);
        context.fillStyle = "rgba(25, 30, 55, .94)";
        roundedRect(context, tagX, tagY, tagWidth, 20, 7);
        context.fill();
        context.strokeStyle = colors.coding;
        context.lineWidth = 1;
        context.stroke();
        context.fillStyle = "#D9FFF5";
        context.font = `600 ${tag === "JavaScript" ? 7 : 8}px "DM Sans", sans-serif`;
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(tag, tagX + tagWidth / 2, tagY + 10);
      });
    }
  };

  const drawPersonalItems = (context, scene, layers) => {
    const { width, groundY, cameraX, level, activeItemId, reducedMotion } = scene;
    level.items.forEach((item) => {
      const x = item.position * scene.world.width - cameraX;
      if (x < -PERSONAL_ITEM_WIDTH || x > width + PERSONAL_ITEM_WIDTH) return;
      const active = item.id === activeItemId;
      context.save();
      context.globalAlpha = active ? .98 : .56;
      context.drawImage(
        layers.itemSprites.get(item.id),
        x - PERSONAL_ITEM_WIDTH / 2,
        groundY - PERSONAL_ITEM_HEIGHT,
        PERSONAL_ITEM_WIDTH,
        PERSONAL_ITEM_HEIGHT
      );
      context.restore();
      if (active) drawPersonalItemEffects(context, scene, item, x);
    });
  };

  const drawPersonal = (context, scene) => {
    const { width, height, groundY, cameraX, timestamp, reducedMotion } = scene;
    const ratio = scene.pixelRatio || 1;
    const layers = getPersonalLayers(scene);
    const drawParallaxLayer = (canvas, parallax, layerWidth) => {
      const offset = clamp(cameraX * parallax, 0, layerWidth - width) * ratio;
      context.drawImage(canvas, offset, 0, width * ratio, height * ratio, 0, 0, width, height);
    };

    drawParallaxLayer(layers.sky, .05, layers.skyWidth);
    drawParallaxLayer(layers.moon, .05, layers.skyWidth);
    drawParallaxLayer(layers.farStars, .1, layers.farStarWidth);
    drawStarTwinkles(context, layers.farStarPoints, cameraX * .1, timestamp, reducedMotion, width);
    drawParallaxLayer(layers.nearStars, .2, layers.nearStarWidth);
    drawStarTwinkles(context, layers.nearStarPoints, cameraX * .2, timestamp, reducedMotion, width);
    drawParallaxLayer(layers.hill, .3, layers.hillWidth);
    drawShootingStar(context, scene);

    if (scene.quality === "low") {
      context.fillStyle = "#241D38";
    } else {
      const path = context.createLinearGradient(0, groundY, 0, height);
      path.addColorStop(0, "#302845");
      path.addColorStop(.48, "#241D38");
      path.addColorStop(1, "#171426");
      context.fillStyle = path;
    }
    context.fillRect(0, groundY, width, height - groundY);
    context.fillStyle = "rgba(179, 157, 213, .72)";
    context.fillRect(0, groundY, width, 2);
    drawPersonalItems(context, scene, layers);
  };

  const drawDoor = (context, x, groundY, width, height, timestamp, reducedMotion, visible, opening, accent) => {
    if (visible <= 0 || x < -150 || x > width + 100) return;
    const doorWidth = 84;
    const doorHeight = 150;
    const y = groundY - doorHeight;
    const pulse = reducedMotion ? 0 : Math.sin(timestamp / 370) * 4;
    context.save();
    context.globalAlpha = visible;
    context.shadowColor = accent;
    context.shadowBlur = 22 + pulse;
    context.strokeStyle = accent;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(x, groundY);
    context.lineTo(x, y + 28);
    context.quadraticCurveTo(x, y, x + doorWidth / 2, y);
    context.quadraticCurveTo(x + doorWidth, y, x + doorWidth, y + 28);
    context.lineTo(x + doorWidth, groundY);
    context.stroke();
    context.shadowBlur = 0;

    const portal = context.createLinearGradient(x, y, x + doorWidth, groundY);
    portal.addColorStop(0, `rgba(50, 230, 224, ${.12 + opening * .25})`);
    portal.addColorStop(.5, `rgba(166, 107, 255, ${.08 + opening * .32})`);
    portal.addColorStop(1, "rgba(8, 11, 26, .72)");
    context.fillStyle = portal;
    context.fillRect(x + 4, y + 12, doorWidth - 8, doorHeight - 12);
    context.fillStyle = accent;
    context.beginPath();
    context.arc(x + doorWidth - 15, y + doorHeight * .56, 3, 0, Math.PI * 2);
    context.fill();
    if (opening > 0) {
      context.fillStyle = `rgba(255, 255, 255, ${opening * .48})`;
      context.fillRect(x + 7, y + 18, doorWidth - 14, doorHeight - 18);
    }
    context.restore();
  };

  const drawCampusExitDoor = (context, scene, visible, opening, direction, plaqueText = "ADA") => {
    const { width, groundY, cameraX, playerX, world, reducedMotion } = scene;
    const x = world.exitDoorX - cameraX;
    if (visible <= 0 || x < -150 || x > width + 140) return;

    const doorWidth = 90;
    const doorHeight = 166;
    const doorY = groundY - doorHeight;
    const proximity = 1 - clamp(Math.abs(playerX - world.exitDoorX) / 430, 0, 1);
    const glow = Math.max(proximity * .24, opening * .62);

    context.save();
    context.globalAlpha = visible;
    if (glow > 0) {
      const glowRadius = 150 + opening * 90;
      const light = context.createRadialGradient(x + doorWidth / 2, doorY + 92, 3, x + doorWidth / 2, doorY + 92, glowRadius);
      light.addColorStop(0, `rgba(255, 221, 151, ${glow})`);
      light.addColorStop(.48, `rgba(255, 193, 111, ${glow * .36})`);
      light.addColorStop(1, "rgba(255, 193, 111, 0)");
      context.fillStyle = light;
      context.fillRect(x - glowRadius, doorY - 38, glowRadius * 2 + doorWidth, doorHeight + 92);
    }

    context.fillStyle = "rgba(34, 50, 45, .28)";
    context.beginPath();
    context.ellipse(x + doorWidth / 2, groundY - 2, 67, 10, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#B8AF9D";
    context.beginPath();
    context.moveTo(x - 18, groundY - 4);
    context.lineTo(x - 9, groundY - 17);
    context.lineTo(x + doorWidth + 9, groundY - 17);
    context.lineTo(x + doorWidth + 20, groundY - 4);
    context.closePath();
    context.fill();
    context.strokeStyle = "rgba(255, 250, 229, .48)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x - 12, groundY - 14);
    context.lineTo(x + doorWidth + 12, groundY - 14);
    context.stroke();

    context.fillStyle = "#9A6B45";
    context.fillRect(x - 8, doorY - 2, doorWidth + 16, doorHeight + 5);
    context.fillStyle = "rgba(238, 199, 144, .36)";
    context.fillRect(x - 3, doorY + 2, 4, doorHeight - 2);

    const openLight = context.createLinearGradient(x, doorY, x + doorWidth, groundY);
    openLight.addColorStop(0, `rgba(255, 234, 176, ${.06 + opening * .64})`);
    openLight.addColorStop(.55, `rgba(255, 190, 103, ${.05 + opening * .46})`);
    openLight.addColorStop(1, "rgba(255, 229, 168, .18)");
    context.fillStyle = openLight;
    context.fillRect(x, doorY, doorWidth, doorHeight);

    const swing = reducedMotion ? 0 : (direction < 0 ? 1 : -1) * opening * 1.05;
    context.save();
    context.translate(x, doorY);
    context.rotate(swing);
    context.fillStyle = "#1F6F6B";
    context.fillRect(0, 0, doorWidth, doorHeight);
    context.fillStyle = "#398D84";
    roundedRect(context, 12, 15, doorWidth - 24, 58, 7);
    context.fill();
    roundedRect(context, 12, 84, doorWidth - 24, 66, 7);
    context.fill();
    context.strokeStyle = "rgba(177, 225, 207, .52)";
    context.lineWidth = 2;
    roundedRect(context, 12, 15, doorWidth - 24, 58, 7);
    context.stroke();
    roundedRect(context, 12, 84, doorWidth - 24, 66, 7);
    context.stroke();
    context.fillStyle = "#D8AC4B";
    context.beginPath();
    context.arc(doorWidth - 15, doorHeight * .54, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();

    context.fillStyle = "#9A6B45";
    context.fillRect(x - 15, doorY - 29, doorWidth + 30, 13);
    context.fillRect(x - 10, doorY - 40, doorWidth + 20, 13);
    context.fillStyle = "#DCC7A4";
    roundedRect(context, x + 23, doorY - 67, 44, 22, 5);
    context.fill();
    context.strokeStyle = "rgba(154, 107, 69, .85)";
    context.lineWidth = 1.5;
    context.stroke();
    context.fillStyle = "#5E4937";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = '700 11px "DM Sans", sans-serif';
    context.fillText(plaqueText, x + doorWidth / 2, doorY - 56);
    context.restore();
  };

  const drawCampusPath = (context, scene) => {
    const { width, height, groundY, cameraX, world } = scene;
    if (scene.quality === "low") {
      context.fillStyle = "#BBB4A6";
    } else {
      const path = context.createLinearGradient(0, groundY, 0, height);
      path.addColorStop(0, "#C8C1B4");
      path.addColorStop(.72, "#BBB4A6");
      path.addColorStop(1, "#A9A294");
      context.fillStyle = path;
    }
    context.fillRect(0, groundY, width, height - groundY);

    const tileWidth = 82;
    const tileHeight = 29;
    const horizontalOffset = cameraX % tileWidth;
    context.strokeStyle = "rgba(169, 162, 148, .9)";
    context.lineWidth = 1;
    context.beginPath();
    for (let y = groundY + tileHeight; y < height + tileHeight; y += tileHeight) {
      context.moveTo(0, y);
      context.lineTo(width, y);
    }
    for (let row = 0, y = groundY; y < height; row += 1, y += tileHeight) {
      const stagger = row % 2 ? tileWidth / 2 : 0;
      for (let x = -tileWidth - horizontalOffset + stagger; x < width + tileWidth; x += tileWidth) {
        context.moveTo(x, y);
        context.lineTo(x, Math.min(height, y + tileHeight));
      }
    }
    context.stroke();

    const drawBench = (x) => {
      const y = groundY - 5;
      context.fillStyle = "rgba(50, 67, 63, .18)";
      context.beginPath();
      context.ellipse(x + 2, y + 3, 54, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#80624B";
      context.fillRect(x - 45, y - 45, 90, 8);
      context.fillRect(x - 43, y - 60, 86, 8);
      context.fillRect(x - 42, y - 75, 84, 8);
      context.fillRect(x - 48, y - 91, 96, 7);
      context.fillStyle = "#6E5746";
      context.fillRect(x - 37, y - 38, 7, 36);
      context.fillRect(x + 30, y - 38, 7, 36);
      context.fillRect(x - 45, y - 88, 7, 50);
      context.fillRect(x + 38, y - 88, 7, 50);
      context.fillStyle = "rgba(226, 190, 145, .55)";
      context.fillRect(x - 43, y - 59, 82, 2);
    };

    const drawBush = (x) => {
      const y = groundY - 7;
      context.fillStyle = "rgba(50, 67, 63, .18)";
      context.beginPath();
      context.ellipse(x, y + 3, 48, 7, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "#587C55";
      [[-30, -22, 23], [-5, -31, 27], [23, -22, 24], [0, -13, 30]].forEach(([cx, cy, radius]) => {
        context.beginPath();
        context.arc(x + cx, y + cy, radius, 0, Math.PI * 2);
        context.fill();
      });
      context.fillStyle = "rgba(162, 194, 123, .58)";
      context.beginPath();
      context.arc(x - 5, y - 36, 9, 0, Math.PI * 2);
      context.fill();
    };

    const drawLamp = (x) => {
      const y = groundY - 5;
      context.strokeStyle = "#65797B";
      context.lineWidth = 6;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x, y - 120);
      context.lineTo(x + 23, y - 137);
      context.stroke();
      context.fillStyle = "#D6DDCB";
      context.beginPath();
      context.ellipse(x + 27, y - 137, 17, 8, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "rgba(255, 242, 201, .4)";
      context.beginPath();
      context.ellipse(x + 27, y - 124, 26, 13, 0, 0, Math.PI);
      context.fill();
    };

    context.save();
    context.globalAlpha = .86;
    if (scene.quality === "high") context.filter = "blur(1px)";
    const benchX = world.width * .31 - cameraX * 1.3;
    const bushX = world.width * .57 - cameraX * 1.3;
    const lampX = world.width * .82 - cameraX * 1.3;
    if (benchX > -180 && benchX < width + 180) drawBench(benchX);
    if (bushX > -180 && bushX < width + 180) drawBush(bushX);
    if (lampX > -180 && lampX < width + 180) drawLamp(lampX);
    context.restore();
  };

  const render = (context, scene) => {
    const { width, height, groundY, world, level, cameraX, playerX, timestamp, reducedMotion } = scene;
    context.fillStyle = world.top;
    context.fillRect(0, 0, width, height);

    if (world.id === "theatre") drawTheatre(context, scene);
    if (world.id === "sat") drawSatScene(context, scene);
    if (world.id === "university") drawCampus(context, scene);
    if (world.id === "personal") drawPersonal(context, scene);

    if (world.id !== "theatre" && world.id !== "sat") {
      if (scene.quality === "low") {
        context.fillStyle = world.ground;
      } else {
        const floor = context.createLinearGradient(0, groundY, 0, height);
        floor.addColorStop(0, world.ground);
        floor.addColorStop(1, "#080b1a");
        context.fillStyle = floor;
      }
      context.fillRect(0, groundY, width, height - groundY);
      context.fillStyle = world.accent;
      context.globalAlpha = .85;
      context.fillRect(0, groundY, width, 3);
      context.globalAlpha = 1;

      for (let index = 0; index < width / 68 + 2; index += 1) {
        const x = (index * 68 - cameraX * .78) % 68;
        context.fillStyle = "rgba(218, 234, 255, .12)";
        context.fillRect(x < 0 ? x + 68 : x, groundY + 22, 34, 2);
      }
    }

    if (world.id === "university") drawCampusPath(context, scene);
    if (world.id === "sat") drawSatSidewalk(context, scene);

    const personalExitStart = level.items && level.items.length
      ? level.items[level.items.length - 1].position * world.width + 250
      : world.exitDoorX - 250;
    const exitReveal = world.id === "personal"
      ? smooth((playerX - personalExitStart) / 140)
      : smooth((playerX - world.width * .61) / (world.width * .2));
    if (world.id === "sat") drawSatExitWall(context, scene);
    const startX = level.id === "theatre" ? -500 : world.startDoorX - cameraX;
    drawDoor(context, startX, groundY, width, height, timestamp, reducedMotion, level.id === "theatre" ? 0 : .8, scene.entryOpening || 0, world.accent);
    if (world.id === "university") {
      drawCampusExitDoor(
        context,
        scene,
        exitReveal,
        scene.entryOpening || scene.exitOpening || 0,
        scene.entryOpening ? -1 : 1
      );
    } else if (world.id === "sat") {
      drawCampusExitDoor(
        context,
        scene,
        exitReveal,
        scene.entryOpening || scene.exitOpening || 0,
        scene.entryOpening ? -1 : 1,
        "SAT"
      );
    } else {
      drawDoor(
        context,
        world.exitDoorX - cameraX,
        groundY,
        width,
        height,
        timestamp,
        reducedMotion,
        exitReveal,
        scene.exitOpening || 0,
        world.accent
      );
    }

    if (world.id === "university") drawCampusLabel(context, scene);

    if (scene.quality === "high") context.drawImage(getLightingLayer(scene), 0, 0, width, height);

    if (scene.particles.length) {
      context.save();
      for (const particle of scene.particles) {
        context.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x - cameraX, particle.y, particle.size, 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
    }

    if (scene.transitionAlpha > 0) {
      context.fillStyle = `rgba(7, 9, 20, ${clamp(scene.transitionAlpha, 0, 1)})`;
      context.fillRect(0, 0, width, height);
    }
  };

  window.JOURNEY_WORLDS = WORLDS;
  window.JourneyLevelRenderer = { render };
})();
