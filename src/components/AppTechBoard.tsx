'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, CalendarClock, CalendarDays, Check, ChevronLeft, ChevronRight, ExternalLink, History, Info, MousePointer2, Search, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import {
  GROUPS, bulkMissions, capacity, completionCount, deviceAllowed, isDate, kstNow, lowerBasis, missionWindow, openBatch,
  readCompletion, recordCompletion, snapshotStatus, summarize,
  type Catalog, type Category, type Completion, type Group, type Mission, type SnapshotStatus,
} from '@/lib/apptech/model'

const storageKey = 'ggul.apptech.progress.v1'
const localEvent = 'ggul-apptech-progress'
const EMPTY = ''
const getEmpty = () => EMPTY
const groups: Record<Group,string> = {
  base:'클릭 적립', times:'시간대별 오픈', day:'일일·계정 조건부', repeat:'주간·월간', unpriced:'랜덤·대체 경로',
}
const categories: Record<Category,string> = {
  'daily-click':'일일 클릭', 'earlier-event':'이전 날짜에 시작된 이벤트', 'additional-ad':'추가 광고 미션',
  timed:'정시 오픈', 'daily-visit':'일일 방문', live:'쇼핑라이브', weekly:'7일 주기', monthly:'월 5회', random:'랜덤·별도', alternate:'대체 경로',
}
const formatUpdate = (date: string) => new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(date))
function clockSnapshot() { const now = kstNow(); return now.date+'T'+now.time }
function subscribeClock(notify: () => void) {
  const timer = setInterval(notify, 5000)
  window.addEventListener('focus',notify)
  return () => {clearInterval(timer); window.removeEventListener('focus',notify)}
}
function useClock() {
  const now = useSyncExternalStore(subscribeClock,clockSnapshot,getEmpty)
  const [date,time] = now.split('T')
  return { date, time }
}
function getProgress() { try {return localStorage.getItem(storageKey) ?? EMPTY} catch {return EMPTY} }
function subscribeProgress(notify: () => void) {
  const outer = (e: StorageEvent) => { if (e.key === storageKey || e.key === null) notify() }
  window.addEventListener('storage',outer)
  window.addEventListener(localEvent,notify)
  return () => {window.removeEventListener('storage',outer); window.removeEventListener(localEvent,notify)}
}
function persist(progress: Completion | null) {
  try {
    if (progress) localStorage.setItem(storageKey,JSON.stringify(progress))
    else localStorage.removeItem(storageKey)
    window.dispatchEvent(new Event(localEvent))
    return true
  } catch {return false}
}
const isMobile = () => typeof navigator !== 'undefined' && (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1))
const noEvent = () => () => {}
const formatDate = (date: string) => date.replace(/-(\d\d)-(\d\d)$/,'년 $1월 $2일')
const weekdays = ['일','월','화','수','목','금','토']
function formatShortDate(date: string) {
  const [year,month,day] = date.split('-').map(Number)
  return `${month}월 ${day}일 (${weekdays[new Date(Date.UTC(year,month-1,day)).getUTCDay()]})`
}
const dateHref = (date: string, latestDate: string) => date === latestDate ? '/apptech' : `/apptech?date=${date}`
const normalize = (text:string) => text.normalize('NFKC').replace(/\s/g,'').toLowerCase()

export function AppTechSummary({ catalog }: { catalog: Catalog }) {
  const { date } = useClock()
  const status = date ? snapshotStatus(catalog.date,date) : null
  const {byGroup, upper} = summarize(catalog)
  return <aside className="mb-8 rounded-2xl border border-indigo-100 bg-gradient-to-r from-white to-indigo-50 px-4 py-5 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-6" aria-label="오늘의 앱테크 요약">
    <div className="flex items-start gap-3">
      <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-100 text-indigo-700"><Sparkles size={19} aria-hidden="true"/></div>
      <div>
        <h2 className="font-bold text-slate-900">오늘의 앱테크</h2>
        <p className="mt-1 text-sm text-slate-600">
          {status==='today' ? `네이버페이 클릭형 ${byGroup.base}P · 전체 조건부 최대 ${upper}P` : status==='upcoming' ? `${formatDate(catalog.date)} 네이버페이 적립 예정 목록` : status==='stale' ? '오늘 새 목록은 아직 없어요. 최근 정리 내역을 볼 수 있어요.' : '네이버페이 포인트 미션을 중복 없이 모았어요.'}
        </p>
        <p className="mt-1 text-xs text-slate-500">최근 확인 {formatUpdate(catalog.updatedAt)} · 한국시간</p>
      </div>
    </div>
    <Link href="/apptech" className="mt-3 inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-indigo-700 px-4 text-sm font-semibold text-white hover:bg-indigo-800 sm:mt-0">
      앱테크 보기 <ArrowRight size={16} aria-hidden="true"/>
    </Link>
  </aside>
}

