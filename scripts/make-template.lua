-- Builds the example project for the manual: three songs as regions with their parts, two playback tracks and a
-- click track, and the instructions in the project notes.
--
-- Run it through REAPER itself, which writes the project in its own canonical format:
--
--   reaper.exe -nosplash "<project folder>\templates\Playback-Template.RPP" "<project folder>\scripts\make-template.lua"
--
-- REAPER opens the seed project, this script fills it in, saves it and quits. The report it writes is read back by
-- the caller; it exists because REAPER has no console to print to.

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

local SONGS = {
  { name = "Песня 1", length = 150, color = { 59, 130, 246 } },
  { name = "Песня 2", length = 170, color = { 16, 185, 129 } },
  { name = "Песня 3", length = 140, color = { 245, 158, 11 } },
}

local PARTS = {
  { name = "Intro", at = 0 },
  { name = "Verse", at = 0.25 },
  { name = "Chorus", at = 0.55 },
  { name = "Outro", at = 0.88 },
}

local TRACKS = { "CLICK", "PB 1", "PB 2" }

local GAP = 20 -- seconds between songs

local NOTES = [[Этот проект — пример разметки для приложения Playback Control.

ЧТО ЗДЕСЬ ЕСТЬ
• Три песни размечены регионами: имя региона = название песни в треклисте приложения.
• Внутри каждой песни стоят маркеры частей (Intro, Verse, Chorus, Outro) — по ним работают кнопки
  «предыдущая часть» и «следующая часть».
• Дорожки CLICK, PB 1, PB 2 — пустые: вставьте на них свои файлы (клик и плейбэки).

ЧТО СДЕЛАТЬ ДАЛЬШЕ
1. Замените примеры своими песнями: переименуйте регионы, растяните их на реальную длину,
   поставьте свои маркеры.
2. Загрузите клик и плейбэки на дорожки.
3. Включите Preferences → Audio → Playback → «Stop playback at end of loop if repeat is disabled»
   и держите Repeat выключенным — тогда REAPER остановится сам в конце песни.
4. Соберите порядок песен в приложении (кнопка «Редактировать») и сохраните проект —
   порядок и выключенные песни хранятся в проекте (PROJEXTSTATE → BANDUI/regions).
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
  for _, song in ipairs(SONGS) do
    local color = reaper.ColorToNative(song.color[1], song.color[2], song.color[3]) | 0x1000000
    local id = reaper.AddProjectMarker2(0, true, position, position + song.length, song.name, -1, color)
    if id == 0 then
      report[#report + 1] = "не удалось создать регион " .. song.name
    end

    for _, part in ipairs(PARTS) do
      local at = position + song.length * part.at
      reaper.AddProjectMarker2(0, false, at, 0, part.name, -1, 0)
    end

    report[#report + 1] = string.format(
      "%s: %d–%d c, id=%d",
      song.name,
      math.floor(position),
      math.floor(position + song.length),
      id
    )
    position = position + song.length + GAP
  end

  local ok = reaper.GetSetProjectNotes(0, true, NOTES)
  if not ok then
    report[#report + 1] = "не удалось записать заметки проекта"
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
