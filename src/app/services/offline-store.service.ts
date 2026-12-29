import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { Subject } from 'rxjs';
import { PubchemService, Structure3d } from './pubchem.service';

/** Everything needed to show a favorite without a connection */
export interface OfflineRecord extends Structure3d {
  smiles: string
  formula: string
}

@Injectable({
  providedIn: 'root'
})
export class OfflineStoreService {
  /** emits whenever a saved copy is added or removed */
  readonly changes = new Subject<void>()

  private readonly ready: Promise<Storage>
  //names that should be kept, so an unfavorite during a download wins
  private readonly wanted = new Set<string>()

  constructor(storage:Storage, private pubchem:PubchemService) {
    this.ready = storage.create()
  }

  async get(name:string):Promise<OfflineRecord | null>{
    const storage = await this.ready
    return (await storage.get(this.key(name))) ?? null
  }

  /** Downloads and stores a compound. Rejects, storing nothing, if any part can't be fetched. */
  async save(name:string){
    this.wanted.add(name)
    const compound = await this.pubchem.getCompound(name)
    const structure = await this.pubchem.getStructure3d(name)
    const storage = await this.ready
    if(this.wanted.has(name)){
      const record:OfflineRecord = { ...compound, ...structure }
      await storage.set(this.key(name), record)
      this.changes.next()
    }
  }

  async remove(name:string){
    this.wanted.delete(name)
    const storage = await this.ready
    await storage.remove(this.key(name))
    this.changes.next()
  }

  private key(name:string){
    return 'offline:' + name
  }
}
