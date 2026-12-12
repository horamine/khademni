/**
 * The member card as a PNG image, sized for a LinkedIn post (1200 × 627): the card
 * on the left (engraving, name, métier, city, promotion, number) and the bilingual
 * name of Khademni on the right. Drawn on a canvas with the fonts of DESIGN.md.
 */
export interface MemberCardImage {
  name: string;
  /** « Développeur front-end, Sfax » */
  role: string;
  /** « Promotion Djerba » */
  promotion: string;
  /** « N° KH-2026-0001 » */
  number: string;
  /** « Membre de Khademni » */
  tagline: string;
  rtl: boolean;
}

export const CARD_IMAGE_WIDTH = 1200;
export const CARD_IMAGE_HEIGHT = 627;

const COLORS = {
  encre: '#0E1530', cobalt: '#2340A8', safran: '#E8A320', creme: '#FAF6EF',
  blanc: '#FFFFFF', brun: '#9A5B12', texte2: '#4E5468', bordure: '#D3C6B0'
};

/** File name of the image: carte-membre-KH-2026-0001.png */
export function cardFileName(memberNumber: string): string {
  return `carte-membre-${memberNumber.replace(/[^A-Za-z0-9-]/g, '')}.png`;
}

export async function memberCardPng(data: MemberCardImage, engravingUrl = 'assets/illustrations/carte-membre.svg'): Promise<Blob> {
  const display = data.rtl ? "'Readex Pro'" : "Unbounded, 'Readex Pro'";
  const body = data.rtl ? "'Readex Pro'" : "Onest, 'Readex Pro'";
  const hand = data.rtl ? "'Readex Pro'" : "Caveat, 'Readex Pro'";
  await Promise.all([
    `800 30px Unbounded`, `700 40px Unbounded`, `500 24px Onest`, `600 40px Caveat`,
    `700 40px 'Readex Pro'`, `500 24px 'Readex Pro'`
  ].map(f => document.fonts?.load(f).catch(() => undefined)));
  const engraving = await loadImage(engravingUrl);

  const canvas = document.createElement('canvas');
  canvas.width = CARD_IMAGE_WIDTH;
  canvas.height = CARD_IMAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  // Background
  ctx.fillStyle = COLORS.creme;
  ctx.fillRect(0, 0, CARD_IMAGE_WIDTH, CARD_IMAGE_HEIGHT);

  // The card (on the reading side)
  const cardW = 620;
  const cardH = 520;
  const cardX = data.rtl ? CARD_IMAGE_WIDTH - 70 - cardW : 70;
  const cardY = 54;
  ctx.save();
  ctx.shadowColor = 'rgba(14, 21, 48, 0.28)';
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 24;
  roundRect(ctx, cardX, cardY, cardW, cardH, 30);
  ctx.fillStyle = COLORS.blanc;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, cardX, cardY, cardW, cardH, 30);
  ctx.clip();
  const engravingH = Math.round(cardW * 150 / 380);
  ctx.drawImage(engraving, cardX, cardY, cardW, engravingH);
  ctx.restore();

  const pad = 38;
  const start = data.rtl ? cardX + cardW - pad : cardX + pad;
  const end = data.rtl ? cardX + pad : cardX + cardW - pad;
  ctx.direction = data.rtl ? 'rtl' : 'ltr';
  ctx.textAlign = 'start';
  ctx.textBaseline = 'alphabetic';
  let y = cardY + engravingH + 48;

  // Wordmark khademni. (always Latin, always left to right)
  drawWordmark(ctx, data.rtl ? start - wordmarkWidth(ctx, 24) : start, y, 24);

  y += 58;
  ctx.fillStyle = COLORS.encre;
  ctx.font = `700 40px ${display}`;
  ctx.fillText(fit(ctx, data.name, cardW - 2 * pad), start, y);

  y += 40;
  ctx.fillStyle = COLORS.texte2;
  ctx.font = `500 23px ${body}`;
  ctx.fillText(fit(ctx, data.role, cardW - 2 * pad), start, y);

  // Dashed line, then promotion and number
  y += 34;
  ctx.strokeStyle = COLORS.bordure;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.moveTo(cardX + pad, y);
  ctx.lineTo(cardX + cardW - pad, y);
  ctx.stroke();
  ctx.setLineDash([]);

  y += 52;
  ctx.fillStyle = COLORS.brun;
  ctx.font = `600 ${data.rtl ? 30 : 40}px ${hand}`;
  ctx.fillText(data.promotion, start, y);
  ctx.fillStyle = COLORS.texte2;
  ctx.font = `500 21px Onest, 'Readex Pro'`;
  ctx.direction = 'ltr';
  ctx.textAlign = data.rtl ? 'left' : 'right';
  ctx.fillText(data.number, end, y);

  // The other side: Khademni. / خدمني and the tagline
  const sideCenter = data.rtl ? (cardX - 0) / 2 + 10 : (cardX + cardW + CARD_IMAGE_WIDTH) / 2;
  ctx.textAlign = 'center';
  ctx.direction = 'ltr';
  const big = 64;
  const wmW = wordmarkWidth(ctx, big);
  drawWordmark(ctx, sideCenter - wmW / 2, 270, big);
  ctx.fillStyle = COLORS.cobalt;
  ctx.font = `700 60px 'Readex Pro'`;
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.fillText('خدمني', sideCenter, 352);
  ctx.fillStyle = COLORS.encre;
  ctx.font = `600 26px ${body}`;
  ctx.direction = data.rtl ? 'rtl' : 'ltr';
  ctx.fillText(data.tagline, sideCenter, 430);

  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'));
}

/** Saves a blob under a file name (a click on a temporary link). */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function wordmarkWidth(ctx: CanvasRenderingContext2D, size: number): number {
  ctx.font = `800 ${size}px Unbounded`;
  setTracking(ctx, size);
  const w = ctx.measureText('khademni.').width;
  setTracking(ctx, 0);
  return w;
}

/** « khademni. »: Unbounded 800, tight letters, safran full stop. */
function drawWordmark(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.font = `800 ${size}px Unbounded`;
  setTracking(ctx, size);
  ctx.fillStyle = COLORS.encre;
  ctx.fillText('khademni', x, y);
  const w = ctx.measureText('khademni').width;
  ctx.fillStyle = COLORS.safran;
  ctx.fillText('.', x + w, y);
  ctx.restore();
}

function setTracking(ctx: CanvasRenderingContext2D, size: number): void {
  // letter-spacing: -0.05em (supported by recent browsers; ignored elsewhere)
  (ctx as unknown as { letterSpacing: string }).letterSpacing = size ? `${-0.05 * size}px` : '0px';
}

/** Shortens a text with « … » so that it fits the card. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Image not loaded: ${src}`));
    img.src = src;
  });
}
