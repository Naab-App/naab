import { useEffect, useRef, useState } from 'react';
import { useAssistantStore } from '@/stores/ai-assistant/store';

// ---------------------------------------------------------------------------
// Web Speech API typings (shipped without DOM lib types in many setups)
// ---------------------------------------------------------------------------

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): { transcript: string; confidence: number };
  [index: number]: { transcript: string; confidence: number };
}
interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionEvent extends Event {
  readonly results: SpeechRecognitionResultList;
  readonly resultIndex: number;
}
interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}
interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  }
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;

  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

// ---------------------------------------------------------------------------
// useSpeech: combined STT + TTS hook
// ---------------------------------------------------------------------------

export interface UseSpeechOptions {
  locale: string;
  continuous?: boolean;
  /** Called for every interim partial transcript. */
  onInterim?: (text: string) => void;
  /** Called once when STT yields a final transcript. */
  onFinal?: (text: string) => void;
  /** Called when STT errors out. */
  onError?: (error: string) => void;
}

export interface UseSpeechResult {
  isSupported: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  start: () => void;
  stop: () => void;
  speak: (text: string, opts?: { voice?: string }) => void;
  cancelSpeak: () => void;
}

export function useSpeech(options: UseSpeechOptions): UseSpeechResult {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const setVoiceState = useAssistantStore((s) => s.setVoiceState);

  const { locale, continuous = false, onInterim, onFinal, onError } = options;

  const isSupported = (() => {
    if (typeof window === 'undefined') return false;

    return !!getSpeechRecognitionCtor() && 'speechSynthesis' in window;
  })();

  // Keep callback refs stable so re-rendering doesn't restart the recognizer.
  const interimRef = useRef(onInterim);
  const finalRef = useRef(onFinal);
  const errorRef = useRef(onError);
  useEffect(() => {
    interimRef.current = onInterim;
    finalRef.current = onFinal;
    errorRef.current = onError;
  }, [onInterim, onFinal, onError]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        void 0;
      }
      try {
        if (typeof window !== 'undefined') {
          window.speechSynthesis?.cancel();
        }
      } catch {
        void 0;
      }
    };
  }, []);

  const start = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceState('unsupported');
      errorRef.current?.('SpeechRecognition not available');

      return;
    }
    try {
      recognitionRef.current?.abort();
    } catch {
      void 0;
    }
    const recognition = new Ctor();
    recognition.lang = locale;
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      setIsListening(true);
      setVoiceState('listening');
    };
    recognition.onend = () => {
      setIsListening(false);
      const current = useAssistantStore.getState().voiceState;
      if (current !== 'speaking') {
        setVoiceState('idle');
      }
    };
    recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
      setIsListening(false);
      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        setVoiceState('denied');
      } else {
        setVoiceState('error');
      }
      errorRef.current?.(event.error);
    };
    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alt = result[0];
        if (!alt) continue;
        if (result.isFinal) {
          finalText += alt.transcript;
        } else {
          interim += alt.transcript;
        }
      }
      if (interim.length > 0) {
        interimRef.current?.(interim);
      }
      if (finalText.length > 0) {
        finalRef.current?.(finalText.trim());
      }
    };
    try {
      recognition.start();
      recognitionRef.current = recognition;
    } catch (err) {
      setVoiceState('error');
      errorRef.current?.((err as Error).message);
    }
  };

  const stop = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      void 0;
    }
  };

  const speak = (text: string, opts?: { voice?: string }) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = locale;
      if (opts?.voice) {
        const voices = window.speechSynthesis.getVoices();
        const match = voices.find((v) => v.name === opts.voice);
        if (match) utterance.voice = match;
      } else {
        const voices = window.speechSynthesis.getVoices();
        const localeVoice = voices.find((v) =>
          v.lang.startsWith(locale.slice(0, 2))
        );
        if (localeVoice) utterance.voice = localeVoice;
      }
      utterance.onstart = () => {
        setIsSpeaking(true);
        setVoiceState('speaking');
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setVoiceState('idle');
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setVoiceState('idle');
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      void 0;
    }
  };

  const cancelSpeak = () => {
    if (typeof window === 'undefined') return;
    try {
      window.speechSynthesis?.cancel();
      setIsSpeaking(false);
    } catch {
      void 0;
    }
  };

  return {
    isSupported,
    isListening,
    isSpeaking,
    start,
    stop,
    speak,
    cancelSpeak
  };
}

// ---------------------------------------------------------------------------
// useMicLevel: pumps a real-time normalized audio level for the waveform UI
// ---------------------------------------------------------------------------

export function useMicLevel(active: boolean): number {
  const [level, setLevel] = useState(0);
  const rafRef = useRef<number | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    if (!active) {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      ctxRef.current?.close().catch(() => undefined);
      ctxRef.current = null;
      analyserRef.current = null;
      setLevel(0);

      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true }
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());

          return;
        }
        streamRef.current = stream;
        const AudioCtx =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        ctxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        analyserRef.current = analyser;
        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          setLevel(Math.min(1, rms * 2.5));
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setLevel(0);
      }
    })();

    return () => {
      cancelled = true;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      ctxRef.current?.close().catch(() => undefined);
      ctxRef.current = null;
      analyserRef.current = null;
    };
  }, [active]);

  return level;
}
