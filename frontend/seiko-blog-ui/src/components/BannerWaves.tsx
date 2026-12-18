export default function BannerWaves({ className }: { className: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative z-10 overflow-hidden ${className}`}>
      <div className="banner-wave animate-wave-slow" style={{ maskImage: "url(/bannerWave2.png)" }} />
      <div className="banner-wave animate-wave-fast" style={{ maskImage: "url(/bannerWave1.png)" }} />
    </div>
  );
}
