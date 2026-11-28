import { WalletEvent } from '../models/wallet.model';
export type ListMode='draft'|'scheduled'|'closed'|'cancelled';
export type ListStatus=ListMode|'open';
export interface GuestListDraft {eventId:string;name:string;capacity:number;opensAt:number;closesAt:number;entryUntil:number;benefit:string;mode:'draft'|'scheduled';assignments:{staffId:string;capacity:number}[];}
export interface GuestList extends Omit<GuestListDraft,'assignments'|'mode'> {id:string;mode:ListMode;isDemo:true;}
export interface ListAssignment {id:string;listId:string;staffId:string;capacity:number;active:boolean;publicCode:string;}
export interface GuestDraft {firstName:string;lastName:string;rut:string;email:string;}
export interface ListInvitation {id:string;listId:string;assignmentId:string;eventId:string;guest:GuestDraft;qr:string;createdAt:number;enteredAt:number|null;linkedReviewUserId:string|null;isDemo:true;}
/** Safe public metadata. Never includes existing guest records or their identifiers. */
export interface PublicListInfo {event:WalletEvent;listName:string;rrppName:string;benefit:string;opensAt:number;closesAt:number;entryUntil:number;available:number;status:string;canRegister:boolean;}
export interface InvitationPresentation {id:string;qr:string;guestName:string;event:WalletEvent;benefit:string;entryUntil:number;status:'available'|'used'|'expired'|'closed';rrppName:string;isDemo:true;}
export interface ListMetrics {capacity:number;registered:number;entered:number;pending:number;available:number;attendance:number;}
export type ListAdmissionOutcome='ready'|'used'|'expired'|'closed'|'wrong-event'|'invalid';
export interface InvitationValidation {outcome:ListAdmissionOutcome;invitation:InvitationPresentation|null;}
/** Future server response; local registration/admission is never verified. */
export interface InvitationReceipt {invitationId:string;verified:false;source:'local-review';emailDelivery:'preview-only';}
