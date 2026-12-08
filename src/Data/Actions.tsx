interface PlayAction {
  type: "Play";
  /**
   * The song to start from its beginning. On stage a song either plays to the end or starts over, so pressing play
   * always means "this song, from the top", and the time selection is set to the song so REAPER stops at its end.
   */
  region?: { start: number; end: number };
}

interface StopAction {
  type: "Stop";
  /** Where to leave the cursor: REAPER's own stop returns it to where playback started, which may be mid-song. */
  rewindTo?: number;
}

interface MoveAction {
  type: "Move";
  start: number;
  end: number;
}

interface SetRegionsMetaAction {
  type: "SetRegionsMeta";
  value: string;
}

interface SetBlocksAction {
  type: "SetBlocks";
  /** The songs that begin a block, as region ids in setlist order. */
  starts: string;
  /** `<region id>=<name>` pairs, for the blocks that were renamed. */
  names: string;
}

interface SaveProjectAction {
  type: "SaveProject";
}

/**
 * There is no repeat here on purpose: it has no place on a stage, where a song either plays to its end or is stopped.
 * The app only shows that REAPER has it switched on, because then the song will not stop by itself.
 */
export type Action =
  | PlayAction
  | StopAction
  | MoveAction
  | SetRegionsMetaAction
  | SetBlocksAction
  | SaveProjectAction;

/**
 * Actions that set the state of the transport rather than describe a position, so sending one late is worse than not
 * sending it at all: a song starting twenty seconds after the drummer pressed play, in the middle of the next song,
 * is a mistake on stage. Choosing a song or storing the setlist can wait as long as it takes, because repeating them
 * ends in the same state.
 */
export function isPerishable(action: Action): boolean {
  return action.type === "Play" || action.type === "Stop";
}

/**
 * Collapses the actions queued between two flushes: a quick series of taps on the transport must send one command,
 * not a burst, and only the last jump matters. Play and stop are different kinds and both survive, in the order they
 * were pressed, so the last thing the drummer asked for is the state the transport ends up in.
 */
export function reduceActions(actions: Action[]): Action[] {
  const last = new Map<Action["type"], Action>();

  for (const action of actions) {
    last.set(action.type, action);
  }

  return [...last.values()];
}

/** Selects the song and puts the cursor at its start: the selection is what makes REAPER stop at the song's end. */
function selectRegion({ start, end }: { start: number; end: number }): string {
  return `SET/POS/${end};40626;SET/POS/${start};40625`;
}

export function actionsToCommands(actions: Action[]): string {
  const commands: string[] = [];

  for (const action of actions) {
    switch (action.type) {
      case "Play":
        commands.push(
          action.region == null
            ? "1007;TRANSPORT"
            : `${selectRegion(action.region)};1007;TRANSPORT`,
        );
        break;
      case "Stop":
        commands.push(
          action.rewindTo == null
            ? "40667;TRANSPORT"
            : `40667;SET/POS/${action.rewindTo};TRANSPORT`,
        );
        break;
      case "Move":
        commands.push(`${selectRegion(action)};TRANSPORT`);
        break;
      case "SetRegionsMeta":
        commands.push(`SET/PROJEXTSTATE/BANDUI/regions/${action.value}`);
        break;
      case "SetBlocks":
        // Two keys in one request: the blocks are read back as a whole, so they are written as a whole.
        commands.push(
          `SET/PROJEXTSTATE/BANDUI/blockStarts/${action.starts}`,
          `SET/PROJEXTSTATE/BANDUI/blockNames/${action.names}`,
        );
        break;
      case "SaveProject":
        // 40026 is REAPER's own "Save project". The setlist only reaches the .RPP when the project is saved, and a
        // laptop that dies before that takes the evening's programme with it.
        commands.push("40026");
        break;
    }
  }

  return commands.join(";");
}
