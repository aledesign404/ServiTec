import { ServiceOrder, WorkshopSettings } from '../types/workshop';

export function formatCurrency(amount: number, symbol = '$'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${symbol} ${Math.round(safe).toLocaleString('es-AR')}`;
}

export function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(): string {
  return toLocalISODate(new Date());
}

export function getFutureISO(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return toLocalISODate(d);
}

export function calculateOrderFinancials(
  budget: number,
  paidDeposit: number,
  surchargePercent: number,
  manualSurchargeAmount?: number
) {
  const cleanBudget = Math.max(0, Number(budget) || 0);
  const cleanPaid = Math.max(0, Number(paidDeposit) || 0);
  const cleanPct = Math.max(0, Number(surchargePercent) || 0);

  const surchargeAmount =
    manualSurchargeAmount !== undefined
      ? Math.max(0, Number(manualSurchargeAmount) || 0)
      : Math.round((cleanBudget * cleanPct) / 100);

  const totalService = cleanBudget + surchargeAmount;
  const balanceDue = Math.max(0, totalService - cleanPaid);

  return {
    surchargeAmount,
    totalService,
    balanceDue,
  };
}

export function buildWhatsAppMessage(order: ServiceOrder, settings: WorkshopSettings): string {
  const sym = settings.currencySymbol || '$';
  const lines = [
    `*${settings.workshopName}* — _${settings.workshopSubtitle}_`,
    `📋 *ORDEN DE SERVICIO #${order.orderNumber}*`,
    `📅 Fecha ingreso: ${formatDateDisplay(order.entryDate || order.date)}`,
    order.deliveryDate ? `🚚 Fecha estimada entrega: ${formatDateDisplay(order.deliveryDate)}` : '',
    ``,
    `👤 *Cliente:* ${order.clientName || 'Consumidor Final'}`,
    `📱 *Equipo:* ${order.equipmentType} ${order.brand} ${order.model}`.trim(),
    order.imeiOrSerial ? `🔢 *IMEI / Serie:* ${order.imeiOrSerial}` : '',
    `📌 *Estado actual:* ${order.status}`,
    ``,
    order.reportedFault ? `⚠️ *Falla declarada:* ${order.reportedFault}` : '',
    order.repairWork ? `🔧 *Trabajo a realizar:* ${order.repairWork}` : '',
    ``,
    `💰 *Total del servicio:* ${formatCurrency(order.totalService, sym)}`,
    `✅ *Cobrado / Seña:* ${formatCurrency(order.paidDeposit, sym)}`,
    `💵 *Saldo a cobrar:* ${formatCurrency(order.balanceDue, sym)}`,
    ``,
    settings.ticketFooter,
  ].filter(Boolean);

  return lines.join('\n');
}

export function sanitizePhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}
