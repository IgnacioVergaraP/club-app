import { Component, inject } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { combineLatest, map } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GuestListsService } from './guest-lists.service';
import { normalizeRut } from './guest-list.rules';
import { InvitationPresentation } from './guest-list.model';
import { SessionService } from '../auth/session.service';
import { formatPromotionTime } from '../admin/promotions/promotion.rules';
@Component({selector:'app-public-list',standalone:false,templateUrl:'./public-list.component.html',styleUrls:['./lists.shared.scss']})
export class PublicListComponent {
 readonly service=inject(GuestListsService);readonly session=inject(SessionService);private readonly route=inject(ActivatedRoute);
 get returnRoute(){const source=this.route.snapshot.queryParamMap?.get('desde');return source==='admin'?'/admin/listas':source==='embajadores'?'/embajadores':null;}
 get code(){return this.route.snapshot.paramMap.get('codigo')||'';}
 readonly info$=combineLatest([this.service.view$,this.route.paramMap]).pipe(map(([,params])=>this.service.publicInfo(params.get('codigo')||'')));receipt:InvitationPresentation|null=null;emailPreview=false;error='';message='';busy=false;readonly date=formatPromotionTime;
 readonly form=new FormGroup({firstName:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.maxLength(60),Validators.pattern(/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u)]}),lastName:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.maxLength(60),Validators.pattern(/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u)]}),rut:new FormControl('',{nonNullable:true,validators:[Validators.required,c=>{try{normalizeRut(c.value);return null;}catch{return {rut:true};}}]}),email:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.email,Validators.maxLength(254)]})});
 asNumber(value:string){return Date.parse(value);}
 constructor(){this.route.paramMap.pipe(takeUntilDestroyed()).subscribe(()=>{this.receipt=null;this.emailPreview=false;this.error='';this.message='';this.form.reset();});}
 invalid(name:'firstName'|'lastName'|'rut'|'email'){const c=this.form.controls[name];return c.touched&&c.invalid;}
 register(){if(this.busy||this.receipt)return;this.form.markAllAsTouched();this.error='';if(this.form.invalid){this.error='Revisa los campos señalados.';return;}this.busy=true;try{this.receipt=this.service.register(this.code,this.form.getRawValue());this.form.reset();}catch(e){this.error=(e as Error).message;}finally{this.busy=false;}}
 link(){if(!this.receipt)return;try{this.session.selectReview('review-client');this.service.linkReview(this.receipt.id,'review-client');this.message='Vinculación local simulada con el perfil Cliente. No se verificó una cuenta ni el correo.';}catch(e){this.error=(e as Error).message;}}
}
