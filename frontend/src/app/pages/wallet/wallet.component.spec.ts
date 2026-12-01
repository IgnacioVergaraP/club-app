import { SharedPresentationModule } from '../../shared/shared-presentation.module';
import { ReactiveFormsModule } from '@angular/forms';
import { WalletDrinkOrdersComponent } from './drink-orders/wallet-drink-orders.component';
import { DemoRedemptionService } from '../../services/redemption/demo-redemption.service';
import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of, Subject, throwError } from 'rxjs';
import { MOCK_WALLET } from '../../data/mock-wallet';
import { WalletData } from '../../models/wallet.model';
import { WalletService } from '../../services/wallet.service';
import { WalletComponent } from './wallet.component';
import { DemoQrComponent } from '../../components/demo-qr/demo-qr.component';

describe('WalletComponent', () => {
  let fixture: ComponentFixture<WalletComponent>;
  let service: jasmine.SpyObj<WalletService>;
  let data: WalletData;
  beforeEach(async () => {
    spyOn(Date, 'now').and.returnValue(Date.parse('2026-11-03T18:00:00Z'));
    data = structuredClone(MOCK_WALLET);
    service = jasmine.createSpyObj('WalletService', ['getWallet']);
    service.getWallet.and.returnValue(of(data));
    await TestBed.configureTestingModule({ imports:[SharedPresentationModule,CommonModule, RouterTestingModule, ReactiveFormsModule], declarations:[WalletComponent, DemoQrComponent, WalletDrinkOrdersComponent],
      providers:[{provide:DemoRedemptionService,useValue:{view$:of({receipts:[],busy:[],ready:true,error:'',simulated:false,offline:false,now:Date.now()}),visible:()=>false}}, {provide:WalletService, useValue:service}] }).compileComponents();
  });
  function check(body:()=>void):()=>void { return fakeAsync(()=>{try {body();} finally {fixture?.destroy();}}); }
  function render():HTMLElement { fixture=TestBed.createComponent(WalletComponent); fixture.detectChanges(); return fixture.nativeElement; }
  function tab(section:'tickets'|'drinks'|'history'):void {fixture.componentInstance.selectSection(section);fixture.detectChanges();}

  it('muestra entradas General/VIP, tres estados y referencias explícitamente inválidas', check(()=>{
    const page=render();
    expect(page.querySelectorAll('.ticket-card').length).toBe(3);
    for(const text of ['Disponible','Utilizada','Vencida','Entrada General','Entrada VIP','ENT-001','CLUB VOID']) expect(page.textContent).toContain(text);
    expect(page.querySelectorAll('.ticket-cover .demo-badge').length).toBe(3);
    expect(page.querySelectorAll('.wallet-tabs button').length).toBe(3);
  }));
  it('enlaza QR y detalles a pantallas de la entrada, sin desplegables en las tarjetas', check(()=>{
    const page=render(),card=page.querySelector('.ticket-card')!,links=card.querySelectorAll<HTMLAnchorElement>('.ticket-actions a');
    expect(links[0].getAttribute('href')).toBe('/wallet/entradas/demo-ticket-001?vista=qr');
    expect(links[1].getAttribute('href')).toBe('/wallet/entradas/demo-ticket-001?vista=detalles');
    expect(card.querySelector('details')).toBeNull();expect(card.querySelector('app-demo-qr')).toBeNull();expect(data).toEqual(MOCK_WALLET);
  }));
  it('cambia secciones y muestra cantidades, estados de consumo e historial', check(()=>{
    const page=render();tab('drinks');
    expect(page.querySelectorAll('.drink-card').length).toBe(3);
    for(const text of ['Disponible para retirar','Canjeado','Vencido']) expect(page.textContent).toContain(text);
    expect(page.querySelectorAll('.drink-card .record-demo').length).toBe(0);
    tab('history');expect(page.querySelectorAll('.activity-card').length).toBe(5);
    expect(page.querySelectorAll('.activity-card .record-demo').length).toBe(0);
    expect(page.textContent).toContain('no es un comprobante');
  }));
  it('shows back only in internal Wallet sections and returns without reloading its data', check(()=>{const page=render();expect(page.querySelector('app-view-back')).toBeNull();tab('drinks');expect(page.querySelector('app-view-back button')!.getAttribute('aria-label')).toBe('Volver a mi Wallet');(page.querySelector('app-view-back button') as HTMLButtonElement).click();fixture.detectChanges();expect(page.querySelector('#wallet-tab-tickets')!.getAttribute('aria-selected')).toBe('true');expect(page.querySelector('app-view-back')).toBeNull();expect(service.getWallet.calls.count()).toBe(1);}));
  it('presenta las pestañas sin indicadores ni próxima noche asociada', check(()=>{
    const page=render();
    expect(page.querySelector('.overview')).toBeNull();
    expect(page.querySelector('[data-metric]')).toBeNull();
    expect(page.textContent).not.toContain('Próxima noche asociada');
    expect(page.querySelectorAll('[role="tab"]').length).toBe(3);
  }));
  it('muestra cada estado vacío sin inventar registros', check(()=>{
    service.getWallet.and.returnValue(of({tickets:[],drinks:[],activities:[]}));const page=render();
    expect(page.textContent).toContain('Aún no hay entradas');expect(page.querySelector('a')?.getAttribute('href')).toBe('/noches');
    tab('drinks');expect(page.textContent).toContain('Aún no hay consumos');expect(page.querySelector('a')?.getAttribute('href')).toBe('/tragos');
    tab('history');expect(page.textContent).toContain('Aún no hay movimientos');
  }));
  it('muestra carga mientras espera la respuesta y luego registros', check(()=>{
    const source=new Subject<WalletData>();service.getWallet.and.returnValue(source);const page=render();
    expect(page.textContent).toContain('Cargando');expect(page.querySelector('.overview')).toBeNull();
    source.next(data);fixture.detectChanges();expect(page.querySelectorAll('.ticket-card').length).toBe(3);
  }));
  it('permite reintentar un error sin dejar tarjetas anteriores', check(()=>{
    service.getWallet.and.returnValue(throwError(()=>new Error('demo')));const page=render();
    expect(page.querySelector('[role="alert"]')).not.toBeNull();expect(page.querySelector('.ticket-card')).toBeNull();
    service.getWallet.and.returnValue(of(data));(page.querySelector('.empty-state button') as HTMLButtonElement).click();fixture.detectChanges();
    expect(page.querySelector('[role="alert"]')).toBeNull();expect(page.querySelectorAll('.ticket-card').length).toBe(3);
  }));
  it('permite teclado en pestañas y mantiene foco, selección y panel asociados', check(()=>{
    const page=render();const buttons=page.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    for(const [from,key,to] of [[0,'ArrowRight',1],[1,'End',2],[2,'Home',0],[0,'ArrowLeft',2]] as const){
      buttons[from].dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));fixture.detectChanges();
      expect(buttons[to].getAttribute('aria-selected')).toBe('true');expect(document.activeElement).toBe(buttons[to]);
      expect(page.querySelector('[role="tabpanel"]')?.id).toBe(buttons[to].getAttribute('aria-controls')!);
    }
  }));
  it('conserva los detalles nativos de tragos e historial sin cambiar sus estados', check(()=>{
    const page=render();for(const section of ['drinks','history'] as const){tab(section);
      const detail=page.querySelector<HTMLDetailsElement>(section==='drinks'?'.qr-details':'details')!;detail.querySelector('summary')!.click();expect(detail.open).toBeTrue();
      expect(detail.textContent).toContain(section==='drinks'?'No representa':'Registro ficticio');
      detail.querySelector('summary')!.click();expect(detail.open).toBeFalse();
    }
    expect(data).toEqual(MOCK_WALLET);
  }));
  it('conserva el QR de tragos dentro de sus detalles y sin botón de pausa', check(()=>{
    const page=render();
    expect(page.querySelector('app-demo-qr')).toBeNull();
    tab('drinks');
    expect(page.querySelectorAll('app-demo-qr img').length).toBe(1);
    expect(page.querySelector('app-demo-qr img')?.getAttribute('src')).toBe('assets/qr-demo/drink-001.svg');
    expect(page.querySelector('app-demo-qr img')?.getAttribute('src')).toContain('drink-001.svg');
    const drinkDetails=page.querySelector('app-demo-qr')?.closest('details');
    expect(drinkDetails).not.toBeNull();expect(drinkDetails?.open).toBeFalse();
    drinkDetails?.querySelector('summary')?.click();expect(drinkDetails?.open).toBeTrue();
    tab('history');expect(page.querySelector('app-demo-qr')).toBeNull();
    expect(data).toEqual(MOCK_WALLET);
  }));
  it('conserva estados y restricciones de QR en los consumos', check(()=>{
    const page=render();
    tab('drinks');const drinks=page.querySelectorAll('.drink-card');
    expect(drinks[0].querySelector('.qr-status')).toBeNull();
    expect(drinks[1].querySelector('.show-qr')).toBeNull();
    expect(drinks[2].querySelector('.show-qr')).toBeNull();
    expect(drinks[1].textContent).toContain('Canjeado');
    expect(data).toEqual(MOCK_WALLET);
  }));

});
