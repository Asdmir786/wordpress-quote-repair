import * as T from "three";

// Draw the print separately from the board so it can be hidden or foil stamped.
export function printTexture(
  name: string,
  aspect: number,
  foil: boolean,
  ivory: boolean,
) {
  const sheet = document.createElement("canvas");
  const w = (sheet.width = Math.max(
    64,
    Math.round(1024 * Math.min(1, aspect)),
  ));
  const h = (sheet.height = Math.max(
    64,
    Math.round(1024 * Math.min(1, 1 / aspect)),
  ));
  const ctx = sheet.getContext("2d")!;
  const gold = ctx.createLinearGradient(0, 0, w, h * 0.4);
  [
    "#a56118",
    "#ffde86",
    "#fff6c8",
    "#d58a24",
    "#ffe6a1",
    "#fff8d5",
    "#ba721d",
  ].forEach((color, i) => gold.addColorStop(i / 6, color));
  ctx.fillStyle = ctx.strokeStyle = foil ? gold : ivory ? "#57152a" : "#fff0ca";
  ctx.lineWidth = Math.max(2, Math.min(w, h) * 0.004);
  for (const direction of [-1, 1]) {
    ctx.save();
    if (direction === -1) {
      ctx.translate(w, h);
      ctx.rotate(Math.PI);
    }
    if (name === "Sola") {
      for (let i = 0; i < 17; i++) {
        ctx.beginPath();
        ctx.moveTo(0, h * (0.5 - 0.022 * i));
        ctx.bezierCurveTo(
          w * 0.29,
          -h * 0.1,
          w * (0.54 + 0.03 * i),
          h * (0.64 - 0.03 * i),
          w * (0.85 + 0.02 * i),
          -h * 0.04,
        );
        ctx.stroke();
      }
    } else if (name === "Moro") {
      ctx.lineWidth = Math.max(4, h * 0.036);
      for (let i = 0; i < 17; i++) {
        ctx.beginPath();
        ctx.arc(w * 0.1 + i * w * 0.2, 0, h * 0.21, 0, Math.PI);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(w * 0.08, 0);
      ctx.quadraticCurveTo(w * 0.16, h * 0.28, w * 0.84, h * 0.3);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const p = 0.1 + i * 0.11;
        ctx.beginPath();
        ctx.ellipse(
          w * (0.08 + 0.16 * p + 0.6 * p * p),
          h * (0.56 * p - 0.26 * p * p - 0.04),
          w * 0.032,
          h * 0.058,
          -0.9 + p * 1.7,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font =
    (name === "Moro" ? "bold " : "") +
    Math.min(w * 0.32, h * 0.36) +
    (name === "Moro" ? "px Arial" : "px Georgia, serif");
  ctx.fillText(name, w / 2, h * 0.518, w * 0.73);
  const texture = new T.CanvasTexture(sheet);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function paperTexture() {
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const value = 214 + Math.random() * 41;
    data.set([value, value, value, 255], i);
  }
  const map = new T.DataTexture(data, 256, 256);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// A feathered footprint sits directly underneath the tray and turns with it.
export function contactTexture() {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 256;
  const ctx = sheet.getContext("2d")!;
  ctx.fillStyle = "#2b0815";
  for (const [blur, alpha] of [
    [17, 0.28],
    [4, 0.46],
  ]) {
    ctx.filter = "blur(" + blur + "px)";
    ctx.globalAlpha = alpha;
    ctx.fillRect(48, 48, 160, 160);
  }
  return new T.CanvasTexture(sheet);
}

export function mailerBand() {
  const sheet = document.createElement("canvas");
  sheet.width = 900;
  sheet.height = 285;
  const ctx = sheet.getContext("2d")!;
  ctx.strokeStyle = "#c9c1ff";
  ctx.lineWidth = 10;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 118 + i * 28);
    for (let x = 0; x < 900; x += 300) {
      ctx.bezierCurveTo(
        x + 100,
        -50 + i * 28,
        x + 200,
        285 + i * 28,
        x + 300,
        118 + i * 28,
      );
    }
    ctx.stroke();
  }
  const band = new T.CanvasTexture(sheet);
  band.colorSpace = T.SRGBColorSpace;
  band.anisotropy = 4;
  return band;
}

// The inside print is visible when the lid stands up and when laid out flat.
export function mailerLining(lid: boolean) {
  const sheet = document.createElement("canvas");
  sheet.width = 900;
  sheet.height = 660;
  const ctx = sheet.getContext("2d")!;
  ctx.fillStyle = lid ? "#d6ceff" : "#b4aeff";
  ctx.fillRect(0, 0, 900, 660);
  ctx.fillStyle = ctx.strokeStyle = "#233aba";
  ctx.lineWidth = 16;
  if (lid) {
    // A continuous scallop along the two edges echoes the outside print.
    for (const y of [0, 660]) {
      for (let x = 0; x <= 900; x += 150) {
        ctx.beginPath();
        ctx.arc(x, y, 104, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 217px Arial";
    ctx.fillText("Moro", 450, 345);
  } else {
    ctx.translate(450, 330);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.ellipse(0, 145, 26, 94, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.fill();
  }
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function liningTexture() {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = 256;
  const ctx = sheet.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 256, 256);
  const shadow = ctx.createLinearGradient(0, 0, 0, 70);
  shadow.addColorStop(0, "#39141c99");
  shadow.addColorStop(1, "#39141c00");
  ctx.fillStyle = shadow;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(0, 0, 256, 70);
    ctx.translate(256, 0);
    ctx.rotate(Math.PI / 2);
  }
  return new T.CanvasTexture(sheet);
}
