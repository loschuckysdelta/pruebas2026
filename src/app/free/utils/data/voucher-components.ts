import { Type } from '@angular/core';
import { SipVoucherComponent } from '../../sip/sip-voucher.component';
import { AgoraVoucherComponent } from '../../agora/agora-voucher.component';
import { LemonVoucherComponent } from '../../lemon/lemon-voucher.component';
import { PandaVoucherComponent } from '../../panda/panda-voucher.component';
import { PrexpeVoucherComponent } from '../../prexpe/prexpe-voucher.component';
import { BcpVoucherComponent } from '../../bcp/bcp-voucher.component';
import { IbkVoucherComponent } from '../../ibk/ibk-voucher.component';
import { BbvaVoucherComponent } from '../../bbva/bbva-voucher.component';
import { ScotiabankVoucherComponent } from '../../scotiabank/scotiabank-voucher.component';
import { RipleyVoucherComponent } from '../../ripley/ripley-voucher.component';
import { FalabellaVoucherComponent } from '../../falabella/falabella-voucher.component';
import { CajaVoucherComponent } from '../../caja/caja-voucher.component';
import { YapeVoucherComponent } from '../../yape/yape-voucher.component';
import { PlinVoucherComponent } from '../../plin/plin-voucher.component';
import { BimVoucherComponent } from '../../bim/bim-voucher.component';

export const VOUCHER_COMPONENTS: Record<string, Type<unknown>> = {
  sip: SipVoucherComponent,
  agora: AgoraVoucherComponent,
  lemon: LemonVoucherComponent,
  panda: PandaVoucherComponent,
  prexpe: PrexpeVoucherComponent,
  bcp: BcpVoucherComponent,
  ibk: IbkVoucherComponent,
  bbva: BbvaVoucherComponent,
  scotiabank: ScotiabankVoucherComponent,
  ripley: RipleyVoucherComponent,
  falabella: FalabellaVoucherComponent,
  caja: CajaVoucherComponent,
  yape: YapeVoucherComponent,
  plin: PlinVoucherComponent,
  bim: BimVoucherComponent,
};
