import { InView } from "./in-view";

/**
 * A heading's words rising out of their masks, one after another, the first
 * time the heading scrolls into view. Headings already on screen, without
 * JavaScript or with reduced motion, simply show their text.
 */
export function RevealWords({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <InView as="span" className="group/words block">
      {words.map((word, index) => (
        <span key={index}>
          <span className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
            <span
              className="inline-block transition-[translate,rotate] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-data-[inview=waiting]/words:translate-y-[108%] group-data-[inview=waiting]/words:rotate-3"
              style={{ transitionDelay: `${index * 60}ms` }}
            >
              {word}
            </span>
          </span>
          {index < words.length - 1 ? " " : null}
        </span>
      ))}
    </InView>
  );
}
