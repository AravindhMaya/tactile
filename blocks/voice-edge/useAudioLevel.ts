import { useEffect, useState } from "react";

/**
 * Turns a MediaStream (the mic, or the assistant's audio) into a 0..1 level for VoiceEdge.
 * It only listens to the stream you pass; it never asks for the mic itself.
 */
export function useAudioLevel(stream: MediaStream | null | undefined, on = true): number {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (!stream || !on) return;
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let frame = 0;
    let last = 0;
    let shown = 0;
    const read = (now: number) => {
      frame = requestAnimationFrame(read);
      if (now - last < 50) return;
      last = now;
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      // Speech rarely passes an RMS of 0.25, so stretch it, then ease so it rises fast and falls slowly.
      const target = Math.min(1, Math.sqrt(sum / data.length) * 4);
      shown = target > shown ? target : shown * 0.8 + target * 0.2;
      setLevel(Math.round(shown * 50) / 50);
    };
    frame = requestAnimationFrame(read);
    return () => {
      cancelAnimationFrame(frame);
      void ctx.close();
      setLevel(0);
    };
  }, [stream, on]);
  return stream && on ? level : 0;
}
