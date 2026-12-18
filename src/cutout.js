import { ImageSegmenter } from "../vendor/vision/vision_bundle.mjs";
import { surface } from "./art.js";
let task;
async function create() {
  return ImageSegmenter.createFromOptions(
    {
      wasmLoaderPath: location.origin + "/vision_wasm_internal.js",
      wasmBinaryPath: location.origin + "/vision_wasm_internal.wasm",
    },
    {
      baseOptions: {
        modelAssetPath: location.origin + "/deeplab_v3.tflite",
        delegate: "CPU",
      },
      runningMode: "IMAGE",
      outputCategoryMask: true,
      outputConfidenceMasks: false,
    },
  );
}
export async function maskFor(canvas) {
  try {
    const segmenter = await (task ??= create());
    const input = surface(384);
    input.drawImage(canvas, 0, 0, 384, 384);
    const result = segmenter.segment(input.canvas);
    try {
      const labels = segmenter.getLabels().map((s) => s.toLowerCase());
      const cat = labels.indexOf("cat"),
        dog = labels.indexOf("dog");
      const mask = result.categoryMask,
        data = mask.getAsUint8Array(),
        c = surface(mask.width, mask.height),
        pix = c.createImageData(mask.width, mask.height);
      let cnt = 0;
      for (let n = 0; n < data.length; n++) {
        const inside =
          data[n] === (cat < 0 ? 8 : cat) || data[n] === (dog < 0 ? 12 : dog);
        if (inside) cnt++;
        pix.data[n * 4 + 3] = inside ? 255 : 0;
      }
      // Remove small disconnected patches without erasing a second pet.
      const w = mask.width,
        queue = new Uint32Array(data.length),
        seen = new Uint8Array(data.length);
      const visit = (i) => {
        if (!seen[i] && pix.data[i * 4 + 3]) {
          seen[i] = 1;
          queue[end++] = i;
        }
      };
      let end = 0;
      for (let i = 0; i < data.length; i++) {
        if (seen[i] || !pix.data[i * 4 + 3]) continue;
        end = 0;
        visit(i);
        for (let k = 0; k < end; k++) {
          const j = queue[k];
          if (j % w) visit(j - 1);
          if (j % w < w - 1) visit(j + 1);
          if (j >= w) visit(j - w);
          if (j + w < data.length) visit(j + w);
        }
        if (end < data.length * 0.008) {
          for (let k = 0; k < end; k++) pix.data[queue[k] * 4 + 3] = 0;
          cnt -= end;
        }
      }
      const ratio = cnt / data.length;
      if (ratio < 0.095 || ratio > 0.956) return null;
      c.putImageData(pix, 0, 0);
      const small = surface(288);
      small.drawImage(c.canvas, 0, 0, 288, 288);
      return small.canvas.toDataURL("image/png");
    } finally {
      result.close();
    }
  } catch (e) {
    console.warn("Cutout unavailable, using the original portrait", e.message);
    return null;
  }
}
export async function silhouette(photo, mask) {
  if (!mask) return null;
  const image = new Image();
  image.src = mask;
  await image.decode();
  const c = surface(720);
  c.drawImage(photo, 0, 0, 720, 720);
  c.globalCompositeOperation = "destination-in";
  c.filter = "blur(2.2px)";
  c.drawImage(image, 0, 0, 720, 720);
  return c.canvas;
}
