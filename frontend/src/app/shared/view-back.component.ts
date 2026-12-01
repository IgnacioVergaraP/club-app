import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Params } from '@angular/router';
/** Explicit in-app parent or local step. Never reads browser history or reloads a document. */
@Component({selector:'app-view-back',standalone:false,template:`
  <ng-template #icon><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m13 5-7 7 7 7M6 12h15"/></svg></ng-template>
  <button *ngIf="local||step>0;else parent" type="button" [disabled]="disabled" [attr.aria-label]="step>0?'Volver al paso anterior':label" (click)="back.emit()"><ng-container *ngTemplateOutlet="icon"/><span>{{step>0?'Paso anterior':label}}</span></button>
  <ng-template #parent><a [routerLink]="disabled?null:route" [queryParams]="queryParams" [queryParamsHandling]="queryParams?'':'preserve'" [attr.aria-disabled]="disabled?true:null" [attr.tabindex]="disabled?-1:null" [attr.aria-label]="label"><ng-container *ngTemplateOutlet="icon"/><span>{{label}}</span></a></ng-template>
`,styles:[`:host{display:block;margin:0 0 .8rem}a,button{display:inline-flex;align-items:center;gap:.5rem;min-height:44px;max-width:100%;padding:.4rem .25rem;background:transparent;border:0;border-radius:.4rem;color:#d5a5f4;font:inherit;font-size:.85rem;line-height:1.4;text-decoration:none;cursor:pointer;text-align:left}svg{flex-shrink:0}a:focus-visible,button:focus-visible{outline:2px solid #cf8fff;outline-offset:3px}button:disabled,[aria-disabled=true]{opacity:.5;cursor:default}`]})
export class ViewBackComponent {
 @Input() route:string|any[]='/';
 @Input() label='Volver';
 @Input() queryParams:Params|null=null;
 @Input() step=0;
 @Input() local=false;
 @Input() disabled=false;
 @Output() back=new EventEmitter<void>();
}
