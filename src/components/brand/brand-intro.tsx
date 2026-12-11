/**
 * The E-GOX entrance, shown once per browser session when the site is opened
 * on its homepage: a tree's rings grow around the mark, the leaf is drawn, the
 * name rises, then the rings open out onto the hero (about 2.6 s).
 *
 * It sits in the public layout, outside page transitions, and runs on CSS
 * alone. The inline script below decides before the first paint whether it
 * plays, wires the skip button and tells the hero how long to wait
 * (`--intro-delay`). Internal navigation never replays it: the layout stays
 * mounted and the session cookie is set on whichever page the visit starts.
 */
export const INTRO_COOKIE = "egox_intro";

const RINGS = [0.2, 0.34, 0.5, 0.68, 0.86, 1];
const LETTERS = ["E", "-", "G", "O", "X"];

// Runs while the page is parsed, before the first paint. The entrance plays
// only on the homepage, once per browser session (a session cookie), and
// never under reduced motion; otherwise it is hidden before it is ever seen.
const PLAY = `(function(){var d=document,h=d.documentElement,o=d.getElementById("brand-intro"),b=d.getElementById("brand-intro-skip");if(!o)return;function end(){h.classList.remove("intro-playing");o.setAttribute("data-done","");b&&b.setAttribute("data-done","");}var seen=/(^|; )${INTRO_COOKIE}=/.test(d.cookie);d.cookie="${INTRO_COOKIE}=1; path=/; SameSite=Lax";if(location.pathname!=="/"||seen||window.matchMedia("(prefers-reduced-motion: reduce)").matches){h.style.setProperty("--intro-delay","0s");end();return;}h.classList.add("intro-playing");h.style.setProperty("--intro-delay","1.8s");o.addEventListener("animationend",function(e){if(e.target===o&&e.animationName==="intro-curtain")end();});b&&b.addEventListener("click",function(){var a=o.getAnimations?o.getAnimations()[0]:null,t=a&&a.currentTime!=null?a.currentTime/1000:0;h.style.setProperty("--intro-delay",(t+0.15).toFixed(2)+"s");o.setAttribute("data-leaving","");});setTimeout(end,6000);})();`;

export function BrandIntro() {
  return (
    <>
      <div id="brand-intro" className="brand-intro" aria-hidden="true" suppressHydrationWarning>
        <div className="brand-intro-stage">
          <svg viewBox="0 0 200 200" className="brand-intro-rings">
            {RINGS.map((r, index) => (
              <circle
                key={r}
                cx="100"
                cy="100"
                r={r * 96}
                fill="none"
                strokeWidth={index === RINGS.length - 1 ? 1.6 : 1}
                style={{ animationDelay: `${index * 0.07}s` }}
              />
            ))}
          </svg>
          <div className="brand-intro-mark">
            <svg viewBox="0 0 32 32" className="size-full">
              <rect width="32" height="32" rx="9" fill="var(--color-lime)" />
              <path
                className="brand-intro-leaf"
                d="M9.5 22.5c0-7.6 5.6-12.6 14.4-12.8-.6 8.6-5.6 13.6-12.6 13.6"
                fill="none"
                stroke="var(--color-canopy-950)"
                strokeWidth="2.4"
                strokeLinecap="round"
                pathLength={1}
              />
              <path
                className="brand-intro-stem"
                d="M9.5 23.3 16.6 16"
                stroke="var(--color-canopy-950)"
                strokeWidth="2.4"
                strokeLinecap="round"
                pathLength={1}
              />
            </svg>
          </div>
        </div>
        <p className="brand-intro-name">
          {LETTERS.map((letter, index) => (
            <span key={index} style={{ animationDelay: `${0.95 + index * 0.06}s` }}>
              {letter}
            </span>
          ))}
        </p>
        <p className="brand-intro-tagline">Ethiopia Green Opportunity Exchange</p>
        <span className="brand-intro-rule" />
      </div>
      <button
        id="brand-intro-skip"
        type="button"
        className="brand-intro-skip"
        suppressHydrationWarning
      >
        Skip intro
      </button>
      <script dangerouslySetInnerHTML={{ __html: PLAY }} />
    </>
  );
}
