export function setupCamera(accept, choose) {
  const $ = (id) => document.getElementById(id),
    box = $("cameraSheet"),
    v = $("live"),
    shot = $("shot");
  let stream,
    version = 0,
    facing = "environment";
  function stop() {
    version++;
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    v.srcObject = null;
  }
  function ui(state, info = "") {
    for (const [id, mode] of Object.entries({
      snap: "live",
      swap: "live",
      live: "live",
      retake: "review",
      shot: "review",
      useShot: "review",
      cameraInfo: "waiting",
    }))
      $(id).hidden = state !== mode;
    $("cameraInfo").textContent = info;
  }
  async function open() {
    stop();
    const ticket = version;
    if (!box.open) box.showModal();
    ui("waiting", "Waiting for camera access…");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error();
      const source = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1600 },
          height: { ideal: 1200 },
        },
        audio: false,
      });
      if (ticket !== version || !box.open) {
        source.getTracks().forEach((t) => t.stop());
        return;
      }
      v.srcObject = stream = source;
      v.hidden = false;
      await v.play();
      if (ticket === version) ui("live");
    } catch (e) {
      if (ticket !== version) return;
      stop();
      ui(
        "waiting",
        e.name === "NotAllowedError"
          ? "Camera access is off. Choose a photo, or allow camera access in your browser."
          : "Camera unavailable. Choose a photo from your device instead.",
      );
    }
  }
  $("swap").onclick = () => {
    facing = facing === "environment" ? "user" : "environment";
    open();
  };
  $("snap").onclick = () => {
    if (!v.videoWidth) return;
    const k = Math.min(1, 1200 / Math.max(v.videoWidth, v.videoHeight));
    shot.width = Math.round(v.videoWidth * k);
    shot.height = Math.round(v.videoHeight * k);
    shot.getContext("2d").drawImage(v, 0, 0, shot.width, shot.height);
    stop();
    ui("review");
  };
  $("retake").onclick = open;
  $("useShot").onclick = async () => {
    const ticket = version;
    $("useShot").disabled = true;
    try {
      const blob = await new Promise((resolve) =>
        shot.toBlob(resolve, "image/jpeg", 0.93),
      );
      if (ticket === version && box.open && blob) {
        box.close();
        await accept(blob);
      }
    } finally {
      $("useShot").disabled = false;
    }
  };
  $("chooseInstead").onclick = () => {
    box.close();
    choose();
  };
  box.onclose = () => {
    stop();
    shot.width = 1;
    shot.height = 1;
  };
  window.addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && box.open && !shot.hidden) return;
    if (document.hidden && box.open) {
      stop();
      box.close();
    }
  });
  return open;
}
