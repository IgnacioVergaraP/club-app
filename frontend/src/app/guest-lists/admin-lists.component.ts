import { listMetrics } from './guest-list.rules';
import { Component, inject } from '@angular/core';
import { GuestListsService } from './guest-lists.service';
@Component({selector:'app-admin-lists',standalone:false,templateUrl:'./admin-lists.component.html',styleUrls:['./lists.shared.scss']})
export class AdminListsComponent {
 readonly service=inject(GuestListsService);readonly vm$=this.service.view$;page='lists';message='';
 run(action:()=>unknown){try{action();this.message='Cambios guardados en la revisión local.';}catch(e){this.message=(e as Error).message;}}
 labels:Record<string,string>={draft:'Borrador',scheduled:'Programada',open:'Abierta',closed:'Cerrada',cancelled:'Cancelada'};
 eventName(events:{id:string;name:string}[],id:string){return events.find(e=>e.id===id)?.name||'Evento no disponible';}
 workerName(workers:{id:string;name:string}[],id:string){return workers.find(w=>w.id===id)?.name||'Embajador no disponible';}
 assignments(rows:{id:string;listId:string;staffId:string;capacity:number;active:boolean;publicCode:string}[],id:string){return rows.filter(a=>a.listId===id);}
 guests(rows:{id:string;listId:string;guest:{firstName:string;lastName:string};enteredAt:number|null}[],id:string){return rows.filter(g=>g.listId===id);}
 eventMetrics(rows:{eventId:string;capacity:number;registered:number;entered:number}[],id:string){const lists=rows.filter(l=>l.eventId===id);return listMetrics(lists.reduce((n,l)=>n+l.capacity,0),lists.reduce((n,l)=>n+l.registered,0),lists.reduce((n,l)=>n+l.entered,0));}
 hasLists(rows:{eventId:string}[],id:string){return rows.some(v=>v.eventId===id);}
 listsFor<T extends {eventId:string}>(rows:T[],id:string){return rows.filter(v=>v.eventId===id);}
 prepare(){this.run(()=>this.service.prepareDemo());}
 mode(id:string,mode:'scheduled'|'closed'|'cancelled'){this.run(()=>this.service.setMode(id,mode));}
 allocation(id:string,value:string,active:boolean){this.run(()=>this.service.setAssignment(id,Number(value),active));}
}
