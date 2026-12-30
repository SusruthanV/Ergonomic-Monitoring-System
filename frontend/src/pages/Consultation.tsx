import { useCallback, useEffect, useRef, useState } from 'react';
import type { ElementType, FormEvent } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Stethoscope,
  MapPin,
  LocateFixed,
  Search,
  Navigation,
  Phone,
  Globe,
  Clock,
  AlertTriangle,
  Loader2,
  Building2,
  UserRound,
  Siren,
  RefreshCw,
  ExternalLink,
  Lock,
  Compass,
  CalendarDays,
  CalendarPlus,
  Trash2,
  Ban,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { api } from '../services/api';
import AppointmentModal from '../components/AppointmentModal';
import type {
  Appointment,
  AppointmentStatus,
  CareFilter,
  CareKind,
  CarePlace,
  NearbyCareResponse,
} from '../types';

const RADIUS_OPTIONS = [
  { label: '2 km', value: 2000 },
  { label: '5 km', value: 5000 },
  { label: '10 km', value: 10000 },
  { label: '20 km', value: 20000 },
];

const TYPE_FILTERS: { value: CareFilter; label: string; icon: ElementType }[] = [
  { value: 'all', label: 'All Care', icon: Compass },
  { value: 'hospital', label: 'Hospitals', icon: Building2 },
  { value: 'clinic', label: 'Clinics', icon: Stethoscope },
  { value: 'doctor', label: 'Doctors', icon: UserRound },
];

const KIND_META: Record<
  CareKind,
  { label: string; icon: ElementType; badge: string; iconBg: string }
> = {
  hospital: {
    label: 'Hospital',
    icon: Building2,
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
    iconBg: 'from-rose-500 to-pink-600',
  },
  clinic: {
    label: 'Clinic',
    icon: Stethoscope,
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    iconBg: 'from-emerald-500 to-teal-600',
  },
  doctor: {
    label: 'Doctor',
    icon: UserRound,
    badge: 'bg-primary-500/10 text-primary-300 border-primary-500/20',
    iconBg: 'from-primary-500 to-violet-600',
  },
};

function formatDistance(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(km < 10 ? 1 : 0)} km`;
}

function prettyUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const STATUS_META: Record<AppointmentStatus, { label: string; badge: string }> = {
  pending: {
    label: 'Pending',
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  },
  confirmed: {
    label: 'Confirmed',
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  },
  cancelled: {
    label: 'Cancelled',
    badge: 'bg-red-500/10 text-red-300 border-red-500/25',
  },
  completed: {
    label: 'Completed',
    badge: 'bg-primary-500/10 text-primary-300 border-primary-500/25',
  },
};

function localTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatAppointmentDate(dateStr: string): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return dateStr;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatAppointmentTime(timeStr: string): string {
  const [hours, minutes] = timeStr.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return timeStr;
  const period = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 || 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${period}`;
}

function sortAppointments(items: Appointment[]): Appointment[] {
  return [...items].sort((a, b) => {
    const dateDiff = a.appointment_date.localeCompare(b.appointment_date);
    return dateDiff !== 0 ? dateDiff : a.appointment_time.localeCompare(b.appointment_time);
  });
}

