-- Builds the example project that ships with the app: ten songs as regions of different lengths and colours, two
-- blocks marked in the project state, three playback tracks, and the instructions in the project notes.
--
-- Run it through REAPER itself, which writes the project in its own canonical format:
--
--   reaper.exe -nosplash "<project folder>\templates\Playback-Template.RPP" "<project folder>\scripts\make-template.lua"
--
-- REAPER opens the seed project, this script fills it in, saves it and quits. The report it writes is read back by
-- the caller; it exists because REAPER has no console to print to.
--
-- The published example is read-only (pack-release.mjs sets the flag on the packed copy), so this script clears the
-- attribute before saving: without that the save would open REAPER's "Save Project" dialog and wait for a person.
-- After rebuilding, put the attribute back on the repository file:
--
--   attrib +R "<project folder>\templates\Playback-Template.RPP"

-- Both paths are worked out from where this script lives, so it works from any folder and on any machine. REAPER
-- reports only the file name of the project and the project's media folder, so the script's own path is the reliable
-- source; the media folder is the fallback if a REAPER build hides debug information.
local function project_root()
  local ok, source = pcall(function()
    return debug.getinfo(1, "S").source
  end)

  if ok and type(source) == "string" and source ~= "" then
    local scripts_dir = source:gsub("^@", ""):gsub("\\", "/"):match("^(.*)/[^/]*$")
    local root = scripts_dir and scripts_dir:match("^(.*)/[^/]*$")
    if root ~= nil and root ~= "" then
      return root
    end
  end

  local media = (reaper.GetProjectPath("") or ""):gsub("\\", "/")
  local templates_dir = media:match("^(.*)/[^/]*$")
  return templates_dir and templates_dir:match("^(.*)/[^/]*$")
end

local ROOT = project_root()
local TEMPLATES = ROOT and (ROOT .. "/templates")
local REPORT = (TEMPLATES or os.getenv("TEMP") or "/tmp") .. "/build-report.txt"

-- The script rewrites the project it was opened with, whatever it is called.
local PROJECT_FILE = reaper.GetProjectName(0, ""):gsub("\\", "/")
local PROJECT_NAME = PROJECT_FILE:match("([^/]+)$") or PROJECT_FILE
local TARGET = TEMPLATES and (TEMPLATES .. "/" .. PROJECT_NAME)

-- Ten songs of different lengths, so the timing in the setlist header has something to add up, and ten different
-- colours, so the example is easy to tell apart in REAPER. The lengths are what a band setlist runs at; the total is
-- 35:10, and the blocks come out at 12:40 and 22:30.
local SONGS = {
  { name = "Песня 1", length = 155, color = { 59, 130, 246 } },
  { name = "Песня 2", length = 190, color = { 16, 185, 129 } },
  { name = "Песня 3", length = 245, color = { 245, 158, 11 } },
  { name = "Песня 4", length = 170, color = { 139, 92, 246 } },
  { name = "Песня 5", length = 205, color = { 236, 72, 153 } },
  { name = "Песня 6", length = 280, color = { 14, 165, 233 } },
  { name = "Песня 7", length = 135, color = { 132, 204, 22 } },
  { name = "Песня 8", length = 235, color = { 249, 115, 22 } },
  { name = "Песня 9", length = 310, color = { 20, 184, 166 } },
  { name = "Песня 10", length = 185, color = { 217, 70, 239 } },
}

-- Blocks are marked by the number of the song that opens them: the fourth song ends the first block, the fifth opens
-- the second, so the two blocks hold four songs and six.
local BLOCK_STARTS = { 1, 5 }

local TRACKS = { "CLICK", "PB 1", "PB 2" }

local GAP = 20 -- seconds between songs

