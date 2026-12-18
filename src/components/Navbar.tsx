import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';

export type AppView = 'home' | 'studio' | 'journal' | 'bookings';

interface NavbarProps {
  activeView: AppView;
  onNavigateView: (view: AppView, anchor?: string) => void;
  onContactClick: () => void;
}

export function NeatifyLogoMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2.5C12.8 7.6 16.4 11.2 21.5 12C16.4 12.8 12.8 16.4 12 21.5C11.2 16.4 7.6 12.8 2.5 12C7.6 11.2 11.2 7.6 12 2.5Z"
        fill="#B5F534"
      />
      <circle cx="12" cy="12" r="2.2" fill="#003A26" />
    </svg>
  );
}

export function Navbar({ activeView, onNavigateView, onContactClick }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleNav = (view: AppView, anchor?: string) => {
    setMobileOpen(false);
    onNavigateView(view, anchor);
  };

  return (
    <div className="fixed top-4 md:top-6 left-0 right-0 z-50 px-3.5 md:px-10 lg:px-20 pointer-events-none">
      <header className="pointer-events-auto max-w-[1280px] mx-auto h-14 md:h-16 bg-white rounded-2xl shadow-[0_10px_30px_rgba(11,30,27,0.12)] border border-[#0B1E1B]/6 px-3.5 md:px-4 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark only */}
        <button
          type="button"
          onClick={() => handleNav('home', '#top')}
          className="focus-dark inline-flex items-center gap-2.5 text-sm sm:text-base font-display font-semibold text-[#0B1E1B] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-[#003A26] flex items-center justify-center shrink-0">
            <NeatifyLogoMark className="w-4 h-4" />
          </span>
          DCL House Cleaning Services
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#0B1E1B]/80"
        >
          <button
            type="button"
            onClick={() => handleNav('home', '#services')}
            className="focus-dark hover:text-[#003A26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Services
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', '#pricing')}
            className="focus-dark hover:text-[#003A26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', '#process')}
            className="focus-dark hover:text-[#003A26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Process
          </button>
          <button
            type="button"
            onClick={() => handleNav('home', '#reviews')}
            className="focus-dark hover:text-[#003A26] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Reviews
          </button>
          <button
            type="button"
            onClick={() => handleNav('studio')}
            className={`focus-dark transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'studio'
                ? 'text-[#003A26] font-semibold underline decoration-[#06A054] underline-offset-4'
                : 'hover:text-[#003A26]'
            }`}
          >
            Studio
          </button>
        </nav>

        {/* Zone 3: 1 primary action on desktop, menu toggle on mobile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onContactClick}
            className="focus-dark ntf-arrow-btn hidden md:inline-flex items-center gap-3 h-11 pl-4 pr-1 rounded-xl bg-[#003A26] text-white text-sm font-medium hover:bg-[#004c32] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Contact Us
            <span className="w-9 h-9 rounded-lg bg-white text-[#003A26] flex items-center justify-center">
              <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
            </span>
          </button>
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="focus-dark lg:hidden w-10 h-10 rounded-xl bg-[#F1F1F1] text-[#0B1E1B] flex items-center justify-center hover:bg-[#E6F3E3] transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile full-width navigation panel */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="pointer-events-auto lg:hidden mt-3 max-w-[1280px] mx-auto bg-white rounded-2xl shadow-2xl border border-[#0B1E1B]/10 p-5"
        >
          <nav className="flex flex-col divide-y divide-[#0B1E1B]/8">
            <button
              type="button"
              onClick={() => handleNav('home', '#about')}
              className="py-3.5 text-left text-base font-medium text-[#0B1E1B] hover:text-[#003A26]"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', '#services')}
              className="py-3.5 text-left text-base font-medium text-[#0B1E1B] hover:text-[#003A26]"
            >
              Services
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', '#pricing')}
              className="py-3.5 text-left text-base font-medium text-[#0B1E1B] hover:text-[#003A26]"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', '#process')}
              className="py-3.5 text-left text-base font-medium text-[#0B1E1B] hover:text-[#003A26]"
            >
              Process
            </button>
            <button
              type="button"
              onClick={() => handleNav('home', '#reviews')}
              className="py-3.5 text-left text-base font-medium text-[#0B1E1B] hover:text-[#003A26]"
            >
              Testimonials
            </button>
            <button
              type="button"
              onClick={() => handleNav('journal')}
              className="py-3.5 text-left text-base font-medium text-[#0B1E1B] hover:text-[#003A26]"
            >
              Journal
            </button>
            <button
              type="button"
              onClick={() => handleNav('studio')}
              className="py-3.5 text-left text-base font-medium text-[#003A26]"
            >
              Brand Graphics Studio
            </button>
            <button
              type="button"
              onClick={() => handleNav('bookings')}
              className="py-3.5 text-left text-base font-medium text-[#0B1E1B] hover:text-[#003A26]"
            >
              My Bookings
            </button>
          </nav>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onContactClick();
            }}
            className="mt-4 w-full h-12 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center justify-between pl-4 pr-1.5"
          >
            Schedule an Inspection
            <span className="w-9 h-9 rounded-lg bg-white text-[#003A26] flex items-center justify-center">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
