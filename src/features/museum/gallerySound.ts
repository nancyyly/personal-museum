import { useEffect, useRef, useState } from "react";

const key = "museum.gallery.muted";

function savedMute() {
  try {return typeof window !== "undefined" && localStorage.getItem(key) === "true";}
  catch {return false;}
}

export function useGallerySound() {
  const [muted, setMuted] = useState(savedMute);
  const audio = useRef<AudioContext | null>(null);
  const lastContact = useRef(-Infinity);

  useEffect(() => () => {void audio.current?.close().catch(() => {}); audio.current = null;}, []);

  function mute(value: boolean) {
    setMuted(value);
    if (value) void audio.current?.suspend().catch(() => {});
    try {localStorage.setItem(key, String(value));} catch { /* This session can still be muted. */ }
  }

  function play(kind: "note" | "contact" | "page") {
    if (muted || typeof AudioContext === "undefined") return;
    if (kind === "contact") {
      const now = performance.now();
      if (now - lastContact.current < 450) return;
      lastContact.current = now;
    }

    try {
      const context = audio.current ?? new AudioContext();
      audio.current = context;
      if (context.state === "suspended") void context.resume().catch(() => {});
      const start = context.currentTime;
      if (kind === "page") {
        const paper = context.createBuffer(1, Math.ceil(context.sampleRate * .18), context.sampleRate);
        const samples = paper.getChannelData(0);
        for (let i = 0; i < samples.length; i++) {
          const progress = i / samples.length;
          samples[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * progress) * (1 - progress);
        }
        const rustle = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const volume = context.createGain();
        rustle.buffer = paper;
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1800, start);
        filter.frequency.exponentialRampToValueAtTime(750, start + .18);
        volume.gain.value = .17;
        rustle.connect(filter).connect(volume).connect(context.destination);
        rustle.start(start);
        rustle.onended = () => {rustle.disconnect(); filter.disconnect(); volume.disconnect();};
        return;
      }
      const tone = context.createOscillator();
      const level = context.createGain();
      const duration = kind === "note" ? .16 : .075;
      tone.type = kind === "note" ? "sine" : "triangle";
      tone.frequency.setValueAtTime(kind === "note" ? 587 : 290, start);
      tone.frequency.exponentialRampToValueAtTime(kind === "note" ? 698 : 135, start + duration);
      level.gain.setValueAtTime(.001, start);
      level.gain.exponentialRampToValueAtTime(kind === "note" ? .036 : .055, start + .012);
      level.gain.exponentialRampToValueAtTime(.001, start + duration);
      tone.connect(level).connect(context.destination);
      if (kind === "contact") {
        const tap = context.createBuffer(1, Math.ceil(context.sampleRate * .024), context.sampleRate);
        const grain = tap.getChannelData(0);
        for (let i = 0; i < grain.length; i++) grain[i] = (Math.random() * 2 - 1) * (1 - i / grain.length) ** 3;
        const noise = context.createBufferSource();
        const body = context.createBiquadFilter();
        body.type = "bandpass";
        body.frequency.value = 550;
        noise.buffer = tap;
        noise.connect(body).connect(level);
        noise.start(start);
        noise.onended = () => {noise.disconnect(); body.disconnect();};
      }
      tone.start(start);
      tone.stop(start + duration);
      tone.onended = () => {tone.disconnect(); level.disconnect();};
    } catch { /* The gallery remains usable when audio is unavailable. */ }
  }

  return {muted, mute, play};
}


export function useButtonSound() {
  useEffect(() => {
    const audio = new Audio("/audio/glass_006.ogg");
    audio.volume = .52;

    function playClick(event: MouseEvent) {
      if (!(event.target instanceof Element) || savedMute()) return;
      const button = event.target.closest(
        'button, a[href], [role="button"], input[type="button"], input[type="submit"]'
      );
      if (!button || button.closest(':disabled, [aria-disabled="true"]')) return;

      audio.currentTime = 0;
      void audio.play().catch(() => {});
    }

    document.addEventListener("click", playClick, true);
    return () => {
      document.removeEventListener("click", playClick, true);
      audio.pause();
    };
  }, []);
}
