import { Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';
import { AdminEvent, AdminEventStatus, EVENT_STATUSES } from './admin-event.model';
import { validateAdminEvent } from './admin-event.validation';
@Component({selector:'app-admin-event-actions',standalone:false,templateUrl:'./admin-event-actions.component.html',styleUrls:['./admin-event-actions.component.scss']})
export class AdminEventActionsComponent {
 @Input({required:true}) event!:AdminEvent;
 @Output() duplicateEvent=new EventEmitter<void>();
 @Output() statusChange=new EventEmitter<Event>();
 @ViewChild('menu') private menu?:ElementRef<HTMLDetailsElement>;
 readonly statuses=EVENT_STATUSES;
 constructor(private readonly element:ElementRef<HTMLElement>){}
 unavailable(status:AdminEventStatus){try{validateAdminEvent({...this.event,status});return status==='published'&&!!this.event.requiresDateReview;}catch{return true;}}
 close(restore=false){if(this.menu?.nativeElement.open){this.menu.nativeElement.open=false;if(restore)this.menu.nativeElement.querySelector('summary')?.focus();}}
 @HostListener('keydown.escape',['$event']) escape(event:KeyboardEvent){if(this.menu?.nativeElement.open){event.preventDefault();event.stopPropagation();this.close(true);}}
 @HostListener('document:click',['$event']) outside(event:MouseEvent){if(!this.element.nativeElement.contains(event.target as Node))this.close();}
}
