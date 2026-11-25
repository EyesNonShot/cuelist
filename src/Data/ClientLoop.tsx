import {
  type Action,
  actionsToCommands,
  isPerishable,
  reduceActions,
} from "./Actions";

// A command may not hang the queue for long: the drummer has to see whether the tap landed.
const COMMAND_TIMEOUT_MS = 4000;
// How long a transport command stays worth sending. Past this it is thrown away and the drummer is told to press
// again: a song that starts twenty seconds after the tap is worse on stage than a song that does not start.
const COMMAND_TTL_MS = 2000;
// REAPER starts answering its web interface before it has finished loading the project — measured, about half a second
// before its songs are there — and the load wipes whatever arrived in that window. Nothing is sent until the songs come
// back, which is the sign the project is there. This is the long stop, for a project that simply has no named regions,
// so that a press still gets through in the end.
const PROJECT_LOAD_GRACE_MS = 20_000;
// Polling gives up sooner: a missed round is harmless, the next one is 50 ms away.
const POLL_TIMEOUT_MS = 2000;
// While the screen is locked or another app is in front there is nothing to show, so the phone stops asking
// REAPER about the transport: the radio stays quiet and the battery lasts the whole show.
const HIDDEN_INTERVAL_MS = 1000;

interface Subscription {
  subscribe(request: string, interval: number): () => void;
  run(action: Action, optimistic: boolean): void;
  /** Told by the app whether the project is loaded — that is, whether REAPER has answered with its songs. */
  setProjectReady(ready: boolean): void;
}

export interface ClientCallbacks {
  onReply(data: string): void;
  /** Called on every request: false on a failure, true once REAPER answers again. */
  onStatus(online: boolean): void;
  /** Called when transport commands were thrown away because they had waited too long to be worth sending. */
  onExpired(count: number): void;
}

/**
 * One `/_/` request, aborted if REAPER does not answer in time, and `undefined` whenever it did not go through —
 * a phone that lost the Wi-Fi, a closed port and a timeout all reach the caller the same way. Never cached: the
 * reply is live state.
 */
