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

/**
 * The marks of other people's projects, and they are solid rather than stroked: a brand mark is a shape, not an outline.
 * These two are the marks Telegram and GitHub publish, used here to point at this project's own bot and repository.
 */
function BrandMark(p: { class?: string; d: string }) {
  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
      class={p.class ?? "h-6 w-6"}
    >
      <path d={p.d} />
    </svg>
  );
}

export const TelegramIcon = (p: IconProps = {}) => (
  <BrandMark
    class={p.class}
    d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
  />
);

export const GitHubIcon = (p: IconProps = {}) => (
  <BrandMark
    class={p.class}
    d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
  />
);

/** The envelope keeps the outline style of the icons above: there is no such thing as an email brand. */
export const MailIcon = (p: IconProps = {}) => (
  <Icon
    class={p.class}
    d="M3.75 6.75h16.5v10.5H3.75zM3.75 7.5 12 13.5l8.25-6"
  />
);
