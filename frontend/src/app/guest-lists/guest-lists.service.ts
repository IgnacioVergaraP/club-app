import { Injectable, InjectionToken, inject } from '@angular/core';
import { BehaviorSubject, combineLatest, map, startWith, timer, take } from 'rxjs';
import { AdminEventsService } from '../admin/events/admin-events.service';
import { AdminStaffService } from '../admin/staff/admin-staff.service';
import { eventEndDate, eventInstant } from '../admin/events/admin-event-dates';
import { localFields } from '../admin/promotions/promotion.rules';
import { GuestDraft, GuestList, GuestListDraft, InvitationPresentation, InvitationValidation, ListAssignment, ListInvitation, ListStatus, PublicListInfo } from './guest-list.model';
import { guestData, listMetrics, validCapacity } from './guest-list.rules';
export const LIST_CLOCK=new InjectionToken<()=>number>('Lists clock',{providedIn:'root',factory:()=>()=>Date.now()});
const clone=<T>(v:T):T=>structuredClone(v);
const uuid=()=>crypto.randomUUID();
@Injectable({providedIn:'root'})
export class GuestListsService {
 readonly events=inject(AdminEventsService);readonly staff=inject(AdminStaffService);private readonly clock=inject(LIST_CLOCK);
 private readonly state=new BehaviorSubject<{lists:GuestList[];assignments:ListAssignment[];invitations:ListInvitation[]}>({lists:[],assignments:[],invitations:[]});
 /** Internal review projection. Not a public API and not an authorization boundary. */
 readonly view$=combineLatest([this.state,this.events.events$,this.staff.staff$,timer(1000,1000).pipe(startWith(0))]).pipe(map(([data,events,workers])=>{
  const now=this.clock();return {...clone(data),events,workers,now,lists:data.lists.map(l=>({...clone(l),status:this.status(l,events,now),...this.metrics(l.id)}))};
 }));
 private eventRecords(){let events:any[]=[];this.events.events$.pipe(take(1)).subscribe(v=>events=v);return events as import('../admin/events/admin-event.model').AdminEvent[];}
 private workers(){let staff:import('../admin/staff/admin-staff.model').AdminStaff[]=[];this.staff.staff$.pipe(take(1)).subscribe(v=>staff=v);return staff;}
 private status(list:GuestList,events=this.eventRecords(),now=this.clock()):ListStatus {
  const event=events.find(e=>e.id===list.eventId),end=event?eventInstant(eventEndDate(event),event.endsAt):null;
  if(list.mode==='cancelled'||event?.status==='cancelled')return 'cancelled';
  if(!event||event.listsEnabled!==true||event.status!=='published'||end===null||now>=end||list.mode==='closed')return 'closed';
  if(list.mode==='draft')return 'draft';
  return now<list.opensAt?'scheduled':now>=list.closesAt?'closed':'open';
 }
 metrics(listId:string,assignmentId?:string){const data=this.state.value,l=data.lists.find(v=>v.id===listId),a=data.assignments.find(v=>v.id===assignmentId),records=data.invitations.filter(v=>v.listId===listId&&(!assignmentId||v.assignmentId===assignmentId));return listMetrics(assignmentId?a?.capacity??0:l?.capacity??0,records.length,records.filter(v=>v.enteredAt!==null).length);}
 create(input:GuestListDraft):GuestList {
  const event=this.eventRecords().find(v=>v.id===input.eventId),end=event?eventInstant(eventEndDate(event),event.endsAt):null,start=event?eventInstant(event.date,event.startsAt):null;
  if(!event||event.listsEnabled!==true||event.status!=='published'||!end||!start||end<=this.clock())throw Error('Selecciona un evento publicado con lista que no haya finalizado.');
  if(!input.name?.trim()||input.name.trim().length>80||!input.benefit?.trim()||input.benefit.trim().length>300)throw Error('Revisa el nombre y las condiciones de la lista.');
  if(!validCapacity(input.capacity)||!['draft','scheduled'].includes(input.mode))throw Error('Revisa el cupo y el estado.');
  if(![input.opensAt,input.closesAt,input.entryUntil].every(Number.isFinite)||input.opensAt>=input.closesAt||input.closesAt>input.entryUntil||input.entryUntil>end||input.entryUntil<start||input.entryUntil<=this.clock())throw Error('Revisa apertura, cierre e ingreso: deben respetar el horario del evento.');
  const workers=this.workers(),ids=new Set<string>();let total=0;
  if(!input.assignments?.length)throw Error('Asigna al menos un embajador');
  for(const a of input.assignments){if(ids.has(a.staffId)||!validCapacity(a.capacity)||!workers.some(w=>w.id===a.staffId&&w.role==='rrpp'&&w.status==='active'))throw Error('Revisa los embajadores y sus cupos.');ids.add(a.staffId);total+=a.capacity;}
  if(total>input.capacity)throw Error('Los cupos asignados superan el total de la lista.');
  const id=uuid(),list:GuestList={id,eventId:event.id,name:input.name.trim(),capacity:input.capacity,opensAt:input.opensAt,closesAt:input.closesAt,entryUntil:input.entryUntil,benefit:input.benefit.trim(),mode:input.mode,isDemo:true};
  const assignments=input.assignments.map(a=>({id:uuid(),listId:id,staffId:a.staffId,capacity:a.capacity,active:true,publicCode:uuid()}));
  this.state.next({...this.state.value,lists:[...this.state.value.lists,list],assignments:[...this.state.value.assignments,...assignments]});return clone(list);
 }
 setMode(id:string,mode:'scheduled'|'closed'|'cancelled'){const data=this.state.value,l=data.lists.find(v=>v.id===id);if(!l||l.mode==='cancelled')throw Error('Lista no disponible.');if(mode==='scheduled'&&l.entryUntil<=this.clock())throw Error('La lista ya venció.');this.state.next({...data,lists:data.lists.map(v=>v.id===id?{...v,mode}:v)});}
 setAssignment(id:string,capacity:number,active:boolean){const data=this.state.value,a=data.assignments.find(v=>v.id===id);if(!a||!validCapacity(capacity)||capacity<this.metrics(a.listId,id).registered)throw Error('El cupo no puede ser menor que los inscritos.');const l=data.lists.find(v=>v.id===a.listId)!;if(data.assignments.filter(v=>v.listId===a.listId&&v.id!==id).reduce((n,v)=>n+v.capacity,capacity)>l.capacity)throw Error('Los cupos superan el total de la lista.');this.state.next({...data,assignments:data.assignments.map(v=>v.id===id?{...v,capacity,active}:v)});}
 publicInfo(code:string):PublicListInfo|null {
  const a=this.state.value.assignments.find(v=>v.publicCode===code),l=this.state.value.lists.find(v=>v.id===a?.listId),event=this.eventRecords().find(v=>v.id===l?.eventId),worker=this.workers().find(v=>v.id===a?.staffId);
  if(!a||!l||!event||!worker)return null;
  const state=this.status(l),available=Math.min(this.metrics(l.id).available,this.metrics(l.id,a.id).available),enabled=a.active&&worker.status==='active'&&worker.role==='rrpp';
  const status=!enabled?'Embajador no disponible':state==='cancelled'?'Evento o lista cancelados':state==='draft'?'Borrador':state==='scheduled'?'Inscripción programada':state==='closed'?'Inscripciones cerradas':available===0?'Lista completa':'Inscripción abierta';
  return {event:{id:event.id,name:event.name,startsAt:new Date(eventInstant(event.date,event.startsAt)!).toISOString(),imageUrl:event.image},listName:l.name,rrppName:worker.name,benefit:l.benefit,opensAt:l.opensAt,closesAt:l.closesAt,entryUntil:l.entryUntil,available,status,canRegister:enabled&&state==='open'&&available>0};
 }
 register(code:string,input:GuestDraft):InvitationPresentation {
  const guest=guestData(input),info=this.publicInfo(code);if(!info?.canRegister)throw Error(info?.status||'Enlace de revisión no disponible.');
  const data=this.state.value,a=data.assignments.find(v=>v.publicCode===code)!;
  if(data.invitations.some(v=>v.eventId===info.event.id&&v.guest.rut===guest.rut))throw Error('No se puede emitir otra invitación para estos datos y evento. No se muestran registros de otras listas.');
  const invitation:ListInvitation={id:uuid(),listId:a.listId,assignmentId:a.id,eventId:info.event.id,guest,qr:'VOID:LIST:DEMO:'+uuid(),createdAt:this.clock(),enteredAt:null,linkedReviewUserId:null,isDemo:true};
  this.state.next({...data,invitations:[...data.invitations,invitation]});return this.presentation(invitation);
 }
 presentation(invitation:ListInvitation):InvitationPresentation {
  const data=this.state.value,l=data.lists.find(v=>v.id===invitation.listId)!,a=data.assignments.find(v=>v.id===invitation.assignmentId)!,event=this.eventRecords().find(v=>v.id===invitation.eventId)!,worker=this.workers().find(v=>v.id===a.staffId);
  const end=eventInstant(eventEndDate(event),event.endsAt)??0;
  const status=invitation.enteredAt!==null?'used':this.clock()>=l.entryUntil||this.clock()>=end?'expired':l.mode==='closed'||l.mode==='cancelled'||event.status!=='published'||event.listsEnabled!==true||!a.active||worker?.status!=='active'||worker?.role!=='rrpp'?'closed':'available';
  return {id:invitation.id,qr:invitation.qr,guestName:invitation.guest.firstName+' '+invitation.guest.lastName,event:{id:event.id,name:event.name,startsAt:new Date(eventInstant(event.date,event.startsAt)!).toISOString(),imageUrl:event.image},benefit:l.benefit,entryUntil:l.entryUntil,status,rrppName:worker?.name||'Embajador',isDemo:true};
 }
 inspect(qr:string,eventId:string):InvitationValidation {
  if(!/^VOID:LIST:DEMO:[0-9a-f-]{36}$/.test(qr))return {outcome:'invalid',invitation:null};
  const record=this.state.value.invitations.find(v=>v.qr===qr);if(!record)return {outcome:'invalid',invitation:null};const invitation=this.presentation(record);
  return {outcome:invitation.event.id!==eventId?'wrong-event':invitation.status==='available'?'ready':invitation.status,invitation};
 }
 admit(qr:string,eventId:string):InvitationValidation {
  const check=this.inspect(qr,eventId);if(check.outcome!=='ready'||!check.invitation)return check;
  this.state.next({...this.state.value,invitations:this.state.value.invitations.map(v=>v.id===check.invitation!.id?{...v,enteredAt:this.clock()}:v)});return {outcome:'used',invitation:{...check.invitation,status:'used'}};
 }
 linkReview(id:string,userId:string){if(userId!=='review-client')throw Error('Selecciona el perfil Cliente para esta vinculación de revisión.');const v=this.state.value.invitations.find(v=>v.id===id);if(!v)throw Error('Invitación no disponible.');this.state.next({...this.state.value,invitations:this.state.value.invitations.map(v=>v.id===id?{...v,linkedReviewUserId:userId}:v)});}
 walletFor(userId:string|null):InvitationPresentation[]{return userId?this.state.value.invitations.filter(v=>v.linkedReviewUserId===userId).map(v=>this.presentation(v)):[];}
 prepareDemo():string {
  if(this.state.value.lists.length)return this.state.value.lists[0].id;
  const now=this.clock(),start=localFields(now-1800000),end=localFields(now+5*3600000);
  const event=this.events.save({name:'VOID · Invitados de revisión',description:'Evento sintético para recorrer Listas. Sin venta ni derechos comerciales.',date:start.date,startsAt:start.time,endsOn:end.date,endsAt:end.time,endsNextDay:start.date!==end.date,listsEnabled:true,status:'published',image:'assets/events/void-dancefloor.jpg',ticketTypes:[{name:'General',priceClp:0,capacity:100,maxPerPurchase:10,status:'available'}]});
  const rrpp=['Matías Revisión','Camila Revisión'].map((name,i)=>this.staff.save({name,email:`rrpp${i+1}@void.example`,phone:'',role:'rrpp',area:'operations',status:'active'}));
  return this.create({eventId:event.id,name:'Lista VOID · Revisión',capacity:20,opensAt:now-3600000,closesAt:now+2*3600000,entryUntil:now+3*3600000,benefit:'Acceso de revisión antes de la hora límite. Sin validez comercial.',mode:'scheduled',assignments:rrpp.map(w=>({staffId:w.id,capacity:10}))}).id;
 }
}
