// Keeps the phone screen on while the app is open: on stage the drummer must not have to tap the screen to wake it
// up in the middle of a song.
//
// The browser drops the lock whenever it likes — on low battery, in power saving mode, and when the page goes to the
// background — and says so through the sentinel's `release` event. Waiting for the page to become visible again is not
// enough: the lock can be taken away while the page stays visible, and then the screen goes dark in the middle of a
// show. That is exactly what ALEX met, and it is why a release is followed by asking again, backing off while the
// answer stays no.
//
// The API is everywhere it is needed: Chrome 84, Safari on iOS 16.4 and later, 96% of devices. An older comment here
// claimed it was missing on iOS; that stopped being true in March 2023.

interface WakeLockSentinelLike {
  release(): Promise<void>;
  addEventListener(type: "release", listener: () => void): void;
}

interface WakeLockLike {
  request(type: "screen"): Promise<WakeLockSentinelLike>;
}

function wakeLock(): WakeLockLike | undefined {
  return (navigator as Navigator & { wakeLock?: WakeLockLike }).wakeLock;
}

/** How long to wait before asking again, and how far that wait is allowed to grow. */
const RETRY_FIRST_MS = 1000;
const RETRY_MAX_MS = 30_000;

export function keepScreenAwake(): () => void {
  let lock: WakeLockSentinelLike | undefined;
  let released = false;
  let retry: ReturnType<typeof setTimeout> | null = null;
  let wait = RETRY_FIRST_MS;

  function scheduleRetry() {
    if (released || retry != null) {
      return;
    }
    retry = setTimeout(() => {
      retry = null;
      void acquire();
    }, wait);
    wait = Math.min(wait * 2, RETRY_MAX_MS);
  }

  async function acquire() {
    const api = wakeLock();
    if (released || lock != null || api == null) {
      return;
    }
    if (document.visibilityState !== "visible") {
      // Nothing to ask for while the page is away: the browser would refuse, and the answer would say nothing about
      // whether it will agree on return.
      return;
    }

    try {
      const sentinel = await api.request("screen");
      if (released) {
        void sentinel.release();
        return;
      }
      lock = sentinel;
      wait = RETRY_FIRST_MS;
      sentinel.addEventListener("release", () => {
        lock = undefined;
        scheduleRetry();
      });
    } catch {
      // Refused: the page is not visible, or the battery is low, or the system is in a mood. On stage a dark screen
      // costs more than a timer that keeps trying, so it is asked for again a little later.
      scheduleRetry();
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") {
      wait = RETRY_FIRST_MS;
      void acquire();
    }
  }

  function onFocus() {
    void acquire();
  }

  void acquire();
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("focus", onFocus);

  return () => {
    released = true;
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("focus", onFocus);
    if (retry != null) {
      clearTimeout(retry);
      retry = null;
    }
    if (lock != null) {
      void lock.release();
      lock = undefined;
    }
  };
}
