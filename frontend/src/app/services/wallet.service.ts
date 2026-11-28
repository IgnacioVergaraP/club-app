import { GuestListsService } from '../guest-lists/guest-lists.service';
import { SessionService } from '../auth/session.service';
import { DemoQrUseStateService } from './redemption/demo-qr-use-state.service';
import { Injectable } from '@angular/core';
import { Observable, combineLatest, map } from 'rxjs';
import { MOCK_WALLET } from '../data/mock-wallet';
import { WalletData, WalletTicket } from '../models/wallet.model';

/** Contrato de lectura, sustituible por una API autenticada en otra etapa.
 * No observa pedidos, carrito, selección de entradas ni callbacks de pagos.
 */
@Injectable({ providedIn: 'root' })
export class WalletService {
  constructor(private readonly consumption:DemoQrUseStateService,private readonly lists:GuestListsService,private readonly session:SessionService){}
  getWallet(): Observable<WalletData> {
    return combineLatest([this.consumption.used$,this.lists.view$,this.session.state$]).pipe(map(([used,,session])=>({
      tickets: [...MOCK_WALLET.tickets.map(item => ({ ...item, status:used.has(item.id)?'used' as const:item.status,event: { ...item.event } })),...this.lists.walletFor(session.user?.role==='client'?session.user.id:null).map((v):WalletTicket=>({id:v.id,event:{...v.event},ticketType:'Lista',accessKind:'guest-list',invitationId:v.id,benefit:v.benefit,qrPayload:v.qr,invitationState:v.status,status:v.status==='used'?'used':v.status==='available'?'available':'expired',reference:'DEMO-LISTA-'+v.id,isDemo:true}))],
      drinks: MOCK_WALLET.drinks.map(item => ({ ...item,status:used.has(item.id)?'redeemed' as const:item.status,event: { ...item.event } })),
      activities: MOCK_WALLET.activities.map(item => ({ ...item, event: item.event ? { ...item.event } : undefined }))
        .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))
    })));
  }
}
