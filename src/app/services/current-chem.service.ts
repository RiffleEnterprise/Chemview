import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { OfflineStoreService } from './offline-store.service';
import { PubchemService } from './pubchem.service';
import { ImportedStructure } from './structure-file';

@Injectable({
  providedIn: 'root'
})
export class CurrentChemService {

  name:string = "Methane";
  formula:string = "CH4";
  /** set while showing a structure opened from a file instead of a PubChem compound */
  file:ImportedStructure | null = null
  /** emits after the current chemical has changed */
  readonly changes = new Subject<void>()

  private latestRequest = 0

  constructor(private pubchem:PubchemService, private offline:OfflineStoreService) { }

  getName(){
    return this.name
  }

  getFormula(){
    return this.formula
  }

  /** Switches to a named compound; rejects and changes nothing if it can't be looked up */
  async setName(newName:string){
    const name = this._standardizeChemicalName(newName)
    const request = ++this.latestRequest
    const saved = await this.offline.get(name)
    const formula = saved?.formula ?? await this.pubchem.getMolecularFormula(name)
    //something newer was chosen while we were waiting
    if(request === this.latestRequest){
      this.apply(name, formula, null)
    }
  }

  setFile(file:ImportedStructure){
    this.latestRequest++
    this.apply(file.name, file.formula, file)
  }

  private apply(name:string, formula:string, file:ImportedStructure | null){
    this.name = name
    this.formula = formula
    this.file = file
    this.changes.next()
  }

  /**
   * turns the chemical names from what ever input into all lowercase with capitcal first letters
   */
  private _standardizeChemicalName(name:string){
    const standardName = name.toLowerCase()
    return standardName.charAt(0).toUpperCase() + standardName.slice(1)
  }
  
}
