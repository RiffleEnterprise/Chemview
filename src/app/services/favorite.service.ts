import { Injectable } from '@angular/core';
import { Storage } from '@ionic/storage-angular';
import { OfflineStoreService } from './offline-store.service';

/*
the favorites is an array of strings being chemical names 
TODO the strings can also be chemical formulas
*/
@Injectable({
  providedIn: 'root'
})
export class FavoriteService {
  //our storage object
  private _storage

  //empty until storage has loaded
  favorites = []

  private readonly ready:Promise<void>
  private backfilling = false

  constructor(private storage:Storage, private offline:OfflineStoreService) { 
    this.ready = this.init()
  }

  async init(){
    const storage = await this.storage.create();
    this._storage = storage;
    await this.loadData()
  }

  async loadData(){
    this.favorites = await this._storage.get('favorites')
    if(this.favorites == null){
      await this._storage.set('favorites',[])
      this.favorites = []
    }
  }

  favoritesContains(favorite){
    return (this.favorites.some(elm => {return JSON.stringify(elm) === JSON.stringify(favorite)}))
  }

  addFavorite(favorite){

    if(!this.favorites.includes(favorite)){
      this.favorites.push(favorite)
      this._storage.set('favorites',this.favorites)
    }
    //if this fails (offline) backfill() picks it up later
    this.offline.save(favorite).catch(err => console.log(err))
  }

  removeFavorite(favorite){
    if(this.favoritesContains(favorite)){
      this.favorites = this.favorites.filter(function(el) { return el != favorite;});
      }
    this._storage.set('favorites',this.favorites)
    this.offline.remove(favorite).catch(err => console.log(err))
  }

  getFavorites(){
    return this.favorites
  }

  /** Saves offline copies for favorites that don't have one yet */
  async backfill(){
    await this.ready
    if(this.backfilling || !navigator.onLine){
      return
    }
    this.backfilling = true
    try{
      //one at a time to stay within PubChem's rate limit
      for(const name of [...this.favorites]){
        try{
          if(this.favorites.includes(name) && !(await this.offline.get(name))){
            await this.offline.save(name)
          }
        }
        catch(err){
          console.log(err)
        }
      }
    }
    finally{
      this.backfilling = false
    }
  }


}
