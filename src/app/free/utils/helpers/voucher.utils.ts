import dayjs from 'dayjs';

export function escapeVoucherText(value: string): string {
  return value.replace(/[&<>"']/g, (char) => '&#' + char.charCodeAt(0) + ';');
}

export function formatDate(date: Date = new Date()): string {
  return dayjs(date).format('DD/MM/YYYY');
}

export function formatTime(date: Date = new Date()): string {
  return dayjs(date).format('HH:mm');
}

export function formatDateTime(date: Date = new Date()): string {
  return `${formatDate(date)} ${formatTime(date)}`;
}

export function generateOperationNumber(): string {
  const timestamp = Date.now().toString();
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return timestamp.slice(-6) + random;
}

export function formatPhoneWithDots(phone: string, visibleDigits: number): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length <= visibleDigits) {
    return clean;
  }
  const hidden = clean.slice(0, -visibleDigits);
  const visible = clean.slice(-visibleDigits);
  return hidden.replace(/\d/g, '•') + visible;
}

export function formatAmount(amount: string | number): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return num.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
