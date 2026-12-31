import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  Droplet,
  HeartPulse,
  Phone,
  Pill,
  Printer,
  Share2,
  Siren,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useI18n } from '../i18n';
import type { EmergencyCardData, SavedCareProvider } from '../types';

interface EmergencyCardModalProps {
  card: EmergencyCardData;
  emergencyProviders: SavedCareProvider[];
  onClose: () => void;
}

const EMERGENCY_NUMBERS = [
  { number: '112', labelKey: 'consultation.emergencyCard.emergencyNumber' },
  { number: '108', labelKey: 'consultation.emergencyCard.ambulance' },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

export default function EmergencyCardModal({
  card,
  emergencyProviders,
  onClose,
}: EmergencyCardModalProps) {
  const { t } = useI18n();
  const contacts = card.emergency_contacts || [];
  const none = t('consultation.emergencyCard.none');
  const name = card.full_name || t('consultation.emergencyCard.unnamed');

  const valueOrNone = (value: string | null) => value || none;

  const buildShareText = () => {
    const lines: string[] = [t('consultation.emergencyCard.shareTitle')];
    lines.push(`${t('consultation.emergencyCard.name')}: ${name}`);
    lines.push(`${t('consultation.emergencyCard.bloodGroup')}: ${valueOrNone(card.blood_group)}`);
    lines.push(`${t('consultation.emergencyCard.dob')}: ${valueOrNone(card.date_of_birth)}`);
    lines.push(`${t('consultation.emergencyCard.allergies')}: ${valueOrNone(card.allergies)}`);
    lines.push(`${t('consultation.emergencyCard.conditions')}: ${valueOrNone(card.medical_conditions)}`);
    lines.push(`${t('consultation.emergencyCard.medications')}: ${valueOrNone(card.medications)}`);
    lines.push('');
    lines.push(`${t('consultation.emergencyCard.contacts')}:`);
    if (contacts.length > 0) {
      contacts.forEach((contact) => {
        const relation = contact.relationship ? ` (${contact.relationship})` : '';
        lines.push(`- ${contact.name}${relation}: ${contact.phone}`);
      });
    } else {
      lines.push(`- ${t('consultation.emergencyCard.noContacts')}`);
    }
    lines.push('');
    lines.push(`${t('consultation.emergencyCard.emergencyNumbers')}:`);
    EMERGENCY_NUMBERS.forEach((item) => {
      lines.push(`- ${t(item.labelKey)}: ${item.number}`);
    });
    if (emergencyProviders.length > 0) {
      lines.push('');
      lines.push(`${t('consultation.emergencyCard.savedEmergencyProviders')}:`);
      emergencyProviders.forEach((provider) => {
        const details = [provider.address, provider.phone].filter(Boolean).join(' · ');
        lines.push(`- ${provider.name}${details ? ` — ${details}` : ''}`);
      });
    }
    return lines.join('\n');
  };

  const handleShare = async () => {
    const text = buildShareText();
    const title = t('consultation.emergencyCard.shareTitle');
    try {
      if (navigator.share) {
        await navigator.share({ title, text });
        return;
      }
      await copyText(text);
      toast.success(t('consultation.emergencyCard.copied'));
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      try {
        await copyText(text);
        toast.success(t('consultation.emergencyCard.copied'));
      } catch {
        toast.error(t('consultation.emergencyCard.shareFailed'));
      }
    }
  };

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=820,height=920');
    if (!win) {
      toast.error(t('consultation.emergencyCard.printFailed'));
      return;
    }
    const section = (label: string, value: string) =>
      `<div class="row"><div class="label">${escapeHtml(label)}</div><div class="value">${escapeHtml(
        value || none
      ).replace(/\n/g, '<br/>')}</div></div>`;

    const contactsHtml =
      contacts.length > 0
        ? contacts
            .map(
              (contact) =>
                `<li><strong>${escapeHtml(contact.name)}</strong>${
                  contact.relationship ? ` (${escapeHtml(contact.relationship)})` : ''
                } — ${escapeHtml(contact.phone)}</li>`
            )
            .join('')
        : `<li>${escapeHtml(t('consultation.emergencyCard.noContacts'))}</li>`;

    const numbersHtml = EMERGENCY_NUMBERS.map(
      (item) => `<li><strong>${escapeHtml(t(item.labelKey))}:</strong> ${escapeHtml(item.number)}</li>`
    ).join('');

    const providersHtml =
      emergencyProviders.length > 0
        ? `<h2>${escapeHtml(t('consultation.emergencyCard.savedEmergencyProviders'))}</h2><ul>${emergencyProviders
            .map((provider) => {
              const details = [provider.address, provider.phone].filter(Boolean).join(' · ');
              return `<li><strong>${escapeHtml(provider.name)}</strong>${
                details ? ` — ${escapeHtml(details)}` : ''
              }</li>`;
            })
            .join('')}</ul>`
        : '';

    win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(t('consultation.emergencyCard.shareTitle'))}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111827; margin: 0; padding: 32px; }
  .card { border: 2px solid #dc2626; border-radius: 16px; padding: 24px; max-width: 720px; margin: 0 auto; }
  .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #fee2e2; padding-bottom: 16px; margin-bottom: 16px; }
  h1 { font-size: 22px; margin: 0; color: #b91c1c; }
  h2 { font-size: 15px; margin: 20px 0 8px; color: #b91c1c; text-transform: uppercase; letter-spacing: 0.04em; }
  .blood { font-size: 20px; font-weight: bold; color: #b91c1c; border: 1px solid #fecaca; border-radius: 10px; padding: 6px 12px; }
  .row { display: flex; gap: 12px; padding: 6px 0; border-bottom: 1px solid #f3f4f6; }
  .label { width: 180px; font-size: 12px; color: #6b7280; font-weight: bold; text-transform: uppercase; }
  .value { flex: 1; font-size: 14px; white-space: pre-wrap; }
  ul { margin: 6px 0; padding-left: 20px; }
  li { margin: 4px 0; font-size: 14px; }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <h1>${escapeHtml(t('consultation.emergencyCard.shareTitle'))}</h1>
        <div style="margin-top:6px;font-size:18px;font-weight:bold;">${escapeHtml(name)}</div>
      </div>
      <div class="blood">${escapeHtml(card.blood_group || '—')}</div>
    </div>
    ${section(t('consultation.emergencyCard.dob'), card.date_of_birth || '')}
    ${section(t('consultation.emergencyCard.allergies'), card.allergies || '')}
    ${section(t('consultation.emergencyCard.conditions'), card.medical_conditions || '')}
    ${section(t('consultation.emergencyCard.medications'), card.medications || '')}
    <h2>${escapeHtml(t('consultation.emergencyCard.contacts'))}</h2>
    <ul>${contactsHtml}</ul>
    <h2>${escapeHtml(t('consultation.emergencyCard.emergencyNumbers'))}</h2>
    <ul>${numbersHtml}</ul>
    ${providersHtml}
  </div>
</body>
</html>`);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 12 }}
        transition={{ duration: 0.2 }}
        role="dialog"
        aria-modal="true"
        aria-label={t('consultation.emergencyCard.title')}
        onClick={(event) => event.stopPropagation()}
        className="glass rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-white/[0.08]"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 px-5 py-4 bg-dark-950/90 backdrop-blur border-b border-white/[0.06]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center shadow-lg shadow-red-500/25 flex-shrink-0">
              <HeartPulse className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-dark-50 truncate">
                {t('consultation.emergencyCard.title')}
              </h2>
              <p className="text-[11px] text-dark-400 truncate">
                {t('consultation.emergencyCard.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('consultation.emergencyCard.close')}
            className="btn-ghost p-2 flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-red-500/[0.06] border border-red-500/20 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-dark-400 font-semibold">
                {t('consultation.emergencyCard.name')}
              </p>
              <p className="text-lg font-bold text-dark-50 break-words">{name}</p>
              {card.date_of_birth && (
                <p className="text-[11px] text-dark-400 mt-0.5 flex items-center gap-1.5">
                  <CalendarDays className="w-3 h-3" />
                  {t('consultation.emergencyCard.dob')}: {card.date_of_birth}
                </p>
              )}
            </div>
            <div className="px-4 py-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 flex items-center gap-2">
              <Droplet className="w-4 h-4" />
              <div>
                <p className="text-[9px] uppercase tracking-wider text-red-300/70 font-semibold">
                  {t('consultation.emergencyCard.bloodGroup')}
                </p>
                <p className="text-lg font-bold leading-tight">{card.blood_group || '—'}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                icon: AlertTriangle,
                label: t('consultation.emergencyCard.allergies'),
                value: card.allergies,
                color: 'text-amber-300',
              },
              {
                icon: Activity,
                label: t('consultation.emergencyCard.conditions'),
                value: card.medical_conditions,
                color: 'text-rose-300',
              },
              {
                icon: Pill,
                label: t('consultation.emergencyCard.medications'),
                value: card.medications,
                color: 'text-primary-300',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl bg-white/[0.02] border border-white/[0.05] p-3.5"
              >
                <p className="text-[10px] uppercase tracking-wider text-dark-400 font-semibold flex items-center gap-1.5 mb-1.5">
                  <item.icon className={`w-3.5 h-3.5 ${item.color}`} />
                  {item.label}
                </p>
                <p className="text-xs text-dark-100 whitespace-pre-line break-words">
                  {item.value || none}
                </p>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-white/[0.02] border border-white/[0.05] p-3.5">
            <p className="text-[10px] uppercase tracking-wider text-dark-400 font-semibold flex items-center gap-1.5 mb-2">
              <Phone className="w-3.5 h-3.5 text-emerald-300" />
              {t('consultation.emergencyCard.contacts')}
            </p>
            {contacts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {contacts.map((contact, index) => (
                  <a
                    key={`${contact.name}-${index}`}
                    href={`tel:${contact.phone.replace(/[^+\d]/g, '')}`}
                    className="flex items-center justify-between gap-2 rounded-lg bg-emerald-500/[0.07] border border-emerald-500/20 px-3 py-2 hover:bg-emerald-500/[0.12] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-dark-50 truncate">
                        {contact.name}
                        {contact.relationship && (
                          <span className="text-dark-400 font-normal"> · {contact.relationship}</span>
                        )}
                      </p>
                      <p className="text-[11px] text-emerald-300">{contact.phone}</p>
                    </div>
                    <Phone className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-dark-400">{t('consultation.emergencyCard.noContacts')}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-red-500/[0.06] border border-red-500/20 p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-red-300 font-semibold flex items-center gap-1.5 mb-2">
                <Siren className="w-3.5 h-3.5" />
                {t('consultation.emergencyCard.emergencyNumbers')}
              </p>
              <div className="flex gap-2">
                {EMERGENCY_NUMBERS.map((item) => (
                  <a
                    key={item.number}
                    href={`tel:${item.number}`}
                    className="flex-1 rounded-lg bg-red-500/10 border border-red-500/25 px-3 py-2 text-center hover:bg-red-500/20 transition-colors"
                  >
                    <p className="text-[10px] text-dark-400">{t(item.labelKey)}</p>
                    <p className="text-sm font-bold text-red-300">{item.number}</p>
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.02] border border-white/[0.05] p-3.5">
              <p className="text-[10px] uppercase tracking-wider text-dark-400 font-semibold mb-2">
                {t('consultation.emergencyCard.savedEmergencyProviders')}
              </p>
              {emergencyProviders.length > 0 ? (
                <div className="space-y-2">
                  {emergencyProviders.map((provider) => {
                    const phoneHref = provider.phone
                      ? `tel:${provider.phone.replace(/[^+\d]/g, '')}`
                      : null;
                    return (
                      <div
                        key={provider.saved_id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] border border-white/[0.05] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-dark-50 truncate">
                            {provider.name}
                          </p>
                          {provider.address && (
                            <p className="text-[10px] text-dark-400 truncate">{provider.address}</p>
                          )}
                        </div>
                        {phoneHref && (
                          <a
                            href={phoneHref}
                            aria-label={t('consultation.callPlace', { name: provider.name })}
                            title={t('consultation.call')}
                            className="btn-secondary p-2 flex-shrink-0"
                          >
                            <Phone className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-dark-400">
                  {t('consultation.emergencyCard.noEmergencyProviders')}
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 px-5 py-4 border-t border-white/[0.06]">
          <button type="button" onClick={handleShare} className="btn-secondary flex-1 py-2.5 text-xs">
            <Share2 className="w-3.5 h-3.5" />
            {t('consultation.emergencyCard.share')}
          </button>
          <button type="button" onClick={handlePrint} className="btn-primary flex-1 py-2.5 text-xs">
            <Printer className="w-3.5 h-3.5" />
            {t('consultation.emergencyCard.print')}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
