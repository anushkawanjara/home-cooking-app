"use client";
import { useEffect, useRef, useState } from "react";
import { encodeTimelapse } from "@/lib/media";
import { Icon } from "./icon";

export default function CameraStudio({
  onResult,
  onBack,
}: {
  onResult: (blob: Blob, seconds: number) => void;
  onBack: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const frames = useRef<Blob[]>([]);
  const mounted = useRef(true);
  const pausedRef = useRef(false);
  const elapsedRef = useRef(0);
  const encodingAbort = useRef(new AbortController());
  const capturePromise = useRef<Promise<void> | null>(null);
  const [phase, setPhase] = useState<
    "setup" | "permission" | "ready" | "recording" | "encoding"
  >("setup");
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [count, setCount] = useState(0);
  const [error, setError] = useState("");
  const finishRef = useRef<() => void>(() => {});
  function stopCamera() {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  }
  useEffect(() => {
    mounted.current = true;
    encodingAbort.current = new AbortController();
    return () => {
      mounted.current = false;
      stopCamera();
      encodingAbort.current.abort();
    };
  }, []);
  useEffect(() => {
    if (
      (phase === "ready" || phase === "recording") &&
      video.current &&
      stream.current
    ) {
      video.current.srcObject = stream.current;
      video.current
        .play()
        .catch(() => setError("Tap the video to start the preview."));
    }
  }, [phase]);
  function capture() {
    if (capturePromise.current) return;
    const element = video.current;
    if (!element || element.readyState < 2) return;
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const ratio = Math.max(640 / element.videoWidth, 480 / element.videoHeight);
    const width = element.videoWidth * ratio,
      height = element.videoHeight * ratio;
    ctx.drawImage(
      element,
      (640 - width) / 2,
      (480 - height) / 2,
      width,
      height,
    );
    capturePromise.current = new Promise<void>((resolve) =>
      canvas.toBlob(
        (blob) => {
          if (blob && mounted.current && frames.current.length < 240) {
            frames.current.push(blob);
            setCount(frames.current.length);
          }
          capturePromise.current = null;
          resolve();
        },
        "image/jpeg",
        0.6,
      ),
    );
  }
  useEffect(() => {
    if (phase !== "recording") return;
    const tick = setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      elapsedRef.current++;
      setSeconds(elapsedRef.current);
      if (elapsedRef.current % 5 === 0) capture();
      if (elapsedRef.current >= 1200) finishRef.current();
    }, 1000);
    const hidden = () => {
      if (document.hidden) {
        pausedRef.current = true;
        setPaused(true);
        setError(
          "Recording paused because the app went into the background. Return here and tap Resume.",
        );
      }
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearInterval(tick);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [phase]);
  async function enableCamera() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "Camera access needs HTTPS or localhost and a supported browser. You can use a photo or video instead.",
      );
      return;
    }
    setPhase("permission");
    try {
      const next = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (!mounted.current) {
        next.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = next;
      setPhase("ready");
    } catch {
      if (mounted.current) {
        setError(
          "Camera access wasn’t available. Allow camera access in your browser, or go back and choose a photo or video.",
        );
        setPhase("setup");
      }
    }
  }
  function start() {
    if (!video.current || video.current.readyState < 2) {
      setError("Wait for the camera preview to appear, then try again.");
      return;
    }
    frames.current = [];
    elapsedRef.current = 0;
    setSeconds(0);
    setCount(0);
    setPaused(false);
    pausedRef.current = false;
    setError("");
    setPhase("recording");
    capture();
  }
  async function finish() {
    if (phase !== "recording") return;
    pausedRef.current = true;
    setPhase("encoding");
    setError("");
    await capturePromise.current;
    stopCamera();
    try {
      const blob = await encodeTimelapse(
        frames.current,
        encodingAbort.current.signal,
      );
      if (mounted.current) onResult(blob, elapsedRef.current);
    } catch (e) {
      if (mounted.current) {
        setError(
          e instanceof Error ? e.message : "Could not export the time-lapse.",
        );
        setPhase("setup");
      }
    }
  }
  finishRef.current = () => {
    void finish();
  };
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="camera-studio">
      {(phase === "setup" || phase === "permission") && (
        <div className="camera-intro">
          <span className="camera-large">
            <Icon name="video" size={35} />
          </span>
          <h3>Set it down. Make something.</h3>
          <p>
            Prop your phone somewhere stable with a view of your counter. We’ll
            capture one frame every five seconds and turn it into a short,
            silent time-lapse.
          </p>
          <div className="camera-facts">
            <span>
              <Icon name="check" size={14} />
              Camera only. No microphone.
            </span>
            <span>
              <Icon name="check" size={14} />
              Nothing uploads from your device.
            </span>
            <span>
              <Icon name="check" size={14} />
              Keep this tab open while recording.
            </span>
          </div>
          <button
            type="button"
            className="button primary"
            onClick={enableCamera}
            disabled={phase === "permission"}
          >
            <Icon name="camera" size={17} />
            {phase === "permission"
              ? "Waiting for camera permission…"
              : "Enable camera preview"}
          </button>
        </div>
      )}
      {(phase === "ready" || phase === "recording") && (
        <>
          <div className="camera-preview">
            <video
              ref={video}
              autoPlay
              muted
              playsInline
              onClick={() => {
                void video.current?.play();
              }}
            />
            <span
              className={`record-status ${phase === "recording" && !paused ? "live" : ""}`}
            >
              <i />
              {phase === "ready" ? "Preview only" : paused ? "Paused" : clock}
            </span>
          </div>
          {phase === "ready" ? (
            <button
              type="button"
              className="button primary wide"
              onClick={start}
            >
              <span className="record-dot" />
              Start cooking
            </button>
          ) : (
            <>
              <div className="record-details">
                <strong>{clock}</strong>
                <span>{count} frames · maximum 20 minutes</span>
              </div>
              <div className="camera-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    pausedRef.current = !paused;
                    setPaused(!paused);
                    setError("");
                  }}
                >
                  <Icon name={paused ? "play" : "pause"} size={15} />
                  {paused ? "Resume" : "Pause"}
                </button>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => void finish()}
                >
                  <Icon name="stop" size={15} />
                  Finish & preview
                </button>
              </div>
            </>
          )}
        </>
      )}
      {phase === "encoding" && (
        <div className="camera-intro">
          <span className="encoding-spinner" />
          <h3>Turning dinner into a little movie…</h3>
          <p>
            Keep this tab visible. Export can take around 2–20 seconds,
            depending on how long you recorded.
          </p>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        className="text-button camera-back"
        onClick={onBack}
      >
        {phase === "recording"
          ? "Discard this recording"
          : "Back to dinner post"}
      </button>
    </div>
  );
}
