import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings as SettingsIcon,
  Camera,
  Sliders,
  Bell,
  Database,
  ShieldCheck,
  Sun,
  Moon,
  Trash2,
  Save,
  X,
  RefreshCw,
  Volume2,
  VolumeX,
  Download,
  FileJson,
  FileSpreadsheet,
  Loader2,
  HeartPulse,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import clsx from 'clsx';
import { useStore } from '../store/useStore';
import { api } from '../services/api';
import { useI18n } from '../i18n';
import LanguageSwitcher from '../components/LanguageSwitcher';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const MAX_EMERGENCY_CONTACTS = 5;

interface EmergencyContactForm {
  name: string;
  relationship: string;
  phone: string;
}

interface EmergencyCardForm {
  full_name: string;
  blood_group: string;
  date_of_birth: string;
  allergies: string;
  medical_conditions: string;
  medications: string;
  emergency_contacts: EmergencyContactForm[];
}

const EMPTY_EMERGENCY_FORM: EmergencyCardForm = {
  full_name: '',
  blood_group: '',
  date_of_birth: '',
  allergies: '',
  medical_conditions: '',
  medications: '',
  emergency_contacts: [],
};

function emergencyFormFromCard(card: any): EmergencyCardForm {
  const source = card || {};
  return {
    full_name: source.full_name || '',
    blood_group: source.blood_group || '',
    date_of_birth: source.date_of_birth || '',
    allergies: source.allergies || '',
    medical_conditions: source.medical_conditions || '',
    medications: source.medications || '',
    emergency_contacts: Array.isArray(source.emergency_contacts)
      ? source.emergency_contacts.map((contact: any) => ({
          name: contact?.name || '',
          relationship: contact?.relationship || '',
          phone: contact?.phone || '',
        }))
      : [],
  };
}

