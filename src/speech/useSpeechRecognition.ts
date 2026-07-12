import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Wraps the Web Speech API for one-button dictation.
 *
 * Design notes:
 * - Final transcripts are pushed to `onFinal` (the caller appends them to the
 *   answer buffer). Interim text is exposed separately as ghost text.
 * - Chrome stops recognition after a pause; we auto-restart while the user still
 *   intends to listen, tracked via `intendingRef` so `onend` knows the difference
 *   between "user pressed stop" and "engine timed out".
 * - Degrades gracefully: `supported` is false in Firefox/Safari; the caller
 *   disables the mic button rather than hiding it.
 */

interface UseSpeechRecognitionOptions {
  onFinal: (text: string) => void;
  lang?: string;
}

export interface UseSpeechRecognitionResult {
  supported: boolean;
  listening: boolean;
  interim: string;
  error: string | null;
  start: () => void;
  stop: () => void;
  toggle: () => void;
}

function getConstructor(): GgSpeechRecognitionConstructor | undefined {
  if (typeof window === "undefined") {
    return undefined;
  }
  return window.SpeechRecognition ?? window.webkitSpeechRecognition;
}

export function useSpeechRecognition(
  options: UseSpeechRecognitionOptions,
): UseSpeechRecognitionResult {
  const { lang = "en-US" } = options;
  const supported = getConstructor() !== undefined;

  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<GgSpeechRecognition | null>(null);
  const intendingRef = useRef(false);
  // Keep the latest onFinal without re-creating the recognition instance.
  const onFinalRef = useRef(options.onFinal);
  useEffect(() => {
    onFinalRef.current = options.onFinal;
  }, [options.onFinal]);

  const buildRecognition = useCallback((): GgSpeechRecognition | null => {
    const Ctor = getConstructor();
    if (!Ctor) {
      return null;
    }
    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (!result) {
          continue;
        }
        const alternative = result[0];
        if (!alternative) {
          continue;
        }
        if (result.isFinal) {
          onFinalRef.current(alternative.transcript);
        } else {
          interimText += alternative.transcript;
        }
      }
      setInterim(interimText);
    };

    recognition.onerror = (event) => {
      // "no-speech" / "aborted" are benign; the auto-restart handles them.
      if (event.error === "no-speech" || event.error === "aborted") {
        return;
      }
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        intendingRef.current = false;
        setError("Mic access blocked. Allow it in the browser and retry.");
        setListening(false);
      } else {
        setError(`Dictation error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setInterim("");
      if (intendingRef.current) {
        // Engine stopped on silence but the user still wants to talk — restart.
        try {
          recognition.start();
        } catch {
          intendingRef.current = false;
          setListening(false);
        }
      } else {
        setListening(false);
      }
    };

    return recognition;
  }, [lang]);

  const start = useCallback((): void => {
    if (!supported || intendingRef.current) {
      return;
    }
    setError(null);
    const recognition = recognitionRef.current ?? buildRecognition();
    if (!recognition) {
      return;
    }
    recognitionRef.current = recognition;
    intendingRef.current = true;
    try {
      recognition.start();
      setListening(true);
    } catch {
      // start() throws if already running; treat as already listening.
      setListening(true);
    }
  }, [supported, buildRecognition]);

  const stop = useCallback((): void => {
    intendingRef.current = false;
    setInterim("");
    setListening(false);
    recognitionRef.current?.stop();
  }, []);

  const toggle = useCallback((): void => {
    if (intendingRef.current) {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  // Clean up on unmount so recognition never outlives the component.
  useEffect(() => {
    return () => {
      intendingRef.current = false;
      recognitionRef.current?.abort();
    };
  }, []);

  return { supported, listening, interim, error, start, stop, toggle };
}
