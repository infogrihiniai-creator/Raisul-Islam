import { Language, ReverseTimeSnapshot } from '../types/clock';

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

const BENGALI_DAYS = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
] as const;

const BENGALI_MONTHS = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
] as const;

const EN_DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const EN_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function toBengaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)]);
}

export function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

export function computeReverseSnapshot(
  anchorEpochMs: number,
  anchorPerfMs: number,
  currentPerfMs: number
): ReverseTimeSnapshot {
  const elapsedMs = Math.max(0, currentPerfMs - anchorPerfMs);
  const reverseEpochMs = anchorEpochMs - elapsedMs;
  const reverseDate = new Date(reverseEpochMs);
  const ccwDialDate = new Date(anchorEpochMs + elapsedMs);

  const hours24 = reverseDate.getHours();
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minutes = reverseDate.getMinutes();
  const seconds = reverseDate.getSeconds();
  const milliseconds = reverseDate.getMilliseconds();

  return {
    reverseDate,
    elapsedMs,
    ccwDialDate,
    hours24,
    hours12,
    minutes,
    seconds,
    milliseconds,
    isPM: hours24 >= 12,
    reverseSecondFraction: milliseconds / 1000,
  };
}

export function formatReverseDate(date: Date, lang: Language): string {
  const day = date.getDay();
  const dateNum = date.getDate();
  const month = date.getMonth();
  const year = date.getFullYear();

  if (lang === 'bn') {
    return `${BENGALI_DAYS[day]} · ${toBengaliDigits(dateNum)} ${BENGALI_MONTHS[month]}, ${toBengaliDigits(year)}`;
  }
  return `${EN_DAYS[day]} · ${EN_MONTHS[month]} ${dateNum}, ${year}`;
}

export function formatElapsedDrift(elapsedMs: number): string {
  const totalSec = Math.floor(elapsedMs / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `-${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

/**
 * Computes Counter-Clockwise hand angles (negative degrees from 12 o'clock)
 * for the Reversed Analog Dial where 12 is at top and 1, 2, 3... progress leftwards.
 */
export function getCounterClockwiseAngles(
  date: Date,
  smooth: boolean
): {
  hourAngle: number;
  minuteAngle: number;
  secondAngle: number;
} {
  const ms = smooth ? date.getMilliseconds() : 0;
  const sec = date.getSeconds() + ms / 1000;
  const min = date.getMinutes() + sec / 60;
  const hr = (date.getHours() % 12) + min / 60;

  return {
    hourAngle: -(hr * 30),
    minuteAngle: -(min * 6),
    secondAngle: -(sec * 6),
  };
}
