import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  X,
} from 'lucide-react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  FREQUENCY_LABELS,
  SERVICE_LOCATIONS,
  SPACE_TYPES,
  type BookingGoal,
  type FrequencyKey,
  type PlanKey,
} from '../data/neatifyData';

export interface BookingSelectionContext {
  serviceTitle: string;
  planKey: PlanKey | '';
  frequency: FrequencyKey | '';
  goal: BookingGoal;
}

interface BookingSectionProps {
  selection: BookingSelectionContext;
  onClearSelection: () => void;
  focusTrigger: number;
}

interface FormErrors {
  name?: string;
  phone?: string;
  email?: string;
  spaceType?: string;
  preferredDate?: string;
  location?: string;
}

function generateIdempotencyKey(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return (
    'bk_' +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  );
}

function generateBookingRef(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  const code = Array.from(bytes)
    .map((b) => alphabet[b % alphabet.length])
    .join('');
  return `NTF-${year}-${code}`;
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const GOAL_LABELS: Record<BookingGoal, string> = {
  inspection: 'Site inspection',
  cleaning: 'Scheduled cleaning',
  quote: 'Custom quote',
  contact: 'General inquiry',
};

export function BookingSection({
  selection,
  onClearSelection,
  focusTrigger,
}: BookingSectionProps) {
  const { user } = useAuth();
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const spaceRef = useRef<HTMLSelectElement | null>(null);
  const dateRef = useRef<HTMLInputElement | null>(null);
  const locationRef = useRef<HTMLSelectElement | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [spaceType, setSpaceType] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [location, setLocation] = useState('');

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [pendingRef, setPendingRef] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    ref: string;
    name: string;
    summary: string;
  } | null>(null);

  // Sync focus when user arrives from Hero / Services / Pricing CTA
  useEffect(() => {
    if (focusTrigger > 0) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [focusTrigger]);

  // Autofill name/email softly when signed in if fields are still empty
  useEffect(() => {
    if (!user) return;
    if (!name && user.displayName) setName(user.displayName);
    if (!email && user.email) setEmail(user.email);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const minDate = getTodayIsoDate();

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    const trimmedName = name.trim();
    if (trimmedName.length < 1 || trimmedName.length > 80) {
      next.name = 'Please enter your name (1–80 characters).';
    }
    const cleanPhone = phone.trim();
    const digits = cleanPhone.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15 || cleanPhone.length > 30) {
      next.phone = 'Enter a valid phone number including area code.';
    }
    const cleanEmail = email.trim();
    if (cleanEmail.length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      next.email = 'Enter a valid email address or leave this field blank.';
    }
    if (!spaceType) {
      next.spaceType = 'Please choose the type of space to clean.';
    }
    if (preferredDate && preferredDate < minDate) {
      next.preferredDate = 'Please select today or a future date.';
    }
    if (!location) {
      next.location = 'Please select your service area.';
    }
    return next;
  };

  const focusFirstError = (errs: FormErrors) => {
    if (errs.name) nameRef.current?.focus();
    else if (errs.phone) phoneRef.current?.focus();
    else if (errs.email) emailRef.current?.focus();
    else if (errs.spaceType) spaceRef.current?.focus();
    else if (errs.preferredDate) dateRef.current?.focus();
    else if (errs.location) locationRef.current?.focus();
  };

  const executeBookingSubmit = async () => {
    const validationErrors = validate();
    setErrors(validationErrors);
    setSubmitError(null);

    if (Object.keys(validationErrors).length > 0) {
      focusFirstError(validationErrors);
      return;
    }

    const idempotencyKey = pendingKey || generateIdempotencyKey();
    const bookingRef = pendingRef || generateBookingRef();
    setPendingKey(idempotencyKey);
    setPendingRef(bookingRef);
    setSubmitting(true);

    const docPath = `bookings/${idempotencyKey}`;
    try {
      const bookingDocRef = doc(db, 'bookings', idempotencyKey);

      // For signed-in verified users, verify idempotency via read first
      const ownerId = user && user.emailVerified ? user.uid : '';
      if (ownerId) {
        try {
          const existingSnap = await getDoc(bookingDocRef);
          if (existingSnap.exists()) {
            const existingData = existingSnap.data();
            setConfirmedBooking({
              ref: existingData.bookingRef,
              name: existingData.name,
              summary: buildSummary(),
            });
            setSubmitting(false);
            return;
          }
        } catch {
          // Proceed with write attempt
        }
      }

      await setDoc(bookingDocRef, {
        bookingRef,
        idempotencyKey,
        ownerId,
        name: name.trim().slice(0, 80),
        phone: phone.trim().slice(0, 30),
        email: email.trim().slice(0, 160),
        spaceType: spaceType.slice(0, 60),
        preferredDate: preferredDate.slice(0, 20),
        location: location.slice(0, 100),
        selectedService: selection.serviceTitle.slice(0, 80),
        selectedPlan: selection.planKey.slice(0, 40),
        frequency: selection.frequency || '',
        goal: selection.goal,
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setConfirmedBooking({
        ref: bookingRef,
        name: name.trim(),
        summary: buildSummary(),
      });
      setPendingKey(null);
      setPendingRef(null);
      setName('');
      setPhone('');
      setSpaceType('');
      setPreferredDate('');
      setLocation('');
      if (!user) setEmail('');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      } catch {
        // Keep inputs intact for retry
      }
      setSubmitError(
        'We could not confirm delivery right now. Your details are saved below — click Retry to submit safely without creating a duplicate.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void executeBookingSubmit();
  };

  const buildSummary = () => {
    const parts: string[] = [];
    if (selection.serviceTitle) parts.push(selection.serviceTitle);
    if (selection.planKey) {
      const cap = selection.planKey.charAt(0).toUpperCase() + selection.planKey.slice(1);
      parts.push(`${cap} plan`);
    }
    if (selection.frequency) parts.push(FREQUENCY_LABELS[selection.frequency]);
    if (parts.length === 0) parts.push(GOAL_LABELS[selection.goal]);
    return parts.join(' · ');
  };

  const hasSelectionContext =
    Boolean(selection.serviceTitle) || Boolean(selection.planKey) || selection.goal !== 'inspection';

  return (
    <section id="booking" className="bg-white py-20 lg:py-28 px-4 md:px-10 lg:px-20">
      <div className="max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left: Direct Contacts */}
        <div className="lg:col-span-5">
          <p className="text-sm font-medium uppercase tracking-wider text-[#06A054] mb-4">
            Book an appointment
          </p>
          <h2
            ref={headingRef}
            tabIndex={-1}
            className="font-display font-medium text-[40px] sm:text-[52px] lg:text-[60px] leading-[1.06] text-[#0B1E1B] mb-5 outline-none"
          >
            Book your cleaning{' '}
            <span className="font-editorial text-[#06A054] text-[46px] sm:text-[58px] lg:text-[68px]">
              service today
            </span>
          </h2>
          <p className="text-base text-[#0B1E1B]/72 leading-relaxed max-w-[440px] mb-10">
            Looking for a reliable cleaning team? Share your space details and preferred visit window — a coordinator confirms timing within two business hours.
          </p>

          <div className="space-y-6">
            <a
              href="mailto:info@dclhousecleaning.com"
              className="focus-dark group flex items-center gap-4 text-[#0B1E1B] hover:text-[#003A26] transition-colors"
            >
              <span className="w-12 h-12 rounded-xl bg-[#003A26] text-white flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-medium text-[#0B1E1B]/60">Email address</p>
                <p className="text-base font-medium group-hover:underline">info@dclhousecleaning.com</p>
              </div>
            </a>

            <a
              href="tel:+15125557842"
              className="focus-dark group flex items-center gap-4 text-[#0B1E1B] hover:text-[#003A26] transition-colors"
            >
              <span className="w-12 h-12 rounded-xl bg-[#003A26] text-white flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-medium text-[#0B1E1B]/60">Phone number</p>
                <p className="text-base font-medium tabular-nums group-hover:underline">
                  (512) 555-7842
                </p>
              </div>
            </a>

            <div className="flex items-center gap-4 text-[#0B1E1B]">
              <span className="w-12 h-12 rounded-xl bg-[#003A26] text-white flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </span>
              <div>
                <p className="text-xs font-medium text-[#0B1E1B]/60">Office location</p>
                <p className="text-base font-medium">2458 Maplewood Drive, Austin, TX</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Dark Green Booking Form */}
        <div className="lg:col-span-7">
          <div className="bg-[#003A26] rounded-[28px] p-6 sm:p-8 lg:p-10 text-white shadow-[0_24px_60px_rgba(0,58,38,0.16)]">
            {confirmedBooking ? (
              <div className="py-10 text-center" role="status" aria-live="polite">
                <div className="w-14 h-14 rounded-2xl bg-[#B5F534] text-[#003A26] flex items-center justify-center mx-auto mb-5">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h3 className="font-display text-3xl font-medium mb-2">
                  Request received
                </h3>
                <p className="text-sm text-white/80 mb-5 max-w-md mx-auto">
                  Thank you, {confirmedBooking.name}. Our coordinator will confirm your exact cleaning arrival time shortly.
                </p>
                <div className="inline-block bg-[#132826] border border-[#315A48] rounded-2xl px-6 py-4 mb-8">
                  <p className="text-xs text-[#B5F534] uppercase tracking-wider mb-1">
                    Reference number
                  </p>
                  <p className="text-2xl font-display font-semibold tabular-nums">
                    {confirmedBooking.ref}
                  </p>
                  <p className="text-xs text-white/70 mt-1">{confirmedBooking.summary}</p>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => setConfirmedBooking(null)}
                    className="h-12 px-6 rounded-xl bg-white text-[#003A26] text-sm font-semibold hover:bg-[#E6F3E3] transition-colors cursor-pointer"
                  >
                    Submit another request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                {hasSelectionContext && (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-[#132826] border border-[#315A48] px-4 py-3 text-sm">
                    <div className="min-w-0">
                      <span className="text-[#B5F534] font-medium">Selected: </span>
                      <span className="text-white/95">{buildSummary()}</span>
                    </div>
                    <button
                      type="button"
                      onClick={onClearSelection}
                      aria-label="Clear selected service or plan"
                      className="text-white/70 hover:text-white shrink-0 p-1 rounded cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-name" className="block text-xs font-medium uppercase tracking-wider text-white/80 mb-2">
                      Name *
                    </label>
                    <input
                      ref={nameRef}
                      id="bk-name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                      }}
                      placeholder="Jordan Rivera"
                      aria-invalid={Boolean(errors.name)}
                      className="w-full h-14 px-4 rounded-xl bg-[#315A48] text-white placeholder:text-white/45 border border-transparent focus:border-[#B5F534] outline-none text-sm"
                    />
                    {errors.name && (
                      <p className="mt-1.5 text-xs text-[#B5F534]">{errors.name}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bk-phone" className="block text-xs font-medium uppercase tracking-wider text-white/80 mb-2">
                      Phone *
                    </label>
                    <input
                      ref={phoneRef}
                      id="bk-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                      }}
                      placeholder="(512) 555-7842"
                      aria-invalid={Boolean(errors.phone)}
                      className="w-full h-14 px-4 rounded-xl bg-[#315A48] text-white placeholder:text-white/45 border border-transparent focus:border-[#B5F534] outline-none text-sm tabular-nums"
                    />
                    {errors.phone && (
                      <p className="mt-1.5 text-xs text-[#B5F534]">{errors.phone}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="bk-email" className="block text-xs font-medium uppercase tracking-wider text-white/80 mb-2">
                    Email
                  </label>
                  <input
                    ref={emailRef}
                    id="bk-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                    }}
                    placeholder="jordan@company.com"
                    aria-invalid={Boolean(errors.email)}
                    className="w-full h-14 px-4 rounded-xl bg-[#315A48] text-white placeholder:text-white/45 border border-transparent focus:border-[#B5F534] outline-none text-sm"
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-[#B5F534]">{errors.email}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="bk-space" className="block text-xs font-medium uppercase tracking-wider text-white/80 mb-2">
                      Select type *
                    </label>
                    <select
                      ref={spaceRef}
                      id="bk-space"
                      value={spaceType}
                      onChange={(e) => {
                        setSpaceType(e.target.value);
                        if (errors.spaceType) setErrors((p) => ({ ...p, spaceType: undefined }));
                      }}
                      aria-invalid={Boolean(errors.spaceType)}
                      className="w-full h-14 px-4 rounded-xl bg-[#315A48] text-white border border-transparent focus:border-[#B5F534] outline-none text-sm"
                    >
                      <option value="" className="text-[#0B1E1B]">Select your space</option>
                      {SPACE_TYPES.map((t) => (
                        <option key={t} value={t} className="text-[#0B1E1B]">
                          {t}
                        </option>
                      ))}
                    </select>
                    {errors.spaceType && (
                      <p className="mt-1.5 text-xs text-[#B5F534]">{errors.spaceType}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="bk-date" className="block text-xs font-medium uppercase tracking-wider text-white/80 mb-2">
                      Date
                    </label>
                    <div className="relative">
                      <input
                        ref={dateRef}
                        id="bk-date"
                        type="date"
                        min={minDate}
                        value={preferredDate}
                        onChange={(e) => {
                          setPreferredDate(e.target.value);
                          if (errors.preferredDate)
                            setErrors((p) => ({ ...p, preferredDate: undefined }));
                        }}
                        aria-invalid={Boolean(errors.preferredDate)}
                        className="w-full h-14 px-4 rounded-xl bg-[#315A48] text-white border border-transparent focus:border-[#B5F534] outline-none text-sm tabular-nums [color-scheme:dark]"
                      />
                      <Calendar className="pointer-events-none hidden sm:block absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/60" />
                    </div>
                    {errors.preferredDate && (
                      <p className="mt-1.5 text-xs text-[#B5F534]">{errors.preferredDate}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="bk-location" className="block text-xs font-medium uppercase tracking-wider text-white/80 mb-2">
                    Location *
                  </label>
                  <select
                    ref={locationRef}
                    id="bk-location"
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      if (errors.location) setErrors((p) => ({ ...p, location: undefined }));
                    }}
                    aria-invalid={Boolean(errors.location)}
                    className="w-full h-14 px-4 rounded-xl bg-[#315A48] text-white border border-transparent focus:border-[#B5F534] outline-none text-sm"
                  >
                    <option value="" className="text-[#0B1E1B]">Select your location</option>
                    {SERVICE_LOCATIONS.map((loc) => (
                      <option key={loc} value={loc} className="text-[#0B1E1B]">
                        {loc}
                      </option>
                    ))}
                  </select>
                  {location === 'Confirm service area' && (
                    <p className="mt-1.5 text-xs text-white/80">
                      Call <a href="tel:+15125557842" className="underline text-[#B5F534]">(512) 555-7842</a> to verify crew availability outside Austin.
                    </p>
                  )}
                  {errors.location && (
                    <p className="mt-1.5 text-xs text-[#B5F534]">{errors.location}</p>
                  )}
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-xl bg-[#132826] border border-[#B5F534]/50 p-3.5 text-xs text-white flex items-start justify-between gap-3"
                  >
                    <span>{submitError}</span>
                    <button
                      type="button"
                      onClick={() => void executeBookingSubmit()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B5F534] text-[#0B1E1B] font-semibold shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="ntf-arrow-btn w-full h-14 rounded-xl bg-white text-[#003A26] text-[15px] font-semibold inline-flex items-center justify-between pl-6 pr-1 hover:bg-[#E6F3E3] disabled:opacity-65 transition-colors cursor-pointer"
                >
                  <span>{submitting ? 'Sending request...' : 'Make an Appointment'}</span>
                  <span className="w-12 h-12 rounded-[10px] bg-[#003A26] text-white flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 ntf-arrow-icon" />
                  </span>
                </button>

                <p className="text-[11px] text-white/60 text-center pt-1">
                  By submitting, you agree to be contacted about scheduling and quotes. We respect your privacy and never sell contact details.
                </p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
