import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

const COMPOUND_URL = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/';

interface PubChemProperty {
  urn: { label?: string, name?: string }
  value: { sval?: string }
}

/**
 * Reads a property by its label. Positions shift between compounds (salts have
 * no XLogP, for example), so they can't be used to find a value.
 */
function property(props:PubChemProperty[], label:string, names:string[] = []):string{
  const matches = props.filter(prop => prop.urn.label === label)
  const preferred = names.map(name => matches.find(prop => prop.urn.name === name)).find(prop => prop)
  const value = (preferred ?? matches[0])?.value.sval
  if(value === undefined){
    throw new Error('PubChem response has no ' + label)
  }
  return value
}

//prefer the SMILES that keeps stereochemistry
const SMILES_NAMES = ['Absolute', 'Isomeric', 'Connectivity', 'Canonical']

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
    return (await this.getCompound(query)).smiles
  }

  async getMolecularFormula(query:string){
    return property(await this.getProperties(query), 'Molecular Formula')
  }

  async getCompound(query:string){
    const props = await this.getProperties(query)
    return { smiles: property(props, 'SMILES', SMILES_NAMES), formula: property(props, 'Molecular Formula') }
  }

  private async getProperties(query:string):Promise<PubChemProperty[]>{
    const chemJson = await firstValueFrom(this.http.get(this.url(query)+'/json'))
    return chemJson["PC_Compounds"][0].props
  }

  private url(query:string){
    return COMPOUND_URL + encodeURIComponent(query.trim())
  }

  async getStructure3d(query:string):Promise<Structure3d>{
    const url = this.url(query)+'/sdf'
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
