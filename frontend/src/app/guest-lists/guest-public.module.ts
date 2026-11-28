import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SharedPresentationModule } from '../shared/shared-presentation.module';
import { PublicListComponent } from './public-list.component';
@NgModule({declarations:[PublicListComponent],imports:[CommonModule,ReactiveFormsModule,SharedPresentationModule,RouterModule.forChild([{path:':codigo',component:PublicListComponent}])]})
export class GuestPublicModule {}
