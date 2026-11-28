import { map, take } from 'rxjs';
import { GuestListsService } from '../guest-lists/guest-lists.service';
import { DemoScanRecord } from './staff-scan.model';
import { DemoQrUseStateService } from '../services/redemption/demo-qr-use-state.service';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { staffRecords, STAFF_EVENT } from './staff-scan.data';
import { ScanResult, STAFF_SCENARIO_AT } from './staff-scan.model';
import { drinkOutcome, knownDemoRecord, scanResult, ticketOutcome } from './staff-scan.rules';
/** Escenario histórico de Wallet, con tiempo transcurrido desde abrir la SPA. No es reloj comercial. */
export const STAFF_SCAN_CLOCK=new InjectionToken<()=>number>('Staff scenario clock',{providedIn:'root',factory:()=>{const opened=Date.now();return ()=>STAFF_SCENARIO_AT+Date.now()-opened;}});
@Injectable({providedIn:'root'})
export class StaffDrinksScanService {
 private readonly clock=inject(STAFF_SCAN_CLOCK);private readonly records=staffRecords();private readonly redeemed=inject(DemoQrUseStateService);
 inspect(code:unknown):ScanResult {const r=knownDemoRecord(code,this.records);if(!r)return scanResult('invalid','bar');if(r.channel!=='bar')return scanResult('wrong-type','bar');if(!this.redeemed.pinReady||this.redeemed.busy(r.id))return scanResult('unavailable','bar');return scanResult(drinkOutcome(r,this.redeemed.has(r.id),this.clock()),'bar',r);}
 redeem(code:unknown):ScanResult {const result=this.inspect(code);if(result.outcome!=='ready'||!result.record)return result;this.redeemed.mark(result.record.id,{occurredAt:this.clock()});return scanResult('success','bar',{...result.record,status:'used'});}
}
@Injectable({providedIn:'root'})
export class StaffTicketsScanService {
 private readonly clock=inject(STAFF_SCAN_CLOCK);private readonly records=staffRecords();private readonly admitted=inject(DemoQrUseStateService);
 readonly lists=inject(GuestListsService);private selectedEvent=STAFF_EVENT.id;
 readonly events$=this.lists.view$.pipe(map(vm=>[{...STAFF_EVENT},...vm.events.filter(e=>vm.lists.some(l=>l.eventId===e.id)).map(e=>({id:e.id,name:e.name}))]));
 get event(){let value={id:STAFF_EVENT.id,name:STAFF_EVENT.name};this.events$.pipe(take(1)).subscribe(events=>value=events.find(e=>e.id===this.selectedEvent)||value);return value;}
 selectEvent(id:string){let found=false;this.events$.pipe(take(1)).subscribe(events=>found=events.some(e=>e.id===id));if(found)this.selectedEvent=id;}
 private listResult(code:string,confirm=false):ScanResult {
  const check=this.lists.inspect(code,this.selectedEvent);if(check.outcome!=='ready'||!confirm)return this.listProjection(check);
  const admitted=this.lists.admit(code,this.selectedEvent);return this.listProjection(admitted,admitted.outcome==='used');
 }
 private listProjection(check:import('../guest-lists/guest-list.model').InvitationValidation,success=false):ScanResult {
  const v=check.invitation;const record:DemoScanRecord|null=v?{id:v.id,code:v.qr,reference:'DEMO-LISTA-'+v.id,channel:'door',eventId:v.event.id,eventName:v.event.name,date:v.event.startsAt,expiresAt:v.entryUntil,status:v.status==='available'?'available':v.status==='used'?'used':'expired',items:[],ticketType:'Invitación por lista',accessKind:'guest-list',benefit:v.benefit,rrppName:v.rrppName,isDemo:true}:null;
  const result=scanResult(success?'success':check.outcome,'door',record);if(check.outcome==='ready')result.title='Invitación válida';if(check.outcome==='used'&&!success)result.title='Invitación utilizada';if(check.outcome==='expired')result.title='Invitación vencida';return result;
 }
 inspect(code:unknown):ScanResult {if(typeof code==='string'&&code.startsWith('VOID:LIST:'))return this.listResult(code);const r=knownDemoRecord(code,this.records);if(!r)return scanResult('invalid','door');if(r.channel!=='door')return scanResult('wrong-type','door');return scanResult(ticketOutcome(r,this.admitted.has(r.id),this.clock(),this.selectedEvent),'door',r);}
 registerEntry(code:unknown):ScanResult {if(typeof code==='string'&&code.startsWith('VOID:LIST:'))return this.listResult(code,true);const result=this.inspect(code);if(result.outcome!=='ready'||!result.record)return result;this.admitted.mark(result.record.id,{occurredAt:this.clock()});return scanResult('success','door',{...result.record,status:'used'});}
}
