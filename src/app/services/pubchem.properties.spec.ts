import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { PubchemService } from './pubchem.service';

describe('PubchemService properties', () => {
  const prop = (label:string, sval:string, name?:string) => ({ urn: { label, name }, value: { sval } })

  async function read(query:string, props:unknown[]){
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] })
    const result = TestBed.inject(PubchemService).getCompound(query)
    const request = TestBed.inject(HttpTestingController).expectOne(() => true)
    request.flush({ PC_Compounds: [{ props }] })
    return { compound: await result, url: request.request.url }
  }

  it('finds values wherever they are in the list', async () => {
    const { compound } = await read('sodium chloride', [
      prop('SMILES', '[Na+].[Cl-]', 'Connectivity'), prop('Molecular Formula', 'ClNa'), prop('Molecular Weight', '58.44')])
    expect(compound).toEqual({ smiles: '[Na+].[Cl-]', formula: 'ClNa' })
  })

  it('prefers the SMILES with stereochemistry and encodes the name', async () => {
    const { compound, url } = await read(' (R)-a/b#c ', [
      prop('SMILES', 'CC', 'Connectivity'), prop('SMILES', 'C[C@@H]C', 'Absolute'), prop('Molecular Formula', 'C3')])
    expect(compound.smiles).toBe('C[C@@H]C')
    expect(url).toContain('/name/(R)-a%2Fb%23c/json')
  })
})
