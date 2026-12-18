import { useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { GENERATED_IMAGES } from '../data/neatifyData';
import { NeatifyLogoMark, type AppView } from './Navbar';

interface FooterSectionProps {
  onNavigateView: (view: AppView, anchor?: string) => void;
  onQuoteClick: () => void;
}

export function FooterSection({ onNavigateView, onQuoteClick }: FooterSectionProps) {
  const [subEmail, setSubEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subMessage, setSubMessage] = useState<string | null>(null);
  const [subError, setSubError] = useState<string | null>(null);

  const handleSubscribe = async (e: FormEvent) => {
    e.preventDefault();
    setSubError(null);
    setSubMessage(null);
    const cleaned = subEmail.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleaned)) {
      setSubError('Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setSubError('Please confirm consent to receive updates.');
      return;
    }
    setSubmitting(true);
    try {
      const id = 'sub_' + cleaned.replace(/[^a-z0-9]/g, '_').slice(0, 96);
      await setDoc(doc(db, 'newsletterSubscribers', id), {
        email: cleaned,
        consentAccepted: true,
        createdAt: serverTimestamp(),
      });
      setSubMessage('You are subscribed to DCL House Cleaning Services seasonal checklists.');
      setSubEmail('');
      setConsent(false);
    } catch {
      setSubError('Unable to save subscription right now. Please try again later.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer
      id="footer"
      className="relative bg-[#0B1E1B] text-white overflow-hidden pt-20 pb-12 px-4 md:px-10 lg:px-20"
    >
      <img
        src={GENERATED_IMAGES.footerBackdrop}
        alt="Spotless modern corporate lobby at dusk"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-35"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B1E1B]/80 via-[#0B1E1B]/72 to-[#0B1E1B]/95"
      />

      <div className="relative z-10 max-w-[1240px] mx-auto">
        {/* Green floating panel from Neatify TZ */}
        <div className="bg-[#003A26] rounded-[32px] p-7 sm:p-10 lg:p-14 border border-white/10 shadow-[0_32px_80px_rgba(0,0,0,0.45)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pb-10 border-b border-white/12">
            {/* Left: Brand & Newsletter */}
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-display font-semibold mb-4">
                <span className="w-9 h-9 rounded-lg bg-[#06A054]/30 flex items-center justify-center shrink-0">
                  <NeatifyLogoMark className="w-5 h-5" />
                </span>
                DCL House Cleaning Services
              </div>
              <p className="text-sm text-white/78 leading-relaxed max-w-sm mb-6">
                Receive quarterly facility care checklists, eco-cleaning notes, and seasonal service windows directly in your inbox.
              </p>

              {subMessage ? (
                <div className="inline-flex items-center gap-2 text-xs font-medium text-[#B5F534] bg-[#132826] border border-[#315A48] rounded-xl px-4 py-3">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {subMessage}
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="space-y-3 max-w-sm" noValidate>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={subEmail}
                      onChange={(e) => setSubEmail(e.target.value)}
                      placeholder="you@company.com"
                      aria-label="Newsletter email address"
                      className="flex-1 h-11 px-4 rounded-xl bg-[#315A48] text-white placeholder:text-white/50 text-sm outline-none border border-transparent focus:border-[#B5F534]"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="h-11 px-4 rounded-xl bg-[#B5F534] text-[#0B1E1B] text-xs font-semibold hover:bg-[#c6f85c] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {submitting ? 'Saving...' : 'Subscribe'}
                    </button>
                  </div>
                  <label className="flex items-start gap-2 text-[11px] text-white/70 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5 accent-[#B5F534]"
                    />
                    <span>I agree to receive occasional care updates from DCL House Cleaning Services.</span>
                  </label>
                  {subError && <p className="text-xs text-[#B5F534]">{subError}</p>}
                </form>
              )}
            </div>

            {/* Right: Navigation & Contacts */}
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B5F534] mb-4">
                  Explore
                </p>
                <ul className="space-y-2.5 text-sm text-white/80">
                  <li>
                    <button type="button" onClick={() => onNavigateView('home', '#about')} className="hover:text-white cursor-pointer">
                      About Us
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigateView('home', '#services')} className="hover:text-white cursor-pointer">
                      Services
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigateView('home', '#pricing')} className="hover:text-white cursor-pointer">
                      Pricing
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigateView('home', '#reviews')} className="hover:text-white cursor-pointer">
                      Testimonials
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B5F534] mb-4">
                  Workspace
                </p>
                <ul className="space-y-2.5 text-sm text-white/80">
                  <li>
                    <button type="button" onClick={() => onNavigateView('studio')} className="hover:text-white cursor-pointer">
                      Graphics Studio
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigateView('journal')} className="hover:text-white cursor-pointer">
                      Journal
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigateView('bookings')} className="hover:text-white cursor-pointer">
                      My Bookings
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onNavigateView('home', '#faq')} className="hover:text-white cursor-pointer">
                      FAQ
                    </button>
                  </li>
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#B5F534] mb-4">
                  Contact
                </p>
                <div className="space-y-2 text-sm text-white/80">
                  <p>
                    <a href="tel:+15125557842" className="hover:text-white tabular-nums">
                      (512) 555-7842
                    </a>
                  </p>
                  <p>
                    <a href="mailto:info@dclhousecleaning.com" className="hover:text-white">
                      info@dclhousecleaning.com
                    </a>
                  </p>
                  <p className="text-xs text-white/65 leading-relaxed">
                    2458 Maplewood Drive
                    <br />
                    Austin, TX 78704
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom bar inside green panel: 3 avatars + CTA */}
          <div className="pt-8 flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-3.5">
              <div className="flex -space-x-2" aria-hidden="true">
                <span className="w-9 h-9 rounded-full ring-2 ring-[#003A26] bg-[#B5F534] text-[#0B1E1B] text-xs font-bold flex items-center justify-center">
                  MJ
                </span>
                <span className="w-9 h-9 rounded-full ring-2 ring-[#003A26] bg-[#E6F3E3] text-[#003A26] text-xs font-bold flex items-center justify-center">
                  SR
                </span>
                <span className="w-9 h-9 rounded-full ring-2 ring-[#003A26] bg-[#06A054] text-white text-xs font-bold flex items-center justify-center">
                  AL
                </span>
              </div>
              <p className="text-sm sm:text-base font-medium text-white/92">
                Your questions are always welcome
              </p>
            </div>

            <button
              type="button"
              onClick={onQuoteClick}
              className="ntf-arrow-btn h-12 pl-5 pr-1.5 rounded-xl bg-white text-[#003A26] text-sm font-semibold inline-flex items-center gap-3 hover:bg-[#E6F3E3] transition-colors cursor-pointer"
            >
              Get a Quote
              <span className="w-9 h-9 rounded-lg bg-[#003A26] text-white flex items-center justify-center">
                <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
              </span>
            </button>
          </div>
        </div>

        {/* Quiet legal footer line */}
        <div className="mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-white/55">
          <p>Copyright © {new Date().getFullYear()} DCL House Cleaning Services. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span>Commercial &amp; Residential Care</span>
            <span>Austin, Texas</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
