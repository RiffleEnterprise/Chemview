import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

const COMPOUND_URL = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/';

export interface Structure3d {
  sdf: string
  //false when PubChem has no 3D conformer and the sdf holds flat 2D coordinates
  is3d: boolean
}

@Injectable({
  providedIn: 'root'
})
export class PubchemService {

  constructor(private http:HttpClient) { }


  async getSmiles(query:string){
    //Gets the canonical
    return (await this.getCompound(query)).smiles
  }

  async getSmilesIsomeric(query:string){
    //Gets the isomeric smile
    const chemJson = await firstValueFrom(this.http.get(COMPOUND_URL+query+'/json'))
    return chemJson["PC_Compounds"][0].props[19].value.sval as string
  }

  async getMolecularFormula(query:string){
    const chemJson = await firstValueFrom(this.http.get(COMPOUND_URL+query+'/json'))
    return chemJson["PC_Compounds"][0].props[16].value.sval as string
  }

  async getCompound(query:string){
    const chemJson = await firstValueFrom(this.http.get(COMPOUND_URL+query+'/json'))
    const props = chemJson["PC_Compounds"][0].props
    return { smiles: props[18]?.value.sval as string, formula: props[16]?.value.sval as string }
  }

  async getStructure3d(query:string):Promise<Structure3d>{
    const url = COMPOUND_URL+query+'/sdf'
    try{
      const sdf = await firstValueFrom(this.http.get(url+'?record_type=3d', { responseType: 'text' }))
      return { sdf, is3d: true }
    }
    catch(err){
      if(!(err instanceof HttpErrorResponse) || err.status !== 404){
        throw err
      }
      const sdf = await firstValueFrom(this.http.get(url, { responseType: 'text' }))
      return { sdf, is3d: false }
    }
  }

  getPageLink(query:string){
    return 'https://pubchem.ncbi.nlm.nih.gov/compound/' + encodeURIComponent(query)
  }
}
