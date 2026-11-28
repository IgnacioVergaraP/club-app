import { Component, Input } from '@angular/core';
import { InventoryUnit, InventoryMovement, InventoryRecipe, MOVEMENT_LABELS, StockRow, STATUS_LABELS } from './inventory.model';
import { unitWord } from './inventory.rules';
@Component({selector:'app-admin-inventory-detail',standalone:false,templateUrl:'./admin-inventory-detail.component.html',styleUrls:['./inventory.shared.scss','./inventory-detail.scss']})
export class AdminInventoryDetailComponent {
 @Input({required:true}) row!:StockRow;
 @Input() recipes:InventoryRecipe[]=[];
 @Input() movements:InventoryMovement[]=[];
 @Input() returnView='alcohols';
 readonly unitWord=unitWord;readonly statuses=STATUS_LABELS;readonly labels=MOVEMENT_LABELS;
 unitName(unit:InventoryUnit,count:number){return count===1?({glass:'vaso',portion:'porción',unit:'unidad'}[unit]):unitWord(unit);}
 get usedRecipes(){return this.recipes.filter(r=>r.lines.some(l=>l.ingredientId===this.row.id)).map(r=>({...r,quantity:r.lines.find(l=>l.ingredientId===this.row.id)!.quantity}));}
 get recent(){return this.movements.filter(m=>m.ingredientId===this.row.id).slice().reverse().slice(0,3);}
}
