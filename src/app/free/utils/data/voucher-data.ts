export interface VoucherInput {
  monto: number;
  nombre: string;
  digitos: string;
  mensaje: string;
  destino: string;
  fecha?: Date;
}

export interface VoucherConfig {
  key: string;
  label: string;
  default: string;
  cantidad: number[];
  ratio?: string;
  background: string;
}

export const VOUCHERS: VoucherConfig[] = [
  { key: 'yape', label: 'Yape', default: 'Yape', cantidad: [3], background: '#660185' },
  { key: 'plin', label: 'Plin', default: 'Plin', cantidad: [3, 9], background: '#05be50' },
  { key: 'bim', label: 'Bim', default: 'Bim', cantidad: [3], background: '#554AA0' },
  { key: 'sip', label: 'Sip', default: 'Sip', cantidad: [3], background: '#00affe' },
  { key: 'agora', label: 'Agora', default: 'AGORA/OH!', cantidad: [3, 9], background: '00affe' },
  { key: 'lemon', label: 'Lemon', default: 'Yape', cantidad: [3], background: '#050505' },
  { key: 'panda', label: 'Panda', default: 'Yape', cantidad: [0], background: '#8018B7' },
  { key: 'prexpe', label: 'Prexpe', default: 'Prexpe', cantidad: [0], background: '#7026DC' },
  { key: 'bcp', label: 'BCP', default: 'Yape', cantidad: [3], background: '#002a8d' },
  { key: 'ibk', label: 'IBK', default: 'Plin', cantidad: [3, 9], ratio: '680 / 860', background: '#04be4f' },
  { key: 'bbva', label: 'BBVA', default: 'BBVA', cantidad: [3], background: '#001391' },
  { key: 'scotiabank', label: 'Scotiabank', default: 'Yape', cantidad: [3], background: '#EB1019' },
  { key: 'ripley', label: 'Ripley', default: 'Yape', cantidad: [3, 9], background: '#563881' },
  { key: 'falabella', label: 'Falabella', default: 'Yape', cantidad: [3], background: '#3B9326' },
  { key: 'caja', label: 'Caja', default: 'Yape', cantidad: [3, 9], background: '#10186d' },
];

export const DEFAULT_RATIO = '430 / 932';

export function getVoucherByKey(key: string): VoucherConfig | undefined {
  return VOUCHERS.find((v) => v.key === key);
}

export function getVoucherRatio(key: string): string {
  const voucher = getVoucherByKey(key);
  return voucher?.ratio ?? DEFAULT_RATIO;
}
