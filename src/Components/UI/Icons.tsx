// Heroicons (MIT, https://heroicons.com), inlined so the built file stays a single HTML.

function Icon(p: { class?: string; d: string }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      class={p.class ?? "h-6 w-6"}
    >
      <path d={p.d} stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

interface IconProps {
  class?: string;
}

const Play = (p: IconProps = {}) => (
  <Icon
    class={p.class}
    d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z"
  />
);

const Pause = (p: IconProps = {}) => (
  <Icon class={p.class} d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
);

const Stop = (p: IconProps = {}) => (
  <Icon
    class={p.class}
    d="M5.25 7.5A2.25 2.25 0 017.5 5.25h9a2.25 2.25 0 012.25 2.25v9a2.25 2.25 0 01-2.25 2.25h-9a2.25 2.25 0 01-2.25-2.25v-9z"
  />
);

const Repeat = (p: IconProps = {}) => (
  <Icon
    class={p.class}
    d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
  />
);

const Checked = (p: IconProps = {}) => (
  <Icon
    class={p.class}
    d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
  />
);

const Down = (p: IconProps = {}) => (
  <Icon class={p.class} d="m19.5 8.25-7.5 7.5-7.5-7.5" />
);

const Up = (p: IconProps = {}) => (
  <Icon class={p.class} d="m4.5 15.75 7.5-7.5 7.5 7.5" />
);

const Left = (p: IconProps = {}) => (
  <Icon class={p.class} d="M15.75 19.5 8.25 12l7.5-7.5" />
);

const Right = (p: IconProps = {}) => (
  <Icon class={p.class} d="m8.25 4.5 7.5 7.5-7.5 7.5" />
);

export const Icons = {
  Play,
  Pause,
  Stop,
  Repeat,
  Checked,
  Down,
  Up,
  Left,
  Right,
};
