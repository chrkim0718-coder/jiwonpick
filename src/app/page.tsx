import { Suspense } from 'react'
import {
  Search,
  Users,
  Briefcase,
  Home,
  GraduationCap,
  Heart,
  Store,
  Rocket,
  Sparkles,
  MapPin,
  ArrowRight,
  Compass,
  SlidersHorizontal,
  Award,
} from 'lucide-react'
import Link from 'next/link'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { LatestPrograms, LatestProgramsSkeleton } from '@/components/LatestPrograms'
import { FloatingIcons } from '@/components/FloatingIcons'
import { HomeKeywordChips } from '@/components/HomeKeywordChips'
import { SituationFeedWidget } from '@/components/SituationFeedWidget'
import { CoupangBanner } from '@/components/CoupangBanner'
import { AppTechSummary } from '@/components/AppTechBoard'
import { catalog as appTechCatalog } from '@/lib/apptech/catalog'

const categories = [
  { name: '청년', hint: '월세·취업', icon: Users, color: 'bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white' },
  { name: '중장년', hint: '재취업·창업', icon: Compass, color: 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white' },
  { name: '노인', hint: '돌봄·의료', icon: Heart, color: 'bg-rose-50 text-rose-600 group-hover:bg-rose-600 group-hover:text-white' },
  { name: '직장인', hint: '근로·교육', icon: Briefcase, color: 'bg-slate-100 text-slate-700 group-hover:bg-slate-800 group-hover:text-white' },
  { name: '소상공인', hint: '자금·경영', icon: Store, color: 'bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white' },
  { name: '예비창업자', hint: '사업화·R&D', icon: Rocket, color: 'bg-violet-50 text-violet-600 group-hover:bg-violet-600 group-hover:text-white' },
  { name: '교육', hint: '장학·훈련', icon: GraduationCap, color: 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white' },
  { name: '주거', hint: '전세·임대', icon: Home, color: 'bg-sky-50 text-sky-600 group-hover:bg-sky-600 group-hover:text-white' },
]

const recommendedKeywords = [
  '청년월세', '창업지원금', '생활비', '소상공인', '주거지원', '다자녀',
]

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 relative overflow-x-hidden">
      {/* Subtle Ambient Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-gradient-to-b from-blue-50/90 via-indigo-50/40 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[360px] rounded-full bg-gradient-to-r from-blue-200/30 via-indigo-200/25 to-sky-200/30 blur-3xl"
      />

      <FloatingIcons />

      <Header />

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-12">
        {/* Coupang Partners Widget (above the fold) */}
        <CoupangBanner className="mb-8 sm:mb-10" />

        {/* Hero + Search + Situation Chat Feed */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-14">
          <div className="lg:col-span-8 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-slate-200/80 shadow-xs text-xs font-medium text-slate-600 mb-5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              정부24 · 기업마당 · 장학재단 · 복지자원 통합 검색
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.2] mb-4">
              나에게 맞는 정부 지원금,{' '}
              <span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                한 번에.
              </span>
            </h1>
            <p className="text-slate-500 text-base sm:text-lg leading-relaxed mb-8">
              몰라서 놓치는 지원 혜택이 없도록, 흩어진 공고를 쉽고 빠르게 찾아보세요.
            </p>

            <form
              action="/search"
              className="group relative flex items-center bg-white rounded-2xl border border-slate-200/90 shadow-[0_8px_30px_rgb(15,23,42,0.06)] focus-within:border-blue-500/60 focus-within:ring-4 focus-within:ring-blue-500/10 transition-all"
            >
              <Search className="w-5 h-5 text-slate-400 ml-5 shrink-0 group-focus-within:text-blue-600 transition-colors" />
              <input
                type="text"
                name="q"
                placeholder="상황이나 키워드 입력 (예: 40세 창업, 서울 1인가구)"
                className="w-full h-14 sm:h-16 px-4 bg-transparent text-base sm:text-lg text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="검색"
                className="mr-2.5 px-5 h-10 sm:h-11 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold rounded-xl hover:brightness-110 active:scale-[0.98] transition-all shrink-0 shadow-sm shadow-blue-600/20 cursor-pointer"
              >
                검색
              </button>
            </form>

            <HomeKeywordChips keywords={recommendedKeywords} />
          </div>

          <div className="lg:col-span-4 hidden lg:block">
            <SituationFeedWidget />
          </div>
        </section>

        <AppTechSummary catalog={appTechCatalog} />

        {/* Bento Quick Actions */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-14">
          <Link
            href="/recommend"
            className="md:col-span-1 group relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 p-6 text-white shadow-md shadow-blue-600/15 hover:shadow-lg hover:shadow-blue-600/25 hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[11px] font-semibold">
                  30초 진단
                </span>
              </div>
              <ArrowRight className="w-5 h-5 text-white/70 group-hover:translate-x-1 group-hover:text-white transition-all" />
            </div>
            <h2 className="text-lg font-bold mb-1">맞춤 혜택 찾기</h2>
            <p className="text-sm text-blue-100 leading-relaxed">
              연령·지역·직업 선택으로 나에게 맞는 지원사업을 바로 추천받으세요.
            </p>
          </Link>

          <Link
            href="/region"
            className="group rounded-2xl bg-white p-6 border border-slate-200/80 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] hover:border-blue-200 hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                  17개 시도
                </span>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 group-hover:text-blue-600 transition-all" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">지역별 지원사업</h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              서울부터 제주까지, 우리 동네 지자체 혜택을 한눈에 모아보세요.
            </p>
          </Link>

          <Link
            href="/search"
            className="group rounded-2xl bg-white p-6 border border-slate-200/80 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] hover:border-blue-200 hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-semibold">
                  통합 목록
                </span>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 group-hover:text-blue-600 transition-all" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">전체 공고 둘러보기</h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              정부24와 기업마당에 등록된 최신 지원사업 목록을 확인하세요.
            </p>
          </Link>

          <Link
            href="/certifications"
            className="group rounded-2xl bg-white p-6 border border-slate-200/80 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] hover:border-amber-200 hover:shadow-md hover:-translate-y-0.5 transition-all"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold">
                  전기기사 등
                </span>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-300 group-hover:translate-x-1 group-hover:text-amber-600 transition-all" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 mb-1">자격증 시험·지원 찾기</h2>
            <p className="text-sm text-slate-500 leading-relaxed">
              시험 일정, 응시자격 안내부터 국비 훈련·응시료 지원까지 한 번에 찾으세요.
            </p>
          </Link>
        </section>

        {/* Categories */}
        <section className="mb-14">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">카테고리별 지원사업</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">관심 있는 대상이나 분야를 선택해 보세요.</p>
            </div>
            <Link
              href="/search"
              className="text-xs sm:text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              전체보기 <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-3">
            {categories.map((cat) => (
              <Link
                key={cat.name}
                href={`/search?q=${encodeURIComponent(cat.name)}`}
                className="group flex flex-col items-center gap-2.5 p-4 bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_8px_-2px_rgba(15,23,42,0.03)] hover:border-blue-200 hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${cat.color}`}>
                  <cat.icon className="w-5 h-5" />
                </div>
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-xs sm:text-sm font-semibold text-slate-700 group-hover:text-slate-900 text-center">
                    {cat.name}
                  </span>
                  <span className="text-[11px] text-slate-400 text-center leading-tight">
                    {cat.hint}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Latest Programs Preview */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">최근 등록·접수 공고</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">정부24와 기업마당 API 기준 공고 목록과 현재 접수 상태를 확인하세요.</p>
            </div>
            <Link
              href="/search"
              className="text-xs sm:text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              더보기 <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <Suspense fallback={<LatestProgramsSkeleton />}>
            <LatestPrograms />
          </Suspense>
        </section>
      </main>

      <Footer />
    </div>
  )
}
