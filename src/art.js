export function greetingLines(
  context,
  message,
  center,
  width,
  height,
  maxSize,
  color,
) {
  if (!message) return;
  const words = message
    .trim()
    .split(/(\n|[^\S\n]+)/)
    .filter((word) => word === "\n" || word.trim());
  let lines;
  let size = maxSize;
  for (; size >= 18; size -= 2) {
    context.font = "italic " + size + "px Noel,Georgia,serif";
    lines = [];
    let line = "";
    for (const word of words) {
      if (word === "\n") {
        if (line) lines.push(line);
        line = "";
        continue;
      }
      const candidate = line ? line + " " + word : word;
      if (context.measureText(candidate).width <= width) {
        line = candidate;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const character of word) {
        if (context.measureText(line + character).width > width) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
    }
    if (line) lines.push(line);
    if (lines.length * size * 1.13 <= height) break;
  }
  if (size < 18 && message.includes("\n"))
    return greetingLines(
      context,
      message.replace(/\n+/g, " "),
      center,
      width,
      height,
      maxSize,
      color,
    );
  context.save();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = color;
  lines.forEach((line, index) =>
    context.fillText(
      line,
      context.canvas.width / 2,
      center + (index - (lines.length - 1) / 2) * size * 1.13,
      width,
    ),
  );
  context.restore();
}
export function surface(width, height = width) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d");
}
export function burst(context, left, top, radius) {
  context.beginPath();
  for (let index = 0; index < 8; index++) {
    const angle = (index * Math.PI) / 4,
      reach = index % 2 ? 0.22 * radius : radius;
    context.lineTo(
      left + Math.cos(angle) * reach,
      top + Math.sin(angle) * reach,
    );
  }
  context.closePath();
  context.fill();
}
export function portrait(context, photo, left, top, radius) {
  context.save();
  context.beginPath();
  context.arc(left, top, radius, 0, 2 * Math.PI);
  context.clip();
  if (photo)
    context.drawImage(
      photo,
      left - radius,
      top - radius,
      radius * 2,
      radius * 2,
    );
  else {
    context.fillStyle = "#17483b";
    context.fillRect(left - radius, top - radius, 2 * radius, 2 * radius);
    context.strokeStyle = "#edce92";
    context.lineWidth = radius * 0.04;
    context.setLineDash([radius * 0.1, radius * 0.1]);
    context.beginPath();
    context.arc(left, top, radius * 0.89, 0, 2 * Math.PI);
    context.stroke();
    context.fillStyle = "#ffebc2";
    context.fillRect(
      left - radius * 0.35,
      top - radius * 0.034,
      radius * 0.7,
      radius * 0.068,
    );
    context.fillRect(
      left - radius * 0.034,
      top - radius * 0.35,
      radius * 0.068,
      radius * 0.7,
    );
  }
  context.restore();
}
export function text(
  context,
  words,
  vertical,
  size,
  color,
  style = "",
  width = context.canvas.width * 0.9,
) {
  context.fillStyle = color;
  context.textAlign = "center";
  context.font = style + " " + size + "px Noel, Georgia";
  context.fillText(words, context.canvas.width / 2, vertical, width);
}
export function artwork(pets, card) {
  const context = surface(920, card ? 1300 : 1600);
  const width = 920,
    height = context.canvas.height;
  const base = context.createLinearGradient(0, 0, width, height * 0.28);
  const colors = card
    ? ["#062321", "#19625d", "#0c393e", "#082630"]
    : ["#47142e", "#a92744", "#761334", "#390b27"];
  colors.forEach((color, index) => base.addColorStop(index / 3, color));
  context.fillStyle = base;
  context.fillRect(0, 0, width, height);
  const foil = context.createLinearGradient(0, 0, width, height * 0.55);
  ["#b78455", "#fff7d3", "#e2a051", "#fff6d8", "#f7cf86", "#c48d60"].forEach(
    (color, index) => foil.addColorStop(index / 5, color),
  );
  context.strokeStyle = context.fillStyle = foil;
  for (const inset of [34, 48]) {
    context.lineWidth = inset === 34 ? 5 : 1.4;
    context.strokeRect(inset, inset, width - 2 * inset, height - 2 * inset);
  }
  for (let index = 0; index < 205; index++) {
    const left = 60 + ((index * 174.3) % 794),
      top = 62 + ((index * 374.9) % (height - 125));
    if (Math.abs(left - 460) > 260 || Math.abs(top - height * 0.5) < 125)
      burst(context, left, top, index % 7 === 0 ? 12 : 3);
  }
  if (!card) {
    context.save();
    context.setLineDash([14, 10]);
    context.beginPath();
    context.moveTo(0, 173);
    context.lineTo(width, 173);
    context.stroke();
    context.restore();
    text(context, "✦   T E A R   H E R E   ✦", 127, 34, foil);
  }
  text(context, "i a i . p e t", card ? 150 : 290, 60, foil);
  const center = card ? 615 : 797;
  // The foil's UV area excludes its two crimped seams.
  context.save();
  if (!card) {
    context.translate(460, center);
    context.scale(0.84, 1.07);
    context.translate(-460, -center);
  }
  context.save();
  context.translate(460, center);
  for (let index = 0; index < 96; index++) {
    context.rotate(Math.PI / 48);
    context.lineWidth = 2.4;
    context.beginPath();
    context.moveTo(0, 292);
    context.lineTo(0, index % 4 ? 322 : 359);
    context.stroke();
  }
  for (const radius of [279, 289, 366]) {
    context.beginPath();
    context.arc(0, 0, radius, 0, Math.PI * 2);
    context.stroke();
  }
  context.restore();
  if (card && pets[1]) {
    pets.forEach((pet, index) => {
      const left = index ? 593 : 327,
        top = center + (index ? 90 : -90);
      context.fillStyle = foil;
      context.beginPath();
      context.arc(left, top, 191, 0, Math.PI * 2);
      context.fill();
      portrait(context, pet.image, left, top, 180);
    });
  } else portrait(context, pets[0].image, 460, center, 267);
  context.restore();
  text(
    context,
    card
      ? pets
          .filter(Boolean)
          .map((pet) => pet.name)
          .join(" & ")
      : "Christmas",
    card ? 1100 : 1320,
    card ? 96 : 142,
    foil,
    "italic",
    755,
  );
  text(
    context,
    card
      ? pets.length === 1 && pets[0].trait
        ? pets[0].trait.toUpperCase().split("").join(" ")
        : "C H R I S T M A S    2 0 2 6"
      : "P E T    C L U B    •    2 0 2 6",
    card ? 1209 : 1401,
    37,
    foil,
  );
  if (!card)
    text(
      context,
      "✧    " + pets[0].name + "    ✧",
      1514,
      60,
      foil,
      "italic",
      645,
    );
  for (let index = 0; index < width; index++) {
    context.fillStyle =
      "rgba(255,248,220," + (0.014 + Math.random() * 0.05) + ")";
    context.fillRect(index, 0, 1, height);
  }
  return context.canvas;
}
export function backdrop(canvas) {
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  const context = canvas.getContext("2d");
  context.scale(ratio, ratio);
  for (let index = 0; index < innerWidth * 0.23; index++) {
    const left = Math.random() * innerWidth,
      top = Math.random() * innerHeight;
    context.fillStyle =
      "rgba(255,219,157," + (Math.random() * 0.48 + 0.13) + ")";
    if (index % 11 === 0) burst(context, left, top, 3 + Math.random() * 6);
    else {
      context.beginPath();
      context.arc(left, top, 0.25 + Math.random() * 1.18, 0, 2 * Math.PI);
      context.fill();
    }
  }
}
