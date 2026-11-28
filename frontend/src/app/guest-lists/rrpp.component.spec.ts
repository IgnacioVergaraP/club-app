import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { take } from 'rxjs';
import { SessionService } from '../auth/session.service';
import { GuestListsService, LIST_CLOCK } from './guest-lists.service';
import { RrppModule } from './rrpp.module';
import { RrppComponent } from './rrpp.component';

describe('Embajador personal-link disclosure',()=>{
 beforeEach(async()=>{await TestBed.configureTestingModule({imports:[RrppModule,RouterTestingModule],providers:[{provide:LIST_CLOCK,useValue:()=>Date.parse('2026-11-28T23:00:00-03:00')}]}).compileComponents();});
 it('keeps the personal link open and focused across clock ticks and allocation updates',fakeAsync(()=>{
  const service=TestBed.inject(GuestListsService),session=TestBed.inject(SessionService);service.prepareDemo();let assignment:any;service.view$.pipe(take(1)).subscribe(vm=>assignment=vm.assignments[0]);session.selectReview(assignment.staffId);
  const fixture=TestBed.createComponent(RrppComponent);try{fixture.detectChanges();const detail=fixture.nativeElement.querySelector('.list-card details') as HTMLDetailsElement;detail.querySelector('summary')!.click();fixture.detectChanges();const input=detail.querySelector('input')!;input.focus();const url=input.value;
   tick(3500);fixture.detectChanges();expect(fixture.nativeElement.querySelector('.list-card details')).toBe(detail);expect(detail.open).toBeTrue();expect(document.activeElement).toBe(input);expect(input.value).toBe(url);
   service.setAssignment(assignment.id,9,true);fixture.detectChanges();expect(fixture.nativeElement.querySelector('.list-card details')).toBe(detail);expect(detail.open).toBeTrue();expect(document.activeElement).toBe(input);
   detail.querySelector('summary')!.click();fixture.detectChanges();tick(1500);fixture.detectChanges();expect(detail.open).toBeFalse();
  }finally{fixture.destroy();}
 }));
 it('replaces the personal link when switching embajadores instead of retaining the previous assignment',fakeAsync(()=>{
  const service=TestBed.inject(GuestListsService),session=TestBed.inject(SessionService);service.prepareDemo();let assignments:any[]=[];service.view$.pipe(take(1)).subscribe(vm=>assignments=vm.assignments);session.selectReview(assignments[0].staffId);
  const fixture=TestBed.createComponent(RrppComponent);try{fixture.detectChanges();const old=fixture.nativeElement.querySelector('.list-card details') as HTMLDetailsElement;old.querySelector('summary')!.click();const oldUrl=old.querySelector('input')!.value;session.selectReview(assignments[1].staffId);fixture.detectChanges();const current=fixture.nativeElement.querySelector('.list-card details') as HTMLDetailsElement;expect(current).not.toBe(old);expect(current.open).toBeFalse();expect(current.querySelector('input')!.value).not.toBe(oldUrl);tick(1000);fixture.detectChanges();expect(current.open).toBeFalse();}finally{fixture.destroy();}
 }));
});
