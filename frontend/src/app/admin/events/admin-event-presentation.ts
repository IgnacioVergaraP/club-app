import { EVENT_TIMEZONE, eventInstant } from './admin-event-dates';
/** Format existing Santiago wall-clock fields without changing their calendar day. */
export function compactEventMoment(date:string,time:string,year=true):string {
  const instant=eventInstant(date,time);
  if(instant===null)return 'Programación pendiente';
  const day=new Intl.DateTimeFormat('es-CL',{timeZone:EVENT_TIMEZONE,weekday:'short',day:'2-digit',month:'short',...(year?{year:'numeric' as const}:{})}).format(instant);
  return `${day} · ${time}`;
}
