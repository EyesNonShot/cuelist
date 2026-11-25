// Keeps the phone screen on while the app is open: on stage the drummer must not have to tap the screen to wake it
// up in the middle of a song. The browser drops the lock when the page is hidden, so it is taken again on return.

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

/** Returns a function that gives the lock up again. Does nothing where the API is missing (iOS Safari). */
export function keepScreenAwake(): () => void {
  let lock: WakeLockSentinelLike | undefined;
  let released = false;

  async function acquire() {
    const api = wakeLock();
    if (released || lock != null || api == null) {
      return;
    }
    if (document.visibilityState !== "visible") {
      return;
    }

    try {
      const sentinel = await api.request("screen");
      if (released) {
        void sentinel.release();
        return;
      }
      lock = sentinel;
      sentinel.addEventListener("release", () => {
        lock = undefined;
      });
    } catch {
      // The lock is refused when the page is not visible or the battery is low: not worth reporting.
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") {
      void acquire();
    }
  }

  void acquire();
  document.addEventListener("visibilitychange", onVisibilityChange);

  return () => {
    released = true;
    document.removeEventListener("visibilitychange", onVisibilityChange);
    if (lock != null) {
      void lock.release();
      lock = undefined;
    }
  };
}
