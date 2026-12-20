/**
 * QUOI     — le robot du copilote : sa tête et ses mains quand il tient une note, et le robot
 *            couché, endormi et tout gris, quand il n'y a plus rien à faire.
 * POURQUOI — maquette du 20/12/2026 (Uriel : « Nickel, ça me plaît ») : le copilote a un visage.
 * ATTENTION — décoratif : les mots disent la même chose. Ses teintes et ses mouvements sont dans
 *            copilot.css.
 */
const LOGO = `${import.meta.env.BASE_URL}icon.png`

/** `cheers` change à chaque tâche réglée : la tête se remonte, et sa joie se rejoue. */
export function RobotAwake({ hidden, cheers }: { hidden: boolean; cheers: number }) {
  return (
    <div className={hidden ? 'copilot-robot copilot-robot--hidden' : 'copilot-robot'} aria-hidden>
      <div className="copilot-robot__head">
        <svg
          key={cheers}
          className={cheers > 0 ? 'copilot-robot__face--glad' : undefined}
          viewBox="16 6 160 130"
        >
          <defs>
            <linearGradient id="robot-head" x1="0" y1="0" x2="0" y2="1">
              <stop className="robot-stop--light" />
              <stop offset="1" className="robot-stop--shade" />
            </linearGradient>
            <linearGradient id="robot-eye" x1="0" y1="0" x2="0" y2="1">
              <stop className="robot-stop--eye-top" />
              <stop offset="1" className="robot-stop--eye-bottom" />
            </linearGradient>
          </defs>
          <path className="robot-antenna" d="M96 34V20" />
          <circle className="robot-lamp" cx="96" cy="15" r="6" />
          <rect className="robot-ear" x="20" y="62" width="18" height="32" rx="9" />
          <rect className="robot-ear" x="154" y="62" width="18" height="32" rx="9" />
          <rect
            className="robot-shell"
            x="30"
            y="32"
            width="132"
            height="102"
            rx="44"
            fill="url(#robot-head)"
          />
          <image href={LOGO} x="79" y="41" width="34" height="30" />
          <g className="robot-eyes">
            <ellipse cx="66" cy="87" rx="7.5" ry="9.5" fill="url(#robot-eye)" />
            <ellipse cx="122" cy="87" rx="7.5" ry="9.5" fill="url(#robot-eye)" />
            <circle className="robot-glint" cx="64" cy="90" r="2.5" />
            <circle className="robot-glint" cx="120" cy="90" r="2.5" />
          </g>
          <path className="robot-mouth" d="M88 97q6 5 12 0" />
        </svg>
      </div>
      <span className="copilot-robot__hand" />
      <span className="copilot-robot__hand copilot-robot__hand--right" />
    </div>
  )
}

export function RobotAsleep() {
  return (
    <svg className="copilot-sleeper" viewBox="0 0 270 156" aria-hidden="true">
      <defs>
        <linearGradient id="sleeper-head" x1="0" y1="0" x2="0" y2="1">
          <stop className="robot-stop--light" />
          <stop offset="1" className="robot-stop--shade" />
        </linearGradient>
        <linearGradient id="sleeper-body" x1="0" y1="0" x2="0" y2="1">
          <stop className="robot-stop--soft" />
          <stop offset="1" className="robot-stop--line" />
        </linearGradient>
        <radialGradient id="sleeper-shadow">
          <stop className="robot-stop--shadow" />
          <stop offset="1" className="robot-stop--clear" />
        </radialGradient>
      </defs>
      <ellipse cx="136" cy="146" rx="124" ry="9" fill="url(#sleeper-shadow)" />
      <g className="sleeper__body">
        <rect x="112" y="62" width="126" height="82" rx="41" fill="url(#sleeper-body)" />
        <path className="sleeper__seam" d="M186 63.5q16 38 0 79.5" />
      </g>
      <rect className="robot-shell" x="204" y="120" width="46" height="24" rx="12" />
      <g className="sleeper__head">
        <path className="robot-antenna" d="M96 34V20" />
        <circle className="robot-ear" cx="96" cy="15" r="6" />
        <circle className="robot-lamp sleeper__lamp" cx="96" cy="15" r="6" />
        <rect className="robot-ear" x="20" y="70" width="18" height="32" rx="9" />
        <rect className="robot-ear" x="154" y="70" width="18" height="32" rx="9" />
        <rect
          className="robot-shell"
          x="30"
          y="32"
          width="132"
          height="102"
          rx="44"
          fill="url(#sleeper-head)"
        />
        <image className="sleeper__logo" href={LOGO} x="79" y="43" width="34" height="30" />
        <path className="sleeper__eyes" d="M58 92q9 8 18 0M116 92q9 8 18 0" />
        <path className="robot-mouth" d="M90 104q6 5 12 0" />
      </g>
      <rect className="robot-shell" x="34" y="122" width="66" height="23" rx="11.5" />
      <rect className="robot-shell" x="92" y="122" width="66" height="23" rx="11.5" />
      <text className="sleeper__snore" x="172" y="48">
        z
      </text>
      <text className="sleeper__snore sleeper__snore--second" x="188" y="32">
        z
      </text>
    </svg>
  )
}
