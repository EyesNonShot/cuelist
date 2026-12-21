import { createSignal, onMount } from "solid-js";
import { Playback } from "./Components/Control/Playback";
import { Regions } from "./Components/Control/Regions";
import { ReaperProvider } from "./Data/Context";
import { keepScreenAwake } from "./wakelock";

// The transport is asked about ten times a second so the progress bar and the time left move smoothly; the songs
// and the setlist change rarely, so once every four seconds is enough. Markers are not asked for at all: on stage
// only whole songs matter.
const SUBSCRIPTIONS = [
  { request: "TRANSPORT", interval: 100 },
  // Two seconds, not the hundred the transport gets: a soloed track is a standing fault, not a moving picture, and the
  // answer carries every track in the project.
  { request: "TRACK", interval: 2000 },
  { request: "REGION", interval: 4000 },
  { request: "GET/PROJEXTSTATE/BANDUI/regions", interval: 4000 },
  { request: "GET/PROJEXTSTATE/BANDUI/blockStarts", interval: 4000 },
  { request: "GET/PROJEXTSTATE/BANDUI/blockNames", interval: 4000 },
];

function App() {
  // On stage the screen must not go dark between songs; the lock is given back when the app closes.
  onMount(() => keepScreenAwake());

  /*
   * Whether the setlist editor is open. It lives here because it decides the layout: with the editor open the
   * transport goes away and the room it took goes to the list, which is what ALEX asked for after the keyboard ate
   * the search results on a phone. Rearranging the programme is not done with the transport in reach anyway.
   */
  const [editing, setEditing] = createSignal(false);

  return (
    <ReaperProvider interval={50} subscriptions={SUBSCRIPTIONS}>
      <div class="flex h-full flex-col bg-gray-900 text-gray-100">
        <Playback editing={editing()} />

        <main class="safe-bottom grow overflow-y-scroll overscroll-contain">
          <div class="mx-auto w-full max-w-md p-2">
            <Regions editing={editing()} onEditingChange={setEditing} />
          </div>
        </main>
      </div>
    </ReaperProvider>
  );
}

export default App;
