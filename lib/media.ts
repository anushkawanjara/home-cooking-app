// User media stays in this browser. Nothing is sent to a server.
function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("supper-media", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("assets");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(
        request.error ?? new Error("Browser media storage is unavailable."),
      );
  });
}
export async function saveAsset(id: string, blob: Blob) {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("assets", "readwrite");
      tx.objectStore("assets").put(blob, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () =>
        reject(tx.error ?? new Error("Could not save this media."));
      tx.onabort = () =>
        reject(tx.error ?? new Error("Media storage is full or unavailable."));
    });
  } finally {
    db.close();
  }
}
export async function loadAsset(id: string): Promise<Blob | undefined> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db
        .transaction("assets", "readonly")
        .objectStore("assets")
        .get(id);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}
export async function removeAsset(id: string) {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("assets", "readwrite");
      tx.objectStore("assets").delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
export const MAX_FILE_BYTES = 40 * 1024 * 1024;
export const MAX_RECIPE_BYTES = 10 * 1024 * 1024;
export function acceptedRecipeFile(file: Pick<File, "type" | "size">) {
  return (
    file.size > 0 &&
    file.size <= MAX_RECIPE_BYTES &&
    ["application/pdf", "image/jpeg", "image/png", "image/webp"].includes(
      file.type,
    )
  );
}
export function acceptedMedia(
  file: Pick<File, "type" | "size">,
): "image" | "video" | null {
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) return null;
  return ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(
    file.type,
  )
    ? "image"
    : ["video/mp4", "video/webm"].includes(file.type)
      ? "video"
      : null;
}

export async function encodeTimelapse(
  frames: Blob[],
  signal: AbortSignal,
): Promise<Blob> {
  if (!frames.length)
    throw new Error("Record for a few seconds before finishing.");
  if (
    typeof MediaRecorder === "undefined" ||
    !HTMLCanvasElement.prototype.captureStream
  )
    throw new Error(
      "Time-lapse export is not supported in this browser. You can still upload a photo or video.",
    );
  const mimeType = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
    "video/mp4",
  ].find((type) => MediaRecorder.isTypeSupported(type));
  if (!mimeType)
    throw new Error(
      "This browser cannot export this time-lapse. Try a recent Chrome or Edge browser.",
    );
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create the time-lapse.");
  const first = await createImageBitmap(frames[0]);
  ctx.drawImage(first, 0, 0, 640, 480);
  first.close();
  const stream = canvas.captureStream(12);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 1200000,
  });
  const chunks: Blob[] = [];
  let recordingError: Error | null = null;
  const result = new Promise<Blob>((resolve, reject) => {
    recorder.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => {
      recordingError = new Error(
        "Time-lapse export failed. Try again or use a photo.",
      );
      reject(recordingError);
    };
  });
  // The browser may emit an error while frames are still being prepared.
  void result.catch(() => {});
  try {
    recorder.start();
    for (const frame of frames) {
      if (signal.aborted) throw new Error("Recording discarded.");
      if (recordingError) throw recordingError;
      const bitmap = await createImageBitmap(frame);
      ctx.drawImage(bitmap, 0, 0, 640, 480);
      bitmap.close();
      await new Promise((resolve) =>
        setTimeout(resolve, Math.max(1000 / 12, 1500 / frames.length)),
      );
    }
    if (recordingError) throw recordingError;
    if (recorder.state !== "inactive") recorder.stop();
    return await result;
  } finally {
    if (recorder.state !== "inactive") recorder.stop();
    stream.getTracks().forEach((t) => t.stop());
  }
}
