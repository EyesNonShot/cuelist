// A zip whose bytes depend on nothing but the names and the contents of the files that go into it.
//
// `tar -a` was used before, and it packs whatever the machine happens to think: the owner, the permission bits, the
// moment each file was copied, and the order the directory listing came back in. Two runs on the same machine already
// produced different archives, and a Windows build and the Linux build in CI produced different ones again — the
// release on GitHub and the download on the site were not the same file. ALEX asked for them to match to the byte, so
// the archive is written here, where every one of those is decided by this file and by nothing else.
//
// Entries are stored rather than deflated. Deflate output depends on the zlib that happens to be linked in, and the
// same Node release is not a promise about that. An archive that is the same everywhere is worth more than an archive
// half the size: on this release it costs about 160 KB.

import { writeFileSync } from "node:fs";
import { crc32 } from "node:zlib";

const UTF8_NAMES = 0x0800;
const STORE = 0;

/** A zip timestamp is a pair of 16-bit MS-DOS fields, and its clock has two-second resolution. */
function dosStamp(date) {
  return {
    time:
      (date.getUTCHours() << 11) |
      (date.getUTCMinutes() << 5) |
      (date.getUTCSeconds() >> 1),
    day:
      ((date.getUTCFullYear() - 1980) << 9) |
      ((date.getUTCMonth() + 1) << 5) |
      date.getUTCDate(),
  };
}

/**
 * Writes a zip holding the given entries.
 *
 * @param {string} path where to write it
 * @param {{ name: string, data: Buffer, mode?: number }[]} entries files, and directories as names ending in "/"
 * @param {Date} stamp the moment written into every entry
 */
export function writeZip(path, entries, stamp) {
  const { time, day } = dosStamp(stamp);
  const sorted = [...entries].sort((a, b) => (a.name < b.name ? -1 : 1));

  const chunks = [];
  const directory = [];
  let offset = 0;

  for (const entry of sorted) {
    const name = Buffer.from(entry.name, "utf8");
    const data = entry.data;
    const isDirectory = entry.name.endsWith("/");
    const mode = entry.mode ?? (isDirectory ? 0o755 : 0o644);
    const sum = isDirectory ? 0 : crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(UTF8_NAMES, 6);
    local.writeUInt16LE(STORE, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(sum, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);

    chunks.push(local, name, data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    // "Made by" is a Unix system with a file mode in the external attributes, which is how the read-only flag on the
    // example project survives the trip.
    central.writeUInt16LE(0x031e, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(UTF8_NAMES, 8);
    central.writeUInt16LE(STORE, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(sum, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE((mode << 16) >>> 0, 38);
    central.writeUInt32LE(offset, 42);

    directory.push(central, name);
    offset += local.length + name.length + data.length;
  }

  const centralBuffer = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(sorted.length, 8);
  end.writeUInt16LE(sorted.length, 10);
  end.writeUInt32LE(centralBuffer.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  writeFileSync(path, Buffer.concat([...chunks, centralBuffer, end]));
}