-- The songs are named here rather than in a list, so the notes can count them and not drift apart from the list.
local SONG_COUNT = tostring(#SONGS)

local NOTES = [[Этот проект — пример разметки для приложения CueList.

ВАЖНО
Этот файл защищён от записи — так и задумано. Чтобы сохранить свою программу, сохраните проект под своим именем:
Ctrl+S → «Сохранить как». Правки в самом файле примера не сохранятся.

ЧТО ЗДЕСЬ ЕСТЬ
• ]] .. SONG_COUNT .. [[ песен размечены регионами: имя региона = название песни в треклисте приложения.
• Регионы разной длины и цвета — чтобы было видно, что хронометраж и оформление берутся прямо из проекта.
• Отделения помечены в самом проекте: первые четыре песни — первое отделение, остальные шесть — второе.
  В REAPER отделений не видно и знать о них он не должен; они показываются только в приложении.
• Дорожки CLICK, PB 1, PB 2 пустые: вставьте на них свои файлы (клик и плейбэки).
• Маркеров внутри песен нет намеренно: в концертной версии части песни не используются.

ЧТО СДЕЛАТЬ ДАЛЬШЕ
1. Замените примеры своими песнями: переименуйте регионы, растяните их на настоящую длину.
2. Загрузите клик и плейбэки на дорожки.
3. Включите Preferences → Audio → Playback → «Stop playback at end of loop if repeat is disabled»
   и держите Repeat выключенным — тогда REAPER остановится сам в конце песни.
4. Соберите порядок песен в приложении (кнопка «Редактировать») и сохраните проект: порядок, выключенные
   песни и отделения хранятся в проекте (PROJEXTSTATE → BANDUI/...).
]]

local function set_track_name(index, name)
  local track = reaper.GetTrack(0, index)
  if track == nil then
    return false
  end
  reaper.GetSetMediaTrackInfo_String(track, "P_NAME", name, true)
  return true
end

local function build()
  local report = {}

  -- Start from an empty project, so running this again on an already built template gives the same result.
  -- This is safe because the project is saved by its explicit path below: without a file name REAPER would open a
  -- Save As dialog and wait for a person.
  reaper.Main_OnCommand(40023, 0) -- File: New project
  reaper.Main_OnCommand(40031, 0) -- Transport: Stop

  reaper.SetCurrentBPM(0, 120, false)
  reaper.GetSet_LoopTimeRange(true, false, 0, 0, false)

  for i = 0, #TRACKS - 1 do
    reaper.InsertTrackAtIndex(i, true)
  end
  for i, name in ipairs(TRACKS) do
    if not set_track_name(i - 1, name) then
      report[#report + 1] = "не удалось переименовать дорожку " .. name
    end
  end

  local position = 0
  local ids = {}
  for index, song in ipairs(SONGS) do
    local color = reaper.ColorToNative(song.color[1], song.color[2], song.color[3]) | 0x1000000
    local id = reaper.AddProjectMarker2(0, true, position, position + song.length, song.name, -1, color)
    if id == 0 then
      report[#report + 1] = "не удалось создать регион " .. song.name
    end
    ids[index] = id

    report[#report + 1] = string.format(
      "%s: %d–%d c, id=%d",
      song.name,
      math.floor(position),
      math.floor(position + song.length),
      id
    )
    position = position + song.length + GAP
  end

  -- The blocks. No names are written on purpose: the app shows a nameless block as "Блок 1" and "Блок 2", so the
  -- first person to use the template sees what a block looks like and types their own name instead of deleting ours.
  local block_starts = {}
  for _, index in ipairs(BLOCK_STARTS) do
    local id = ids[index]
    if id ~= nil and id ~= 0 then
      block_starts[#block_starts + 1] = tostring(id)
    end
  end
  reaper.SetProjExtState(0, "BANDUI", "blockStarts", table.concat(block_starts, ","))
  report[#report + 1] = "отделения начинаются с песен: " .. table.concat(block_starts, ",")

  local ok = reaper.GetSetProjectNotes(0, true, NOTES)
  if not ok then
    report[#report + 1] = "не удалось записать заметки проекта"
  end

  -- The published file is read-only, so clear the attribute first: otherwise saving it would open REAPER's
  -- "Save Project" dialog and wait for a person who is not there.
  if TARGET ~= nil then
    os.execute('attrib -R "' .. TARGET:gsub("/", "\\") .. '"')
  end

  -- Saving to the explicit path: without a file name REAPER would open a Save As dialog and wait for a person.
  if TARGET == nil then
    report[#report + 1] = "не удалось определить папку проекта: запустите скрипт из папки scripts репозитория"
  else
    reaper.Main_SaveProjectEx(0, TARGET, 0)

    -- REAPER 7.82 answers this call with false even when it writes the file, so the result is checked on disk.
    local saved = io.open(TARGET, "r")
    if saved ~= nil then
      local size = saved:seek("end")
      saved:close()
      report[#report + 1] = string.format("проект записан: %s (%d байт)", TARGET, size)
    else
      report[#report + 1] = "проект НЕ записан: " .. TARGET
    end
  end

  local total, markers, regions = reaper.CountProjectMarkers(0)
  report[#report + 1] = string.format(
    "маркеров и регионов: %d, из них регионов: %d, маркеров: %d, дорожек: %d",
    total,
    regions,
    markers,
    reaper.CountTracks(0)
  )

  local file = io.open(REPORT, "w")
  if file ~= nil then
    file:write(table.concat(report, "\n"))
    file:close()
  end

  reaper.Main_OnCommand(40004, 0) -- File: Quit REAPER
end

local frames = 0
local function loop()
  frames = frames + 1
  -- Give REAPER a moment to finish opening the seed project before it is replaced.
  if frames < 20 then
    reaper.defer(loop)
    return
  end
  build()
end

reaper.defer(loop)
