import { useCallback, useEffect, useRef, useState } from 'react';
import type { ElementType, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Bookmark,
  BookmarkCheck,
  HeartPulse,
  Droplet,
  Activity,
  Pill,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import AppointmentModal from '../components/AppointmentModal';
import EmergencyCardModal from '../components/EmergencyCardModal';
import type {
  Appointment,
  AppointmentStatus,
  CareFilter,
  CareKind,
  CarePlace,
  EmergencyCardData,
  NearbyCareResponse,
  SavedCareProvider,
} from '../types';

const RADIUS_OPTIONS = [
  { labelKey: 'consultation.radius.2000', value: 2000 },
  { labelKey: 'consultation.radius.5000', value: 5000 },
  { labelKey: 'consultation.radius.10000', value: 10000 },
  { labelKey: 'consultation.radius.20000', value: 20000 },
];

const TYPE_FILTERS: { value: CareFilter; labelKey: string; icon: ElementType }[] = [
  { value: 'all', labelKey: 'consultation.filter.all', icon: Compass },
  { value: 'hospital', labelKey: 'consultation.filter.hospital', icon: Building2 },
  { value: 'clinic', labelKey: 'consultation.filter.clinic', icon: Stethoscope },
  { value: 'doctor', labelKey: 'consultation.filter.doctor', icon: UserRound },
];

const KIND_META: Record<
  CareKind,
  { icon: ElementType; badge: string; iconBg: string }
> = {
  hospital: {
    icon: Building2,
    badge: 'bg-rose-500/10 text-rose-300 border-rose-500/20',
    iconBg: 'from-rose-500 to-pink-600',
  },
  clinic: {
    icon: Stethoscope,
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    iconBg: 'from-emerald-500 to-teal-600',
  },
  doctor: {
    icon: UserRound,
    badge: 'bg-primary-500/10 text-primary-300 border-primary-500/20',
    iconBg: 'from-primary-500 to-violet-600',
  },
};

type Translate = (key: string, params?: Record<string, string | number>) => string;

function formatDistance(km: number, t: Translate): string {
  if (km < 1) return t('consultation.distance.m', { value: Math.round(km * 1000) });
  return t('consultation.distance.km', { value: km.toFixed(km < 10 ? 1 : 0) });
}

function prettyUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

const STATUS_META: Record<AppointmentStatus, { badge: string }> = {
  pending: {
    badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  },
  confirmed: {
    badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  },
  cancelled: {
    badge: 'bg-red-500/10 text-red-300 border-red-500/25',
  },
  completed: {
    badge: 'bg-primary-500/10 text-primary-300 border-primary-500/25',
  },
};

const REASON_KEYS: Record<string, string> = {
  'Posture Consultation': 'consultation.reason.posture',
  'Neck or Back Pain': 'consultation.reason.neckBack',
  'Eye Strain': 'consultation.reason.eyeStrain',
  'Ergonomic Assessment': 'consultation.reason.ergonomic',
  Other: 'consultation.reason.other',
};

function translateReason(reason: string, t: Translate): string {
  const key = REASON_KEYS[reason];
  return key ? t(key) : reason;
}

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

function formatAppointmentTime(timeStr: string, t: Translate): string {
  const [hours, minutes] = timeStr.split(':').map(Number);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return timeStr;
  const period = hours >= 12 ? t('consultation.time.pm') : t('consultation.time.am');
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
  isSaved,
  saving,
  onBook,
  onToggleSave,
}: {
  place: CarePlace | SavedCareProvider;
  index: number;
  isSaved: boolean;
  saving: boolean;
  onBook: (place: CarePlace | SavedCareProvider) => void;
  onToggleSave: (place: CarePlace | SavedCareProvider) => void;
}) {
  const { t } = useI18n();
  const kind = KIND_META[place.kind] ? place.kind : 'clinic';
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  const phoneHref = place.phone ? `tel:${place.phone.replace(/[^+\d]/g, '')}` : null;
  const saveLabel = t(isSaved ? 'consultation.unsaveProvider' : 'consultation.saveProvider', {
    name: place.name,
  });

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
              {t(`consultation.kind.${kind}`)}
            </span>
            {place.emergency && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold border bg-red-500/10 text-red-300 border-red-500/25 flex items-center gap-1">
                <Siren className="w-2.5 h-2.5" /> {t('consultation.emergency')}
              </span>
            )}
            {place.specialty && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-dark-800/60 text-dark-300 border border-dark-700/40 capitalize">
                {place.specialty}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          {typeof place.distance_km === 'number' && (
            <div className="text-right">
              <div className="text-sm font-bold text-primary-300">
                {formatDistance(place.distance_km, t)}
              </div>
              <div className="text-[10px] text-dark-400">{t('consultation.away')}</div>
            </div>
          )}
          <button
            type="button"
            onClick={() => onToggleSave(place)}
            disabled={saving}
            aria-label={saveLabel}
            title={saveLabel}
            className={clsx(
              'p-2 rounded-xl border transition-all duration-200',
              isSaved
                ? 'bg-primary-500/15 text-primary-300 border-primary-500/30 hover:bg-primary-500/20'
                : 'glass text-dark-400 hover:text-primary-300',
              saving && 'opacity-60 cursor-wait'
            )}
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isSaved ? (
              <BookmarkCheck className="w-4 h-4 fill-current" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
          </button>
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
          {t('consultation.bookAppointment')}
        </button>
        <a
          href={place.directions_url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-secondary py-2.5 px-4 text-xs gap-1.5"
        >
          <Navigation className="w-3.5 h-3.5" />
          {t('consultation.directions')}
        </a>
        {phoneHref && (
          <a
            href={phoneHref}
            aria-label={t('consultation.callPlace', { name: place.name })}
            title={t('consultation.call')}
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
  const { t } = useI18n();
  const status = STATUS_META[appointment.status] ? appointment.status : 'pending';
  const meta = STATUS_META[status];
  const kindLabel = KIND_META[appointment.place_kind]
    ? t(`consultation.kind.${appointment.place_kind}`)
    : appointment.place_kind;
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
            {kindLabel}
            {appointment.place_address ? ` · ${appointment.place_address}` : ''}
          </p>
        </div>
        <span
          className={clsx(
            'px-2 py-0.5 rounded-md text-[10px] font-semibold border flex-shrink-0',
            meta.badge
          )}
        >
          {t(`consultation.status.${status}`)}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-dark-200 mb-2">
        <span className="flex items-center gap-1.5">
          <CalendarDays className="w-3.5 h-3.5 text-primary-400" />
          {formatAppointmentDate(appointment.appointment_date)}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-primary-400" />
          {formatAppointmentTime(appointment.appointment_time, t)}
        </span>
      </div>

      <p className="text-xs text-dark-300">
        <span className="text-dark-400">{t('consultation.reasonLabel')}</span>{' '}
        {translateReason(appointment.reason, t)}
      </p>
      {appointment.notes && (
        <p className="text-xs text-dark-400 mt-1 whitespace-pre-line break-words">
          <span className="text-dark-500">{t('consultation.notesLabel')}</span> {appointment.notes}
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
          {t('consultation.directions')}
        </a>
        {phoneHref && (
          <a href={phoneHref} className="btn-secondary py-1.5 px-3 text-[11px]">
            <Phone className="w-3 h-3" />
            {t('consultation.call')}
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
            {busy ? t('consultation.cancelling') : t('common.cancel')}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onDelete(appointment)}
            disabled={busy}
            className="btn-ghost py-1.5 px-3 text-[11px] text-red-300 hover:text-red-200 ml-auto"
          >
            <Trash2 className="w-3 h-3" />
            {busy ? t('consultation.removing') : t('common.remove')}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Consultation() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locationLabel, setLocationLabel] = useState('');
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [radius, setRadius] = useState(5000);
  const [careType, setCareType] = useState<CareFilter>('all');
  const [data, setData] = useState<NearbyCareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [bookingPlace, setBookingPlace] = useState<CarePlace | SavedCareProvider | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [savedProviders, setSavedProviders] = useState<SavedCareProvider[]>([]);
  const [savedLoading, setSavedLoading] = useState(true);
  const [savingProviderId, setSavingProviderId] = useState<string | null>(null);
  const [emergencyCard, setEmergencyCard] = useState<EmergencyCardData | null>(null);
  const [emergencyLoading, setEmergencyLoading] = useState(true);
  const [showEmergencyCard, setShowEmergencyCard] = useState(false);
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
        setError(err?.message || t('consultation.errors.findFailed'));
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [t]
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
    api
      .fetchSavedProviders()
      .then((res) => {
        if (active) {
          setSavedProviders((res?.providers || []) as SavedCareProvider[]);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setSavedLoading(false);
      });
    api
      .fetchEmergencyCard()
      .then((res) => {
        if (active) {
          setEmergencyCard((res?.card || null) as EmergencyCardData | null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setEmergencyLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleAppointmentCreated = (appointment: Appointment) => {
    setAppointments((prev) => sortAppointments([...prev, appointment]));
    setBookingPlace(null);
    toast.success(t('consultation.toast.requestSubmitted'));
  };

  const handleCancelAppointment = async (appointment: Appointment) => {
    if (!window.confirm(t('consultation.confirmCancel', { name: appointment.place_name }))) return;
    setBusyAppointmentId(appointment.id);
    try {
      const res = await api.cancelAppointment(appointment.id);
      const updated = res?.appointment as Appointment | undefined;
      if (updated) {
        setAppointments((prev) =>
          sortAppointments(prev.map((item) => (item.id === updated.id ? updated : item)))
        );
      }
      toast.success(t('consultation.toast.cancelled'));
    } catch (err: any) {
      toast.error(err?.message || t('consultation.errors.cancelFailed'));
    } finally {
      setBusyAppointmentId(null);
    }
  };

  const handleDeleteAppointment = async (appointment: Appointment) => {
    if (!window.confirm(t('consultation.confirmRemove'))) return;
    setBusyAppointmentId(appointment.id);
    try {
      await api.deleteAppointment(appointment.id);
      setAppointments((prev) => prev.filter((item) => item.id !== appointment.id));
      toast.success(t('consultation.toast.removed'));
    } catch (err: any) {
      toast.error(err?.message || t('consultation.errors.removeFailed'));
    } finally {
      setBusyAppointmentId(null);
    }
  };

  const handleToggleSave = async (place: CarePlace | SavedCareProvider) => {
    const existing = savedProviders.find((provider) => provider.id === place.id);
    setSavingProviderId(place.id);
    try {
      if (existing) {
        await api.removeSavedProvider(existing.saved_id);
        setSavedProviders((prev) =>
          prev.filter((provider) => provider.saved_id !== existing.saved_id)
        );
        toast.success(t('consultation.toast.providerRemoved'));
      } else {
        const res = await api.saveCareProvider({
          place_id: place.id,
          name: place.name,
          kind: place.kind,
          specialty: place.specialty ?? null,
          address: place.address ?? null,
          phone: place.phone ?? null,
          website: place.website ?? null,
          opening_hours: place.opening_hours ?? null,
          emergency: place.emergency ?? false,
          operator: place.operator ?? null,
          lat: place.lat,
          lon: place.lon,
        });
        const saved = res?.provider as SavedCareProvider | undefined;
        if (saved) {
          setSavedProviders((prev) => [
            saved,
            ...prev.filter((provider) => provider.id !== saved.id),
          ]);
        }
        toast.success(t('consultation.toast.providerSaved'));
      }
    } catch (err: any) {
      toast.error(err?.message || t('consultation.errors.saveProviderFailed'));
    } finally {
      setSavingProviderId(null);
    }
  };

  const handleUseMyLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      toast.error(t('consultation.errors.geoUnsupported'));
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
          1: t('consultation.geo.denied'),
          2: t('consultation.geo.unavailable'),
          3: t('consultation.geo.timeout'),
        };
        toast.error(messages[geoError.code] || t('consultation.errors.geoFailed'));
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
    );
  }, [t]);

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
      toast.error(t('consultation.errors.enterLocation'));
      return;
    }
    setGeocoding(true);
    try {
      const res = await api.geocodeLocation(trimmed);
      const first = res?.results?.[0];
      if (!first) {
        toast.error(t('consultation.errors.noLocation', { query: trimmed }));
        return;
      }
      labelTokenRef.current += 1;
      setLocationLabel(first.display_name);
      setCoords({ lat: first.lat, lon: first.lon });
      setQuery('');
    } catch (err: any) {
      toast.error(err?.message || t('consultation.errors.locationFailed'));
    } finally {
      setGeocoding(false);
    }
  };

  const results = data?.results ?? [];
  const savedByPlaceId = new Map(savedProviders.map((provider) => [provider.id, provider]));
  const emergencyProviders = savedProviders.filter((provider) => provider.emergency);
  const emergencyContacts = emergencyCard?.emergency_contacts ?? [];
  const hasEmergencyCard = Boolean(emergencyCard?.updated_at);
  const emergencyNone = t('consultation.emergencyCard.none');
  const radiusOption = RADIUS_OPTIONS.find((opt) => opt.value === radius);
  const radiusLabel = radiusOption
    ? t(radiusOption.labelKey)
    : t('consultation.distance.km', { value: radius / 1000 });
  const displayLocation = locationLabel || t('consultation.locationNotSet');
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
          {t('consultation.title')}
        </h1>
        <p className="text-sm text-dark-400 mt-1">
          {t('consultation.subtitle')}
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
                {t('consultation.currentLocation')}
              </p>
              <p
                className="text-sm font-semibold text-dark-50 truncate"
                title={displayLocation}
              >
                {displayLocation}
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
            {locating ? t('consultation.locating') : t('consultation.useMyLocation')}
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
              placeholder={t('consultation.locationPlaceholder')}
              className="input-premium pl-11"
              aria-label={t('consultation.locationSearchAria')}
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
            {geocoding ? t('consultation.searching') : t('consultation.findCare')}
          </button>
        </form>

        <p className="text-[11px] text-dark-400 mt-3 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5" />
          {t('consultation.privacyNote')}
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
                {t(filter.labelKey)}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] text-dark-400 font-medium uppercase tracking-wider">
            {t('consultation.radiusLabel')}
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
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Emergency Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.105 }}
        className="mb-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-dark-50 flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-red-400" />
            {t('consultation.emergencyCard.title')}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/settings#emergency')}
              className="btn-ghost text-xs px-3 py-1.5"
            >
              {t('consultation.emergencyCard.edit')}
            </button>
            {hasEmergencyCard && emergencyCard && (
              <button
                type="button"
                onClick={() => setShowEmergencyCard(true)}
                className="btn-secondary text-xs px-3 py-1.5"
              >
                <HeartPulse className="w-3.5 h-3.5" />
                {t('consultation.emergencyCard.view')}
              </button>
            )}
          </div>
        </div>
        {emergencyLoading ? (
          <div className="glass rounded-xl px-4 py-3 text-xs text-dark-400 flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {t('common.loading')}
          </div>
        ) : hasEmergencyCard && emergencyCard ? (
          <div className="glass-card-premium p-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-bold text-dark-50 break-words">
                    {emergencyCard.full_name || t('consultation.emergencyCard.unnamed')}
                  </p>
                  {emergencyCard.blood_group && (
                    <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-red-500/10 text-red-300 border border-red-500/25 flex items-center gap-1">
                      <Droplet className="w-3 h-3" />
                      {emergencyCard.blood_group}
                    </span>
                  )}
                  {emergencyCard.date_of_birth && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/[0.03] text-dark-300 border border-white/[0.06] flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" />
                      {emergencyCard.date_of_birth}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    {
                      icon: AlertTriangle,
                      label: t('consultation.emergencyCard.allergies'),
                      value: emergencyCard.allergies,
                      color: 'text-amber-300',
                    },
                    {
                      icon: Activity,
                      label: t('consultation.emergencyCard.conditions'),
                      value: emergencyCard.medical_conditions,
                      color: 'text-rose-300',
                    },
                    {
                      icon: Pill,
                      label: t('consultation.emergencyCard.medications'),
                      value: emergencyCard.medications,
                      color: 'text-primary-300',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-white/[0.02] border border-white/[0.05] p-3"
                    >
                      <p className="text-[10px] uppercase tracking-wider text-dark-400 font-semibold flex items-center gap-1.5 mb-1">
                        <item.icon className={`w-3 h-3 ${item.color}`} />
                        {item.label}
                      </p>
                      <p className="text-[11px] text-dark-100 whitespace-pre-line break-words">
                        {item.value || emergencyNone}
                      </p>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="text-[10px] uppercase tracking-wider text-dark-400 font-semibold mb-1.5">
                    {t('consultation.emergencyCard.contacts')}
                  </p>
                  {emergencyContacts.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {emergencyContacts.map((contact, index) => (
                        <a
                          key={`${contact.name}-${index}`}
                          href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                          className="px-3 py-1.5 rounded-lg bg-emerald-500/[0.08] border border-emerald-500/20 text-[11px] text-dark-100 hover:bg-emerald-500/[0.14] transition-colors flex items-center gap-2"
                        >
                          <Phone className="w-3 h-3 text-emerald-300" />
                          <span className="font-semibold">{contact.name}</span>
                          {contact.relationship && (
                            <span className="text-dark-400">· {contact.relationship}</span>
                          )}
                          <span className="text-emerald-300">{contact.phone}</span>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-dark-400">
                      {t('consultation.emergencyCard.noContacts')}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-xl bg-red-500/[0.06] border border-red-500/20 p-3">
                  <p className="text-[10px] uppercase tracking-wider text-red-300 font-semibold flex items-center gap-1.5 mb-2">
                    <Siren className="w-3.5 h-3.5" />
                    {t('consultation.emergencyCard.emergencyNumbers')}
                  </p>
                  <div className="flex gap-2">
                    {[
                      { number: '112', label: t('consultation.emergencyCard.emergencyNumber') },
                      { number: '108', label: t('consultation.emergencyCard.ambulance') },
                    ].map((item) => (
                      <a
                        key={item.number}
                        href={`tel:${item.number}`}
                        className="flex-1 rounded-lg bg-red-500/10 border border-red-500/25 px-2 py-1.5 text-center hover:bg-red-500/20 transition-colors"
                      >
                        <p className="text-[9px] text-dark-400">{item.label}</p>
                        <p className="text-xs font-bold text-red-300">{item.number}</p>
                      </a>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-white/[0.02] border border-white/[0.05] p-3">
                  <p className="text-[10px] uppercase tracking-wider text-dark-400 font-semibold mb-2">
                    {t('consultation.emergencyCard.savedEmergencyProviders')}
                  </p>
                  {emergencyProviders.length > 0 ? (
                    <div className="space-y-1.5">
                      {emergencyProviders.map((provider) => {
                        const phoneHref = provider.phone
                          ? `tel:${provider.phone.replace(/[^+\d]/g, '')}`
                          : null;
                        return (
                          <div
                            key={provider.saved_id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] border border-white/[0.05] px-2.5 py-1.5"
                          >
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold text-dark-50 truncate">
                                {provider.name}
                              </p>
                              {provider.phone && (
                                <p className="text-[10px] text-dark-400 truncate">{provider.phone}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              {phoneHref && (
                                <a
                                  href={phoneHref}
                                  aria-label={t('consultation.callPlace', { name: provider.name })}
                                  title={t('consultation.call')}
                                  className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 hover:bg-emerald-500/20 transition-colors"
                                >
                                  <Phone className="w-3 h-3" />
                                </a>
                              )}
                              <a
                                href={provider.directions_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t('consultation.directions')}
                                title={t('consultation.directions')}
                                className="p-1.5 rounded-lg bg-primary-500/10 text-primary-300 border border-primary-500/20 hover:bg-primary-500/20 transition-colors"
                              >
                                <Navigation className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[10px] text-dark-400 leading-relaxed">
                      {t('consultation.emergencyCard.noEmergencyProviders')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card-premium p-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg shadow-red-500/25 flex-shrink-0">
              <HeartPulse className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-dark-50">
                {t('consultation.emergencyCard.empty')}
              </p>
              <p className="text-xs text-dark-400 mt-0.5">
                {t('consultation.emergencyCard.setupHint')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/settings#emergency')}
              className="btn-primary px-4 py-2.5 text-xs whitespace-nowrap"
            >
              {t('consultation.emergencyCard.setup')}
            </button>
          </div>
        )}
      </motion.div>

      {/* Saved Providers */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.11 }}
        className="mb-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-dark-50 flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-primary-400" />
            {t('consultation.savedProviders')}
            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-500/10 text-primary-300 border border-primary-500/20">
              {savedProviders.length}
            </span>
          </h2>
        </div>
        {savedLoading ? (
          <div className="glass rounded-xl px-4 py-3 text-xs text-dark-400 flex items-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            {t('common.loading')}
          </div>
        ) : savedProviders.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {savedProviders.map((provider, index) => (
              <CareCard
                key={provider.saved_id}
                place={provider}
                index={index}
                isSaved
                saving={savingProviderId === provider.id}
                onBook={setBookingPlace}
                onToggleSave={handleToggleSave}
              />
            ))}
          </div>
        ) : (
          <div className="glass rounded-xl px-4 py-3 text-xs text-dark-400">
            {t('consultation.noSavedProviders')}
          </div>
        )}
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
              {t('consultation.myAppointments')}
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-500/10 text-primary-300 border border-primary-500/20">
                {t('consultation.upcomingCount', { count: upcomingAppointments.length })}
              </span>
            </h2>
            {historyAppointments.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((prev) => !prev)}
                className="btn-ghost text-xs px-3 py-1.5"
              >
                {t(showHistory ? 'consultation.hideHistory' : 'consultation.showHistory', {
                  count: historyAppointments.length,
                })}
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
              {t('consultation.noUpcoming')}
            </div>
          )}

          {showHistory && historyAppointments.length > 0 && (
            <div className="mt-4">
              <p className="text-[11px] uppercase tracking-wider text-dark-400 font-semibold mb-2">
                {t('consultation.pastCancelled')}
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
            {t(
              data.count === 1
                ? 'consultation.results.placeOne'
                : 'consultation.results.placeMany'
            )}{' '}
            {t('consultation.results.foundNear')}{' '}
            <span className="font-medium text-primary-300">{displayLocation}</span>{' '}
            {t('consultation.results.within', { radius: radiusLabel })}
          </p>
          <button
            type="button"
            onClick={() => coords && performSearch(coords, radius, careType)}
            className="btn-ghost text-xs px-3 py-1.5 gap-1.5"
          >
            <RefreshCw className={clsx('w-3.5 h-3.5', loading && 'animate-spin')} />
            {t('common.refresh')}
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
            {t('consultation.errorTitle')}
          </h3>
          <p className="text-sm text-dark-400 max-w-md mx-auto mb-5">{error}</p>
          {coords && (
            <button
              type="button"
              onClick={() => performSearch(coords, radius, careType)}
              className="btn-secondary px-5 py-2.5 text-sm mx-auto"
            >
              <RefreshCw className="w-4 h-4" />
              {t('common.tryAgain')}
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
            {t('consultation.emptyTitle')}
          </h3>
          <p className="text-sm text-dark-400 max-w-lg mx-auto mb-6">
            {t('consultation.emptyDesc')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left">
            {[
              {
                step: '1',
                title: t('consultation.steps.location.title'),
                text: t('consultation.steps.location.text'),
              },
              {
                step: '2',
                title: t('consultation.steps.filter.title'),
                text: t('consultation.steps.filter.text'),
              },
              {
                step: '3',
                title: t('consultation.steps.directions.title'),
                text: t('consultation.steps.directions.text'),
              },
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
            {t(`consultation.noResults.${careType}`)}
          </h3>
          <p className="text-sm text-dark-400 max-w-md mx-auto mb-5">
            {t('consultation.noResults.desc')}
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
            {t('consultation.widenSearch')}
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
              isSaved={savedByPlaceId.has(place.id)}
              saving={savingProviderId === place.id}
              onBook={setBookingPlace}
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}

      {/* Disclaimer */}
      <div className="glass rounded-xl p-4 mt-6 flex items-start gap-3">
        <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
        <div className="text-[11px] text-dark-400 leading-relaxed">
          <p>
            {data?.disclaimer || t('consultation.disclaimerFallback')}
          </p>
          <p className="mt-1">
            {t('consultation.dataSource', {
              source: data?.source || 'OpenStreetMap',
              attribution: data?.attribution || '© OpenStreetMap contributors',
            })}
          </p>
        </div>
      </div>

      <AnimatePresence>
        {showEmergencyCard && emergencyCard && (
          <EmergencyCardModal
            card={emergencyCard}
            emergencyProviders={emergencyProviders}
            onClose={() => setShowEmergencyCard(false)}
          />
        )}
      </AnimatePresence>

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
