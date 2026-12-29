import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { bulkMissions, completionCount, isDate, kstNow, lowerBasis, missionWindow, openBatch, parseArchive, parseCatalog, readCompletion, recordCompletion, snapshotStatus, summarize} from '../src/lib/apptech/model.ts'

const fresh = () => JSON.parse(readFileSync(new URL('./fixtures/apptech-2026-12-10.json', import.meta.url), 'utf-8'))
const data = parseCatalog(fresh())
const {missions} = data
const [daily, weekly, monthly] = [missions.find(m => m.group === 'day'), missions.find(m => m.cycle === 'weekly'), missions.find(m => m.cycle === 'monthly')]
test('verified seed includes both sources, exact counts, variance and exact pension query', () => {
  assert.equal(data.sources.length,2)
  assert.deepEqual(summarize(data),{byGroup:{base:255,times:35,day:51,repeat:30,unpriced:0},upper:371,lower:369,links:41,events:22})
  assert.equal(missions.filter(m => m.alternateFor).length,2)
  assert.equal(weekly.url,'https://point.pay.naver.com/mission-detail?dataType=module&rank=7&pageKey=pensionmission&rankType=RANDOM_DAILY&sortCompletedAdToLast=false&mssCode=pensionmission')
})
test('validator rejects duplicate id/event/url, unsafe domain and alternates that do not map to a real distinct item', () => {
  const duplicate = fresh(); duplicate.missions[1].id = duplicate.missions[0].id
  assert.throws(()=>parseCatalog(duplicate), /duplicate/)
  const event = fresh(); event.missions[1].eventId = event.missions[0].eventId; event.missions[1].url = event.missions[0].url+'&foo=1'
  assert.throws(()=>parseCatalog(event), /eventId/)
  const url = fresh(); url.missions[0].url = weekly.url.split('?')[0]+'?'+weekly.url.split('?')[1].split('&').reverse().join('&'); delete url.missions[0].eventId
  assert.throws(()=>parseCatalog(url), /Duplicate link/)
  const unsafe = fresh(); unsafe.missions[0].url = 'https://campaign2.naver.com.evil.test/npay/v2/click-point/'
  assert.throws(()=>parseCatalog(unsafe),/allowlist/)
  const other = fresh(); other.missions.at(-1).alternateFor = 'absent'
  assert.throws(()=>parseCatalog(other),/Unknown alternate/)
})
test('KST date boundary and timed start/end prevent early or stale visits', () => {
  assert.equal(isDate('2026-02-30'),false)
  assert.deepEqual(kstNow(new Date('2026-12-09T14:59:00Z')),{date:'2026-12-09',time:'23:59'})
  assert.deepEqual(kstNow(new Date('2026-12-09T15:00:00Z')),{date:'2026-12-10',time:'00:00'})
  assert.equal(snapshotStatus(data.date,'2026-12-09'),'upcoming')
  assert.equal(snapshotStatus(data.date,'2026-12-11'),'stale')
  const scheduled = {...missions.find(m=>m.group==='times'), expiresAt:'12:00'}
  assert.equal(missionWindow(scheduled,'today','07:59'),'upcoming')
  assert.equal(missionWindow(scheduled,'today','08:00'),'open')
  assert.equal(missionWindow(scheduled,'today','12:00'),'stale')
  assert.equal(missionWindow(scheduled,'stale','09:00'),'stale')
})
test('daily, rolling seven-day, and monthly five-count tracking (including KST month boundary)', () => {
  let records = recordCompletion(daily,{},'2026-12-10')
  assert.equal(completionCount(daily,records,'2026-12-10'),1)
  assert.equal(completionCount(daily,records,'2026-12-11'),0)
  records = recordCompletion(weekly,records,'2026-12-10')
  assert.equal(completionCount(weekly,records,'2026-12-16'),1)
  assert.equal(completionCount(weekly,records,'2026-12-17'),0)
  for(let i=0;i<10;i++) records = recordCompletion(monthly,records,'2026-12-10')
  assert.equal(records[monthly.id].length,5)
  assert.equal(completionCount(monthly,records,'2026-12-31'),5)
  assert.equal(completionCount(monthly,records,'2027-01-01'),0)
  assert.deepEqual(readCompletion('{"example":["2026-12-21","2026-12-01","bogus"],"__proto__":["2026-12-01"]}','2026-12-15'),{example:['2026-12-01']})
})
test('bulk is restricted to open, eligible, unfinished items; stop on first popup failure without claiming completion', () => {
  assert.equal(bulkMissions(missions,'upcoming','18:00',true,{},'2026-12-09').length,0)
  assert.equal(bulkMissions(missions,'stale','18:00',true,{},'2026-12-11').length,0)
  assert.equal(bulkMissions(missions,'today','07:59',false,{},data.date).length,24)
  assert.equal(bulkMissions(missions,'today','18:00',false,{},data.date).length,27)
  const done = recordCompletion(missions[0],{},data.date)
  const ready = bulkMissions(missions,'today','18:00',true,done,data.date)
  assert.equal(ready.length,27)
  assert.equal(bulkMissions(missions,'today','18:00',true,done,data.date,false,false).length,28)
  const calls = []
  const tab = {opener:{}}
  const result = openBatch(ready.slice(0,4),url=>{
    calls.push(url)
    return calls.length===1 ? tab : null
  })
  assert.deepEqual(result,{launched:[ready[0].id],remaining:3})
  assert.equal(tab.opener,null)
  assert.deepEqual(calls,ready.slice(0,2).map(m=>m.url))
  assert.deepEqual(Object.keys(done),[missions[0].id])
  assert.deepEqual(openBatch(ready,()=>null),{launched:[],remaining:27})
  const allUrls=[]
  assert.deepEqual(openBatch(ready,url=>{allUrls.push(url); return {opener:{}}}),{launched:ready.map(m=>m.id),remaining:0})
  assert.deepEqual(allUrls,ready.map(m=>m.url))
})
test('daily archive keeps one validated snapshot per date and always matches the latest catalog', () => {
  const root = new URL('../src/lib/apptech/', import.meta.url)
  const historyDir = new URL('history/', root)
  const latestRaw = JSON.parse(readFileSync(new URL('catalog.json', root), 'utf-8'))
  const indexRaw = JSON.parse(readFileSync(new URL('index.json', historyDir), 'utf-8'))
  const files = {}
  for (const name of readdirSync(historyDir)) {
    if (/^\d{4}-\d{2}-\d{2}\.json$/.test(name)) files[name.slice(0, 10)] = JSON.parse(readFileSync(new URL(name, historyDir), 'utf-8'))
  }
  const archive = parseArchive(latestRaw, indexRaw, files)
  assert.equal(archive.dates[0], latestRaw.date)
  assert.deepEqual([...archive.dates].sort(), Object.keys(files).sort())
  for (const date of ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-21']) assert.ok(archive.dates.includes(date))
  for (const date of archive.dates) {
    assert.equal(archive.byDate[date].date, date)
    assert.equal(parseCatalog(files[date]).date, date)
  }
  assert.throws(() => parseArchive(latestRaw, {...indexRaw, dates: [...indexRaw.dates].reverse()}, files), /newest first/)
  assert.throws(() => parseArchive(latestRaw, {...indexRaw, dates: [...indexRaw.dates, indexRaw.dates[0]]}, files), /Duplicate archive date/)
  const missing = {...files}; delete missing[archive.dates.at(-1)]
  assert.throws(() => parseArchive(latestRaw, indexRaw, missing), /do not match the index/)
  const orphan = {...files, '2026-12-04': files[archive.dates.at(-1)]}
  assert.throws(() => parseArchive(latestRaw, indexRaw, orphan), /do not match the index/)
  const edited = {...files, [archive.dates[0]]: {...archive.byDate[archive.dates[0]], updatedAt: '2026-12-20T23:28:06Z'}}
  assert.throws(() => parseArchive(latestRaw, indexRaw, edited), /differs/)
  const old = archive.dates.at(-1)
  assert.throws(() => parseArchive(files[old], indexRaw, files), /Latest archive date/)
  const mismatched = {...files, [old]: {...files[old], date: archive.dates[1]}}
  assert.throws(() => parseArchive(latestRaw, indexRaw, mismatched), /date mismatch/)
})
test('lower bound basis follows each catalog\'s conditional points and stays empty when there is no variance', () => {
  assert.deepEqual(lowerBasis(data), [{category:'live',points:[21]}])
  assert.equal(summarize(data).lower, 369)
  const root = new URL('../src/lib/apptech/', import.meta.url)
  const load = url => parseCatalog(JSON.parse(readFileSync(url, 'utf-8')))
  const dates = readdirSync(new URL('history/', root)).filter(name => /^\d{4}-\d{2}-\d{2}\.json$/.test(name)).map(name => name.slice(0, 10))
  for (const date of dates) {
    const snapshot = load(new URL(`history/${date}.json`, root))
    const basis = lowerBasis(snapshot)
    const other = snapshot.missions.filter(m => m.pointsOther !== undefined && m.pointsMax !== null)
    assert.deepEqual(basis.flatMap(b => b.points), other.map(m => m.pointsOther))
    const variance = other.reduce((sum, m) => sum + m.pointsMax - m.pointsOther, 0)
    assert.equal(summarize(snapshot).lower, summarize(snapshot).upper - variance)
    if (!other.length) { assert.deepEqual(basis, []); assert.equal(summarize(snapshot).lower, summarize(snapshot).upper) }
  }
  const latest = load(new URL('catalog.json', root))
  const latestOther = latest.missions.filter(m => m.pointsOther !== undefined && m.pointsMax !== null)
  assert.deepEqual(lowerBasis(latest).flatMap(b => b.points), latestOther.map(m => m.pointsOther))
  assert.equal(summarize(latest).upper - summarize(latest).lower, latestOther.reduce((sum, m) => sum + (m.pointsMax ?? 0) - (m.pointsOther ?? 0), 0))
  const multi = fresh(); multi.missions.find(m => m.category === 'daily-visit' && m.pointsMax > 1).pointsOther = 1
  assert.deepEqual(lowerBasis(parseCatalog(multi)), [{category:'daily-visit',points:[1]},{category:'live',points:[21]}])
})
