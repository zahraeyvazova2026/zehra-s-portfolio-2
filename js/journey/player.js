(() => {
  const PLAYER_SIZE = { width: 60, height: 100 };
  const SCALE = 1.28;
  const COLORS = {
    // Hair
    hairBase: "#2B1B14",
    hairMid: "#3A2519",
    hairHighlight: "#5A3A2A",
    // Skin
    skinBase: "#C68B63",
    skinShadow: "#A86F4C",
    skinHighlight: "#D9A47E",
    blush: "#C9705A",
    // Eyes
    eye: "#2A1A14",
    eyeWhite: "#FFFFFF",
    eyebrow: "#24160F",
    // Sweater
    sweater: "#1F3D2E",
    sweaterShadow: "#16301F",
    sweaterHighlight: "#2E5A42",
    // Jeans
    jeans: "#1B2340",
    jeansHighlight: "#2A3560",
    jeansShadow: "#10172D",
    // Shoes
    shoe: "#F4F4F4",
    shoeHighlight: "#FFFFFF",
    sole: "#D5D5D5",
    // Journey props
    book: "#c75d55",
    bookLight: "#f1d8ae"
  };

  const JourneyGirl = class {
    constructor() {
      this.facing = 1;
      this.carryingBook = false;
    }

    draw(context, x, groundY, direction, walking, timestamp, reducedMotion, celebrating, walkSpeed = 1, quality = "high") {
      if (direction) this.facing = direction < 0 ? -1 : 1;

      const pace = Math.max(.25, Math.min(1.3, walkSpeed));
      const phase = timestamp / 85 * pace;
      const step = reducedMotion ? 0 : walking ? Math.sin(phase) : 0;
      const breath = reducedMotion || quality === "low" ? 0 : Math.sin(timestamp / 470);
      const bob = walking && !reducedMotion ? Math.abs(Math.sin(phase)) * 2.2 : breath * .45;
      const hop = celebrating && !reducedMotion && quality !== "low" ? Math.abs(Math.sin(timestamp / 115)) * 6 : 0;
      const anchorX = x - PLAYER_SIZE.width * (SCALE - 1) / 2;
      const top = groundY - PLAYER_SIZE.height * SCALE - bob - hop;
      const centerX = anchorX + PLAYER_SIZE.width * SCALE / 2;

      if (quality === "high") {
        const shadow = context.createRadialGradient(centerX, groundY - 2, 1, centerX, groundY - 2, 30);
        shadow.addColorStop(0, "rgba(3, 5, 14, .43)");
        shadow.addColorStop(.58, "rgba(3, 5, 14, .2)");
        shadow.addColorStop(1, "rgba(3, 5, 14, 0)");
        context.fillStyle = shadow;
      } else {
        context.fillStyle = "rgba(3, 5, 14, .3)";
      }
      context.beginPath();
      context.ellipse(centerX, groundY - 2, 30, 7, 0, 0, Math.PI * 2);
      context.fill();

      context.save();
      context.translate(anchorX, top);
      context.scale(SCALE, SCALE);
      if (this.facing < 0) {
        context.translate(PLAYER_SIZE.width, 0);
        context.scale(-1, 1);
      }

      const ellipse = (cx, cy, rx, ry, fill) => {
        context.fillStyle = fill;
        context.beginPath();
        context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        context.fill();
      };

      const shape = (points, fill) => {
        context.fillStyle = fill;
        context.beginPath();
        context.moveTo(points[0][0], points[0][1]);
        for (let index = 1; index < points.length; index += 1) {
          context.lineTo(points[index][0], points[index][1]);
        }
        context.closePath();
        context.fill();
      };

      const strokeCurve = (points, color, width, blur = 0) => {
        context.save();
        context.strokeStyle = color;
        context.lineWidth = width;
        context.lineCap = "round";
        context.lineJoin = "round";
        context.shadowColor = color;
        context.shadowBlur = quality === "high" ? blur : 0;
        context.beginPath();
        context.moveTo(points[0][0], points[0][1]);
        for (let index = 1; index < points.length; index += 1) {
          const point = points[index];
          if (point.length === 4) context.quadraticCurveTo(point[0], point[1], point[2], point[3]);
          else context.lineTo(point[0], point[1]);
        }
        context.stroke();
        context.restore();
      };

      const swing = step * 7;
      const breathShift = breath * .7;
      const hemSway = walking && !reducedMotion ? Math.sin(phase + .65) * 1.1 : breath * .35;
      const hairSway = walking && !reducedMotion ? Math.sin(phase * .7) * 1.2 : breath * .35;

      const hair = context.createLinearGradient(10, 4, 48, 73);
      hair.addColorStop(0, COLORS.hairMid);
      hair.addColorStop(.24, COLORS.hairBase);
      hair.addColorStop(1, COLORS.hairBase);
      context.fillStyle = hair;
      context.beginPath();
      context.moveTo(17, 24);
      context.bezierCurveTo(10, 8, 20, 1, 32, 3);
      context.bezierCurveTo(46, 2, 51, 14, 46, 31);
      context.lineTo(48 + hairSway, 67);
      context.quadraticCurveTo(44, 77, 39, 67);
      context.lineTo(37, 43);
      context.lineTo(20, 43);
      context.lineTo(18 - hairSway, 68);
      context.quadraticCurveTo(12, 77, 11, 67);
      context.lineTo(13, 37);
      context.closePath();
      context.fill();

      context.save();
      context.globalAlpha = .38;
      strokeCurve([[20, 8], [28, 2, 36, 7]], COLORS.hairHighlight, 1.2);
      strokeCurve([[17, 26], [18, 39, 15, 58], [14, 67]], COLORS.hairHighlight, 1.15);
      strokeCurve([[43, 18], [41, 34, 46, 52], [45, 65]], COLORS.hairHighlight, .9);
      context.restore();

      const face = context.createRadialGradient(25, 18, 2, 31, 25, 19);
      face.addColorStop(0, COLORS.skinHighlight);
      face.addColorStop(.72, COLORS.skinBase);
      face.addColorStop(1, COLORS.skinShadow);
      ellipse(30, 24, 11.5, 14.5, face);
      ellipse(18.5, 27, 2, 3.2, COLORS.skinShadow);
      ellipse(41.2, 27, 2, 3.2, COLORS.skinShadow);
      context.save();
      context.globalAlpha = .28;
      ellipse(23.2, 30, 2.1, 1, COLORS.blush);
      ellipse(36.8, 30, 2.1, 1, COLORS.blush);
      context.restore();

      const fringe = context.createLinearGradient(22, 4, 35, 18);
      fringe.addColorStop(0, COLORS.hairMid);
      fringe.addColorStop(1, COLORS.hairBase);
      context.fillStyle = fringe;
      context.beginPath();
      context.moveTo(18, 21);
      context.quadraticCurveTo(19, 5, 31, 5);
      context.quadraticCurveTo(42, 6, 43, 19);
      context.quadraticCurveTo(37, 17, 33, 12);
      context.quadraticCurveTo(27, 19, 18, 21);
      context.fill();

      strokeCurve([[21, 21], [24, 18.6, 27.5, 20]], COLORS.eyebrow, 1.35);
      strokeCurve([[33, 20], [36.5, 18.3, 40, 20.5]], COLORS.eyebrow, 1.35);
      ellipse(24.7, 24.6, 2.15, 2.8, COLORS.eyeWhite);
      ellipse(36.1, 24.6, 2.15, 2.8, COLORS.eyeWhite);
      ellipse(25, 24.8, 1.35, 2.05, COLORS.eye);
      ellipse(36.3, 24.8, 1.35, 2.05, COLORS.eye);
      ellipse(25.35, 24, .58, .72, COLORS.eyeWhite);
      ellipse(36.65, 24, .58, .72, COLORS.eyeWhite);
      strokeCurve([[29, 27], [28, 29, 30, 29]], COLORS.skinShadow, .75);
      strokeCurve([[27, 32], [31, 35, 35, 32]], COLORS.skinShadow, 1.05);

      const neck = context.createLinearGradient(26, 34, 36, 43);
      neck.addColorStop(0, COLORS.skinHighlight);
      neck.addColorStop(.6, COLORS.skinBase);
      neck.addColorStop(1, COLORS.skinShadow);
      context.fillStyle = neck;
      context.fillRect(26, 35, 9, 8);

      const bodyTop = 40 + breathShift;
      const sweater = context.createLinearGradient(18, bodyTop, 44, 73);
      sweater.addColorStop(0, COLORS.sweaterHighlight);
      sweater.addColorStop(.28, COLORS.sweater);
      sweater.addColorStop(1, COLORS.sweaterShadow);
      context.fillStyle = sweater;
      context.beginPath();
      context.moveTo(23, bodyTop);
      context.quadraticCurveTo(29, bodyTop - 2, 37, bodyTop);
      context.lineTo(43, 45);
      context.quadraticCurveTo(46, 57, 41, 65 + hemSway);
      context.lineTo(40, 72 + hemSway);
      context.quadraticCurveTo(30, 75 + hemSway, 19, 72);
      context.lineTo(18, 64);
      context.quadraticCurveTo(14, 54, 18, 45);
      context.closePath();
      context.fill();
      shape([[23, bodyTop], [29, bodyTop + 1], [29, 70 + hemSway], [20, 70], [18, 63]], COLORS.sweaterShadow);
      strokeCurve([[24, 42], [30, 45, 36, 42]], COLORS.sweaterHighlight, 1.2);
      strokeCurve([[31, 46], [30, 55, 32, 64]], COLORS.sweaterHighlight, .8);
      strokeCurve([[21, 64], [27, 67 + hemSway, 35, 65]], COLORS.sweaterHighlight, 1);
      strokeCurve([[20, 50], [23, 55, 21, 61]], COLORS.sweaterShadow, .9);
      strokeCurve([[39, 49], [37, 54, 39, 59]], COLORS.sweaterHighlight, .9);

      if (celebrating) {
        strokeCurve([[21, 46], [12, 39, 12, 29]], COLORS.sweater, 7);
        strokeCurve([[39, 46], [48, 38, 48, 28]], COLORS.sweater, 7);
        strokeCurve([[13, 31], [12, 25, 13, 22]], COLORS.skinBase, 4);
        strokeCurve([[47, 30], [49, 24, 48, 21]], COLORS.skinBase, 4);
        ellipse(13, 21, 2.2, 2.8, COLORS.skinBase);
        ellipse(48, 20, 2.2, 2.8, COLORS.skinBase);
      } else {
        const leftArm = 18 + swing;
        const rightArm = 42 - swing;
        strokeCurve([[19, 45], [15 + swing * .35, 52, leftArm, 60]], COLORS.sweater, 7.5);
        strokeCurve([[41, 45], [45 - swing * .35, 52, rightArm, 60]], COLORS.sweater, 7.5);
        strokeCurve([[19, 47], [16 + swing * .35, 52, leftArm - .6, 58]], COLORS.sweaterHighlight, 1.15);
        strokeCurve([[41, 47], [44 - swing * .35, 52, rightArm + .6, 58]], COLORS.sweaterHighlight, 1.15);
        strokeCurve([[leftArm, 60], [leftArm + 1, 63]], COLORS.skinBase, 4.5);
        strokeCurve([[rightArm, 60], [rightArm + 1, 63]], COLORS.skinBase, 4.5);
        ellipse(leftArm + 1, 63, 2.2, 2.4, COLORS.skinBase);
        ellipse(rightArm + 1, 63, 2.2, 2.4, COLORS.skinBase);

        if (this.carryingBook) {
          const bookY = 53 + swing * .18;
          context.save();
          context.translate(42, bookY);
          context.rotate(-.08 + swing * .004);
          context.shadowColor = "rgba(2, 4, 12, .5)";
          context.shadowBlur = quality === "high" ? 3 : 0;
          context.fillStyle = COLORS.book;
          context.beginPath();
          context.roundRect(0, 0, 13, 19, 1.5);
          context.fill();
          context.shadowBlur = 0;
          context.fillStyle = COLORS.bookLight;
          context.fillRect(2, 2, 1.4, 14);
          context.strokeStyle = "rgba(255,255,255,.62)";
          context.lineWidth = .7;
          context.beginPath();
          context.moveTo(5, 5);
          context.lineTo(11, 5);
          context.moveTo(5, 8);
          context.lineTo(10, 8);
          context.stroke();
          context.restore();
        }
      }

      const drawLeg = (left, offset, lift) => {
        context.save();
        context.translate(offset, -lift);

        const shoeGradient = context.createLinearGradient(14, 86, 49, 99);
        shoeGradient.addColorStop(0, COLORS.shoeHighlight);
        shoeGradient.addColorStop(.58, COLORS.shoe);
        shoeGradient.addColorStop(1, COLORS.sole);
        context.fillStyle = shoeGradient;
        context.beginPath();
        if (left) {
          context.moveTo(18, 86);
          context.quadraticCurveTo(23, 87, 26, 93);
          context.lineTo(29, 96);
          context.quadraticCurveTo(30, 99, 27, 99);
          context.lineTo(14, 99);
          context.quadraticCurveTo(11, 98, 13, 95);
          context.quadraticCurveTo(15, 88, 18, 86);
        } else {
          context.moveTo(36, 86);
          context.quadraticCurveTo(41, 87, 44, 93);
          context.lineTo(49, 96);
          context.quadraticCurveTo(51, 99, 48, 99);
          context.lineTo(35, 99);
          context.quadraticCurveTo(32, 98, 33, 95);
        }
        context.closePath();
        context.fill();

        const pantGradient = context.createLinearGradient(left ? 12 : 30, 66, left ? 32 : 53, 95);
        pantGradient.addColorStop(0, COLORS.jeansHighlight);
        pantGradient.addColorStop(.24, COLORS.jeans);
        pantGradient.addColorStop(1, COLORS.jeansShadow);
        context.fillStyle = pantGradient;
        context.beginPath();
        if (left) {
          context.moveTo(18, 67);
          context.quadraticCurveTo(24, 69, 31, 68);
          context.lineTo(31, 87);
          context.quadraticCurveTo(32, 90, 29, 92);
          context.quadraticCurveTo(20, 94, 11, 92);
          context.lineTo(13, 77);
        } else {
          context.moveTo(30, 68);
          context.quadraticCurveTo(37, 69, 43, 67);
          context.lineTo(47, 77);
          context.lineTo(53, 92);
          context.quadraticCurveTo(43, 94, 33, 92);
          context.lineTo(33, 77);
        }
        context.closePath();
        context.fill();

        if (left) {
          strokeCurve([[24, 73], [22, 82, 23, 89]], COLORS.jeansHighlight, .9);
          strokeCurve([[13, 91], [20, 93, 29, 91]], COLORS.jeansShadow, 1);
          strokeCurve([[14, 98], [21, 99, 28, 98]], COLORS.sole, 1.2);
        } else {
          strokeCurve([[39, 73], [42, 82, 43, 89]], COLORS.jeansHighlight, .9);
          strokeCurve([[33, 91], [42, 93, 52, 91]], COLORS.jeansShadow, 1);
          strokeCurve([[35, 98], [42, 99, 49, 98]], COLORS.sole, 1.2);
        }
        context.restore();
      };

      const legSwing = step * 3.2;
      const idleLegSpread = 1.5;
      const leftLift = Math.max(0, step) * 2.5;
      const rightLift = Math.max(0, -step) * 2.5;
      if (step >= 0) {
        drawLeg(false, -legSwing + idleLegSpread, rightLift);
        drawLeg(true, legSwing - idleLegSpread, leftLift);
      } else {
        drawLeg(true, legSwing - idleLegSpread, leftLift);
        drawLeg(false, -legSwing + idleLegSpread, rightLift);
      }

      context.save();
      context.globalCompositeOperation = "screen";
      context.globalAlpha = .18;
      strokeCurve([[45, 25], [47, 39, 46, 59], [44, 67]], COLORS.hairHighlight, 1.2, 4);
      strokeCurve([[40, 43], [43, 44, 44, 49]], COLORS.sweaterHighlight, 1.1, 4);
      context.restore();

      context.restore();
    }
  };

  window.JOURNEY_PLAYER_SIZE = PLAYER_SIZE;
  window.JourneyGirl = JourneyGirl;
})();
