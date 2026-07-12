import type { Card } from "../types";
import { Markdown } from "./Markdown";
import "./Flashcard.css";

interface FlashcardProps {
  card: Card;
  flipped: boolean;
  onFlip: () => void;
}

/**
 * The flip card. Front = question, back = answer. The 3D flip is pure CSS:
 * a perspective wrapper, an inner element that rotates 180deg, and two faces
 * with `backface-visibility: hidden`. React only toggles the `is-flipped` class.
 */
export function Flashcard({ card, flipped, onFlip }: FlashcardProps) {
  // Click-to-flip is a mouse convenience. Keyboard/AT users use the explicit
  // "Reveal answer" button (and the Space shortcut added in Phase 7), so the
  // card itself stays a non-interactive container — no invalid button nesting.
  return (
    <div className="flashcard">
      <div
        className={`flashcard__inner${flipped ? " is-flipped" : ""}`}
        onClick={onFlip}
      >
        <div className="flashcard__face flashcard__face--front">
          <span className="flashcard__tag">Question</span>
          <div className="flashcard__content">
            <Markdown>{card.question}</Markdown>
          </div>
          <span className="flashcard__flip-hint">Tap to flip ▸</span>
        </div>

        <div className="flashcard__face flashcard__face--back">
          <span className="flashcard__tag flashcard__tag--answer">Answer</span>
          <div className="flashcard__content">
            <Markdown>{card.answer}</Markdown>
          </div>
          <span className="flashcard__flip-hint">Tap to flip back ◂</span>
        </div>
      </div>
    </div>
  );
}