export default function Settings() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const lastThemeClick = useRef<number>(0);
  const firstClickTheme = useRef<'dark' | 'light' | null>(null);
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const soundEnabled = useStore((s) => s.soundEnabled);
  const setSoundEnabled = useStore((s) => s.setSoundEnabled);
  const volume = useStore((s) => s.volume);
  const setVolume = useStore((s) => s.setVolume);
  const logout = useStore((s) => s.logout);
  const resetSessionData = useStore((s) => s.resetSessionData);
  const setSessions = useStore((s) => s.setSessions);
  const [cameraDevice, setCameraDevice] = useState('default');
  const [analysisInterval, setAnalysisInterval] = useState(2000);
  const [neckThreshold, setNeckThreshold] = useState(15);
  const [shoulderThreshold, setShoulderThreshold] = useState(20);
  const [spineThreshold, setSpineThreshold] = useState(15);
  const [notifications, setNotifications] = useState(true);
  const [dataRetention, setDataRetention] = useState(90);
  const [storeHistory, setStoreHistory] = useState(true);
  const [allowAiProcessing, setAllowAiProcessing] = useState(true);
  const [privacyCounts, setPrivacyCounts] = useState({
    sessions: 0,
    appointments: 0,
    achievements: 0,
    saved_providers: 0,
  });
  const [privacyLoading, setPrivacyLoading] = useState(true);
  const [emergency, setEmergency] = useState<EmergencyCardForm>(EMPTY_EMERGENCY_FORM);
  const [emergencyLoading, setEmergencyLoading] = useState(true);
  const [exporting, setExporting] = useState<'json' | 'csv' | null>(null);
  const [saving, setSaving] = useState(false);
  const [clearingData, setClearingData] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [confirmClearData, setConfirmClearData] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    firstClickTheme.current = null;
  }, [theme]);

  useLayoutEffect(() => {
    if (location.hash !== '#emergency') return;
    const target = document.getElementById('settings-emergency');
    if (!target) return;
    const container = target.closest('.overflow-y-auto') as HTMLElement | null;
    if (container) {
      const offset =
        target.getBoundingClientRect().top -
        container.getBoundingClientRect().top +
        container.scrollTop -
        16;
      container.scrollTop = Math.max(offset, 0);
    } else {
      target.scrollIntoView({ block: 'start' });
    }
  }, [location.hash]);

  useEffect(() => {
    let active = true;
    api.fetchPrivacySettings()
      .then((res) => {
        if (!active) return;
        const privacy = res?.settings || {};
        setDataRetention(privacy.data_retention_days ?? 90);
        setStoreHistory(privacy.store_history ?? true);
        setAllowAiProcessing(privacy.allow_ai_processing ?? true);
        setPrivacyCounts(
          res?.counts || { sessions: 0, appointments: 0, achievements: 0, saved_providers: 0 }
        );
      })
      .catch(() => {
        if (active) toast.error(t('settings.privacy.loadFailed'));
      })
      .finally(() => {
        if (active) setPrivacyLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    api.fetchEmergencyCard()
      .then((res) => {
        if (!active) return;
        setEmergency(emergencyFormFromCard(res?.card));
      })
      .catch(() => {
        if (active) toast.error(t('settings.emergency.loadFailed'));
      })
      .finally(() => {
        if (active) setEmergencyLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const markUnsaved = () => setSaved(false);

  const updateEmergencyField = (
    field: 'full_name' | 'blood_group' | 'date_of_birth' | 'allergies' | 'medical_conditions' | 'medications',
    value: string
  ) => {
    setEmergency((prev) => ({ ...prev, [field]: value }));
    markUnsaved();
  };

  const updateEmergencyContact = (
    index: number,
    field: keyof EmergencyContactForm,
    value: string
  ) => {
    setEmergency((prev) => ({
      ...prev,
      emergency_contacts: prev.emergency_contacts.map((contact, i) =>
        i === index ? { ...contact, [field]: value } : contact
      ),
    }));
    markUnsaved();
  };

  const addEmergencyContact = () => {
    setEmergency((prev) => {
      if (prev.emergency_contacts.length >= MAX_EMERGENCY_CONTACTS) return prev;
      return {
        ...prev,
        emergency_contacts: [
          ...prev.emergency_contacts,
          { name: '', relationship: '', phone: '' },
        ],
      };
    });
    markUnsaved();
  };

  const removeEmergencyContact = (index: number) => {
    setEmergency((prev) => ({
      ...prev,
      emergency_contacts: prev.emergency_contacts.filter((_, i) => i !== index),
    }));
    markUnsaved();
  };

  const handleSave = async () => {
    const contacts = emergency.emergency_contacts
      .map((contact) => ({
        name: contact.name.trim(),
        relationship: contact.relationship.trim(),
        phone: contact.phone.trim(),
      }))
      .filter((contact) => contact.name || contact.relationship || contact.phone);
    if (contacts.some((contact) => !contact.name || !contact.phone)) {
      toast.error(t('settings.emergency.contactError'));
      return;
    }

    setSaving(true);
    try {
      const [res, emergencyRes] = await Promise.all([
        api.updatePrivacySettings({
          store_history: storeHistory,
          allow_ai_processing: allowAiProcessing,
          data_retention_days: dataRetention,
        }),
        api.updateEmergencyCard({
          full_name: emergency.full_name.trim() || null,
          blood_group: emergency.blood_group || null,
          date_of_birth: emergency.date_of_birth || null,
          allergies: emergency.allergies.trim() || null,
          medical_conditions: emergency.medical_conditions.trim() || null,
          medications: emergency.medications.trim() || null,
          emergency_contacts: contacts.map((contact) => ({
            name: contact.name,
            relationship: contact.relationship || null,
            phone: contact.phone,
          })),
        }),
      ]);
      if (res?.settings) {
        setDataRetention(res.settings.data_retention_days ?? dataRetention);
        setStoreHistory(res.settings.store_history ?? storeHistory);
        setAllowAiProcessing(res.settings.allow_ai_processing ?? allowAiProcessing);
      }
      if (res?.counts) setPrivacyCounts(res.counts);
      if (emergencyRes?.card) setEmergency(emergencyFormFromCard(emergencyRes.card));
      toast.success(t('settings.savedToast'));
      setSaved(true);
    } catch (err: any) {
      toast.error(err?.message || t('settings.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setCameraDevice('default');
    setAnalysisInterval(2000);
    setNeckThreshold(15);
    setShoulderThreshold(20);
    setSpineThreshold(15);
    setNotifications(true);
    setDataRetention(90);
    setStoreHistory(true);
    setAllowAiProcessing(true);
    setTheme('dark');
    setSoundEnabled(true);
    setVolume(0.5);
    setConfirmReset(false);
    try {
      const res = await api.updatePrivacySettings({
        store_history: true,
        allow_ai_processing: true,
        data_retention_days: 90,
      });
      if (res?.counts) setPrivacyCounts(res.counts);
      const emergencyRes = await api.fetchEmergencyCard();
      setEmergency(emergencyFormFromCard(emergencyRes?.card));
    } catch {
      // Local preferences are still reset even if the privacy update fails.
    }
    toast.success(t('settings.resetToast'));
    setSaved(true);
  };

  const handleExport = async (format: 'json' | 'csv') => {
    setExporting(format);
    try {
      await api.exportMyData(format);
      toast.success(t('settings.data.exportedToast'));
    } catch (err: any) {
      toast.error(err?.message || t('settings.data.exportFailed'));
    } finally {
      setExporting(null);
    }
  };

  const handleClearData = async () => {
    setClearingData(true);
    try {
      await api.clearHealthData();
      setPrivacyCounts({ sessions: 0, appointments: 0, achievements: 0, saved_providers: 0 });
      setEmergency(EMPTY_EMERGENCY_FORM);
      setSessions([]);
      resetSessionData();
      setConfirmClearData(false);
      toast.success(t('settings.privacy.clearedToast'));
    } catch (err: any) {
      toast.error(err?.message || t('settings.privacy.clearFailed'));
    } finally {
      setClearingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deletePassword) return;
    setDeletingAccount(true);
    try {
      await api.deleteAccount(deletePassword);
      logout();
      setSessions([]);
      resetSessionData();
      setConfirmDeleteAccount(false);
      setDeletePassword('');
      toast.success(t('settings.privacy.accountDeletedToast'));
      navigate('/login', { replace: true });
    } catch (err: any) {
      toast.error(err?.message || t('settings.privacy.deleteFailed'));
    } finally {
      setDeletingAccount(false);
    }
  };

  const sections = [
    {
      id: 'camera',
      icon: Camera,
      title: t('settings.camera.title'),
      description: t('settings.camera.description'),
      content: (
        <div className="space-y-3">
          <div>
            <label className="text-xs text-dark-400 mb-1.5 block font-medium">{t('settings.camera.device')}</label>
            <select
              value={cameraDevice}
              onChange={(e) => { setCameraDevice(e.target.value); markUnsaved(); }}
              className="input-premium appearance-none cursor-pointer"
            >
              <option value="default">{t('settings.camera.default')}</option>
              <option value="external">{t('settings.camera.external')}</option>
            </select>
          </div>
        </div>
      ),
    },
    {
      id: 'analysis',
      icon: Sliders,
      title: t('settings.analysis.title'),
      description: t('settings.analysis.description'),
      content: (
        <div className="space-y-4">
          <div>
            <label className="text-xs text-dark-400 mb-1.5 block font-medium">
              {t('settings.analysis.interval', { seconds: (analysisInterval / 1000).toFixed(1) })}
            </label>
            <input
              type="range"
              min={500}
              max={5000}
              step={100}
              value={analysisInterval}
              onChange={(e) => { setAnalysisInterval(Number(e.target.value)); markUnsaved(); }}
              className="w-full accent-primary-500"
            />
            <div className="flex justify-between text-[10px] text-dark-400 mt-1">
              <span>0.5s</span>
              <span>5.0s</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'posture',
      icon: RefreshCw,
      title: t('settings.posture.title'),
      description: t('settings.posture.description'),
      content: (
        <div className="space-y-4">
          {[
            { labelKey: 'settings.posture.neck', value: neckThreshold, set: setNeckThreshold, max: 45 },
            { labelKey: 'settings.posture.shoulder', value: shoulderThreshold, set: setShoulderThreshold, max: 45 },
            { labelKey: 'settings.posture.spine', value: spineThreshold, set: setSpineThreshold, max: 45 },
          ].map((threshold) => (
            <div key={threshold.labelKey}>
              <label className="text-xs text-dark-400 mb-1.5 block font-medium">{t(threshold.labelKey)}: {threshold.value}°</label>
              <input
                type="range"
                min={5}
                max={threshold.max}
                step={1}
                value={threshold.value}
                onChange={(e) => { threshold.set(Number(e.target.value)); markUnsaved(); }}
                className="w-full accent-primary-500"
              />
            </div>
          ))}
        </div>
      ),
    },
    {
      id: 'notifications',
      icon: Bell,
      title: t('settings.notifications.title'),
      description: t('settings.notifications.description'),
      content: (
        <div className="space-y-3">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] cursor-pointer hover:bg-white/[0.04] transition-all">
            <div>
              <span className="text-sm text-dark-50 font-medium">{t('settings.notifications.pushTitle')}</span>
              <p className="text-xs text-dark-400 mt-0.5">{t('settings.notifications.pushDescription')}</p>
            </div>
            <button
              aria-label={t('settings.notifications.pushTitle')}
              onClick={() => { setNotifications(!notifications); markUnsaved(); }}
              className={clsx(
                'w-11 h-6 rounded-full transition-all duration-300 relative',
                notifications ? 'bg-gradient-to-r from-primary-500 to-violet-500' : 'bg-dark-600'
              )}
            >
              <div
                className={clsx(
                  'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300',
                  notifications ? 'left-[22px]' : 'left-0.5'
                )}
              />
            </button>
          </label>
        </div>
      ),
    },
    {
      id: 'emergency',
      icon: HeartPulse,
      title: t('settings.emergency.title'),
      description: t('settings.emergency.description'),
      content: emergencyLoading ? (
        <div className="glass rounded-xl px-4 py-3 text-xs text-dark-400 flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          {t('common.loading')}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block font-medium">
                {t('settings.emergency.fullName')}
              </label>
              <input
                type="text"
                value={emergency.full_name}
                onChange={(e) => updateEmergencyField('full_name', e.target.value)}
                placeholder={t('settings.emergency.fullNamePlaceholder')}
                maxLength={255}
                className="input-premium"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-dark-400 mb-1.5 block font-medium">
                  {t('settings.emergency.bloodGroup')}
                </label>
                <select
                  value={emergency.blood_group}
                  onChange={(e) => updateEmergencyField('blood_group', e.target.value)}
                  className="input-premium appearance-none cursor-pointer"
                >
                  <option value="">{t('settings.emergency.bloodUnknown')}</option>
                  {BLOOD_GROUPS.map((group) => (
                    <option key={group} value={group}>{group}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-dark-400 mb-1.5 block font-medium">
                  {t('settings.emergency.dateOfBirth')}
                </label>
                <input
                  type="date"
                  value={emergency.date_of_birth}
                  onChange={(e) => updateEmergencyField('date_of_birth', e.target.value)}
                  max={new Date().toISOString().split('T')[0]}
                  className="input-premium"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block font-medium">
                {t('settings.emergency.allergies')}
              </label>
              <textarea
                value={emergency.allergies}
                onChange={(e) => updateEmergencyField('allergies', e.target.value)}
                placeholder={t('settings.emergency.allergiesPlaceholder')}
                maxLength={2000}
                rows={2}
                className="input-premium resize-none"
              />
            </div>
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block font-medium">
                {t('settings.emergency.conditions')}
              </label>
              <textarea
                value={emergency.medical_conditions}
                onChange={(e) => updateEmergencyField('medical_conditions', e.target.value)}
                placeholder={t('settings.emergency.conditionsPlaceholder')}
                maxLength={2000}
                rows={2}
                className="input-premium resize-none"
              />
            </div>
            <div>
              <label className="text-xs text-dark-400 mb-1.5 block font-medium">
                {t('settings.emergency.medications')}
              </label>
              <textarea
                value={emergency.medications}
                onChange={(e) => updateEmergencyField('medications', e.target.value)}
                placeholder={t('settings.emergency.medicationsPlaceholder')}
                maxLength={2000}
                rows={2}
                className="input-premium resize-none"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-white/[0.06]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <h4 className="text-sm font-medium text-dark-50">
                {t('settings.emergency.contactsTitle')}
              </h4>
              <button
                type="button"
                onClick={addEmergencyContact}
                disabled={emergency.emergency_contacts.length >= MAX_EMERGENCY_CONTACTS}
                className="px-3 py-1.5 rounded-lg bg-primary-500/10 border border-primary-500/20 text-primary-400 text-xs font-medium hover:bg-primary-500/20 transition-all flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-3.5 h-3.5" />
                {t('settings.emergency.addContact')}
              </button>
            </div>
            <p className="text-[11px] text-dark-400 mb-2">
              {t('settings.emergency.contactsHint')}
            </p>
            <div className="space-y-2">
              {emergency.emergency_contacts.map((contact, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-2 p-3 rounded-xl bg-white/[0.02] border border-white/[0.04]"
                >
                  <input
                    type="text"
                    value={contact.name}
                    onChange={(e) => updateEmergencyContact(index, 'name', e.target.value)}
                    placeholder={t('settings.emergency.contactName')}
                    aria-label={t('settings.emergency.contactName')}
                    maxLength={120}
                    className="input-premium py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={contact.relationship}
                    onChange={(e) => updateEmergencyContact(index, 'relationship', e.target.value)}
                    placeholder={t('settings.emergency.contactRelationship')}
                    aria-label={t('settings.emergency.contactRelationship')}
                    maxLength={80}
                    className="input-premium py-2 text-xs"
                  />
                  <input
                    type="tel"
                    value={contact.phone}
                    onChange={(e) => updateEmergencyContact(index, 'phone', e.target.value)}
                    placeholder={t('settings.emergency.contactPhone')}
                    aria-label={t('settings.emergency.contactPhone')}
                    maxLength={40}
                    className="input-premium py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeEmergencyContact(index)}
                    aria-label={t('settings.emergency.removeContact')}
                    title={t('settings.emergency.removeContact')}
                    className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
            {emergency.emergency_contacts.length >= MAX_EMERGENCY_CONTACTS && (
              <p className="text-[11px] text-amber-300 mt-2">
                {t('settings.emergency.maxContacts', { count: MAX_EMERGENCY_CONTACTS })}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'sound',
      icon: Volume2,
      title: t('settings.sound.title'),
      description: t('settings.sound.description'),
      content: (
        <div className="space-y-4">
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] cursor-pointer hover:bg-white/[0.04] transition-all">
            <div>
              <span className="text-sm text-dark-50 font-medium">{t('settings.sound.alertsTitle')}</span>
              <p className="text-xs text-dark-400 mt-0.5">{t('settings.sound.alertsDescription')}</p>
            </div>
            <button
              aria-label={t('settings.sound.alertsTitle')}
              onClick={() => { setSoundEnabled(!soundEnabled); markUnsaved(); }}
              className={clsx(
                'w-11 h-6 rounded-full transition-all duration-300 relative',
                soundEnabled ? 'bg-gradient-to-r from-primary-500 to-violet-500' : 'bg-dark-600'
              )}
            >
              <div
                className={clsx(
                  'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300',
                  soundEnabled ? 'left-[22px]' : 'left-0.5'
                )}
              />
            </button>
          </label>
          {soundEnabled && (
            <>
              <div>
                <label className="text-xs text-dark-400 mb-1.5 block font-medium">{t('settings.sound.volume', { percent: Math.round(volume * 100) })}</label>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => { setVolume(Number(e.target.value)); markUnsaved(); }}
                  className="w-full accent-primary-500"
                />
                <div className="flex justify-between text-[10px] text-dark-400 mt-1">
                  <span>{t('settings.sound.mute')}</span>
                  <span>{t('settings.sound.max')}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  try {
                    const ctx = new AudioContext();
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.frequency.value = 440;
                    osc.type = 'sine';
                    gain.gain.setValueAtTime(volume * 0.8, ctx.currentTime);
                    osc.start(ctx.currentTime);
                    osc.stop(ctx.currentTime + 0.3);
                  } catch (e) { /* ignore */ }
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-medium hover:bg-primary-500/20 transition-all flex items-center justify-center gap-2"
              >
                <VolumeX className="w-4 h-4" />
                {t('settings.sound.test')}
              </button>
            </>
          )}
        </div>
      ),
    },
    {
      id: 'data',
      icon: Database,
      title: t('settings.data.title'),
      description: t('settings.data.description'),
      content: (
        <div className="space-y-4">
          <div>
            <label className="text-xs text-dark-400 mb-1.5 block font-medium">{t('settings.data.retention', { days: dataRetention })}</label>
            <input
              type="range"
              min={7}
              max={365}
              step={1}
              value={dataRetention}
              onChange={(e) => { setDataRetention(Number(e.target.value)); markUnsaved(); }}
              className="w-full accent-primary-500"
            />
            <div className="flex justify-between text-[10px] text-dark-400 mt-1">
              <span>{t('settings.data.days7')}</span>
              <span>{t('settings.data.days365')}</span>
            </div>
            <p className="text-[11px] text-dark-400 mt-2">{t('settings.data.retentionHint')}</p>
          </div>
          <div className="pt-2 border-t border-white/[0.06]">
            <h4 className="text-sm font-medium text-dark-50">{t('settings.data.exportTitle')}</h4>
            <p className="text-xs text-dark-400 mt-0.5 mb-3">{t('settings.data.exportDescription')}</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                onClick={() => handleExport('json')}
                disabled={exporting !== null}
                className="flex-1 px-4 py-2.5 rounded-xl bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-medium hover:bg-primary-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {exporting === 'json' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileJson className="w-4 h-4" />}
                {exporting === 'json' ? t('settings.data.exporting') : t('settings.data.exportJson')}
              </button>
              <button
                onClick={() => handleExport('csv')}
                disabled={exporting !== null}
                className="flex-1 px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-dark-100 text-sm font-medium hover:bg-white/[0.06] transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {exporting === 'csv' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
                {exporting === 'csv' ? t('settings.data.exporting') : t('settings.data.exportCsv')}
              </button>
            </div>
          </div>
          <button
            onClick={() => setConfirmReset(true)}
            className="w-full px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-dark-300 text-sm font-medium hover:bg-white/[0.06] transition-all flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            {t('settings.data.resetSettings')}
          </button>
        </div>
      ),
    },
    {
      id: 'privacy',
      icon: ShieldCheck,
      title: t('settings.privacy.title'),
      description: t('settings.privacy.description'),
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.02] border border-white/[0.04] px-3.5 py-2.5">
            <span className="text-xs text-dark-400">{t('settings.privacy.countsLabel')}</span>
            <span className="text-xs text-dark-100 font-medium text-right">
              {privacyLoading
                ? t('common.loading')
                : t('settings.privacy.counts', {
                    sessions: privacyCounts.sessions,
                    appointments: privacyCounts.appointments,
                    achievements: privacyCounts.achievements,
                    saved_providers: privacyCounts.saved_providers,
                  })}
            </span>
          </div>
          <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] cursor-pointer hover:bg-white/[0.04] transition-all">
            <div>
              <span className="text-sm text-dark-50 font-medium">{t('settings.privacy.storeHistoryTitle')}</span>
              <p className="text-xs text-dark-400 mt-0.5">{t('settings.privacy.storeHistoryDescription')}</p>
            </div>
            <button
              aria-label={t('settings.privacy.storeHistoryTitle')}
              onClick={() => { setStoreHistory(!storeHistory); markUnsaved(); }}
              className={clsx(
                'w-11 h-6 shrink-0 rounded-full transition-all duration-300 relative',
                storeHistory ? 'bg-gradient-to-r from-primary-500 to-violet-500' : 'bg-dark-600'
              )}
            >
              <div
                className={clsx(
                  'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300',
                  storeHistory ? 'left-[22px]' : 'left-0.5'
                )}
              />
            </button>
          </label>
          <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.04] cursor-pointer hover:bg-white/[0.04] transition-all">
            <div>
              <span className="text-sm text-dark-50 font-medium">{t('settings.privacy.aiTitle')}</span>
              <p className="text-xs text-dark-400 mt-0.5">{t('settings.privacy.aiDescription')}</p>
            </div>
            <button
              aria-label={t('settings.privacy.aiTitle')}
              onClick={() => { setAllowAiProcessing(!allowAiProcessing); markUnsaved(); }}
              className={clsx(
                'w-11 h-6 shrink-0 rounded-full transition-all duration-300 relative',
                allowAiProcessing ? 'bg-gradient-to-r from-primary-500 to-violet-500' : 'bg-dark-600'
              )}
            >
              <div
                className={clsx(
                  'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300',
                  allowAiProcessing ? 'left-[22px]' : 'left-0.5'
                )}
              />
            </button>
          </label>
          <div className="pt-2 border-t border-white/[0.06] space-y-2">
            <h4 className="text-sm font-medium text-dark-50">{t('settings.privacy.actionsTitle')}</h4>
            <p className="text-xs text-dark-400">{t('settings.privacy.actionsDescription')}</p>
            <button
              onClick={() => setConfirmClearData(true)}
              className="w-full px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm font-medium hover:bg-amber-500/20 transition-all flex items-center justify-center gap-2"
            >
              <Database className="w-4 h-4" />
              {t('settings.privacy.clearData')}
            </button>
            <button
              onClick={() => setConfirmDeleteAccount(true)}
              className="w-full px-4 py-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-all flex items-center justify-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              {t('settings.privacy.deleteAccount')}
            </button>
          </div>
        </div>
      ),
    },
    {
      id: 'theme',
      icon: theme === 'dark' ? Moon : Sun,
      title: t('settings.appearance.title'),
      description: t('settings.appearance.description'),
      content: (
        <div className="flex gap-3">
          {[
            { mode: 'dark' as const, labelKey: 'settings.appearance.dark', icon: Moon },
            { mode: 'light' as const, labelKey: 'settings.appearance.light', icon: Sun },
          ].map((option, index) => (
            <button
              key={option.mode}
              onClick={(e) => { e.stopPropagation(); e.preventDefault(); if (e.nativeEvent && e.nativeEvent.detail === 0) return; const now = Date.now(); if (now - lastThemeClick.current < 300) return; if (firstClickTheme.current && firstClickTheme.current !== option.mode) return; firstClickTheme.current = option.mode; lastThemeClick.current = now; setTheme(option.mode); markUnsaved(); }}
              className={clsx(
                'flex-1 p-4 rounded-xl flex flex-col items-center gap-2 transition-all duration-300 relative z-10',
                theme === option.mode
                  ? 'bg-primary-500/10 border border-primary-500/30 text-primary-400 shadow-lg shadow-primary-500/10'
                  : 'bg-white/[0.02] border border-white/[0.04] text-dark-400 hover:text-dark-50 hover:bg-white/[0.04]'
              )}
            >
              <option.icon className="w-6 h-6" />
              <span className="text-sm font-medium">{t(option.labelKey)}</span>
            </button>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-full max-w-4xl mx-auto">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-dark-50 flex items-center gap-3">
            <SettingsIcon className="w-6 h-6 text-primary-400" />
            {t('settings.title')}
          </h1>
          <p className="text-sm text-dark-400 mt-1">{t('settings.subtitle')}</p>
        </div>
        <LanguageSwitcher className="mt-1" />
      </div>

      <div className="space-y-4 mb-8">
        {sections.map((section, i) => (
          <motion.div
            key={section.id}
            id={`settings-${section.id}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-primary-500/10 flex items-center justify-center">
                <section.icon className="w-5 h-5 text-primary-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-dark-50">{section.title}</h3>
                <p className="text-xs text-dark-400">{section.description}</p>
              </div>
            </div>
            {section.content}
          </motion.div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-3 pb-8">
        <button
          onClick={() => { setSaved(true); toast(t('settings.discardedToast')); }}
          disabled={saved}
          className={clsx(
            'btn-secondary px-6 py-2.5',
            saved && 'opacity-40 cursor-not-allowed transform-none'
          )}
        >
          <X className="w-4 h-4" />
          {t('common.cancel')}
        </button>
        <button
          onClick={handleSave}
          disabled={saved || saving}
          className={clsx(
            saved || saving
              ? 'bg-primary-500/30 text-primary-300 cursor-not-allowed px-6 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2'
              : 'btn-primary px-6 py-2.5'
          )}
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {t('settings.saveChanges')}
        </button>
      </div>

      <AnimatePresence>
        {confirmReset && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass rounded-2xl p-6 max-w-sm mx-4"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                  <Trash2 className="w-5 h-5 text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-dark-50">{t('settings.resetConfirmTitle')}</h3>
              </div>
              <p className="text-sm text-dark-300 mb-6">
                {t('settings.resetConfirmDescription')}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="flex-1 btn-secondary py-2.5"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleReset}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-red-500/25"
                >
                  <Trash2 className="w-4 h-4" />
                  {t('settings.resetConfirmButton')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmClearData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass rounded-2xl p-6 max-w-sm mx-4"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
                  <Database className="w-5 h-5 text-amber-300" />
                </div>
                <h3 className="text-lg font-semibold text-dark-50">{t('settings.privacy.clearConfirmTitle')}</h3>
              </div>
              <p className="text-sm text-dark-300 mb-6">
                {t('settings.privacy.clearConfirmDescription')}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmClearData(false)}
                  className="flex-1 btn-secondary py-2.5"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleClearData}
                  disabled={clearingData}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {clearingData ? <Loader2 className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
                  {clearingData ? t('settings.privacy.clearing') : t('settings.privacy.clearConfirmButton')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confirmDeleteAccount && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="glass rounded-2xl p-6 max-w-sm mx-4"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                  <Trash2 className="w-5 h-5 text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-dark-50">{t('settings.privacy.deleteConfirmTitle')}</h3>
              </div>
              <p className="text-sm text-dark-300 mb-4">
                {t('settings.privacy.deleteConfirmDescription')}
              </p>
              <label className="text-xs text-dark-400 mb-1.5 block font-medium">
                {t('settings.privacy.passwordLabel')}
              </label>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder={t('settings.privacy.passwordPlaceholder')}
                className="input-premium mb-5"
                autoComplete="current-password"
              />
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setConfirmDeleteAccount(false);
                    setDeletePassword('');
                  }}
                  className="flex-1 btn-secondary py-2.5"
                >
                  {t('common.cancel')}
                </button>
                <button
                  onClick={handleDeleteAccount}
                  disabled={!deletePassword || deletingAccount}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 shadow-lg shadow-red-500/25 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deletingAccount ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                  {deletingAccount ? t('settings.privacy.deleting') : t('settings.privacy.deleteConfirmButton')}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
