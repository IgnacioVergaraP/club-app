import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SharedPresentationModule } from '../shared/shared-presentation.module';
import { RrppComponent } from './rrpp.component';
@NgModule({declarations:[RrppComponent],imports:[CommonModule,SharedPresentationModule,RouterModule.forChild([{path:'',component:RrppComponent}])]})
export class RrppModule {}
