import { Component, inject } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { GuestListsService } from './guest-lists.service';
import { eventEndDate, eventInstant } from '../admin/events/admin-event-dates';
import { formatPromotionTime, localFields } from '../admin/promotions/promotion.rules';
import { GuestListDraft } from './guest-list.model';
@Component({selector:'app-list-wizard',standalone:false,templateUrl:'./list-wizard.component.html',styleUrls:['./lists.shared.scss']})
export class ListWizardComponent {
 readonly service=inject(GuestListsService);private readonly router=inject(Router);readonly vm$=this.service.view$;
 readonly date=formatPromotionTime;
 step=0;furthest=0;error='';readonly steps=['Evento','Configuración','Embajadores','Revisar'];
 readonly form=new FormGroup({eventId:new FormControl('',{nonNullable:true,validators:[Validators.required]}),name:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.maxLength(80)]}),capacity:new FormControl(20,{nonNullable:true,validators:[Validators.min(1),Validators.max(100000)]}),benefit:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.maxLength(300)]}),openDate:new FormControl('',{nonNullable:true}),openTime:new FormControl('',{nonNullable:true}),closeDate:new FormControl('',{nonNullable:true}),closeTime:new FormControl('',{nonNullable:true}),entryDate:new FormControl('',{nonNullable:true}),entryTime:new FormControl('',{nonNullable:true}),assignments:new FormArray<FormGroup<{staffId:FormControl<string>;capacity:FormControl<number>}>>([])});
 eligible<T extends {status:string;listsEnabled?:boolean;date:string;startsAt:string;endsAt:string;endsOn?:string;endsNextDay:boolean}>(events:T[],now:number){return events.filter(e=>e.listsEnabled===true&&e.status==='published'&&(eventInstant(eventEndDate(e),e.endsAt)??0)>now);}
 selectEvent(event:any){if(!event)return;const start=eventInstant(event.date,event.startsAt)!,end=eventInstant(eventEndDate(event),event.endsAt)!,open=localFields(start-7200000),close=localFields(Math.min(start+3600000,end)),entry=localFields(Math.min(start+7200000,end));this.form.patchValue({openDate:open.date,openTime:open.time,closeDate:close.date,closeTime:close.time,entryDate:entry.date,entryTime:entry.time});}
 toggle(staffId:string,checked:boolean){const rows=this.form.controls.assignments,index=rows.controls.findIndex(v=>v.controls.staffId.value===staffId);if(checked&&index<0)rows.push(new FormGroup({staffId:new FormControl(staffId,{nonNullable:true}),capacity:new FormControl(10,{nonNullable:true})}));else if(!checked&&index>=0)rows.removeAt(index);}
 selected(id:string){return this.form.controls.assignments.controls.some(v=>v.controls.staffId.value===id);}
 next(){this.error='';const v=this.form.getRawValue();if(this.step===0&&!v.eventId){this.error='Selecciona un evento publicado con lista.';return;}if(this.step===1&&(!this.form.controls.name.valid||!this.form.controls.name.value.trim()||!this.form.controls.capacity.valid||!Number.isInteger(v.capacity)||!v.benefit.trim()||v.benefit.length>300||!this.timesValid())){this.error='Revisa nombre, cupos, condiciones y horarios. Apertura < cierre ≤ ingreso, dentro del evento.';return;}if(this.step===2&&(!v.assignments.length||v.assignments.some(a=>!Number.isSafeInteger(a.capacity)||a.capacity<1)||v.assignments.reduce((n,a)=>n+a.capacity,0)>v.capacity)){this.error='Asigna embajadores activos y cupos sin superar el total.';return;}this.go(this.step+1);}
 findEvent<T extends {id:string}>(events:T[],id:string){return events.find(e=>e.id===id);}
 rrpp<T extends {role:string;status:string}>(workers:T[]){return workers.filter(w=>w.role==='rrpp'&&w.status==='active');}
 staffName(workers:{id:string;name:string}[],id:string){return workers.find(w=>w.id===id)?.name||'Embajador';}
 private timesValid(){const v=this.form.getRawValue(),o=eventInstant(v.openDate,v.openTime),c=eventInstant(v.closeDate,v.closeTime),i=eventInstant(v.entryDate,v.entryTime);return o!==null&&c!==null&&i!==null&&o<c&&c<=i;}
 go(step:number){this.step=Math.max(0,Math.min(step,3));this.furthest=Math.max(this.furthest,this.step);this.error='';setTimeout(()=>document.getElementById('list-step-heading')?.focus());}
 draft(mode:'draft'|'scheduled'):GuestListDraft {const v=this.form.getRawValue();return {eventId:v.eventId,name:v.name,capacity:v.capacity,benefit:v.benefit,mode,opensAt:eventInstant(v.openDate,v.openTime)??NaN,closesAt:eventInstant(v.closeDate,v.closeTime)??NaN,entryUntil:eventInstant(v.entryDate,v.entryTime)??NaN,assignments:v.assignments};}
 save(mode:'draft'|'scheduled'){try{this.service.create(this.draft(mode));void this.router.navigate(['/admin/listas']);}catch(e){this.error=(e as Error).message;}}
 submit(){if(this.step<3)this.next();else this.save('scheduled');}
}
