import { Metadata } from 'next'
import './globals.css'
import { AdSenseScript } from '@/components/AdSense'
import { MobileNav } from '@/components/MobileNav'
import { Analytics } from '@vercel/analytics/next'

export const metadata: Metadata = {
  title: {
    default: '꿀정보 | 나에게 맞는 정부 지원금, 한 번에',
    template: '%s | 꿀정보',
  },
  description: '몰라서 놓치는 지원 혜택이 없도록. 정부 및 공공기관의 지원금, 복지 혜택, 창업 지원을 한곳에서 검색하세요.',
  keywords: ['정부지원금', '복지혜택', '창업지원', '소상공인', '청년지원', '지원사업'],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: '꿀정보',
    title: '꿀정보 | 나에게 맞는 정부 지원금, 한 번에',
    description: '몰라서 놓치는 지원 혜택이 없도록',
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    other: {
      'naver-site-verification': '41aaa080834657f74822ee0d2ac60dbe66138446',
    },
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <AdSenseScript />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased pb-20 md:pb-0 selection:bg-blue-600 selection:text-white">
        {children}
        <MobileNav />
        <Analytics />
      </body>
    </html>
  )
}
