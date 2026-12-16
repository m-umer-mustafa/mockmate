import { useCallback, useEffect, useRef, useState } from "react";

/* Minimal typings for the Web Speech API, which TypeScript's DOM lib does not include. */
type RecognitionResult = { isFinal: boolean; 0: { transcript: string } };
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> };
type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};

const RecognitionCtor: (new () => Recognition) | undefined =
  typeof window !== "undefined"
    ? ((window as unknown as Record<string, unknown>).SpeechRecognition as new () => Recognition) ??
      ((window as unknown as Record<string, unknown>).webkitSpeechRecognition as new () => Recognition)
    : undefined;

export const canListen = Boolean(RecognitionCtor);
export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

/** Reads text aloud with the browser's built-in voices. */
export function useSpeaker() {
  const [speaking, setSpeaking] = useState(false);
  const speak = useCallback((text: string) => {
    if (!canSpeak) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice = window.speechSynthesis.getVoices().find((v) => /en-(US|GB)/.test(v.lang) && /Google|Natural|Samantha|Daniel/.test(v.name));
    if (voice) u.voice = voice;
    u.rate = 1.02;
    u.onstart = () => setSpeaking(true);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, []);
  const stop = useCallback(() => {
    if (canSpeak) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);
  useEffect(() => () => stop(), [stop]);
  return { speaking, speak, stop };
}

/**
 * Live speech-to-text plus a microphone level meter (0-1) for the orb.
 * Recognition restarts itself if the browser ends it during a pause.
 */
export function useListener() {
  const [listening, setListening] = useState(false);
  const [finalText, setFinalText] = useState("");
  const [interim, setInterim] = useState("");
  const [level, setLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const wanted = useRef(false);
  const audio = useRef<{ ctx: AudioContext; stream: MediaStream; raf: number } | null>(null);

  const stopMeter = () => {
    if (!audio.current) return;
    cancelAnimationFrame(audio.current.raf);
    audio.current.stream.getTracks().forEach((t) => t.stop());
    audio.current.ctx.close();
    audio.current = null;
    setLevel(0);
  };

  const startMeter = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += ((v - 128) / 128) ** 2;
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
        if (audio.current) audio.current.raf = requestAnimationFrame(tick);
      };
      audio.current = { ctx, stream, raf: requestAnimationFrame(tick) };
    } catch {
      setError("Microphone access was blocked. You can type your answer instead.");
    }
  };

  const start = useCallback(() => {
    if (!RecognitionCtor) return;
    setError(null);
    const r = new RecognitionCtor();
    r.continuous = true;
    r.interimResults = true;
    r.lang = "en-US";
    r.onresult = (e) => {
      let interimText = "";
      let finals = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finals += res[0].transcript + " ";
        else interimText += res[0].transcript;
      }
      if (finals) setFinalText((t) => (t + " " + finals).replace(/\s+/g, " ").trim());
      setInterim(interimText);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed") {
        wanted.current = false;
        setError("Microphone access was blocked. You can type your answer instead.");
      }
    };
    r.onend = () => {
      if (wanted.current) r.start();
      else setListening(false);
    };
    rec.current = r;
    wanted.current = true;
    r.start();
    setListening(true);
    startMeter();
  }, []);

  const stop = useCallback(() => {
    wanted.current = false;
    rec.current?.stop();
    setInterim("");
    setListening(false);
    stopMeter();
  }, []);

  const reset = useCallback(() => {
    setFinalText("");
    setInterim("");
  }, []);

  useEffect(() => () => stop(), [stop]);
  return { listening, transcript: finalText, interim, level, error, start, stop, reset, setTranscript: setFinalText };
}
