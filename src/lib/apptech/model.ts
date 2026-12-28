// Pure utilities shared by the public page, JSON endpoint, import validator and tests.
export const GROUPS = ['base', 'times', 'day', 'repeat', 'unpriced'] as const
export type Group = typeof GROUPS[number]
export const CATEGORIES = ['daily-click','earlier-event','additional-ad','timed','daily-visit','live','weekly','monthly','random','alternate'] as const
export type Category = typeof CATEGORIES[number]
const groupCategories: Record<Group,readonly Category[]> = {base:['daily-click','earlier-event','additional-ad'],times:['timed'],day:['daily-visit','live'],repeat:['weekly','monthly'],unpriced:['random','alternate']}
export type Mission = {
  id: string; title: string; url: string; group: Group; category: Category; pointsMax: number | null; note: string;
  eventId?: string; opensAt?: string; expiresAt?: string; cycle?: 'weekly' | 'monthly';
  alternateFor?: string; pointsOther?: number; platform?: 'mobile' | 'desktop' | 'all'; sourceRefs?: number[]; inactive?: boolean
}
export type Catalog = { version: 1; date: string; updatedAt: string; timezone: 'Asia/Seoul'; sources: { name: string; url: string }[]; missions: Mission[] }
export type SnapshotStatus = 'upcoming' | 'today' | 'stale'
export type Completion = Record<string, string[]>
const isoDate = /^(\d{4})-(\d{2})-(\d{2})$/
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/
const idPattern = /^[a-z0-9][a-z0-9-]{0,79}$/
const PAY_PATHS: Record<string, RegExp> = {
  'campaign2.naver.com': /^\/npay\/(v2\/click-point|branddraw)\/$/,
  'ofw.adison.co': /^\/u\/naverpay\/ads\/\d+$/,
  'home.pay.naver.com': /^\/$/,
  'external-token.pay.naver.com': /^\/entry\/pincrux$/,
  'mycar.naver.com': /^\/$/,
  'point.pay.naver.com': /^\/(mission-detail|pc\/(main|mission-detail))$/,
  'new-m.pay.naver.com': /^\/(historybenefit\/home|public\/sharing\/paypet)$/,
  'insurance.pay.naver.com': /^\/$/,
}
const SOURCE_PATHS: Record<string, RegExp> = {
  'etoland.co.kr': /^\/b\/hotdeal\/article\/\d+$/,
  'damoang.net': /^\/economy\/\d+$/,
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected object')
  return value as Record<string, unknown>
}
function exactKeys(record: Record<string, unknown>, fields: string[]) {
  if (Object.keys(record).some(k => !fields.includes(k))) throw Error('Unexpected field')
}
function shortString(value: unknown, limit: number): string {
  if (typeof value !== 'string' || !value.trim() || value.length > limit || /[\u0000-\u001f]/.test(value)) throw Error('Invalid text')
  return value
}
export function isDate(s: unknown): s is string {
  if (typeof s !== 'string' || !isoDate.test(s)) return false
  const timestamp = Date.parse(s+'T00:00:00Z')
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0,10) === s
}
function safeUrl(raw: unknown, paths: Record<string, RegExp>) {
  const value = shortString(raw, 1500)
  if (value !== value.trim() || /[\\\s]/.test(value) || !value.startsWith('https://')) throw Error('Expected HTTPS URL')
  const url = new URL(value)
  if (Array.from(url.searchParams.keys()).some(k=>/^(?:redirect(?:url|uri)?|return(?:url|to)|target|next|url|callback|callbackurl|continue)$/i.test(k))) throw Error('Redirect parameters are not allowed')
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash || !Object.hasOwn(paths,url.hostname) || !paths[url.hostname].test(url.pathname)) throw Error('URL outside explicit allowlist')
  return url
}
function points(p: unknown): p is number {
  return Number.isSafeInteger(p) && typeof p === 'number' && p >= 0 && p <= 1000
}
export function parseCatalog(raw: unknown): Catalog {
  const c = object(raw)
  exactKeys(c, ['version', 'date', 'updatedAt', 'timezone', 'sources', 'missions'])
  if (c.version !== 1 || c.timezone !== 'Asia/Seoul' || !isDate(c.date) || !Array.isArray(c.sources) || !c.sources.length || c.sources.length > 10 || !Array.isArray(c.missions) || !c.missions.length || c.missions.length > 150) throw Error('Unsupported catalog')
  if (typeof c.updatedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(c.updatedAt) || !Number.isFinite(Date.parse(c.updatedAt)) || new Date(c.updatedAt).toISOString().replace('.000Z','Z') !== c.updatedAt) throw Error('Invalid update timestamp')
  const sourceUrls = new Set<string>()
  for (const raw of c.sources) {
    const src = object(raw)
    exactKeys(src, ['name', 'url'])
    shortString(src.name,60)
    const url = safeUrl(src.url,SOURCE_PATHS)
    if (sourceUrls.has(url.href)) throw Error('Duplicate source')
    sourceUrls.add(url.href)
  }
  const ids = new Set<unknown>(), urls = new Set<string>(), events = new Set<string>(), missions = new Map<unknown,Record<string,unknown>>()
  for (const raw of c.missions) {
    const m = object(raw)
    exactKeys(m, ['id','title','url','group','category','pointsMax','note','eventId','opensAt','expiresAt','cycle','alternateFor','pointsOther','platform','sourceRefs','inactive'])
    if (typeof m.id !== 'string' || !idPattern.test(m.id) || ids.has(m.id) || !GROUPS.includes(m.group as Group) || !groupCategories[m.group as Group].includes(m.category as Category)) throw Error('Invalid or duplicate mission')
    shortString(m.title,80); shortString(m.note,250)
    const url = safeUrl(m.url,PAY_PATHS)
    const eventIds = url.searchParams.getAll('eventId')
    if (eventIds.length > 1 || (eventIds[0] !== m.eventId) || (eventIds.length && (!/^[\w-]{1,100}$/.test(eventIds[0]) || events.has(eventIds[0])))) throw Error('Invalid or duplicate eventId')
    if (eventIds.length) events.add(eventIds[0])
    const canonicalSorted = new URL(url.href)
    if (url.hostname === 'ofw.adison.co') canonicalSorted.search=''
    else for (const key of Array.from(canonicalSorted.searchParams.keys())) {
      if (/^(?:utm_(?:source|medium|campaign|content|term|id)|fbclid|gclid)$/i.test(key)) canonicalSorted.searchParams.delete(key)
    }
    canonicalSorted.searchParams.sort()
    if (urls.has(canonicalSorted.href)) throw Error('Duplicate link')
    urls.add(canonicalSorted.href); ids.add(m.id); missions.set(m.id,m)
    if (!(m.pointsMax === null || points(m.pointsMax)) || (m.group === 'unpriced' && m.pointsMax !== null) || (m.group !== 'unpriced' && m.pointsMax === null) ||
      (m.pointsOther !== undefined && (!points(m.pointsOther) || !points(m.pointsMax) || m.pointsOther > m.pointsMax))) throw Error('Invalid points')
    if (m.opensAt !== undefined && (typeof m.opensAt !== 'string' || !timePattern.test(m.opensAt))) throw Error('Invalid opening time')
    if (m.group === 'times' && m.opensAt === undefined) throw Error('Timed mission has no opening time')
    if (m.expiresAt !== undefined && (typeof m.expiresAt !== 'string' || !timePattern.test(m.expiresAt) || (typeof m.opensAt === 'string' && m.opensAt >= m.expiresAt))) throw Error('Invalid closing time')
    if (m.inactive !== undefined && (typeof m.inactive !== 'boolean' || (m.inactive && m.pointsMax !== null))) throw Error('Invalid inactive mission')
    if (m.platform !== undefined && m.platform !== 'mobile' && m.platform !== 'desktop' && m.platform !== 'all') throw Error('Invalid device constraint')
    if (m.sourceRefs !== undefined && (!Array.isArray(m.sourceRefs) || !m.sourceRefs.length || new Set(m.sourceRefs).size !== m.sourceRefs.length || m.sourceRefs.some(i=>!Number.isInteger(i)||i<0||i>=(c.sources as unknown[]).length))) throw Error('Invalid source reference')
    if ((m.category === 'alternate') !== (m.alternateFor !== undefined)) throw Error('Alternate category needs a target')
    if (m.group === 'repeat' ? m.cycle !== 'weekly' && m.cycle !== 'monthly' : m.cycle !== undefined) throw Error('Invalid repeat cycle')
    if (m.alternateFor !== undefined && (m.group !== 'unpriced' || m.pointsMax !== null || m.eventId !== undefined)) throw Error('Invalid alternate link')
  }
  for (const m of missions.values()) {
    if (m.alternateFor !== undefined) {
      const target = missions.get(m.alternateFor)
      if (!target || target === m || target.alternateFor !== undefined || target.group !== 'unpriced') throw Error('Unknown alternate destination')
    }
  }
  return raw as Catalog
}
// Daily archive: catalog.json stays the latest snapshot; history/YYYY-MM-DD.json keeps each past day.
export function parseArchive(latestRaw: unknown, indexRaw: unknown, files: Record<string, unknown>) {
  const latest = parseCatalog(latestRaw)
  const index = object(indexRaw)
  exactKeys(index, ['version', 'dates'])
  if (index.version !== 1 || !Array.isArray(index.dates) || !index.dates.length) throw Error('Unsupported archive index')
  const rawDates = index.dates as unknown[]
  if (!rawDates.every(isDate)) throw Error('Invalid archive date')
  if (new Set(rawDates).size !== rawDates.length) throw Error('Duplicate archive date')
  if (rawDates.some((d, i) => i > 0 && (rawDates[i - 1] as string) <= (d as string))) throw Error('Archive dates must be newest first')
  const dates = rawDates as string[]
  if (dates[0] !== latest.date) throw Error('Latest archive date must match the current catalog')
  const keys = Object.keys(files)
  if (keys.length !== dates.length || keys.some(k => !dates.includes(k))) throw Error('Archive files do not match the index')
  const byDate: Record<string, Catalog> = {}
  for (const date of dates) {
    const snapshot = parseCatalog(files[date])
    if (snapshot.date !== date) throw Error('Archive snapshot date mismatch')
    byDate[date] = snapshot
  }
  if (JSON.stringify(byDate[latest.date]) !== JSON.stringify(latest)) throw Error('Latest archive snapshot differs from catalog.json')
  return { latest, dates, byDate }
}
// Applying the KST offset before formatting guarantees a 00:00–23:59 time for KST midnight.
export function kstNow(now = new Date()) {
  const iso = new Date(now.getTime()+9*3600_000).toISOString()
  return { date: iso.slice(0,10), time: iso.slice(11,16) }
}
export function snapshotStatus(catalogDate: string, today: string): SnapshotStatus {
  return catalogDate === today ? 'today' : catalogDate > today ? 'upcoming' : 'stale'
}
export function missionWindow(m: Mission, status: SnapshotStatus, localTime: string) {
  if (status !== 'today') return status
  if (m.inactive) return 'inactive'
  if (m.opensAt && localTime < m.opensAt) return 'upcoming'
  if (m.expiresAt && localTime >= m.expiresAt) return 'stale'
  return 'open'
}
export function summarize(catalog: Catalog) {
  const byGroup = Object.fromEntries(GROUPS.map(g => [g, 0])) as Record<Group,number>
  let variance = 0
  for (const m of catalog.missions) {
    if (!m.alternateFor) byGroup[m.group] += m.pointsMax ?? 0
    if (m.pointsOther !== undefined && m.pointsMax !== null) variance += m.pointsMax - m.pointsOther
  }
  const upper = Object.values(byGroup).reduce((a,b)=>a+b,0)
  return {byGroup, upper, lower:upper-variance, links:catalog.missions.length, events:catalog.missions.filter(m=>m.eventId).length}
}
// Missions whose payout may be lower (e.g. Shopping Live attendance) set the lower bound; group their other values by category.
export function lowerBasis(catalog: Catalog) {
  const byCategory = new Map<Category, number[]>()
  for (const m of catalog.missions) {
    if (m.pointsOther === undefined || m.pointsMax === null) continue
    byCategory.set(m.category, [...(byCategory.get(m.category) ?? []), m.pointsOther])
  }
  return [...byCategory].map(([category, points]) => ({ category, points }))
}
const DAY = 86400_000
const daysBetween = (a: string, b: string) => (Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/DAY
export function completionCount(m: Mission, completion: Completion, today: string) {
  const dates = Object.hasOwn(completion,m.id) ? completion[m.id] : []
  if (m.cycle === 'monthly') return Math.min(5, dates.filter(d => d <= today && d.slice(0,7) === today.slice(0,7)).length)
  if (m.cycle === 'weekly') return Number(dates.some(d => {const diff = daysBetween(d,today); return diff >= 0 && diff < 7}))
  return Number(dates.includes(today))
}
export function capacity(m: Mission) { return m.cycle === 'monthly' ? 5 : 1 }
export function recordCompletion(m: Mission, completion: Completion, today: string): Completion {
  if (!isDate(today) || completionCount(m,completion,today) >= capacity(m)) return completion
  return {...completion, [m.id]: [...(completion[m.id] ?? []),today].slice(-24)}
}
export function readCompletion(raw: string | null, today: string): Completion {
  if (!raw || raw.length > 200_000) return {}
  try {
    const values = object(JSON.parse(raw))
    const clean: Completion = {}
    for (const [id, records] of Object.entries(values).slice(0,500)) {
      if (idPattern.test(id) && Array.isArray(records) && !Object.hasOwn(Object.prototype,id))
        clean[id] = records.filter((d): d is string => isDate(d) && daysBetween(d,today) >= 0 && daysBetween(d,today) <= 75).slice(-24)
    }
    return clean
  } catch { return {} }
}
// Browser/device presentation can restrict this list further. Bulk is an explicit click-only shortcut.
export function deviceAllowed(m: Mission, mobile: boolean) { return m.platform === 'mobile' ? mobile : m.platform === 'desktop' ? !mobile : true }
export function bulkMissions(items: Mission[], status: SnapshotStatus, time: string, mobile: boolean, completion: Completion, today: string, includeConditional = false, skipCompleted = true) {
  return items.filter(m => !m.alternateFor && (includeConditional || ['base','times'].includes(m.group)) &&
    deviceAllowed(m,mobile) && missionWindow(m,status,time) === 'open' && (!skipCompleted || completionCount(m,completion,today) < capacity(m)))
}
// Run in the explicit click stack; open each exact URL directly, not a blank tab plus a second navigation.
export function openBatch(items: Mission[], open: (url: string) => { opener: unknown } | null) {
  const launched: string[] = []
  for (const item of items) {
    let tab
    try {
      tab = open(item.url)
    } catch { break }
    if (!tab) break
    // A browser may sever the handle immediately. Do not undo a successful request if it does.
    try { tab.opener = null } catch { /* opener already inaccessible */ }
    launched.push(item.id)
  }
  return { launched, remaining: items.length - launched.length }
}
