import { Component, Input, OnChanges } from '@angular/core';
import qrcode from 'qrcode-generator';
@Component({selector:'app-invitation-qr',standalone:false,template:`<figure *ngIf="image"><div><img [src]="image" width="230" height="230" alt="QR individual de invitación de revisión"><img class="logo" src="assets/admin/void-logo.svg" alt="" aria-hidden="true"><span *ngIf="stateLabel">{{stateLabel}}</span></div><figcaption>Invitación de revisión · Un solo acceso local</figcaption></figure>`,styles:[`:host{display:block}figure{margin:.8rem 0;text-align:center}figure>div{position:relative;width:230px;max-width:100%;margin:auto}img{display:block;width:100%;height:auto;background:#fff}.logo{position:absolute;left:42%;top:42%;width:16%;height:16%;padding:3px;background:#111;border:3px solid white;object-fit:contain}figure>div>span{position:absolute;top:44%;left:50%;transform:translateX(-50%);background:#402333;color:white;border:3px solid white;border-radius:6px;padding:.2rem .4rem;font-size:.7rem}figcaption{font-size:.7rem;color:#bea9cc;margin:.5rem 0}`]})
export class InvitationQrComponent implements OnChanges {
 @Input() stateLabel='';
 @Input() payload='';image='';
 ngOnChanges(){this.image='';if(!/^VOID:LIST:DEMO:[0-9a-f-]{36}$/.test(this.payload))return;const qr=qrcode(0,'H');qr.addData(this.payload);qr.make();this.image=qr.createDataURL(5,20);}
}
