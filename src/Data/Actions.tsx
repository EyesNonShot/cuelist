interface PlayAction {
  type: "Play";
}

interface PauseAction {
  type: "Pause";
}

interface StopAction {
  type: "Stop";
}

interface MoveAction {
  type: "Move";
  pos?: number;
  start: number;
  end: number;
}

interface ToggleRepeatAction {
  type: "ToggleRepeat";
}

interface SetRegionsMetaAction {
  type: "SetRegionsMeta";
  value: string;
}

export type Action =
  | PlayAction
  | PauseAction
  | StopAction
  | MoveAction
  | ToggleRepeatAction
  | SetRegionsMetaAction;

/**
 * Collapses the actions queued between two flushes: a quick series of taps on the transport must send one command,
 * not a burst, and only the last jump matters.
 */
export function reduceActions(actions: Action[]): Action[] {
  const last = new Map<Action["type"], Action>();
  const others: Action[] = [];

  for (const action of actions) {
    switch (action.type) {
      case "Play":
      case "Pause":
      case "Stop":
      case "Move":
      case "SetRegionsMeta":
        last.set(action.type, action);
        break;
      case "ToggleRepeat":
        others.push(action);
        break;
    }
  }

  return [...last.values(), ...others];
}

export function actionsToCommands(actions: Action[]): string {
  const commands: string[] = [];

  for (const action of actions) {
    switch (action.type) {
      case "Play":
        commands.push("1007;TRANSPORT");
        break;
      case "Pause":
        commands.push("1008;TRANSPORT");
        break;
      case "Stop":
        commands.push("40667;TRANSPORT");
        break;
      case "ToggleRepeat":
        commands.push("1068;TRANSPORT");
        break;
      case "Move":
        commands.push(
          action.pos == null
            ? `SET/POS/${action.end};40626;SET/POS/${action.start};40625;TRANSPORT`
            : `SET/POS/${action.end};40626;SET/POS/${action.start};40625;SET/POS/${action.pos};TRANSPORT`,
        );
        break;
      case "SetRegionsMeta":
        commands.push(`SET/PROJEXTSTATE/BANDUI/regions/${action.value}`);
        break;
    }
  }

  return commands.join(";");
}
