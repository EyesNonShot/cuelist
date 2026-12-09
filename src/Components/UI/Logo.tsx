/**
 * The app's own mark: the same dark rounded square, play triangle and progress bar that `scripts/make-icons.py` draws
 * for the phone home screen. Drawn here as an inline SVG rather than carried as a PNG, because the app is delivered as
 * a single file and an icon file would be a second request; the geometry and the colours mirror the Python script, and
 * if the icon ever changes, both places need the change.
 */
export function Logo(p: { class?: string }) {
  return (
    <svg
      class={p.class}
      viewBox="0 0 512 512"
      role="img"
      aria-label="CueList"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="23" y="23" width="466" height="466" rx="113" fill="#111827" />
      <polygon points="179,138 179,323 333,230" fill="#ffffff" />
      <rect x="113" y="379" width="286" height="38" rx="19" fill="#374151" />
      <rect x="113" y="379" width="178" height="38" rx="19" fill="#10b981" />
    </svg>
  );
}
