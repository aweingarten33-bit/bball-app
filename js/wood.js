/* A real gym floor: narrow maple strips with grain, staggered board ends
 * and a lacquer finish. Drawn once into a tiling image, then used by the
 * Court page (CSS --wood) and every drill drawing (window.WOOD). */
(function () {
  const W = 480, H = 480, STRIP = 12;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // one board piece from y0 to y1 in column x (wraps top/bottom so it tiles)
  const board = (x, y0, len) => {
    const hue = 32 + rnd() * 3, sat = 52 + rnd() * 8, lit = 66 + rnd() * 5;
    for (const off of [0, -H]) {
      const y = y0 + off;
      if (y + len < 0 || y > H) continue;
      const g = ctx.createLinearGradient(x, y, x + STRIP, y);
      g.addColorStop(0, `hsl(${hue},${sat}%,${lit - 3}%)`);
      g.addColorStop(0.5, `hsl(${hue},${sat}%,${lit + 1}%)`);
      g.addColorStop(1, `hsl(${hue},${sat}%,${lit - 2}%)`);
      ctx.fillStyle = g; ctx.fillRect(x, y, STRIP, len);
      // grain: thin wavy lines down the board
      const n = 3 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k++) {
        const gx = x + 1 + rnd() * (STRIP - 2), amp = 0.4 + rnd() * 1.2, ph = rnd() * 6, fr = 0.01 + rnd() * 0.03;
        ctx.beginPath();
        for (let yy = 0; yy <= len; yy += 4) {
          const px = gx + Math.sin(yy * fr + ph) * amp;
          yy ? ctx.lineTo(px, y + yy) : ctx.moveTo(px, y + yy);
        }
        ctx.strokeStyle = rnd() < 0.7 ? `rgba(120,70,25,${0.03 + rnd() * 0.05})` : `rgba(255,240,210,${0.05 + rnd() * 0.06})`;
        ctx.lineWidth = 0.5 + rnd() * 0.7; ctx.stroke();
      }
      // the occasional darker streak (mineral line in maple)
      if (rnd() < 0.06) {
        ctx.fillStyle = `rgba(120,70,30,${0.08 + rnd() * 0.08})`;
        ctx.fillRect(x + rnd() * STRIP * 0.6, y + rnd() * len * 0.5, 1.5 + rnd() * 2, len * (0.2 + rnd() * 0.4));
      }
      // board end
      ctx.fillStyle = "rgba(90,50,15,.22)"; ctx.fillRect(x, y, STRIP, 1);
    }
  };

  for (let x = 0; x < W; x += STRIP) {
    const start = rnd() * H;
    let y = 0;
    while (y < H) {
      const len = Math.min(H - y, 140 + rnd() * 260);
      board(x, (start + y) % H, len);
      y += len;
    }
    // seam between strips: shadow on the left, a little light on the right
    ctx.fillStyle = "rgba(90,50,15,.16)"; ctx.fillRect(x, 0, 1, H);
    ctx.fillStyle = "rgba(255,240,215,.14)"; ctx.fillRect(x + 1, 0, 1, H);
  }

  const url = cv.toDataURL("image/jpeg", 0.9);
  window.WOOD = url;
  document.documentElement.style.setProperty("--wood", "url(" + url + ")");
})();