async function request(
  command: string,
  timeoutMs: number,
): Promise<string | undefined> {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), timeoutMs);

  try {
    const response = await fetch(`/_/${command}`, {
      signal: abort.signal,
      cache: "no-store",
    });
    return response.ok ? await response.text() : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Talks to REAPER's web interface: sends the actions that piled up and asks about the transport and the setlist on
 * their own intervals.
 *
 * The loop is written never to stop: a failed request, a phone that went to sleep or a REAPER that was restarted all
 * end in the next round being scheduled anyway, and a command that did not get through stays in the queue and is sent
 * again, so a tap on stage is not lost to a network hiccup. Transport commands, though, have a shelf life: what the
 * drummer pressed has to happen now or not at all, and the app says so.
 */
export function initializeClient(
  interval: number,
  callbacks: ClientCallbacks,
): [Subscription, () => void] {
  let unmount = false;
  let ignoreResults = false;
  let delaySubscriptions: number | undefined;

  const subscriptions: [string, number, number][] = [];
  /** Queued actions with the moment they were queued, so the perishable ones can be let go of. */
  const actionQueue: { action: Action; queuedAt: number }[] = [];
  /** False until REAPER has answered with the songs of a loaded project; see PROJECT_LOAD_GRACE_MS. */
  let projectReady = false;
  let heldSince = Date.now();
  /** Whether the last request got through, to notice the moment the connection comes back. */
  let wasOnline = true;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** True while a round is either in flight or waiting for its timer, so rounds never overlap or multiply. */
  let scheduled = false;
  let promises = Promise.resolve();

  function report(ok: boolean) {
    if (!ok) {
      // Losing the connection means the project may well be reloading behind it: nothing is sent until its songs are
      // back, and the long stop starts now.
      setProjectReady(false);
    } else if (!wasOnline) {
      // Back after a gap: the long stop for the commands that waited starts now, not when REAPER went quiet — measured,
      // a project answers its web interface about half a second before it has any songs in it, and a command sent in
      // that window is wiped by the load.
      heldSince = Date.now();

      // And ask about everything at once instead of waiting for each subscription's own turn, so the songs are known
      // again — and the commands that were waiting for them can go — within a moment rather than within the four
      // seconds the setlist is polled on.
      for (const sub of subscriptions) {
        sub[2] = heldSince;
      }
    }

    wasOnline = ok;

    if (!unmount) {
      callbacks.onStatus(ok);
    }
  }

  function visible() {
    return (
      typeof document === "undefined" || document.visibilityState === "visible"
    );
  }

  function schedule(delay: number) {
    if (unmount || scheduled) {
      return;
    }

    scheduled = true;
    timer = setTimeout(() => {
      scheduled = false;
      promises = promises.then(() => round());
    }, delay);
  }

  /** Coming back to the app refreshes it at once instead of waiting for the next round. */
  function onVisibilityChange() {
    if (!visible()) {
      return;
    }

    if (timer !== undefined) {
      clearTimeout(timer);
    }
    scheduled = false;
    schedule(0);
  }

  document.addEventListener("visibilitychange", onVisibilityChange);

  async function flushActions() {
    if (actionQueue.length === 0) {
      return;
    }

    const now = Date.now();
    const batch = actionQueue.splice(0, actionQueue.length);
    // Transport commands that waited too long are let go of here, before they are sent, and the drummer is told. This
    // happens whether or not the connection is there: the drummer has to learn that his press did not land while it
    // still matters, not when the Wi-Fi comes back.
    const worthSending = batch.filter(
      (item) =>
        !isPerishable(item.action) || now - item.queuedAt <= COMMAND_TTL_MS,
    );
    const expired = batch.length - worthSending.length;
    if (expired > 0) {
      callbacks.onExpired(expired);
    }

    if (worthSending.length === 0) {
      ignoreResults = false;
      return;
    }

    if (!wasOnline) {
      // The connection was down a moment ago, so this round is the one that finds out whether it is back: the flush
      // runs before the poll, and sending here would be sending into a REAPER that may be loading its project right
      // now. Nothing goes until the next round, when the app knows what it is talking to.
      actionQueue.unshift(...worthSending);
      return;
    }

    if (!projectReady && now - heldSince < PROJECT_LOAD_GRACE_MS) {
      // The project is still being loaded: sending now would only be wiped by the load. Polling carries on, which is
      // how the app finds out that the songs are there.
      actionQueue.unshift(...worthSending);
      return;
    }

    const command = actionsToCommands(
      reduceActions(worthSending.map((item) => item.action)),
    );

    if (command === "") {
      ignoreResults = false;
      return;
    }

    const text = await request(command, COMMAND_TIMEOUT_MS);
    if (text == null) {
      // Put the batch back in front of anything newer, so the next round sends it again — the perishable ones only
      // until their shelf life runs out, which the next round checks.
      actionQueue.unshift(...worthSending);
      throw new Error("The command did not reach REAPER");
    }

    ignoreResults = false;
    delaySubscriptions = Date.now() + 50;
    report(true);
    callbacks.onReply(text);
  }

  async function pollSubscriptions() {
    let commands = "";
    const now = Date.now();

    if (delaySubscriptions == null || now > delaySubscriptions) {
      delaySubscriptions = undefined;
      for (const sub of subscriptions) {
        if (now > sub[2]) {
          sub[2] = now + sub[1];
          commands += `;${sub[0]}`;
        }
      }
    }

    if (commands === "") {
      return;
    }

    const text = await request(commands, POLL_TIMEOUT_MS);
    if (text == null) {
      throw new Error("REAPER did not answer");
    }

    report(true);
    if (!ignoreResults) {
      callbacks.onReply(text);
    }
  }

  async function round() {
    try {
      // A command is sent even while the page is hidden: it may be a tap that is being retried. Only the polling
      // stops, because nobody is looking at the screen.
      await flushActions();
      if (visible()) {
        await pollSubscriptions();
      }
    } catch {
      report(false);
    } finally {
      schedule(visible() ? interval : HIDDEN_INTERVAL_MS);
    }
  }

  function subscribe(request: string, interval: number) {
    if (request === "") {
      return () => {};
    }

    const subscription: [string, number, number] = [
      request,
      interval,
      Date.now(),
    ];
    subscriptions.push(subscription);
    return () => {
      subscriptions.splice(subscriptions.indexOf(subscription), 1);
    };
  }

  function run(action: Action, optimistic: boolean) {
    if (optimistic) {
      ignoreResults = true;
    }

    actionQueue.push({ action, queuedAt: Date.now() });
  }

  function setProjectReady(ready: boolean) {
    if (ready === projectReady) {
      return;
    }

    projectReady = ready;
    if (!ready) {
      heldSince = Date.now();
    }
  }

  promises = round();

  return [
    {
      run,
      subscribe,
      setProjectReady,
    },
    () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      document.removeEventListener("visibilitychange", onVisibilityChange);
      scheduled = true;
      ignoreResults = true;
      unmount = true;
    },
  ];
}
