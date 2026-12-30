import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  X,
  CalendarPlus,
  MapPin,
  Loader2,
  AlertCircle,
  Building2,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { api } from '../services/api';
import type { Appointment, CarePlace } from '../types';

const REASONS = [
  'Posture Consultation',
  'Neck or Back Pain',
  'Eye Strain',
  'Ergonomic Assessment',
  'Other',
];

const KIND_META: Record<string, { label: string; icon: typeof Building2 }> = {
  hospital: { label: 'Hospital', icon: Building2 },
  clinic: { label: 'Clinic', icon: Stethoscope },
  doctor: { label: 'Doctor', icon: UserRound },
};

function toLocalISO(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface AppointmentModalProps {
  place: CarePlace;
  onClose: () => void;
  onCreated: (appointment: Appointment) => void;
}

export default function AppointmentModal({ place, onClose, onCreated }: AppointmentModalProps) {
  const today = toLocalISO(new Date());
  const [date, setDate] = useState(() =>
    toLocalISO(new Date(Date.now() + 24 * 60 * 60 * 1000))
  );
  const [time, setTime] = useState('10:00');
  const [reason, setReason] = useState(REASONS[0]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [onClose, submitting]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!date) {
      setError('Please choose a date for your visit.');
      return;
    }
    if (date < today) {
      setError('Please choose today or a future date.');
      return;
    }
    if (!time) {
      setError('Please choose a time for your visit.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createAppointment({
        place_id: place.id,
        place_name: place.name,
        place_kind: place.kind,
        place_address: place.address,
        place_phone: place.phone,
        place_lat: place.lat,
        place_lon: place.lon,
        appointment_date: date,
        appointment_time: time,
        reason,
        notes: notes.trim() || null,
      });
      if (res?.appointment) {
        onCreated(res.appointment as Appointment);
      } else {
        setError('Unexpected response from the server. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to submit appointment request.');
    } finally {
      setSubmitting(false);
    }
  };

  const kindMeta = KIND_META[place.kind] || KIND_META.clinic;
  const KindIcon = kindMeta.icon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Request appointment at ${place.name}`}
    >
      <div
        className="absolute inset-0 bg-dark-950/70 backdrop-blur-sm"
        onClick={() => !submitting && onClose()}
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-lg glass-ultra rounded-2xl overflow-hidden"
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary-500 via-violet-500 to-primary-400" />
        {/* Header */}
        <div className="flex items-start gap-3 p-5 pt-6 border-b border-dark-700/40 bg-white/[0.02]">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary-500/25">
            <KindIcon className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-wider text-primary-300 font-semibold">
              Request Appointment
            </p>
            <h2 className="text-base font-bold text-dark-50 leading-snug break-words">
              {place.name}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-[11px] text-dark-400">
              <span>{kindMeta.label}</span>
              <span>·</span>
              <span>{place.distance_km < 1 ? `${Math.round(place.distance_km * 1000)} m` : `${place.distance_km.toFixed(1)} km`} away</span>
              {place.address && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-start gap-1 min-w-0">
                    <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span className="truncate max-w-[220px]">{place.address}</span>
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="btn-icon p-1.5 rounded-lg flex-shrink-0"
            aria-label="Close appointment dialog"
          >
            <X className="w-4 h-4 text-dark-400" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="p-5 space-y-4 max-h-[65vh] overflow-y-auto scrollbar-thin bg-dark-950/40">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="appointment-date" className="label-premium">
                  Preferred date
                </label>
                <input
                  id="appointment-date"
                  type="date"
                  value={date}
                  min={today}
                  onChange={(e) => setDate(e.target.value)}
                  className="input-premium"
                  style={{ colorScheme: 'dark' }}
                  disabled={submitting}
                  required
                />
              </div>
              <div>
                <label htmlFor="appointment-time" className="label-premium">
                  Preferred time
                </label>
                <input
                  id="appointment-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="input-premium"
                  style={{ colorScheme: 'dark' }}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="appointment-reason" className="label-premium">
                Reason for visit
              </label>
              <select
                id="appointment-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="input-premium"
                disabled={submitting}
              >
                {REASONS.map((item) => (
                  <option key={item} value={item} className="bg-dark-900 text-dark-100">
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="appointment-notes" className="label-premium">
                Additional notes <span className="normal-case font-normal text-dark-500">(optional)</span>
              </label>
              <textarea
                id="appointment-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Briefly describe your symptoms or any preferred doctor / slot..."
                className="input-premium resize-y min-h-[80px]"
                disabled={submitting}
              />
              <p className="text-[10px] text-dark-500 mt-1">{notes.length}/1000</p>
            </div>

            {error && (
              <div
                className="flex items-start gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-xs text-red-300"
                role="alert"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <p className="text-[11px] text-dark-400 flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              This sends a request to ErgoGuard and saves it under My Appointments. It does not
              automatically confirm a slot with the provider — please call them to confirm.
            </p>
          </div>

          <div className="flex items-center gap-3 px-5 py-4 border-t border-dark-700/40 bg-white/[0.02]">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="btn-secondary flex-1 py-2.5 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-glow flex-1 py-2.5 text-sm"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CalendarPlus className="w-4 h-4" />
              )}
              {submitting ? 'Submitting...' : 'Request Appointment'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
