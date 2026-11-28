import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SharedPresentationModule } from '../shared/shared-presentation.module';
import { AdminListsComponent } from './admin-lists.component';
import { ListWizardComponent } from './list-wizard.component';
@NgModule({declarations:[AdminListsComponent,ListWizardComponent],imports:[CommonModule,ReactiveFormsModule,RouterModule,SharedPresentationModule],exports:[AdminListsComponent,ListWizardComponent]})
export class GuestAdminModule {}
