import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { CLUB_CONFIG } from '../club.config';
import { EventsService } from '../../services/events.service';
import { GuestListsService } from '../../guest-lists/guest-lists.service';
import { eventStatus } from '../../utils/event-time';
import { compactEventMoment } from './admin-event-presentation';
import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { combineLatest, map } from 'rxjs';
import { AdminEventsService } from './admin-events.service';
import { eventEndDate } from './admin-event-dates';
import { AdminEvent } from './admin-event.model';
import { EVENT_STATUSES, TICKET_STATUSES } from './admin-event.model';
@Component({ selector: 'app-admin-event-detail', standalone: false, templateUrl: './admin-event-detail.component.html', styleUrls: ['./admin-event-detail.component.scss'] })
export class AdminEventDetailComponent {
  private readonly router=inject(Router);
  private readonly publicEvents=inject(EventsService);
  private readonly lists=inject(GuestListsService);
  readonly club=CLUB_CONFIG;
  readonly moment=compactEventMoment;
  readonly endDate=eventEndDate;
  message='';error='';
  readonly event$ = combineLatest([this.service.events$, this.route.paramMap]).pipe(map(([events, params]) => events.find(event => event.id === params.get('id'))));
  readonly view$=combineLatest([this.event$,this.publicEvents.getEvents(),this.lists.view$]).pipe(map(([event,publicEvents,lists])=>{
    const publicId=event?.id==='admin-demo-event-001'?'demo-void-sessions':event?.id;
    const visible=publicEvents.some(e=>{if(e.id!==publicId)return false;const day=new Date(Date.parse(e.startsAt)-10800000).toISOString().slice(0,10),today=new Date(lists.now-10800000).toISOString().slice(0,10);return day>=today||eventStatus(e,lists.now)==='ongoing';});
    const associated=lists.lists.filter(l=>l.eventId===event?.id);
    return {event,visible,listCount:associated.length,openLists:associated.filter(l=>l.status==='open').length};
  }));
  duplicate(event:AdminEvent){this.error='';try{const copy=this.service.duplicate(event.id);void this.router.navigate(['/admin/eventos',copy.id,'editar']);}catch(error){this.error=(error as Error).message;}}
  changeStatus(event:AdminEvent,target:Event){this.error='';this.message='';try{this.service.changeStatus(event.id,(target.target as HTMLSelectElement).value as AdminEvent['status']);this.message=`Estado de ${event.name} actualizado.`;}catch(error){this.error=(error as Error).message;(target.target as HTMLSelectElement).value=event.status;}}
  constructor(private readonly service: AdminEventsService, private readonly route: ActivatedRoute) {}
  statusLabel(status: string): string { return EVENT_STATUSES.find(item => item.value === status)?.label || status; }
  ticketLabel(status: string): string { return TICKET_STATUSES.find(item => item.value === status)?.label || status; }
}
