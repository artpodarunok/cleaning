import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, RotateCcw, Star } from 'lucide-react';
import { HeroScene3D, type CleanStateMode, type HeroCameraPreset } from './HeroScene3D';
import type { AppView } from './Navbar';

interface HeroSectionProps {
  onScheduleClick: () => void;
  onNavigateView: (view: AppView) => void;
  isSignedIn: boolean;
  userName?: string | null;
}

const AVATAR_INITIALS = [
  { label: 'HL', bg: '#06A054', text: '#FFFFFF' },
  { label: 'DM', bg: '#E6F3E3', text: '#003A26' },
  { label: 'CB', bg: '#B5F534', text: '#0B1E1B' },
  { label: 'KT', bg: '#132826', text: '#FFFFFF' },
];

export function HeroSection({
  onScheduleClick,
  onNavigateView,
  isSignedIn,
  userName,
}: HeroSectionProps) {
  const [cameraPreset, setCameraPreset] = useState<HeroCameraPreset>('overview');
  const [activePresetBtn, setActivePresetBtn] = useState<HeroCameraPreset | null>('overview');
  const [cleanState, setCleanState] = useState<CleanStateMode>('sparkling');
  const [resetSignal, setResetSignal] = useState(0);
  const [dockOpen, setDockOpen] = useState(true);

  const selectPreset = (preset: HeroCameraPreset) => {
    setCameraPreset(preset);
    setActivePresetBtn(preset);
    setResetSignal((n) => n + 1);
  };

  return (
    <section
      id="top"
      className="relative w-full min-h-[710px] lg:min-h-[860px] h-[100svh] max-h-[960px] bg-[#0B1E1B] overflow-hidden"
    >
      {/* Full-bleed interactive Three.js 3D hero stage */}
      <HeroScene3D
        cameraPreset={cameraPreset}
        cleanState={cleanState}
        resetSignal={resetSignal}
        onUserOrbit={() => setActivePresetBtn(null)}
      />

      {/* Measured contrast scrim from Neatify TZ: #0B1E1B 82% -> 40% -> 8% */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,30,27,0.88) 0%, rgba(11,30,27,0.52) 45%, rgba(11,30,27,0.12) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32"
        style={{
          background:
            'linear-gradient(0deg, rgba(11,30,27,0.68) 0%, rgba(11,30,27,0) 100%)',
        }}
      />

      {/* Semantic hero overlay content */}
      <div className="relative z-10 pointer-events-none h-full max-w-[1440px] mx-auto px-4 md:px-10 lg:px-20 flex flex-col justify-center pt-24 pb-28">
        <div className="pointer-events-auto max-w-[700px]">
          {/* Social proof rating row */}
          <div className="flex flex-wrap items-center gap-3.5 mb-7">
            <div className="flex -space-x-2.5" aria-hidden="true">
              {AVATAR_INITIALS.map((av) => (
                <span
                  key={av.label}
                  className="w-9 h-9 rounded-full ring-2 ring-[#0B1E1B] flex items-center justify-center text-xs font-semibold"
                  style={{ backgroundColor: av.bg, color: av.text }}
                >
                  {av.label}
                </span>
              ))}
            </div>
            <div>
              <div className="flex items-center gap-1 mb-0.5" aria-label="Rated 4.9 out of 5 stars">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <Star key={idx} className="w-3.5 h-3.5 fill-[#B5F534] text-[#B5F534]" />
                ))}
              </div>
              <p className="text-xs font-medium text-white/90 tracking-wide tabular-nums">
                4.9 / 5 · 1k+ Verified Reviews
              </p>
            </div>
          </div>

          {/* Display Headline */}
          <h1 className="font-display font-medium text-white text-[44px] sm:text-[56px] lg:text-[84px] xl:text-[92px] leading-[1.03] mb-6">
            <span className="block">Spotless Spaces,</span>
            <span className="block font-editorial text-[#B5F534] font-medium text-[50px] sm:text-[64px] lg:text-[96px] xl:text-[104px] leading-[0.98] tracking-normal">
              Seamless Service
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-base sm:text-lg lg:text-[20px] leading-[1.45] text-white/85 max-w-[520px] mb-9">
            Dedicated janitorial and restoration teams delivering reliable commercial and residential care tailored to your space — on time, every visit.
          </p>

          {/* Primary CTA + clean workspace secondary links */}
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onScheduleClick}
              className="ntf-arrow-btn h-14 pl-6 pr-1 rounded-xl bg-white text-[#0B1E1B] text-[15px] font-semibold inline-flex items-center gap-4 hover:bg-[#E6F3E3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Schedule an Inspection
              <span className="w-12 h-12 rounded-[10px] bg-[#003A26] text-white flex items-center justify-center">
                <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
              </span>
            </button>

            <div className="flex items-center gap-5 text-sm font-medium text-white/85">
              <button
                type="button"
                onClick={() => onNavigateView('studio')}
                className="underline decoration-[#B5F534]/70 underline-offset-4 hover:text-[#B5F534] transition-colors whitespace-nowrap cursor-pointer"
              >
                Open Graphics Studio
              </button>
              <button
                type="button"
                onClick={() => onNavigateView('bookings')}
                className="hover:text-[#B5F534] transition-colors whitespace-nowrap cursor-pointer"
              >
                {isSignedIn ? `My Bookings (${userName?.split(' ')[0] || 'Account'})` : 'My Bookings'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Bottom 3D Control Dock (solid rgba surface, no backdrop-filter over WebGL) */}
      <div className="absolute bottom-4 md:bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center max-w-[94vw]">
        <button
          type="button"
          onClick={() => setDockOpen((open) => !open)}
          aria-expanded={dockOpen}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-t-xl bg-[#0B1E1B]/92 text-white/85 text-xs font-medium border border-b-0 border-white/15 hover:text-[#B5F534] transition-colors whitespace-nowrap cursor-pointer"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide 3D Controls
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              3D Scene Controls
            </>
          )}
        </button>

        {dockOpen && (
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-center gap-2 sm:gap-3 px-3 py-2.5 rounded-2xl bg-[#0B1E1B]/92 border border-white/15 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8" role="group" aria-label="Camera views">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'surface', label: 'Surface' },
                  { id: 'kit', label: 'Kit Detail' },
                ] as const
              ).map((view) => (
                <button
                  key={view.id}
                  type="button"
                  onClick={() => selectPreset(view.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    activePresetBtn === view.id
                      ? 'bg-[#B5F534] text-[#0B1E1B]'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {view.label}
                </button>
              ))}
            </div>

            <div className="hidden sm:block w-px h-6 bg-white/15" aria-hidden="true" />

            <div className="flex items-center gap-1 p-1 rounded-xl bg-white/8" role="group" aria-label="Surface state">
              <button
                type="button"
                onClick={() => setCleanState('before')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  cleanState === 'before'
                    ? 'bg-white text-[#0B1E1B]'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                Before
              </button>
              <button
                type="button"
                onClick={() => setCleanState('sparkling')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  cleanState === 'sparkling'
                    ? 'bg-[#06A054] text-white'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                Sparkling
              </button>
            </div>

            <button
              type="button"
              onClick={() => selectPreset('overview')}
              title="Reset camera angle"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 text-white/85 text-xs font-medium hover:bg-white/15 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
