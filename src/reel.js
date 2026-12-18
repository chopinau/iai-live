import { surface, text, burst } from "./art.js";
import { cover, collector, mystery } from "./cards.js";
import { config, styles } from "./config.js";
const clamp = (t) => Math.min(1, Math.max(0, t));
const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export function videoType() {
  return (
    typeof MediaRecorder !== "undefined" &&
    HTMLCanvasElement.prototype.captureStream &&
    [
      "video/mp4;codecs=avc1.42E01F",
      "video/webm;codecs=vp8",
      "video/webm",
    ].find((type) => MediaRecorder.isTypeSupported(type))
  );
}
export async function recordCard(p, art, update, signal) {
  const mimeType = videoType();
  if (!mimeType) throw Error("This browser can only save images.");
  const c = surface(720, 1280),
    photo = p.crop,
    pack = cover(art.pack, p.name),
    front = collector(p, art.alpine),
    back = mystery(p);
  const stream = c.canvas.captureStream(30);
  try {
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 4800000,
    });
    const chunks = [];
    const finished = new Promise((resolve, reject) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = () =>
        reject(Error("Recording failed. Save the image instead."));
      recorder.onstop = () =>
        resolve(new Blob(chunks, { type: recorder.mimeType }));
    });
    const background = surface(720, 1280);
    background.fillStyle = "#08251f";
    background.fillRect(0, 0, 720, 1280);
    background.globalAlpha = 0.35;
    background.drawImage(art.alpine, -600, 0, 1920, 1280);
    function draw(t) {
      c.drawImage(background.canvas, 0, 0);
      c.fillStyle = "#fff2cf";
      for (let i = 0; i < 103; i++) {
        const x = (i * 163 + 22 * Math.sin(t + i)) % 720,
          y = (i * 373 + t * (18 + (i % 29))) % 1280;
        c.globalAlpha = 0.24 + (0.45 * (i % 4)) / 4;
        burst(c, x, y, 1.9 + (i % 5));
      }
      c.globalAlpha = 1;
      text(
        c,
        "C H R I S T M A S    P O S T    /    " + config.year,
        127,
        26,
        "#ebce90",
      );
      const arrive = ease((t - 1.05) / 0.62),
        rip = ease((t - 2.42) / 0.73),
        turn = ease((t - 3.85) / 0.96),
        show = ease((t - 4.3) / 0.56);
      c.save();
      c.translate(360, 609);
      c.shadowColor = "#00100dbb";
      c.shadowBlur = 25;
      c.shadowOffsetY = 19;
      if (arrive < 1) {
        c.save();
        c.rotate(-0.11 + arrive * 0.27);
        const s = 0.93 + 0.07 * t - 0.27 * arrive;
        c.scale(s, s);
        c.globalAlpha = 1 - arrive;
        c.fillStyle = "#fff3de";
        c.fillRect(-285, -301, 570, 607);
        c.shadowColor = "transparent";
        c.drawImage(photo, -270, -286, 540, 540);
        c.restore();
      }
      if (rip > 0) {
        c.save();
        c.translate(0, 37 * (1 - rip) - 35 * Math.sin(Math.PI * turn));
        c.rotate(0.05 * (1 - turn) - 0.04 * show);
        const scale = 0.83 + 0.17 * rip + 0.04 * Math.sin(Math.PI * turn);
        c.scale(
          Math.max(0.004, Math.abs(Math.cos(turn * Math.PI))) * scale,
          scale,
        );
        c.drawImage(turn < 0.5 ? back : front, -272, -384, 544, 768);
        c.shadowColor = "transparent";
        const at = (t - 4.36) * 560 - 450;
        const glint = c.createLinearGradient(at - 110, 50, at + 80, -30);
        glint.addColorStop(0, "#fff0");
        glint.addColorStop(0.5, "#fff9cc67");
        glint.addColorStop(1, "#fff0");
        c.fillStyle = glint;
        c.fillRect(-272, -384, 544, 768);
        c.restore();
      }
      if (arrive > 0 && rip < 1) {
        c.save();
        c.translate(0, (1 - arrive) * 1090);
        c.rotate(0.14 - 0.22 * arrive + 0.04 * Math.sin(6 * t));
        c.save();
        c.translate(0, 1130 * rip * rip);
        c.drawImage(pack, 0, 163, 1024, 1373, -282, -333, 564, 756);
        c.restore();
        c.translate(680 * rip, -350 * rip);
        c.rotate(-0.77 * rip);
        c.drawImage(pack, 0, 0, 1024, 163, -282, -423, 564, 90);
        c.restore();
      }
      c.restore();
      if (turn > 0.42) {
        for (let i = 0; i < 36; i++) {
          const r = 165 + ease((t - 4.22) / 1.27) * (180 + (i % 7) * 34);
          c.globalAlpha = 1 - ease((t - 4.66) / 1.53);
          c.fillStyle = "#ffebaf";
          burst(
            c,
            360 + r * Math.sin(i * 7),
            609 + r * 1.35 * Math.cos(i * 7),
            6 + (i % 9),
          );
        }
        c.globalAlpha = 1;
      }
      text(
        c,
        t < 1.48
          ? p.name
          : t < 3.05
            ? "A little surprise…"
            : t < 4.43
              ? "Who’s inside?"
              : p.name + " · " + styles[p.finish][0],
        1110,
        59,
        "#ffefd2",
        "italic",
        640,
      );
      text(c, "✦    iai.pet    ✦", 1202, 33, "#e9c383");
    }
    const start = performance.now();
    let frame, stop;
    const end = () => {
      cancelAnimationFrame(frame);
      if (recorder.state !== "inactive") recorder.stop();
    };
    const step = (now) => {
      const t = (now - start) / 1000;
      draw(t);
      update(Math.min(100, Math.floor((t / 7) * 100)));
      if (t >= 7) end();
      else frame = requestAnimationFrame(step);
    };
    recorder.start();
    step(start);
    signal.addEventListener("abort", end, { once: true });
    stop = setTimeout(end, 12500);
    try {
      const blob = await finished;
      if (!blob.size || signal.aborted) throw Error("Recording cancelled.");
      return blob;
    } finally {
      clearTimeout(stop);
      signal.removeEventListener("abort", end);
      cancelAnimationFrame(frame);
    }
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
}
