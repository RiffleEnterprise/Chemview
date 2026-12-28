import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class PubchemService {

  constructor(private http:HttpClient) { }


  async getSmiles(query:string){
    //Gets the canonical
    const chemJson = await firstValueFrom(this.http.get('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'+query+'/json'))
    const smiles = await chemJson["PC_Compounds"][0].props[18].value.sval
    console.log(chemJson)
    return await smiles
  }

  async getSmilesIsomeric(query:string){
    //Gets the isomeric smile
    const chemJson = await firstValueFrom(this.http.get('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'+query+'/json'))
    const smiles = await chemJson["PC_Compounds"][0].props[19].value.sval
    console.log(smiles)
    return await smiles
  }

  async getMolecularFormula(query:string){
    const chemJson = await firstValueFrom(this.http.get('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/'+query+'/json'))
    const formula = await chemJson["PC_Compounds"][0].props[16].value.sval
    console.log(formula)
    return await formula
  }

  getSDFLink(query:string){
    return "https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/"+query+"/sdf"

  }
}
