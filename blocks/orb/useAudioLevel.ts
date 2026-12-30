"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const reason = (e: unknown) => {
  const name = e instanceof Error ? e.name : "";
  if (name === "NotAllowedError") return "Microphone blocked. Allow it in your browser to try this.";
  return name === "NotFoundError" ? "No microphone found." : "The microphone isn't available here.";
};

/**
 * Turns sound into a level from 0 to 1, in a ref the orb reads every frame without re-rendering.
 * `start()` listens to the microphone. `start(stream)` listens to a stream you already have, such as the assistant's voice.
 * Call it from a click: browsers only allow sound after one. Nothing is recorded or sent.
 */
export function useAudioLevel() {
  const level = useRef(0);
  const close = useRef<() => void>(() => {});
  /** Goes up on every start and stop, so a permission answered too late is dropped. */
  const turn = useRef(0);
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");

  const release = useCallback(() => {
    turn.current += 1;
    close.current();
    close.current = () => {};
    level.current = 0;
  }, []);

  const stop = useCallback(() => {
    release();
    setActive(false);
  }, [release]);

  const start = useCallback(async (given?: MediaStream) => {
    release();
    setError("");
    const mine = turn.current;
    const endMic = (stream: MediaStream) => !given && stream.getTracks().forEach((track) => track.stop());
    try {
      const stream = given ?? (await navigator.mediaDevices.getUserMedia({ audio: true }));
      if (turn.current !== mine) return void endMic(stream);
      const audio = new AudioContext();
      const analyser = audio.createAnalyser();
      analyser.fftSize = 512;
      audio.createMediaStreamSource(stream).connect(analyser);
      const wave = new Float32Array(analyser.fftSize);
      let frame = 0;
      const read = () => {
        analyser.getFloatTimeDomainData(wave);
        level.current = Math.min(1, Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length) * 5);
        frame = requestAnimationFrame(read);
      };
      read();
      close.current = () => {
        cancelAnimationFrame(frame);
        endMic(stream);
        void audio.close();
      };
      setActive(true);
    } catch (e) {
      if (turn.current !== mine) return;
      setActive(false);
      setError(reason(e));
    }
  }, [release]);

  useEffect(() => release, [release]);
  return { level, active, error, start, stop };
}
