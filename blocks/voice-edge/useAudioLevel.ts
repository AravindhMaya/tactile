"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Reads the microphone and keeps a 0 to 1 level in `level.current`.
 * A ref, not state, so the edge can read it every frame without re-rendering.
 * Call `start()` from a click: browsers only ask for the microphone after a gesture.
 */
export function useAudioLevel() {
  const level = useRef(0);
  const off = useRef<() => void>(() => {});
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");

  const stop = useCallback(() => {
    off.current();
    off.current = () => {};
    level.current = 0;
    setActive(false);
  }, []);

  const start = useCallback(async () => {
    off.current();
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audio = new AudioContext();
      const analyser = audio.createAnalyser();
      analyser.fftSize = 512;
      audio.createMediaStreamSource(stream).connect(analyser);
      const data = new Float32Array(analyser.fftSize);
      let raf = 0;
      const read = () => {
        analyser.getFloatTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += v * v;
        level.current = Math.min(1, Math.sqrt(sum / data.length) * 5);
        raf = requestAnimationFrame(read);
      };
      read();
      off.current = () => {
        cancelAnimationFrame(raf);
        stream.getTracks().forEach((track) => track.stop());
        void audio.close();
      };
      setActive(true);
    } catch (e) {
      setError(e instanceof DOMException && e.name === "NotAllowedError" ? "Microphone blocked" : "No microphone found");
    }
  }, []);

  useEffect(() => () => off.current(), []);
  return { level, active, error, start, stop };
}