function CareCard({
  place,
  index,
  onBook,
}: {
  place: CarePlace;
  index: number;
  onBook: (place: CarePlace) => void;
}) {
  const meta = KIND_META[place.kind] || KIND_META.clinic;
  const Icon = meta.icon;
  const phoneHref = place.phone ? `tel:${place.phone.replace(/[^+\d]/g, '')}` : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.03, 0.3) }}
      className="glass-card-premium p-5 flex flex-col"
    >
      <div className="flex items-start gap-3 mb-3">
        <div
          className={clsx(
            'w-11 h-11 rounded-xl bg-gradient-to-br flex items-center justify-center flex-shrink-0 shadow-lg',
            meta.iconBg
          )}
        >
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-bold text-dark-50 leading-snug break-words">
            {place.name}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
            <span
              className={clsx(
                'px-2 py-0.5 rounded-md text-[10px] font-semibold border',
                meta.badge
              )}
            >
              {meta.label}
            </span>
            {place.emergency && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold border bg-red-500/10 text-red-300 border-red-500/25 flex items-center gap-1">
                <Siren className="w-2.5 h-2.5" /> Emergency
              </span>
            )}
            {place.specialty && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-dark-800/60 text-dark-300 border border-dark-700/40 capitalize">
                {place.specialty}
              </span>
            )}
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="text-sm font-bold text-primary-300">
            {formatDistance(place.distance_km)}
          </div>
          <div className="text-[10px] text-dark-400">away</div>
        </div>
      </div>

      <div className="space-y-1.5 text-xs text-dark-300 mb-4 flex-1">
        {place.address && (
          <p className="flex items-start gap-2">
            <MapPin className="w-3.5 h-3.5 text-dark-400 mt-0.5 flex-shrink-0" />
            <span>{place.address}</span>
          </p>
        )}
        {place.opening_hours && (
          <p className="flex items-start gap-2">
            <Clock className="w-3.5 h-3.5 text-dark-400 mt-0.5 flex-shrink-0" />
            <span>{place.opening_hours}</span>
          </p>
        )}
        {place.phone && phoneHref && (
          <p className="flex items-start gap-2">
            <Phone className="w-3.5 h-3.5 text-dark-400 mt-0.5 flex-shrink-0" />
            <a
              href={phoneHref}
              className="hover:text-primary-300 transition-colors break-all"
            >
              {place.phone}
            </a>
          </p>
        )}
        {place.website && (
          <p className="flex items-start gap-2">
            <Globe className="w-3.5 h-3.5 text-dark-400 mt-0.5 flex-shrink-0" />
            <a
              href={place.website}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary-300 transition-colors inline-flex items-center gap-1 min-w-0"
            >
              <span className="truncate">{prettyUrl(place.website)}</span>
              <ExternalLink className="w-3 h-3 flex-shrink-0" />
            </a>
          </p>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onBook(place)}
          className="btn-primary flex-1 py-2.5 text-xs gap-1.5"
        >
          <CalendarPlus className="w-3.5 h-3.5" />
          Book Appointment
        </button>
        <a
          href={place.directions_url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary py-2.5 px-4 text-xs gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" />
          Directions
        </a>
        {phoneHref && (
          <a
            href={phoneHref}
            aria-label={`Call ${place.name}`}
            title="Call"
            className="btn-secondary py-2.5 px-3"
          >
            <Phone className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </motion.div>
  );
}

function AppointmentCard({
  appointment,
  isUpcoming,
  busy,
  onCancel,
  onDelete,
}: {
  appointment: Appointment;
  isUpcoming: boolean;
  busy: boolean;
  onCancel: (appointment: Appointment) => void;
  onDelete: (appointment: Appointment) => void;
}) {
  const meta = STATUS_META[appointment.status] || STATUS_META.pending;
  const phoneHref = appointment.place_phone
    ? `tel:${appointment.place_phone.replace(/[^+\d]/g, '')}`
    : null;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${appointment.place_lat},${appointment.place_lon}`;

  return (
    <div className="glass-card rounded-2xl p-4">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="min-w-0">
          <h3
            className="text-sm font-semibold text-dark-50 truncate"
            title={appointment.place_name}
          >
            {appointment.place_name}
          </h3>
          <p className="text-[11px] text-dark-400 capitalize truncate">
            {appointment.place_kind}
            {appointment.place_address ? ` · ${appointment.place_address}` : ''}
          </p>
        </div>
        <span
          className={clsx(
            'px-2 py-0.5 rounded-md text-[10px] font-semibold border flex-shrink-0',
            meta.badge
          )}
        >
          {meta.label}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dark-200 mb-2">
        <span className="flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5 text-primary-400" />
          {formatAppointmentDate(appointment.appointment_date)}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-primary-400" />
          {formatAppointmentTime(appointment.appointment_time)}
        </span>
      </div>

      <p className="text-xs text-dark-300">
        <span className="text-dark-400">Reason:</span> {appointment.reason}
      </p>
      {appointment.notes && (
        <p className="text-xs text-dark-400 mt-1 whitespace-pre-line break-words">
          <span className="text-dark-500">Notes:</span> {appointment.notes}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 mt-3">
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary py-1.5 px-3 text-[11px]"
        >
          <Navigation className="w-3 h-3" />
          Directions
        </a>
        {phoneHref && (
          <a href={phoneHref} className="btn-secondary py-1.5 px-3 text-[11px]">
            <Phone className="w-3 h-3" />
            Call
          </a>
        )}
        {isUpcoming ? (
          <button
            type="button"
            onClick={() => onCancel(appointment)}
            disabled={busy}
            className="btn-ghost py-1.5 px-3 text-[11px] text-amber-300 hover:text-amber-200 ml-auto"
          >
            <Ban className="w-3 h-3" />
            {busy ? 'Cancelling...' : 'Cancel'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onDelete(appointment)}
            disabled={busy}
            className="btn-ghost py-1.5 px-3 text-[11px] text-red-300 hover:text-red-200 ml-auto"
          >
            <Trash2 className="w-3 h-3" />
            {busy ? 'Removing...' : 'Remove'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Consultation() {
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('Location not set');
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [radius, setRadius] = useState(5000);
  const [careType, setCareType] = useState<CareFilter>('all');
  const [data, setData] = useState<NearbyCareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [bookingPlace, setBookingPlace] = useState<CarePlace | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [busyAppointmentId, setBusyAppointmentId] = useState<number | null>(null);
  const requestIdRef = useRef(0);
  const labelTokenRef = useRef(0);

  const performSearch = useCallback(
    async (loc: { lat: number; lon: number }, searchRadius: number, filter: CareFilter) => {
      const requestId = ++requestIdRef.current;
      setLoading(true);
      setError(null);
      setHasSearched(true);
      try {
        const response = (await api.findNearbyCare({
          lat: loc.lat,
          lon: loc.lon,
          radius: searchRadius,
          type: filter,
        })) as NearbyCareResponse;
        if (requestIdRef.current !== requestId) return;
        setData(response);
      } catch (err: any) {
        if (requestIdRef.current !== requestId) return;
        setData(null);
        setError(err?.message || 'Failed to find nearby care. Please try again.');
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!coords) return;
    performSearch(coords, radius, careType);
  }, [coords, radius, careType, performSearch]);

  useEffect(() => {
    let active = true;
    api
      .fetchAppointments()
      .then((res) => {
        if (active) {
          setAppointments(sortAppointments((res?.appointments || []) as Appointment[]));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleAppointmentCreated = (appointment: Appointment) => {
    setAppointments((prev) => sortAppointments([...prev, appointment]));
    setBookingPlace(null);
    toast.success('Appointment request submitted');
  };

  const handleCancelAppointment = async (appointment: Appointment) => {
    if (!window.confirm(`Cancel your appointment request at ${appointment.place_name}?`)) return;
    setBusyAppointmentId(appointment.id);
    try {
      const res = await api.cancelAppointment(appointment.id);
      const updated = res?.appointment as Appointment | undefined;
      if (updated) {
        setAppointments((prev) =>
          sortAppointments(prev.map((item) => (item.id === updated.id ? updated : item)))
        );
      }
      toast.success('Appointment cancelled');
    } catch (err: any) {
      toast.error(err?.message || 'Unable to cancel appointment');
    } finally {
      setBusyAppointmentId(null);
    }
  };

  const handleDeleteAppointment = async (appointment: Appointment) => {
    if (!window.confirm('Remove this appointment from your list?')) return;
    setBusyAppointmentId(appointment.id);
    try {
      await api.deleteAppointment(appointment.id);
      setAppointments((prev) => prev.filter((item) => item.id !== appointment.id));
      toast.success('Appointment removed');
    } catch (err: any) {
      toast.error(err?.message || 'Unable to remove appointment');
    } finally {
      setBusyAppointmentId(null);
    }
  };

  const handleUseMyLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      toast.error('Geolocation is not supported by this browser. Search by city or PIN code instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lon = Number(position.coords.longitude.toFixed(6));
        const token = ++labelTokenRef.current;
        setLocating(false);
        setLocationLabel(`${lat.toFixed(4)}, ${lon.toFixed(4)}`);
        setCoords({ lat, lon });
        api
          .reverseGeocode(lat, lon)
          .then((res) => {
            if (labelTokenRef.current === token && res?.label) {
              setLocationLabel(res.label);
            }
          })
          .catch(() => {});
      },
      (geoError) => {
        setLocating(false);
        const messages: Record<number, string> = {
          1: 'Location permission denied. Allow location access or search by city / PIN code.',
          2: 'Your location is currently unavailable. Try searching by city or PIN code.',
          3: 'Location request timed out. Please try again or search by city / PIN code.',
        };
        toast.error(messages[geoError.code] || 'Unable to get your location.');
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
    );
  }, []);

  useEffect(() => {
    if (!navigator.geolocation || !navigator.permissions?.query) return;
    let cancelled = false;
    navigator.permissions
      .query({ name: 'geolocation' as PermissionName })
      .then((status) => {
        if (!cancelled && status.state === 'granted') {
          handleUseMyLocation();
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [handleUseMyLocation]);

  const handleLocationSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      toast.error('Enter a city, area, or PIN code to search.');
      return;
    }
    setGeocoding(true);
    try {
      const res = await api.geocodeLocation(trimmed);
      const first = res?.results?.[0];
      if (!first) {
        toast.error(`No location found for "${trimmed}". Try a nearby city or PIN code.`);
        return;
      }
      labelTokenRef.current += 1;
      setLocationLabel(first.display_name);
      setCoords({ lat: first.lat, lon: first.lon });
      setQuery('');
    } catch (err: any) {
      toast.error(err?.message || 'Unable to find that location.');
    } finally {
      setGeocoding(false);
    }
  };

  const results = data?.results ?? [];
  const radiusLabel = RADIUS_OPTIONS.find((opt) => opt.value === radius)?.label ?? `${radius / 1000} km`;
  const todayISO = localTodayISO();
  const isUpcomingAppointment = (appointment: Appointment) =>
    (appointment.status === 'pending' || appointment.status === 'confirmed') &&
    appointment.appointment_date >= todayISO;
  const upcomingAppointments = appointments.filter(isUpcomingAppointment);
  const historyAppointments = [...appointments.filter((a) => !isUpcomingAppointment(a))].reverse();

  return (
    <div className="min-h-full">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-6"
      >
        <h1 className="text-2xl font-bold text-dark-50 flex items-center gap-3">
          <Stethoscope className="w-6 h-6 text-primary-400" />
          Consultation &amp; Nearby Care
        </h1>
        <p className="text-sm text-dark-400 mt-1">
          Find hospitals, clinics, and doctors near you for a professional ergonomic consultation.
        </p>
      </motion.div>

      {/* Location panel */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="glass-card-premium p-5 mb-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 flex items-center justify-center shadow-lg shadow-primary-500/25 flex-shrink-0">
              <MapPin className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-dark-400 font-semibold">
                Current location
              </p>
              <p
                className="text-sm font-semibold text-dark-50 truncate"
                title={locationLabel}
              >
                {locationLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="btn-glow px-5 py-3 text-sm whitespace-nowrap"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" />
            )}
            {locating ? 'Locating...' : 'Use my location'}
          </button>
        </div>

        <div className="my-4 h-px bg-dark-700/40" />

        <form onSubmit={handleLocationSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Or enter city, area, or PIN code..."
              className="input-premium pl-11"
              aria-label="Search location by city, area, or PIN code"
              autoComplete="off"
            />
          </div>
          <button
            type="submit"
            disabled={geocoding || locating}
            className="btn-secondary px-5 py-3 text-sm whitespace-nowrap"
          >
            {geocoding ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            {geocoding ? 'Searching...' : 'Find Care'}
          </button>
        </form>

        <p className="text-[11px] text-dark-400 mt-3 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          Your location is used only to find nearby care and is never stored.
        </p>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-4 mb-6 flex flex-col xl:flex-row xl:items-center gap-4 xl:justify-between"
      >
        <div className="flex flex-wrap gap-2">
          {TYPE_FILTERS.map((filter) => {
            const Icon = filter.icon;
            const active = careType === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => setCareType(filter.value)}
                className={clsx(
                  'px-3.5 py-2 rounded-xl text-xs font-semibold transition-all duration-200 flex items-center gap-2',
                  active
                    ? 'bg-primary-500/10 text-primary-300 border border-primary-500/25 shadow-lg shadow-primary-500/10'
                    : 'glass text-dark-400 hover:text-dark-200'
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                {filter.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] text-dark-400 font-medium uppercase tracking-wider">
            Radius
          </span>
          <div className="flex gap-1.5">
            {RADIUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRadius(opt.value)}
                className={clsx(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200',
                  radius === opt.value
                    ? 'bg-primary-500/10 text-primary-300 border border-primary-500/25'
                    : 'glass text-dark-400 hover:text-dark-200'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* My Appointments */}
      {appointments.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="mb-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-dark-50 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-primary-400" />
              My Appointments
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-500/10 text-primary-300 border border-primary-500/20">
                {upcomingAppointments.length} upcoming
              </span>
            </h2>
            {historyAppointments.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className="btn-ghost text-xs px-3 py-1.5"
              >
                {showHistory ? 'Hide' : 'Show'} past &amp; cancelled ({historyAppointments.length})
              </button>
            )}
          </div>

          {upcomingAppointments.length > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {upcomingAppointments.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  isUpcoming
                  busy={busyAppointmentId === appointment.id}
                  onCancel={handleCancelAppointment}
                  onDelete={handleDeleteAppointment}
                />
              ))}
            </div>
          ) : (
            <div className="glass rounded-xl px-4 py-3 text-xs text-dark-400">
              No upcoming appointments. Click &ldquo;Book Appointment&rdquo; on any care provider
              below to request a new visit.
            </div>
          )}

          {showHistory && historyAppointments.length > 0 && (
            <div className="mt-4">
              <p className="text-[11px] uppercase tracking-wider text-dark-400 font-semibold mb-2">
                Past &amp; cancelled
              </p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                {historyAppointments.map((appointment) => (
                  <AppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    isUpcoming={false}
                    busy={busyAppointmentId === appointment.id}
                    onCancel={handleCancelAppointment}
                    onDelete={handleDeleteAppointment}
                  />
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Results summary */}
      {hasSearched && !loading && !error && data && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <p className="text-sm text-dark-300">
            <span className="font-semibold text-dark-50">{data.count}</span>{' '}
            {data.count === 1 ? 'place' : 'places'} found near{' '}
            <span className="font-medium text-primary-300">{locationLabel}</span> within{' '}
            {radiusLabel}
          </p>
          <button
            type="button"
            onClick={() => coords && performSearch(coords, radius, careType)}
            className="btn-ghost text-xs px-3 py-1.5 gap-1.5"
          >
            <RefreshCw className={clsx('w-3.5 h-3.5', loading && 'animate-spin')} />
            Refresh
          </button>
        </div>
      )}

      {/* Loading skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="skeleton h-56 rounded-2xl" />
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && error && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card-premium p-10 text-center"
        >
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7 text-red-400" />
          </div>
          <h3 className="text-lg font-semibold text-dark-50 mb-2">
            Couldn&apos;t load nearby care
          </h3>
          <p className="text-sm text-dark-400 max-w-md mx-auto mb-5">{error}</p>
          {coords && (
            <button
              type="button"
              onClick={() => performSearch(coords, radius, careType)}
              className="btn-secondary px-5 py-2.5 text-sm mx-auto"
            >
              <RefreshCw className="w-4 h-4" />
              Try again
            </button>
          )}
        </motion.div>
      )}

      {/* Empty state before searching */}
      {!loading && !error && !hasSearched && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="glass-card-premium p-10 text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500/20 to-violet-600/20 border border-primary-500/15 flex items-center justify-center mx-auto mb-5">
            <Stethoscope className="w-8 h-8 text-primary-400" />
          </div>
          <h3 className="text-lg font-bold text-dark-50 mb-2">
            Find trusted care near you
          </h3>
          <p className="text-sm text-dark-400 max-w-lg mx-auto mb-6">
            Share your location or search by city to discover hospitals, clinics, and doctors
            around you. Use the results to book a consultation for posture, neck, back, or eye
            strain concerns.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left">
            {[
              { step: '1', title: 'Set your location', text: 'Use GPS or type a city / PIN code' },
              { step: '2', title: 'Choose a filter', text: 'Hospitals, clinics, or doctors' },
              { step: '3', title: 'Get directions', text: 'Call or open maps in one tap' },
            ].map((item) => (
              <div key={item.step} className="glass rounded-xl p-4">
                <div className="w-7 h-7 rounded-lg bg-primary-500/10 text-primary-300 flex items-center justify-center text-xs font-bold mb-2">
                  {item.step}
                </div>
                <p className="text-xs font-semibold text-dark-100">{item.title}</p>
                <p className="text-[11px] text-dark-400 mt-0.5">{item.text}</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* No results */}
      {!loading && !error && hasSearched && data && results.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card-premium p-10 text-center"
        >
          <div className="w-14 h-14 rounded-2xl bg-dark-800/50 flex items-center justify-center mx-auto mb-4">
            <MapPin className="w-7 h-7 text-dark-400" />
          </div>
          <h3 className="text-lg font-semibold text-dark-50 mb-2">
            No {careType === 'all' ? 'care providers' : `${careType}s`} found nearby
          </h3>
          <p className="text-sm text-dark-400 max-w-md mx-auto mb-5">
            Try increasing the search radius, switching the care type to &ldquo;All Care&rdquo;,
            or searching a nearby city.
          </p>
          <button
            type="button"
            onClick={() => {
              setCareType('all');
              setRadius(10000);
            }}
            className="btn-secondary px-5 py-2.5 text-sm mx-auto"
          >
            <RefreshCw className="w-4 h-4" />
            Widen search to 10 km
          </button>
        </motion.div>
      )}

      {/* Results grid */}
      {!loading && !error && results.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {results.map((place, index) => (
            <CareCard
              key={place.id}
              place={place}
              index={index}
              onBook={setBookingPlace}
            />
          ))}
        </div>
      )}

      {/* Disclaimer */}
      <div className="glass rounded-xl p-4 mt-6 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
        <div className="text-[11px] text-dark-400 leading-relaxed">
          <p>
            {data?.disclaimer ||
              'Directory data comes from OpenStreetMap and may be incomplete or outdated. Call ahead to confirm availability and timings. In an emergency, contact your local emergency services immediately.'}
          </p>
          <p className="mt-1">
            Data source: {data?.source || 'OpenStreetMap'} · {data?.attribution || '© OpenStreetMap contributors'}
          </p>
        </div>
      </div>

      <AnimatePresence>
        {bookingPlace && (
          <AppointmentModal
            place={bookingPlace}
            onClose={() => setBookingPlace(null)}
            onCreated={handleAppointmentCreated}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
