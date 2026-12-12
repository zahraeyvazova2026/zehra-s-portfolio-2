(() => {
  const CHARACTER_CONFIG = {
    pixelSize: 4,
    width: 64,
    height: 92,
    colors: {
      hair: "#704331",
      hairShadow: "#4b302d",
      hairHighlight: "#956044",
      skin: "#f1c6a5",
      skinShadow: "#d99b7c",
      eye: "#29232a",
      sweater: "#244637",
      sweaterShadow: "#19352d",
      sweaterHighlight: "#3d6650",
      jeans: "#202d48",
      jeansHighlight: "#34435c",
      shoes: "#f4f2e9",
      shoeShadow: "#c5d0d0",
      bookCover: "#c8734e",
      bookSpine: "#8f453a",
      bookPages: "#f2dfb6",
      sparkle: "#ffe39b"
    }
  };

  class JourneyGirl {
    constructor() {
      this.facing = 1;
      this.carryingBook = false;
      this.hopStartedAt = -Infinity;
      this.sparkleStartedAt = -Infinity;
    }

    hop(timestamp, reducedMotion) {
      if (!reducedMotion) this.hopStartedAt = timestamp;
    }

    pickUpBook(timestamp, reducedMotion) {
      this.carryingBook = true;
      this.hop(timestamp, reducedMotion);
      if (!reducedMotion) this.sparkleStartedAt = timestamp;
    }

    draw(context, x, groundY, direction, isWalking, timestamp, reducedMotion) {
      const { pixelSize: px, colors } = CHARACTER_CONFIG;
      if (direction) this.facing = direction < 0 ? -1 : 1;
      const frame = isWalking && !reducedMotion ? Math.floor(timestamp / 125) % 2 : 0;
      const hopElapsed = (timestamp - this.hopStartedAt) / 420;
      const hopOffset = !reducedMotion && hopElapsed >= 0 && hopElapsed < 1
        ? Math.sin(hopElapsed * Math.PI) * 26
        : 0;
      const top = groundY - CHARACTER_CONFIG.height - hopOffset;

      context.save();
      if (this.facing < 0) {
        context.translate(x + CHARACTER_CONFIG.width, top);
        context.scale(-1, 1);
      } else {
        context.translate(x, top);
      }

      const rect = (column, row, width, height, color) => {
        context.fillStyle = color;
        context.fillRect(column * px, row * px, width * px, height * px);
      };

      // Long straight hair frames the face and falls to the waist.
      rect(4, 1, 8, 2, colors.hair);
      rect(3, 2, 10, 2, colors.hair);
      rect(2, 4, 3, 10, colors.hair);
      rect(12, 4, 3, 12, colors.hair);
      rect(3, 12, 2, 4, colors.hairShadow);
      rect(12, 13, 2, 4, colors.hairShadow);
      rect(4, 3, 2, 1, colors.hairHighlight);
      rect(10, 3, 2, 1, colors.hairHighlight);

      // Side-parted fringe and face.
      rect(4, 4, 8, 7, colors.skin);
      rect(4, 4, 5, 2, colors.hair);
      rect(8, 4, 4, 1, colors.hairShadow);
      rect(7, 5, 2, 1, colors.hairHighlight);
      rect(5, 7, 1, 1, colors.eye);
      rect(10, 7, 1, 1, colors.eye);
      rect(6, 9, 4, 1, colors.skinShadow);
      rect(4, 10, 8, 2, colors.skin);

      // Dark forest-green sweater, with small alternating arm poses.
      rect(5, 12, 6, 1, colors.sweaterHighlight);
      rect(4, 13, 8, 4, colors.sweater);
      rect(3, 13 + frame, 2, 4, colors.sweaterShadow);
      rect(11, 13 + (1 - frame), 2, 4, colors.sweaterShadow);
      rect(3, 15 + frame, 2, 2, colors.skin);
      rect(11, 15 + (1 - frame), 2, 2, colors.skin);
      rect(5, 16, 6, 2, colors.sweaterShadow);

      // Wide-leg navy jeans shift with the two-frame walk cycle.
      if (frame === 0) {
        rect(5, 18, 3, 3, colors.jeans);
        rect(9, 18, 3, 3, colors.jeans);
        rect(5, 19, 1, 2, colors.jeansHighlight);
        rect(10, 19, 1, 2, colors.jeansHighlight);
        rect(4, 21, 4, 1, colors.shoes);
        rect(9, 21, 4, 1, colors.shoes);
        rect(4, 22, 4, 1, colors.shoeShadow);
        rect(9, 22, 4, 1, colors.shoeShadow);
      } else {
        rect(4, 18, 3, 2, colors.jeans);
        rect(9, 18, 3, 3, colors.jeans);
        rect(5, 19, 1, 1, colors.jeansHighlight);
        rect(10, 19, 1, 2, colors.jeansHighlight);
        rect(3, 20, 4, 1, colors.shoes);
        rect(9, 21, 4, 1, colors.shoes);
        rect(3, 21, 4, 1, colors.shoeShadow);
        rect(9, 22, 4, 1, colors.shoeShadow);
      }

      if (this.carryingBook) {
        rect(13, 16 + (isWalking && frame ? 1 : 0), 3, 4, colors.bookSpine);
        rect(14, 16 + (isWalking && frame ? 1 : 0), 4, 4, colors.bookCover);
        rect(14, 17 + (isWalking && frame ? 1 : 0), 1, 2, colors.bookPages);
      }

      const sparkleElapsed = (timestamp - this.sparkleStartedAt) / 520;
      if (!reducedMotion && sparkleElapsed >= 0 && sparkleElapsed < 1) {
        context.globalAlpha = 1 - sparkleElapsed;
        context.fillStyle = colors.sparkle;
        context.fillRect(12 * px, 11 * px, px, px);
        context.fillRect(15 * px, 13 * px, px, px);
        context.fillRect(13 * px, 15 * px, px, px);
      }

      context.restore();
    }
  }

  window.JOURNEY_CHARACTER_CONFIG = CHARACTER_CONFIG;
  window.JourneyGirl = JourneyGirl;
})();
