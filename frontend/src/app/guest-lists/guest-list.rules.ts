import { GuestDraft, ListMetrics } from './guest-list.model';
export function normalizeRut(value:string):string {
 if(typeof value!=='string'||value.length>16||!/^(?:\d{1,2}\.\d{3}\.\d{3}|\d{1,3}\.\d{3}|\d{1,8})-?[\dkK]$/.test(value.trim()))throw Error('Escribe un RUT válido, incluido su dígito verificador.');
 const clean=value.trim().replace(/[.-]/g,'').toUpperCase(),body=clean.slice(0,-1),digit=clean.slice(-1);
 if(/^0+$/.test(body)||body.startsWith('0'))throw Error('RUT inválido.');
 let sum=0,factor=2;for(const n of body.split('').reverse()){sum+=Number(n)*factor;factor=factor===7?2:factor+1;}
 const check=11-sum%11,expected=check===11?'0':check===10?'K':String(check);
 if(digit!==expected)throw Error('El dígito verificador del RUT no coincide. Corrígelo para continuar.');
 return body.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+'-'+digit;
}
export function guestData(value:GuestDraft):GuestDraft {
 const name=(s:string)=>typeof s==='string'&&s.trim().length>=1&&s.trim().length<=60&&/^[\p{L}\p{M}]+(?:[ '\u2019-][\p{L}\p{M}]+)*$/u.test(s.trim());
 if(!name(value.firstName)||!name(value.lastName))throw Error('Nombre y apellido: usa letras, de 1 a 60 caracteres.');
 if(typeof value.email!=='string'||value.email.trim().length>254||! /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value.email.trim()))throw Error('Escribe un correo válido.');
 return {firstName:value.firstName.trim(),lastName:value.lastName.trim(),rut:normalizeRut(value.rut),email:value.email.trim().toLowerCase()};
}
export function listMetrics(capacity:number,registered:number,entered:number):ListMetrics {return {capacity,registered,entered,pending:registered-entered,available:Math.max(0,capacity-registered),attendance:registered?Math.round(entered/registered*100):0};}
export function validCapacity(value:number):boolean{return Number.isSafeInteger(value)&&value>=1&&value<=100000;}
