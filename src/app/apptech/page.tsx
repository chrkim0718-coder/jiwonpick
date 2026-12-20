import type { Metadata } from 'next'
import { Suspense } from 'react'
import { AppTechBoard } from '@/components/AppTechBoard'
import { Header } from '@/components/Header'
import { Footer } from '@/components/Footer'
import { archiveList, catalog } from '@/lib/apptech/archive'

const title='오늘의 앱테크'
const description='네이버페이 적립 정보를 날짜별로 확인하세요. 데일리 날짜 선택, 시간대별 미션 찾기, 링크 열기, 이 브라우저에서만 저장되는 완료 기록을 제공합니다.'
export const metadata: Metadata = {
  title, description, referrer:'no-referrer', alternates:{canonical:'https://ggul.chatgpts.kr/apptech'},
  openGraph:{title:`${title} | 꿀정보`,description,siteName:'꿀정보',locale:'ko_KR',type:'website',url:'https://ggul.chatgpts.kr/apptech'},
}
export default function AppTechPage() {
  return <div className="flex min-h-screen flex-col bg-slate-50">
    <Header/>
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-10"><Suspense fallback={<section id="bulk" className="rounded-2xl border border-indigo-100 bg-white p-5"><h1 className="text-2xl font-bold">오늘의 앱테크</h1><p className="text-sm text-slate-700">목록을 확인하고 있어요.</p></section>}><AppTechBoard catalog={catalog} archives={archiveList}/></Suspense></main>
    <Footer/>
  </div>
}
