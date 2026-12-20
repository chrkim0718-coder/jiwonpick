import rawCatalog from './catalog.json'
import rawIndex from './history/index.json'
import { archiveFiles } from './archive-files'
import { parseArchive } from './model'

// catalog.json is always the latest snapshot; history keeps one validated file per day.
const archive = parseArchive(rawCatalog, rawIndex, archiveFiles)

export const catalog = archive.latest
export const archiveDates = archive.dates
export const archiveByDate = archive.byDate
export const archiveList = archive.dates.map(date => archive.byDate[date])
