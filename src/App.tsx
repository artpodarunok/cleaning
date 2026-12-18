import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Minus,
  Play,
  Plus,
  Quote,
  Sparkles,
  Star,
  ThumbsUp,
  X,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar, type AppView } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import {
  BookingSection,
  type BookingSelectionContext,
} from './components/BookingSection';
import { FooterSection } from './components/FooterSection';
import { GraphicsStudioView } from './components/GraphicsStudioView';
import { JournalView } from './components/JournalView';
import { MyBookingsView } from './components/MyBookingsView';
import {
  ARTICLES,
  FAQ_ITEMS,
  FREQUENCY_LABELS,
  GENERATED_IMAGES,
  PARTNER_BRANDS,
  PRICING_PLANS,
  PROCESS_STEPS,
  REVIEWS,
  SERVICES,
  type BookingGoal,
  type FrequencyKey,
  type PlanKey,
} from './data/neatifyData';

const STEP_ICONS = [CalendarCheck, Sparkles, ThumbsUp];

function NeatifyApp() {
  const { user } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('home');
  const [journalSlug, setJournalSlug] = useState<string | null>(null);

  // Interactive landing page states
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [openServiceId, setOpenServiceId] = useState<string | null>(SERVICES[0].id);
  const [frequency, setFrequency] = useState<FrequencyKey>('one_time');
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  // Booking context state transferred across hero/services/pricing/footer
  const [bookingSelection, setBookingSelection] = useState<BookingSelectionContext>({
    serviceTitle: '',
    planKey: '',
    frequency: '',
    goal: 'inspection',
  });
  const [bookingFocusTrigger, setBookingFocusTrigger] = useState(0);

  const reviewTrackRef = useRef<HTMLDivElement | null>(null);
  const playBtnRef = useRef<HTMLButtonElement | null>(null);

  // Close walkthrough modal with Escape and restore focus
  useEffect(() => {
    if (!videoModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setVideoModalOpen(false);
        playBtnRef.current?.focus();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [videoModalOpen]);

  const scrollToAnchor = (anchor: string) => {
    requestAnimationFrame(() => {
      if (anchor === '#top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const target = document.querySelector(anchor);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const navigateView = (view: AppView, anchor?: string) => {
    if (view === 'journal' && !anchor) {
      setJournalSlug(null);
    }
    setActiveView(view);
    if (view === 'home' && anchor) {
      setTimeout(() => scrollToAnchor(anchor), 30);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const openBookingWith = (
    goal: BookingGoal,
    serviceTitle = '',
    planKey: PlanKey | '' = '',
    freq: FrequencyKey | '' = ''
  ) => {
    setBookingSelection({ serviceTitle, planKey, frequency: freq, goal });
    setActiveView('home');
    setBookingFocusTrigger((n) => n + 1);
    setTimeout(() => scrollToAnchor('#booking'), 40);
  };

  const scrollReviews = (dir: -1 | 1) => {
    const el = reviewTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 452, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-[#0B1E1B] overflow-x-hidden">
      <Navbar
        activeView={activeView}
        onNavigateView={navigateView}
        onContactClick={() => openBookingWith('contact')}
      />

      {activeView === 'studio' && (
        <GraphicsStudioView onBackHome={() => navigateView('home', '#top')} />
      )}

      {activeView === 'bookings' && (
        <MyBookingsView
          onBackHome={() => navigateView('home', '#top')}
          onBookNew={() => openBookingWith('inspection')}
        />
      )}

      {activeView === 'journal' && (
        <JournalView
          selectedSlug={journalSlug}
          onSelectSlug={setJournalSlug}
          onBackHome={() => navigateView('home', '#top')}
          onBookNow={() => openBookingWith('inspection')}
        />
      )}

      {activeView === 'home' && (
        <main>
          {/* 01. Interactive 3D Hero Stage */}
          <HeroSection
            onScheduleClick={() => openBookingWith('inspection')}
            onNavigateView={navigateView}
            isSignedIn={Boolean(user)}
            userName={user?.displayName}
          />

          {/* 02. Clients Strip */}
          <section
            id="clients"
            aria-label="Trusted clients"
            className="bg-white py-12 md:py-14 px-4 md:px-10 lg:px-20"
          >
            <div className="max-w-[1280px] mx-auto">
              <div className="flex items-center justify-between gap-10 overflow-x-auto no-scrollbar pb-10 border-b border-dashed border-[#0B1E1B]/18">
                {PARTNER_BRANDS.map((brand) => (
                  <span
                    key={brand}
                    className="font-display font-semibold text-lg md:text-xl tracking-tight text-[#0B1E1B]/35 hover:text-[#0B1E1B]/70 transition-colors whitespace-nowrap shrink-0"
                  >
                    {brand}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* 03. About & Proof Section */}
          <section
            id="about"
            className="bg-white pt-10 pb-20 lg:pt-14 lg:pb-28 px-4 md:px-10 lg:px-20"
          >
            <div className="max-w-[1280px] mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mb-16">
                <div className="lg:col-span-4">
                  <p className="text-sm font-medium uppercase tracking-wider text-[#06A054]">
                    About DCL House Cleaning Services
                  </p>
                </div>
                <div className="lg:col-span-8">
                  <h2 className="font-display font-medium text-[30px] sm:text-[38px] lg:text-[46px] leading-[1.16] text-[#0B1E1B] mb-7">
                    We combine disciplined crews, HEPA tools, and plant-based chemistry so every workspace opens spotless.
                  </h2>

                  {aboutExpanded && (
                    <div className="text-base text-[#0B1E1B]/75 leading-relaxed space-y-3 mb-7 max-w-2xl">
                      <p>
                        Founded for commercial studios, offices, and discerning homeowners, DCL House Cleaning Services replaces unpredictable vendors with documented zone-by-zone checklists and dedicated crew leads.
                      </p>
                      <p>
                        Every visit runs on insured W-2 specialists using color-coded microfiber cloths and refillable neutral formulas safe for stone, timber, glass, and people.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    aria-expanded={aboutExpanded}
                    onClick={() => setAboutExpanded((p) => !p)}
                    className="focus-dark ntf-arrow-btn h-12 pl-5 pr-1.5 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center gap-3 hover:bg-[#004c32] transition-colors cursor-pointer"
                  >
                    {aboutExpanded ? 'Show Less' : 'Learn More'}
                    <span className="w-9 h-9 rounded-lg bg-white text-[#003A26] flex items-center justify-center">
                      <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
                    </span>
                  </button>
                </div>
              </div>

              {/* #proof row: walkthrough poster + 2 dark green KPI cards */}
              <div
                id="proof"
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
              >
                <div className="lg:col-span-6 relative rounded-[24px] overflow-hidden bg-[#0B1E1B] min-h-[280px] sm:min-h-[340px] group">
                  <img
                    src={GENERATED_IMAGES.aboutWalkthrough}
                    loading="lazy"
                    decoding="async"
                    alt="DCL House Cleaning Services specialist inspecting a sunlit oak reception desk"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#0B1E1B]/55 via-transparent to-transparent"
                  />
                  <button
                    ref={playBtnRef}
                    type="button"
                    onClick={() => setVideoModalOpen(true)}
                    aria-label="Open DCL House Cleaning Services cleaning walkthrough"
                    className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-white text-[#003A26] flex items-center justify-center shadow-xl hover:scale-105 transition-transform cursor-pointer"
                  >
                    <Play className="w-6 h-6 ml-0.5 fill-[#003A26]" />
                  </button>
                </div>

                <div className="lg:col-span-3 rounded-[24px] bg-[#003A26] text-white p-7 flex flex-col justify-between min-h-[280px] sm:min-h-[340px]">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#B5F534]">
                    Spaces serviced
                  </p>
                  <div>
                    <p className="font-display font-medium text-5xl sm:text-6xl tabular-nums mb-2">
                      1,420+
                    </p>
                    <p className="text-sm text-white/75 leading-relaxed">
                      Commercial offices, studios, and residences maintained since 2021.
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-3 rounded-[24px] bg-[#132826] text-white p-7 flex flex-col justify-between min-h-[280px] sm:min-h-[340px]">
                  <p className="text-xs font-medium uppercase tracking-wider text-[#B5F534]">
                    On-time arrival
                  </p>
                  <div>
                    <p className="font-display font-medium text-5xl sm:text-6xl tabular-nums mb-2">
                      98.4%
                    </p>
                    <p className="text-sm text-white/75 leading-relaxed">
                      Verified crew check-ins across morning and after-hours rotations.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 04. Services Accordion (#0B1E1B) */}
          <section
            id="services"
            className="bg-[#0B1E1B] text-white py-20 lg:py-28 px-4 md:px-10 lg:px-20"
          >
            <div className="max-w-[1280px] mx-auto">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mb-14">
                <div className="lg:col-span-7">
                  <p className="text-sm font-medium uppercase tracking-wider text-[#B5F534] mb-3">
                    Our Services
                  </p>
                  <h2 className="font-display font-medium text-[40px] sm:text-[52px] lg:text-[62px] leading-[1.06]">
                    Tailored care for{' '}
                    <span className="font-editorial text-[#B5F534] text-[46px] sm:text-[58px] lg:text-[70px]">
                      every space
                    </span>
                  </h2>
                </div>
                <p className="lg:col-span-5 text-base text-white/70 leading-relaxed lg:text-right lg:ml-auto max-w-md">
                  Select a category to inspect included facility scopes, then pass it directly to your booking request.
                </p>
              </div>

              <div className="space-y-4">
                {SERVICES.map((svc) => {
                  const isOpen = openServiceId === svc.id;
                  return (
                    <div
                      key={svc.id}
                      className={`rounded-[24px] overflow-hidden transition-colors duration-200 ${
                        isOpen
                          ? 'bg-white text-[#0B1E1B]'
                          : 'bg-[#132826] text-white border border-white/8 hover:border-[#B5F534]/35'
                      }`}
                    >
                      {!isOpen ? (
                        <button
                          type="button"
                          aria-expanded={false}
                          aria-controls={`panel-${svc.id}`}
                          onClick={() => setOpenServiceId(svc.id)}
                          className="w-full px-6 sm:px-8 py-7 flex items-center justify-between gap-6 text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-5 sm:gap-8 min-w-0">
                            <span className="font-display text-xl sm:text-2xl font-medium text-white/35 tabular-nums shrink-0">
                              {svc.number}
                            </span>
                            <div className="min-w-0">
                              <h3 className="font-display text-2xl sm:text-[32px] font-medium leading-tight">
                                {svc.title}
                              </h3>
                              <p className="text-sm text-white/65 mt-1 truncate">
                                {svc.shortDesc}
                              </p>
                            </div>
                          </div>
                          <span className="w-11 h-11 rounded-xl bg-white/10 text-[#B5F534] flex items-center justify-center shrink-0">
                            <Plus className="w-5 h-5" />
                          </span>
                        </button>
                      ) : (
                        <div
                          id={`panel-${svc.id}`}
                          className="p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
                        >
                          <div className="lg:col-span-6 flex flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-4 mb-6">
                                <div className="flex items-baseline gap-4">
                                  <span className="font-display text-3xl sm:text-4xl font-medium text-[#0B1E1B]/22 tabular-nums">
                                    {svc.number}
                                  </span>
                                  <h3 className="font-display text-3xl sm:text-[40px] font-medium leading-[1.1] text-[#0B1E1B]">
                                    {svc.title}
                                  </h3>
                                </div>
                                <button
                                  type="button"
                                  aria-expanded={true}
                                  aria-label={`Collapse ${svc.title}`}
                                  onClick={() => setOpenServiceId(null)}
                                  className="focus-dark w-10 h-10 rounded-xl bg-[#F1F1F1] text-[#0B1E1B] flex items-center justify-center hover:bg-[#E6F3E3] shrink-0 cursor-pointer"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>

                              <p className="text-base text-[#0B1E1B]/75 leading-relaxed mb-7 max-w-lg">
                                {svc.fullDesc}
                              </p>

                              {/* Clean unboxed inline metadata separators */}
                              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-sm font-medium text-[#003A26] mb-9">
                                {svc.tags.map((tag, idx) => (
                                  <span key={tag} className="inline-flex items-center gap-2.5">
                                    {idx > 0 && (
                                      <span aria-hidden="true" className="text-[#0B1E1B]/25">
                                        ·
                                      </span>
                                    )}
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div>
                              <button
                                type="button"
                                onClick={() =>
                                  openBookingWith('cleaning', svc.title, '', '')
                                }
                                className="focus-dark ntf-arrow-btn h-13 pl-6 pr-1.5 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center gap-4 hover:bg-[#004c32] transition-colors cursor-pointer"
                              >
                                Book Now
                                <span className="w-10 h-10 rounded-lg bg-white text-[#003A26] flex items-center justify-center">
                                  <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
                                </span>
                              </button>
                            </div>
                          </div>

                          <div className="lg:col-span-6 rounded-2xl overflow-hidden bg-[#E6F3E3] min-h-[260px] lg:min-h-[380px]">
                            <img
                              src={svc.image}
                              loading="lazy"
                              decoding="async"
                              alt={svc.imageAlt}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 05. Pricing & Frequency (#E6F3E3) */}
          <section
            id="pricing"
            className="bg-[#E6F3E3] py-20 lg:py-28 px-4 md:px-10 lg:px-20"
          >
            <div className="max-w-[1280px] mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <p className="text-sm font-medium uppercase tracking-wider text-[#007942] mb-3">
                  Transparent Rates
                </p>
                <h2 className="font-display font-medium text-[40px] sm:text-[52px] lg:text-[62px] leading-[1.06] text-[#0B1E1B]">
                  <span className="font-editorial text-[#007942] text-[46px] sm:text-[60px] lg:text-[70px]">
                    Flexible pricing
                  </span>{' '}
                  for every schedule
                </h2>
              </div>

              {/* Frequency segmented control */}
              <div className="flex justify-center mb-12">
                <div
                  role="tablist"
                  aria-label="Cleaning frequency"
                  className="inline-flex flex-wrap justify-center gap-1 p-1.5 rounded-2xl bg-white shadow-sm border border-[#0B1E1B]/6"
                >
                  {(Object.keys(FREQUENCY_LABELS) as FrequencyKey[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={frequency === key}
                      onClick={() => setFrequency(key)}
                      className={`focus-dark px-5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        frequency === key
                          ? 'bg-[#03343C] text-white'
                          : 'text-[#0B1E1B]/72 hover:text-[#0B1E1B] hover:bg-[#E6F3E3]/70'
                      }`}
                    >
                      {FREQUENCY_LABELS[key]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
                {PRICING_PLANS.map((plan) => {
                  const rate = plan.rates[frequency];
                  const isFeatured = Boolean(plan.featured);
                  return (
                    <div
                      key={plan.key}
                      className={`rounded-[24px] p-8 flex flex-col justify-between ${
                        isFeatured
                          ? 'bg-[#003A26] text-white shadow-[0_24px_60px_rgba(0,58,38,0.18)]'
                          : 'bg-white text-[#0B1E1B] border border-[#0B1E1B]/6'
                      }`}
                    >
                      <div>
                        <h3
                          className={`font-display text-2xl font-semibold mb-2 ${
                            isFeatured ? 'text-[#B5F534]' : 'text-[#007942]'
                          }`}
                        >
                          {plan.name}
                        </h3>
                        <p
                          className={`text-sm leading-relaxed min-h-[44px] mb-7 ${
                            isFeatured ? 'text-white/78' : 'text-[#0B1E1B]/68'
                          }`}
                        >
                          {plan.subtitle}
                        </p>

                        <div className="mb-8 flex items-baseline gap-1.5">
                          {rate.amount !== null ? (
                            <>
                              <span className="font-display font-medium text-5xl tabular-nums">
                                ${rate.amount}
                              </span>
                              <span
                                className={`text-sm ${
                                  isFeatured ? 'text-white/70' : 'text-[#0B1E1B]/60'
                                }`}
                              >
                                {rate.unit}
                              </span>
                            </>
                          ) : (
                            <span className="font-display font-medium text-4xl">
                              {rate.note || 'Custom quote'}
                            </span>
                          )}
                        </div>

                        <ul
                          className={`space-y-3.5 text-sm border-t pt-6 mb-10 ${
                            isFeatured
                              ? 'border-white/14 text-white/90'
                              : 'border-[#0B1E1B]/8 text-[#0B1E1B]/80'
                          }`}
                        >
                          {plan.features.map((feat) => (
                            <li key={feat} className="flex items-start gap-2.5">
                              <Check
                                className={`w-4 h-4 mt-0.5 shrink-0 ${
                                  isFeatured ? 'text-[#B5F534]' : 'text-[#06A054]'
                                }`}
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          openBookingWith(
                            rate.amount !== null ? 'cleaning' : 'quote',
                            '',
                            plan.key,
                            frequency
                          )
                        }
                        className={`ntf-arrow-btn w-full h-13 rounded-xl text-sm font-semibold inline-flex items-center justify-between pl-5 pr-1.5 transition-colors cursor-pointer ${
                          isFeatured
                            ? 'bg-white text-[#003A26] hover:bg-[#E6F3E3]'
                            : 'bg-[#003A26] text-white hover:bg-[#004c32]'
                        }`}
                      >
                        {rate.amount !== null ? 'Get Started' : 'Request Quote'}
                        <span
                          className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            isFeatured
                              ? 'bg-[#003A26] text-white'
                              : 'bg-white text-[#003A26]'
                          }`}
                        >
                          <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 06. Process Section */}
          <section
            id="process"
            className="bg-white py-20 lg:py-28 px-4 md:px-10 lg:px-20"
          >
            <div className="max-w-[1280px] mx-auto">
              <div className="flex flex-wrap items-end justify-between gap-6 mb-14">
                <div>
                  <p className="text-sm font-medium uppercase tracking-wider text-[#06A054] mb-3">
                    How It Works
                  </p>
                  <h2 className="font-display font-medium text-[40px] sm:text-[52px] lg:text-[62px] leading-[1.06] text-[#0B1E1B]">
                    Simple{' '}
                    <span className="font-editorial text-[#06A054] text-[46px] sm:text-[58px] lg:text-[70px]">
                      three-step
                    </span>{' '}
                    care
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openBookingWith('contact')}
                  className="focus-dark ntf-arrow-btn h-13 pl-6 pr-1.5 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center gap-4 hover:bg-[#004c32] transition-colors cursor-pointer"
                >
                  Get in Touch
                  <span className="w-10 h-10 rounded-lg bg-white text-[#003A26] flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                {PROCESS_STEPS.map((step, idx) => {
                  const Icon = STEP_ICONS[idx];
                  return (
                    <div
                      key={step.number}
                      className="rounded-[24px] bg-[#F1F1F1] p-8 flex flex-col justify-between min-h-[310px]"
                    >
                      <div className="flex items-start justify-between mb-14">
                        <span className="w-12 h-12 rounded-full bg-[#003A26] text-[#B5F534] flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </span>
                        <span className="font-display text-5xl font-medium text-[#0B1E1B]/12 tabular-nums">
                          {step.number}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-display text-2xl font-medium text-[#0B1E1B] mb-2.5">
                          {step.title}
                        </h3>
                        <p className="text-sm text-[#0B1E1B]/72 leading-relaxed">
                          {step.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 07. Reviews Horizontal Carousel (#E6F3E3) */}
          <section
            id="reviews"
            className="bg-[#E6F3E3] py-20 lg:py-28 px-4 md:px-10 lg:px-20 overflow-hidden"
          >
            <div className="max-w-[1280px] mx-auto">
              <div className="flex flex-wrap items-end justify-between gap-6 mb-12">
                <div className="max-w-xl">
                  <p className="text-sm font-medium uppercase tracking-wider text-[#007942] mb-3">
                    Testimonials
                  </p>
                  <h2 className="font-display font-medium text-[40px] sm:text-[52px] lg:text-[60px] leading-[1.06] text-[#0B1E1B]">
                    Trusted by{' '}
                    <span className="font-editorial text-[#007942] text-[46px] sm:text-[58px] lg:text-[68px]">
                      local teams
                    </span>
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Previous testimonials"
                    onClick={() => scrollReviews(-1)}
                    className="focus-dark w-11 h-11 rounded-xl bg-white border border-[#0B1E1B]/10 text-[#0B1E1B] flex items-center justify-center hover:bg-[#003A26] hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next testimonials"
                    onClick={() => scrollReviews(1)}
                    className="focus-dark w-11 h-11 rounded-xl bg-white border border-[#0B1E1B]/10 text-[#0B1E1B] flex items-center justify-center hover:bg-[#003A26] hover:text-white transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div
                ref={reviewTrackRef}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') scrollReviews(1);
                  if (e.key === 'ArrowLeft') scrollReviews(-1);
                }}
                aria-label="Client testimonial cards"
                className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-2 outline-none"
              >
                {REVIEWS.map((rev) => (
                  <article
                    key={rev.id}
                    className="snap-start shrink-0 w-[86vw] sm:w-[432px] rounded-[24px] bg-white p-8 flex flex-col justify-between border border-[#0B1E1B]/6"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-6">
                        <span className="font-display text-sm font-semibold text-[#0B1E1B]/55">
                          {rev.company}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B1E1B] tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#06A054] text-[#06A054]" />
                          {rev.rating.toFixed(1)}
                        </span>
                      </div>
                      <Quote className="w-7 h-7 text-[#06A054] mb-4" aria-hidden="true" />
                      <p className="text-base text-[#0B1E1B]/85 leading-relaxed mb-8">
                        {rev.quote}
                      </p>
                    </div>

                    <div className="pt-5 border-t border-dashed border-[#0B1E1B]/14 flex items-end justify-between gap-3">
                      <div>
                        <p className="font-display font-semibold text-sm text-[#0B1E1B]">
                          {rev.author}
                        </p>
                        <p className="text-xs text-[#0B1E1B]/60">{rev.role}</p>
                      </div>
                      <p className="text-[11px] font-medium text-[#007942] text-right">
                        {rev.outcome}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>

          {/* 08. Booking Section */}
          <BookingSection
            selection={bookingSelection}
            onClearSelection={() =>
              setBookingSelection({
                serviceTitle: '',
                planKey: '',
                frequency: '',
                goal: 'inspection',
              })
            }
            focusTrigger={bookingFocusTrigger}
          />

          {/* 09. FAQ Section over dark-scrimmed team photo */}
          <section
            id="faq"
            className="relative bg-[#0B1E1B] text-white py-24 lg:py-32 px-4 md:px-10 lg:px-20 overflow-hidden"
          >
            <img
              src={GENERATED_IMAGES.faqBackdrop}
              loading="lazy"
              decoding="async"
              alt="DCL House Cleaning Services team wiping glass partitions in a modern studio"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[#0B1E1B]/72"
            />

            <div className="relative z-10 max-w-[768px] mx-auto">
              <div className="text-center mb-12">
                <p className="text-sm font-medium uppercase tracking-wider text-[#B5F534] mb-3">
                  FAQ
                </p>
                <h2 className="font-display font-medium text-[40px] sm:text-[52px] lg:text-[60px] leading-[1.06]">
                  Questions,{' '}
                  <span className="font-editorial text-[#B5F534] text-[46px] sm:text-[58px] lg:text-[68px]">
                    clearly answered
                  </span>
                </h2>
              </div>

              <div className="space-y-3">
                {FAQ_ITEMS.map((item) => {
                  const isOpen = openFaqId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-white text-[#0B1E1B] overflow-hidden"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={`faq-panel-${item.id}`}
                        onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                        className="focus-dark w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="text-xs font-semibold text-[#06A054] tabular-nums shrink-0">
                            {item.number}
                          </span>
                          <span className="font-display font-medium text-base sm:text-lg">
                            {item.question}
                          </span>
                        </div>
                        <span className="w-8 h-8 rounded-lg bg-[#E6F3E3] text-[#003A26] flex items-center justify-center shrink-0">
                          {isOpen ? (
                            <Minus className="w-4 h-4" />
                          ) : (
                            <Plus className="w-4 h-4" />
                          )}
                        </span>
                      </button>
                      {isOpen && (
                        <div
                          id={`faq-panel-${item.id}`}
                          className="px-6 pb-6 pt-0 pl-14 text-sm text-[#0B1E1B]/75 leading-relaxed"
                        >
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 10. Articles (staggered editorial row) */}
          <section
            id="articles"
            className="bg-white py-20 lg:py-28 px-4 md:px-10 lg:px-20"
          >
            <div className="max-w-[1280px] mx-auto">
              <div className="flex flex-wrap items-end justify-between gap-6 mb-14">
                <div>
                  <p className="text-sm font-medium uppercase tracking-wider text-[#06A054] mb-3">
                    From Our Blog
                  </p>
                  <h2 className="font-display font-medium text-[40px] sm:text-[52px] lg:text-[60px] leading-[1.06] text-[#0B1E1B]">
                    Practical{' '}
                    <span className="font-editorial text-[#06A054] text-[46px] sm:text-[58px] lg:text-[68px]">
                      cleaning guides
                    </span>
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateView('journal')}
                  className="focus-dark ntf-arrow-btn h-13 pl-6 pr-1.5 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center gap-4 hover:bg-[#004c32] transition-colors cursor-pointer"
                >
                  Read all Articles
                  <span className="w-10 h-10 rounded-lg bg-white text-[#003A26] flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                {ARTICLES.map((art) => (
                  <button
                    key={art.slug}
                    type="button"
                    onClick={() => {
                      setJournalSlug(art.slug);
                      navigateView('journal', art.slug);
                    }}
                    className="focus-dark group text-left flex flex-col cursor-pointer"
                  >
                    <div
                      className={`w-full rounded-[24px] overflow-hidden bg-[#E6F3E3] mb-5 ${
                        art.featured
                          ? 'aspect-[4/4.6] md:h-[460px]'
                          : 'aspect-[4/3.5] md:h-[360px]'
                      }`}
                    >
                      <img
                        src={art.image}
                        loading="lazy"
                        decoding="async"
                        alt={art.imageAlt}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#0B1E1B]/58 mb-2">
                      <span className="font-medium text-[#06A054]">{art.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{art.date}</span>
                    </div>
                    <h3 className="font-display text-xl sm:text-[22px] font-medium text-[#0B1E1B] group-hover:text-[#003A26] leading-snug">
                      {art.title}
                    </h3>
                  </button>
                ))}
              </div>
            </div>
          </section>
        </main>
      )}

      {/* 11. Footer */}
      <FooterSection
        onNavigateView={navigateView}
        onQuoteClick={() => openBookingWith('quote')}
      />

      {/* Walkthrough Modal */}
      {videoModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="DCL House Cleaning Services walkthrough preview"
          className="fixed inset-0 z-[70] bg-[#0B1E1B]/85 flex items-center justify-center p-4"
          onClick={() => {
            setVideoModalOpen(false);
            playBtnRef.current?.focus();
          }}
        >
          <div
            className="max-w-3xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#0B1E1B]/8">
              <div>
                <h3 className="font-display font-semibold text-base text-[#0B1E1B]">
                  Inside a DCL House Cleaning Services Walkthrough
                </h3>
                <p className="text-xs text-[#0B1E1B]/60">
                  Subtitled photo walkthrough of our 3-zone inspection checklist
                </p>
              </div>
              <button
                type="button"
                aria-label="Close walkthrough modal"
                onClick={() => {
                  setVideoModalOpen(false);
                  playBtnRef.current?.focus();
                }}
                className="w-9 h-9 rounded-lg bg-[#F1F1F1] text-[#0B1E1B] flex items-center justify-center hover:bg-[#E6F3E3] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video bg-[#0B1E1B] relative">
              <img
                src={GENERATED_IMAGES.aboutWalkthrough}
                alt="DCL House Cleaning Services specialist inspecting oak reception desk"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#0B1E1B]/90 to-transparent text-white text-sm">
                “Step 1: High-touch wood and glass detailing using low-VOC neutral sprays, followed by HEPA floor extraction and supervisor sign-off.”
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <NeatifyApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
