import type { APIRequestContext } from "@playwright/test";

export interface MockRegion {
  id: number;
  name: string;
  start: number;
  end: number;
  color: number;
}

export interface MockState {
  playState: number;
  position: number;
  editCursor: number;
  repeat: boolean;
  regions: MockRegion[];
  /** Project state written by the UI, keyed `section/key`, e.g. `BANDUI/regions`. */
  extState: Record<string, string>;
  commands: string[];
}

export async function reset(request: APIRequestContext) {
  await request.post("/_mock/reset");
}

export async function mockState(
  request: APIRequestContext,
): Promise<MockState> {
  return (await request.get("/_mock/state")).json();
}

/** Sends commands to the mock as if REAPER was operated elsewhere. */
export async function reaper(request: APIRequestContext, commands: string) {
  await request.get(`/_/${commands}`);
}

/** The setlist as it is stored in the project: `1<id>` for a song that is played, `0<id>` for a skipped one. */
export async function setlist(request: APIRequestContext): Promise<string> {
  return (await mockState(request)).extState["BANDUI/regions"] ?? "";
}
