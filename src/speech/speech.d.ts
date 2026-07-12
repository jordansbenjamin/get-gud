/**
 * Minimal ambient types for the Web Speech API.
 *
 * `webkitSpeechRecognition` isn't in the TS DOM lib, and the standard
 * `SpeechRecognition` typings are inconsistent across TS versions. We define our
 * own narrow shapes (prefixed to avoid clashing with lib.dom) and augment Window
 * with the two possible constructors — both optional, since neither is
 * guaranteed to exist (Firefox/Safari lack them).
 */

interface GgSpeechAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

interface GgSpeechResult {
  readonly isFinal: boolean;
  readonly length: number;
  readonly [index: number]: GgSpeechAlternative;
}

interface GgSpeechResultList {
  readonly length: number;
  readonly [index: number]: GgSpeechResult;
}

interface GgSpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: GgSpeechResultList;
}

interface GgSpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface GgSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: GgSpeechRecognitionEvent) => void) | null;
  onerror: ((event: GgSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

interface GgSpeechRecognitionConstructor {
  new (): GgSpeechRecognition;
}

interface Window {
  SpeechRecognition?: GgSpeechRecognitionConstructor;
  webkitSpeechRecognition?: GgSpeechRecognitionConstructor;
}
