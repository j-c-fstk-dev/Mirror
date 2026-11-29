import { memo, useMemo, type CSSProperties } from "react";
import "./looking-glass.css";

// A complete utterance is announced once; the visual animation is decorative.
export const MirrorWords = memo(function MirrorWords({
  text,
}: {
  text: string;
}) {
  const pieces = useMemo(() => {
    // Bound animated elements for long replies, while preserving accented
    // characters, combined emoji, punctuation, whitespace and line breaks.
    if (text.length > 280) return text.match(/\S+\s*|\s+/gu) ?? [];
    if (typeof Intl.Segmenter === "function") {
      const segmenter = new Intl.Segmenter(undefined, {
        granularity: "grapheme",
      });
      return Array.from(segmenter.segment(text), (item) => item.segment);
    }
    return Array.from(text);
  }, [text]);
  const step = Math.min(34, 2200 / Math.max(pieces.length, 1));
  return (
    <span className="utterance">
      <span className="visually-hidden">{text}</span>
      <span className="runes" aria-hidden="true">
        {pieces.map((piece, i) => (
          <span
            key={i}
            style={{ "--unveil-delay": i * step + "ms" } as CSSProperties}
          >
            {piece}
          </span>
        ))}
      </span>
    </span>
  );
});

export function LookingGlass({ question }: { question?: string }) {
  return (
    <div
      className="looking-glass"
      aria-hidden={question === undefined || undefined}
    >
      <img
        src="/art/looking-glass.webp"
        width="800"
        height="1000"
        alt=""
        fetchPriority="high"
      />
      <div className="silvering" aria-hidden="true">
        <i className="haze far" />
        <i className="haze near" />
        <i className="glint" />
      </div>
      {question && (
        <div className="inscription">
          <p key={question}>
            <MirrorWords text={question} />
          </p>
        </div>
      )}
    </div>
  );
}