export function AppTechBoard({catalog, archives}: {catalog: Catalog; archives: Catalog[]}) {
  const requested = useSearchParams().getAll('date')
  const dates = useMemo(() => archives.map(item => item.date), [archives])
  const requestedDate = requested.length === 1 ? requested[0] : null
  const invalid = requested.length > 1 || (requestedDate !== null && !isDate(requestedDate))
  const archived = !invalid && requestedDate ? archives.find(item => item.date === requestedDate) : undefined
  const missing = !invalid && requestedDate !== null && !archived
  const selected = archived ?? catalog
  const isArchive = selected.date !== catalog.date
  useEffect(() => {
    if (window.location.hash === '#bulk') {
      const frame = window.requestAnimationFrame(() => document.getElementById('bulk')?.scrollIntoView({behavior:'instant'}))
      return () => window.cancelAnimationFrame(frame)
    }
  }, [selected.date])
  return <>
    <DateNav dates={dates} selectedDate={selected.date} latestDate={catalog.date}/>
    {isArchive && <ArchiveNotice date={selected.date}/>}
    {invalid || missing
      ? <ArchiveMissing requestedDate={requestedDate} invalid={invalid} dates={dates} latestDate={catalog.date}/>
      : <AppTechDailyBoard key={selected.date} catalog={selected} isArchive={isArchive}/>}
  </>
}

