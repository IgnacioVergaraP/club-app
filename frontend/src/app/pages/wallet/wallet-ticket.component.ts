import { AfterViewInit, Component, ElementRef, ViewChild, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { combineLatest, defer, of, Subject } from 'rxjs';
import { catchError, map, startWith, switchMap } from 'rxjs/operators';
import { WalletService } from '../../services/wallet.service';
import { WalletTicketStatus } from '../../models/wallet.model';

@Component({selector:'app-wallet-ticket',standalone:false,templateUrl:'./wallet-ticket.component.html',styleUrls:['./wallet.component.scss','./wallet-ticket.component.scss']})
export class WalletTicketComponent implements AfterViewInit {
  @ViewChild('screenHeading') private heading?:ElementRef<HTMLHeadingElement>;
  ngAfterViewInit(){this.heading?.nativeElement.focus();window.scrollTo(0,0);}
  private readonly route=inject(ActivatedRoute);
  private readonly wallet=inject(WalletService);
  private readonly reload$=new Subject<void>();
  readonly labels:Record<WalletTicketStatus,string>={available:'Disponible',used:'Utilizada',expired:'Vencida'};
  private readonly data$=this.reload$.pipe(startWith(undefined),switchMap(()=>defer(()=>this.wallet.getWallet()).pipe(
    map(data=>({data,loading:false,error:false})),
    startWith({data:null,loading:true,error:false}),
    catchError(()=>of({data:null,loading:false,error:true}))
  )));
  readonly view$=combineLatest([this.data$,this.route.paramMap,this.route.queryParamMap]).pipe(map(([state,params,query])=>({
    ...state,ticket:state.data?.tickets.find(t=>t.id===params.get('id'))??null,qr:query.get('vista')==='qr'
  })));
  retry(){this.reload$.next();}
}
