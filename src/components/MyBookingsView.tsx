import { useEffect, useState } from 'react';
import { ArrowLeft, Calendar, LogIn, LogOut, MapPin, XCircle } from 'lucide-react';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { FREQUENCY_LABELS, type FrequencyKey } from '../data/neatifyData';

interface MyBookingsViewProps {
  onBackHome: () => void;
  onBookNew: () => void;
}

interface BookingRecord {
  id: string;
  bookingRef: string;
  spaceType: string;
  preferredDate: string;
  location: string;
  selectedService: string;
  selectedPlan: string;
  frequency: FrequencyKey | '';
  goal: string;
  status: 'submitted' | 'confirmed' | 'completed' | 'cancelled';
}

const STATUS_LABELS: Record<BookingRecord['status'], string> = {
  submitted: 'Submitted — awaiting confirmation',
  confirmed: 'Confirmed visit',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function MyBookingsView({ onBackHome, onBookNew }: MyBookingsViewProps) {
  const { user, authReady, signingIn, authError, signIn, signOut } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setBookings([]);
      return;
    }
    const uid = user.uid;
    let cancelled = false;
    setLoading(true);
    (async () => {
      try {
        const q = query(
          collection(db, 'bookings'),
          where('ownerId', '==', uid),
          limit(50)
        );
        const snap = await getDocs(q);
        if (cancelled) return;
        const rows: BookingRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            bookingRef: String(data.bookingRef || d.id),
            spaceType: String(data.spaceType || ''),
            preferredDate: String(data.preferredDate || ''),
            location: String(data.location || ''),
            selectedService: String(data.selectedService || ''),
            selectedPlan: String(data.selectedPlan || ''),
            frequency: (data.frequency || '') as FrequencyKey | '',
            goal: String(data.goal || 'inspection'),
            status: (data.status || 'submitted') as BookingRecord['status'],
          };
        });
        setBookings(rows);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.LIST, 'bookings');
        } catch {
          // ignore after logging
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleCancel = async (id: string) => {
    setCancellingId(id);
    try {
      await updateDoc(doc(db, 'bookings', id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: 'cancelled' } : b))
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, `bookings/${id}`);
      } catch {
        // ignore after logging
      }
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#E6F3E3] pt-28 pb-24 px-4 md:px-10 lg:px-20">
      <div className="max-w-[980px] mx-auto">
        <button
          type="button"
          onClick={onBackHome}
          className="focus-dark inline-flex items-center gap-2 text-sm font-medium text-[#003A26] hover:underline mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>

        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div>
            <h1 className="font-display font-medium text-4xl sm:text-5xl text-[#0B1E1B]">
              My{' '}
              <span className="font-editorial text-[#007942] text-5xl sm:text-6xl">
                Bookings
              </span>
            </h1>
            <p className="text-sm text-[#0B1E1B]/70 mt-2">
              Track your submitted cleaning requests and saved confirmation references.
            </p>
          </div>
          {user && (
            <button
              type="button"
              onClick={() => void signOut()}
              className="focus-dark h-10 px-4 rounded-xl bg-white border border-[#0B1E1B]/12 text-xs font-medium text-[#0B1E1B] inline-flex items-center gap-2 hover:bg-[#F1F1F1] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out ({user.email})
            </button>
          )}
        </div>

        {!user ? (
          <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#0B1E1B]/8 text-center">
            <h2 className="font-display text-2xl font-medium text-[#0B1E1B] mb-2">
              Sign in to view your booking history
            </h2>
            <p className="text-sm text-[#0B1E1B]/68 max-w-md mx-auto mb-6">
              Use Google Sign-In to securely access your cleaning requests and saved Brand Graphics Studio projects.
            </p>
            {authError && (
              <p className="text-xs text-red-700 mb-4">{authError}</p>
            )}
            <button
              type="button"
              onClick={() => void signIn()}
              disabled={signingIn}
              className="h-12 px-6 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#004c32] disabled:opacity-65 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              {signingIn ? 'Opening Google Sign-In...' : 'Continue with Google'}
            </button>
          </div>
        ) : loading ? (
          <div className="bg-white rounded-3xl p-10 text-center text-sm text-[#0B1E1B]/65">
            Loading your bookings...
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-[#0B1E1B]/8">
            <p className="font-display text-xl font-medium text-[#0B1E1B] mb-2">
              No bookings yet
            </p>
            <p className="text-sm text-[#0B1E1B]/65 mb-6">
              Requests you submit while signed in appear here automatically with their reference number.
            </p>
            <button
              type="button"
              onClick={onBookNew}
              className="h-11 px-5 rounded-xl bg-[#003A26] text-white text-sm font-medium hover:bg-[#004c32] cursor-pointer"
            >
              Schedule a Cleaning
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((bk) => (
              <div
                key={bk.id}
                className="bg-white rounded-2xl p-6 border border-[#0B1E1B]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B1E1B]/60">
                    <span className="font-semibold text-[#003A26] tabular-nums">
                      {bk.bookingRef}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#0B1E1B]">
                      {STATUS_LABELS[bk.status]}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-medium text-[#0B1E1B]">
                    {bk.selectedService ||
                      (bk.selectedPlan
                        ? `${bk.selectedPlan.charAt(0).toUpperCase() + bk.selectedPlan.slice(1)} Plan`
                        : 'Site Inspection')}{' '}
                    {bk.frequency ? `(${FREQUENCY_LABELS[bk.frequency]})` : ''}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#0B1E1B]/65">
                    <span>{bk.spaceType}</span>
                    {bk.preferredDate && (
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {bk.preferredDate}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {bk.location}
                    </span>
                  </div>
                </div>

                {(bk.status === 'submitted' || bk.status === 'confirmed') && (
                  <button
                    type="button"
                    disabled={cancellingId === bk.id}
                    onClick={() => void handleCancel(bk.id)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#0B1E1B]/15 text-xs font-medium text-[#0B1E1B]/80 hover:border-red-700 hover:text-red-700 transition-colors shrink-0 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    {cancellingId === bk.id ? 'Cancelling...' : 'Cancel Request'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