function DateNav({dates, selectedDate, latestDate}: {dates: string[]; selectedDate: string; latestDate: string}) {
  const router = useRouter()
  const index = dates.indexOf(selectedDate)
  const newer = index > 0 ? dates[index-1] : null
  const older = index >= 0 && index < dates.length-1 ? dates[index+1] : null
  const recent = dates.slice(0,7)
  return <nav aria-label="데일리 날짜 선택" className="mb-4 rounded-2xl border border-indigo-100 bg-white p-4 sm:px-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900"><CalendarDays size={18} className="text-indigo-700" aria-hidden="true"/> 데일리 날짜</h2>
      <div className="flex flex-wrap items-center gap-2">
        {older
          ? <Link href={dateHref(older,latestDate)} aria-label={`이전 날짜 ${older} 보기`} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-indigo-50"><ChevronLeft size={16} aria-hidden="true"/> 이전 날짜</Link>
          : <span aria-disabled="true" className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-100 bg-slate-50 px-3 text-sm font-semibold text-slate-400"><ChevronLeft size={16} aria-hidden="true"/> 이전 날짜</span>}
        <label className="sr-only" htmlFor="apptech-date-select">날짜 선택</label>
        <select id="apptech-date-select" value={selectedDate} onChange={e=>router.push(dateHref(e.target.value,latestDate))} className="min-h-11 rounded-xl border border-indigo-200 bg-white px-3 text-sm font-semibold text-slate-800">
          {dates.map(date=><option key={date} value={date}>{formatDate(date)}{date===latestDate ? ' (최신)' : ''}</option>)}
        </select>
        {newer
          ? <Link href={dateHref(newer,latestDate)} aria-label={`다음 날짜 ${newer} 보기`} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-indigo-50">다음 날짜 <ChevronRight size={16} aria-hidden="true"/></Link>
          : <span aria-disabled="true" className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-100 bg-slate-50 px-3 text-sm font-semibold text-slate-400">다음 날짜 <ChevronRight size={16} aria-hidden="true"/></span>}
      </div>
    </div>
    <div className="mt-3 flex flex-wrap gap-2" aria-label="최근 날짜 바로가기">
      {recent.map(date=>{
        const active = date === selectedDate
        return <Link key={date} href={dateHref(date,latestDate)} aria-current={active ? 'date' : undefined} className={`inline-flex min-h-11 items-center gap-1 rounded-full border px-3 text-sm font-semibold ${active ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-indigo-50'}`}>
          {formatShortDate(date)}
          {date===latestDate && <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-indigo-50 text-indigo-700'}`}>최신</span>}
        </Link>
      })}
    </div>
    <p className="mt-2 text-xs text-slate-500">{dates.length}일 보관 · 날짜를 누르면 그날 정리한 앱테크 목록으로 이동해요. <span className="sr-only">URL의 date 값으로도 날짜를 고를 수 있어요.</span></p>
  </nav>
}

function ArchiveNotice({date}: {date: string}) {
  return <section role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
    <p className="flex items-start gap-2 text-sm font-semibold leading-relaxed text-amber-950"><History size={18} className="mt-0.5 shrink-0" aria-hidden="true"/><span>지난 날짜 아카이브를 보고 있어요. {formatDate(date)}에 정리한 목록이며, 참여 링크는 열리지 않아요.</span></p>
    <Link href="/apptech" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-indigo-700 px-4 text-sm font-semibold text-white hover:bg-indigo-800">최신 목록으로 <ArrowRight size={16} aria-hidden="true"/></Link>
  </section>
}

function ArchiveMissing({requestedDate, invalid, dates, latestDate}: {requestedDate: string | null; invalid: boolean; dates: string[]; latestDate: string}) {
  return <section id="bulk" className="scroll-mt-24 rounded-2xl border border-indigo-100 bg-white p-5" aria-labelledby="archive-title">
    <h1 id="archive-title" className="text-2xl font-bold text-slate-900">오늘의 앱테크</h1>
    <p className="mt-2 text-slate-700">{invalid || !requestedDate ? '유효하지 않은 날짜예요.' : `${formatDate(requestedDate)} 앱테크 아카이브는 아직 없어요.`}</p>
    <p className="mt-1 text-sm text-slate-600">보관된 날짜 중에서 선택하면 그날의 목록·합계·출처를 볼 수 있어요.</p>
    <div className="mt-4 flex flex-wrap gap-2">
      {dates.map(date=><Link key={date} href={dateHref(date,latestDate)} className="inline-flex min-h-11 items-center rounded-full border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-indigo-50">{formatShortDate(date)}</Link>)}
    </div>
    <Link href="/apptech" className="mt-4 inline-flex min-h-11 items-center gap-1 rounded-xl bg-indigo-700 px-4 font-semibold text-white">최신 목록 보기 <ArrowRight size={16} aria-hidden="true"/></Link>
  </section>
}

function AppTechDailyBoard({catalog,isArchive}: {catalog: Catalog; isArchive: boolean}) {
  const {date,time} = useClock()
  const mobile = useSyncExternalStore(noEvent,isMobile,()=>false)
  const saved = useSyncExternalStore(subscribeProgress,getProgress,getEmpty)
  const [filter,setFilter] = useState<Group|'all'>('all')
  const [query,setQuery] = useState('')
  const [hideDone,setHideDone] = useState(false)
  const [includeConditional,setIncludeConditional] = useState(false)
  const [opened,setOpened] = useState<string[]>([])
  const [notice,setNotice] = useState('')
  const [confirmReset,setConfirmReset] = useState(false)
  const [memoryOnly,setMemoryOnly] = useState<Completion|null>(null)
  const status: SnapshotStatus = isArchive ? 'stale' : date ? snapshotStatus(catalog.date,date) : 'upcoming'
  // The latest day tracks the current KST date; an archive day reads the completion records saved for that date.
  const viewDate = isArchive ? catalog.date : date
  const progress = useMemo(() => memoryOnly ?? readCompletion(saved,date),[date,memoryOnly,saved])
  const {byGroup,upper,lower,links} = summarize(catalog)
  const lowerBasisText = lowerBasis(catalog).map(b => `${categories[b.category]} ${b.points.join('·')}건`).join(', ')
  const matches = useMemo(() => catalog.missions.filter(m => {
    const matched = normalize(m.title+' '+groups[m.group]).includes(normalize(query))
    return (filter==='all' || filter===m.group) && matched && (!hideDone || completionCount(m,progress,viewDate) < capacity(m))
  }),[catalog,filter,query,hideDone,progress,viewDate])
  const allEligible = bulkMissions(matches,status,time,mobile,progress,viewDate,includeConditional,false).filter(m => !opened.includes(m.id))
  const unfinishedEligible = bulkMissions(matches,status,time,mobile,progress,viewDate,includeConditional).filter(m => !opened.includes(m.id))
  const completed = catalog.missions.filter(m => !m.alternateFor && completionCount(m,progress,viewDate) >= capacity(m)).length
  // This stays synchronous inside the user's click. Never launch links during rendering, loading, or checking rewards.
  function launch(skipCompleted: boolean) {
    const current = kstNow()
    const available = bulkMissions(matches,snapshotStatus(catalog.date,current.date),current.time,mobile,progress,current.date,includeConditional,skipCompleted).filter(m => !opened.includes(m.id))
    if (!available.length) return
    const result = openBatch(available,url=>window.open(url,'_blank'))
    setOpened(previous=>[...previous,...result.launched])
    if (result.remaining) {
      const first = result.launched.length ? `${result.launched.length}개를 열었고, ${result.remaining}개는 브라우저에서 막혔어요.` : '브라우저가 새 탭을 열지 못하게 했어요.'
      setNotice(first+' 팝업은 사이트마다 허용이 달라요. ggul.chatgpts.kr만 허용한 뒤 다시 누르면 남은 링크부터 열려요. 허용하지 않으려면 아래에서 개별로 열 수 있어요.')
    } else {
      setNotice(`${result.launched.length}개 링크를 열었어요. 새 탭에서 적립 가능 여부를 직접 확인하세요.`)
    }
  }
  function save(m: Mission, undo = false) {
    const now = kstNow()
    if (missionWindow(m,snapshotStatus(catalog.date,now.date),now.time) !== 'open') return
    const source = memoryOnly ?? readCompletion(getProgress(),now.date)
    const next = undo ? { ...source, [m.id]: (source[m.id] ?? []).slice(0,-1) } : recordCompletion(m,source,now.date)
    if (persist(next)) setMemoryOnly(null)
    else {setMemoryOnly(next); setNotice('이 브라우저에서는 기록을 저장할 수 없어 페이지를 열어둔 동안만 표시해요.')}
  }
  return <>
    <section className="rounded-3xl border border-indigo-100 bg-gradient-to-br from-white via-blue-50 to-indigo-50 p-5 sm:p-8">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3 py-1 text-xs font-semibold text-indigo-700">
        {isArchive ? <><History size={15} aria-hidden="true"/> 지난 날짜 아카이브</> : <><Sparkles size={15} aria-hidden="true"/> 네이버페이 포인트 미션</>}
      </div>
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">{isArchive ? `${formatDate(catalog.date)} 앱테크` : '오늘의 앱테크'}</h1>
      <p className="mt-2 leading-relaxed text-slate-700">{isArchive ? '그날 정리했던 미션 목록과 합계를 그대로 보여드려요. 참여 링크는 닫혀 있어요.' : '중복 링크 없이 찾아보고, 직접 확인한 미션만 완료로 표시하세요.'}</p>
      <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-slate-600"><CalendarClock size={16} aria-hidden="true"/> {formatDate(catalog.date)} 기준 · 한국시간</p>
      <p className="mt-1 text-xs text-slate-600">최근 확인 {formatUpdate(catalog.updatedAt)} · 한국시간</p>
      {status==='upcoming' && date && !isArchive && <p className="mt-3 rounded-xl border border-indigo-200 bg-white p-3 text-sm font-semibold text-indigo-900">아직 예정 목록이에요. 해당 날짜와 시간이 되면 참여 링크가 열려요.</p>}
      {status==='stale' && !isArchive && <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-950">오늘 확인된 새 목록이 없어요. 아래는 지난 기록이며 참여 링크는 닫아두었어요.</p>}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {GROUPS.filter(g=>g!=='unpriced').map(g=><div key={g} className="rounded-xl border border-white bg-white/80 p-3"><div className="text-xs text-slate-600">{groups[g]}</div><div className="text-xl font-extrabold tabular-nums text-indigo-800">{g!=='base' && <small className="mr-1 text-xs font-semibold">최대</small>}{byGroup[g]}P</div></div>)}
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-800">조건을 모두 충족할 때 최대 {upper}P{lower!==upper && lowerBasisText ? ` (${lowerBasisText} 기준 ${lower}P)` : ''}</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">보장 금액이 아니에요. 계정, 기기, 선착순 종료 여부에 따라 달라져요. 랜덤 적립과 대체 링크는 합계에서 뺐어요.</p>
    </section>
    <section id="bulk" aria-labelledby="bulk-title" className="mt-5 scroll-mt-24 rounded-2xl border border-indigo-100 bg-white p-4 sm:p-5">
      <h2 id="bulk-title" className="flex items-center gap-2 text-lg font-bold"><MousePointer2 size={18} className="text-indigo-700" aria-hidden="true"/> 링크 한꺼번에 열기</h2>
      <p className="mt-1 text-sm leading-relaxed text-slate-600">지금 열 수 있는 미션만 현재 필터 기준으로 한 번에 새 탭에 열어요. 오픈 전·종료·대체 링크는 건너뛰고, 실제 적립 여부는 새 탭에서 직접 확인해 주세요.</p>
      {isArchive && <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">지난 날짜 아카이브에서는 참여 링크를 열지 않아요. 아래 미션 목록과 포인트·메모만 확인할 수 있어요.</p>}
      <label className="mt-2 flex min-h-10 items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={includeConditional} onChange={e=>setIncludeConditional(e.target.checked)}/> 계정별·반복·랜덤 미션도 포함 (조건은 직접 확인)</label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={()=>launch(false)} disabled={!allEligible.length} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-700 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600">모든 적립 링크 열기 ({allEligible.length}개)<ExternalLink size={15} aria-hidden="true"/></button>
        <button type="button" onClick={()=>launch(true)} disabled={!unfinishedEligible.length} className="min-h-11 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-sm font-bold text-indigo-800 hover:bg-indigo-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500">미완료 링크만 열기 ({unfinishedEligible.length}개)</button>
      </div>
      <p role="status" className="mt-2 text-sm leading-relaxed text-slate-700">{notice || '탭이 막히면 이 사이트의 팝업 허용 여부를 확인해 주세요. 새 탭을 닫아도 완료 기록은 바뀌지 않아요.'}</p>
      <details className="mt-2 text-sm text-slate-600">
        <summary className="cursor-pointer font-semibold text-indigo-800">맥에서 팝업이 막힐 때</summary>
        <p className="mt-1 leading-relaxed">Chrome: 주소창 오른쪽의 팝업 차단 표시에서 꿀정보만 허용. Safari: 설정 → 웹사이트 → 팝업 윈도우 → ggul.chatgpts.kr만 허용. 모바일 브라우저에서는 항목별 링크를 쓰는 편이 확실해요.</p>
      </details>
    </section>
    <section className="mt-6" aria-labelledby="mission-list-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="mission-list-title" className="text-xl font-bold tracking-tight">미션 모아보기</h2>
        <span className="text-sm text-slate-600">{links}개 링크 · 직접 완료 {completed}개</span>
      </div>
      <label className="mt-3 flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 focus-within:border-indigo-600"><Search size={18} className="text-slate-500" aria-hidden="true"/><span className="sr-only">미션 검색</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="브랜드나 미션 이름 검색" className="min-w-0 flex-1 py-2 outline-none" /></label>
      <div className="mt-3 flex flex-wrap gap-2" aria-label="미션 유형">
        {(['all',...GROUPS] as const).map(g=><button type="button" key={g} aria-pressed={filter===g} onClick={()=>setFilter(g)} className={`min-h-11 rounded-full border px-3 text-sm font-semibold ${filter===g ? 'border-indigo-700 bg-indigo-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-indigo-50'}`}>{g==='all'?'전체':groups[g]}</button>)}
      </div>
      <label className="my-3 flex min-h-9 w-fit items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={hideDone} onChange={e=>setHideDone(e.target.checked)}/> 완료한 미션 숨기기</label>
      {!matches.length && <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-700">조건에 맞는 미션이 없어요.</p>}
      {GROUPS.map(g => {
        const list = matches.filter(m=>m.group===g)
        if (!list.length) return null
        return <div key={g} className="mb-6">
          <h3 className="mb-2 font-bold text-slate-900">{groups[g]} <small className="ml-1 text-xs font-medium text-slate-600">{list.length}개</small></h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {list.map(m=>{
              const windowState=missionWindow(m,status,time)
              const count=completionCount(m,progress,viewDate)
              const done=count>=capacity(m)
              const linkOpen=windowState==='open'&&deviceAllowed(m,mobile)
              return <li key={m.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-slate-900">{m.title}</h4>
                    <p className="mt-0.5 text-xs text-slate-600">{categories[m.category]}</p>
                    {m.opensAt && <p className="mt-1 text-xs font-medium text-slate-600">{m.opensAt} 이후 · 한국시간</p>}
                  </div>
                  <span className="shrink-0 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-bold text-indigo-800">{m.pointsMax===null ? (m.alternateFor?'대체 경로':'합계 제외') : `${m.group==='base'?'':'최대 '}${m.pointsMax}P`}</span>
                </div>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{m.note}</p>
                {m.cycle==='monthly' && <p className="mt-2 text-xs font-semibold text-indigo-800">이번 달 직접 기록 {count}/5회</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {linkOpen ? <a href={m.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-slate-100 px-3 text-sm font-semibold text-slate-800 hover:bg-indigo-50" aria-label={`${m.title} 참여 페이지 열기 (새 탭)`}>참여 페이지 <ExternalLink size={14} aria-hidden="true"/></a> : <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">{windowState==='stale'?'마감·지난 목록':windowState==='upcoming'?'오픈 전':windowState==='inactive'?'확인 시 미노출':m.platform==='desktop'?'PC에서 열 수 있어요':'모바일에서 열 수 있어요'}</span>}
                  {!m.alternateFor && linkOpen && (!done ? <button type="button" onClick={()=>save(m)} aria-label={`${m.title} 완료 기록`} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-indigo-200 px-3 text-sm font-semibold text-indigo-800 hover:bg-indigo-50"><Check size={15} aria-hidden="true"/>{m.cycle==='monthly'?'1회 기록':'완료 표시'}</button> : <span className="text-sm font-semibold text-emerald-800">완료 기록됨</span>)}
                  {!linkOpen && done && !m.alternateFor && <span className="text-sm font-semibold text-emerald-800">{isArchive ? '이 날짜 완료 기록됨' : '완료 기록됨'}</span>}
                  {count>0 && linkOpen && <button type="button" onClick={()=>save(m,true)} aria-label={`${m.title} 마지막 완료 취소`} className="min-h-11 rounded-lg px-2 text-xs font-semibold text-slate-600 underline">마지막 기록 취소</button>}
                </div>
              </li>
            })}
          </ul>
        </div>
      })}
    </section>
    <footer className="border-t border-slate-200 py-4 text-sm text-slate-700">
      <p className="flex gap-2 leading-relaxed"><Info className="mt-0.5 shrink-0 text-indigo-700" size={17} aria-hidden="true"/> 완료 표시는 현재 브라우저에만 저장되고 실제 네이버페이 적립과 연동되지 않아요. 아이디와 비밀번호를 받지 않아요.</p>
      {confirmReset ? <div className="mt-2 flex flex-wrap items-center gap-2"><strong>이 브라우저의 앱테크 기록을 모두 지울까요?</strong><button type="button" onClick={()=>{setMemoryOnly(persist(null)?null:{});setConfirmReset(false);setNotice('이 브라우저의 완료 기록을 초기화했어요.')}} className="min-h-11 rounded-lg border border-rose-200 px-3 font-semibold text-rose-800">모두 지우기</button><button type="button" onClick={()=>setConfirmReset(false)} className="min-h-11 rounded-lg px-3 font-semibold underline">취소</button></div> : <button type="button" onClick={()=>setConfirmReset(true)} className="min-h-11 font-semibold underline">완료 기록 초기화</button>}
      <p className="mt-2 font-semibold">출처</p>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">{catalog.sources.map(s=><li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-0.5 text-indigo-800 underline">{s.name}<ChevronRight size={14} aria-hidden="true"/></a></li>)}</ul>
    </footer>
  </>
}
