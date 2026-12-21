interface CoupangBannerProps {
  className?: string
}

/**
 * 쿠팡 파트너스 검색바 위젯.
 * 모바일·데스크톱 모두 폭 100%, 높이 75px을 유지하도록 고정 높이로 감쌉니다.
 */
export function CoupangBanner({ className = '' }: CoupangBannerProps) {
  return (
    <div
      className={`w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] ${className}`}
    >
      <iframe
        src="https://coupa.ng/cr4Q4r"
        title="쿠팡 파트너스 배너"
        width="100%"
        height={75}
        frameBorder={0}
        scrolling="no"
        referrerPolicy="unsafe-url"
        loading="eager"
        className="block w-full h-[75px] border-0"
      />
    </div>
  )
}
