const LOCALE_BY_LANGUAGE: Record<string, string> = {
  en: 'en-IN',
  ml: 'ml-IN',
  hi: 'hi-IN',
};

export function getDateLocale(): string {
  try {
    const lang = window.localStorage.getItem('ergoguard_language') || 'en';
    return LOCALE_BY_LANGUAGE[lang] || 'en-IN';
  } catch {
    return 'en-IN';
  }
}

export function toIST(iso: string): Date {
  if (!iso) return new Date(0);
  const str = iso.includes('Z') || iso.includes('+') ? iso : iso + 'Z';
  return new Date(str);
}

export function formatISTDate(iso: string): string {
  if (!iso) return 'N/A';
  return toIST(iso).toLocaleString(getDateLocale(), {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatISTShort(iso: string): string {
  if (!iso) return 'N/A';
  return toIST(iso).toLocaleString(getDateLocale(), {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatISTDateOnly(iso: string): string {
  if (!iso) return 'N/A';
  return toIST(iso).toLocaleDateString(getDateLocale(), {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatISTTimeOnly(iso: string): string {
  if (!iso) return '';
  return toIST(iso).toLocaleTimeString(getDateLocale(), {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
