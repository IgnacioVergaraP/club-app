import { Component, inject } from '@angular/core';
import { combineLatest, map } from 'rxjs';
import { GuestListsService } from './guest-lists.service';
import { SessionService } from '../auth/session.service';
@Component({selector:'app-rrpp',standalone:false,templateUrl:'./rrpp.component.html',styleUrls:['./lists.shared.scss','./rrpp.component.scss']})
export class RrppComponent {
 readonly service=inject(GuestListsService);readonly session=inject(SessionService);page='home';message='';
 readonly vm$=combineLatest([this.service.view$,this.session.state$]).pipe(map(([vm,state])=>({...vm,user:state.user,profiles:vm.workers.filter(w=>w.role==='rrpp'&&w.status==='active'),mine:state.user?.role==='rrpp'?vm.assignments.filter(a=>a.staffId===state.user!.id):[]})));
 trackById(_:number,record:{id:string}){return record.id;}
 select(id:string){try{this.session.selectReview(id);}catch(e){this.message=(e as Error).message;}}
 url(code:string){return location.origin+'/listas/'+encodeURIComponent(code);}
 async share(code:string,native=false){try{const url=this.url(code);if(native&&navigator.share){await navigator.share({title:'Club VOID · Lista de revisión',url});this.message='Menú de compartir abierto.';}else if(navigator.clipboard){await navigator.clipboard.writeText(url);this.message='Enlace copiado. Solo contiene un código de presentación.';}else this.message='Selecciona y copia el enlace mostrado.';}catch(e){this.message=(e as Error).name==='AbortError'?'Compartir cancelado.':'No se pudo compartir. Puedes copiar el enlace mostrado.';}}
 list<T extends {id:string}>(rows:T[],id:string){return rows.find(v=>v.id===id);}
 event<T extends {id:string}>(rows:T[],id:string){return rows.find(v=>v.id===id);}
 guests<T extends {assignmentId:string}>(rows:T[],id:string){return rows.filter(v=>v.assignmentId===id);}
}
