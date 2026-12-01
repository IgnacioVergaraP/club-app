import { ViewBackComponent } from './view-back.component';
import { AdminEventProgressComponent } from '../admin/events/admin-event-progress.component';
import { InvitationQrComponent } from '../guest-lists/invitation-qr.component';
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ReviewContextComponent } from './review-context.component';
import { ReferenceLabelPipe } from './presentation-text.pipe';
@NgModule({declarations:[ViewBackComponent,AdminEventProgressComponent,InvitationQrComponent,ReviewContextComponent,ReferenceLabelPipe],imports:[CommonModule,RouterModule],exports:[ViewBackComponent,AdminEventProgressComponent,InvitationQrComponent,ReviewContextComponent,ReferenceLabelPipe]})
export class SharedPresentationModule {}
