import { Component, HostListener, OnInit, ChangeDetectionStrategy, OnDestroy } from '@angular/core';
import { PubchemService } from '../services/pubchem.service';
import { CurrentChemService } from '../services/current-chem.service';
import { FavoriteService } from '../services/favorite.service';
import { OfflineStoreService } from '../services/offline-store.service';
import { composeShareImage, ShareService } from '../services/share.service';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { ToastController } from '@ionic/angular/lazy';
import { AlertController } from '@ionic/angular/lazy';
import * as NGL from 'ngl/dist/ngl.js';

@Component({
    selector: 'app-tab2',
    templateUrl: 'tab2.page.html',
    styleUrls: ['tab2.page.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})

export class Tab2Page implements OnInit, OnDestroy {
  //why the view is empty, or something worth knowing about what is shown
  unavailable = ''
  notice = ''
  //true once something has been drawn that can be shared
  rendered = false
  private active = false
  private renderRequest = 0
  private changes:Subscription

  //the div that that ngl projects onto
  stage
  //used to fix search bar not non-focussing glitch
  popSearch:boolean = true
  //
  searchQuery: string;

  favorite:boolean = false

  constructor(
    private toastController: ToastController,
    private pubchem: PubchemService,
    private currentChem:CurrentChemService,
    private favoriteService: FavoriteService,
    private shareService: ShareService,
    private alertController: AlertController,
    private offline: OfflineStoreService
    ) {}


  async ngOnInit(){
    this.changes = this.currentChem.changes.subscribe(() => {
      if(this.active){
        this.checkIfFavorite()
        this.refreshView()
      }
    })
    this.stage = new NGL.Stage("threed",{ backgroundColor: "white" });
    this.stage.mouseControls.add("drag-right", NGL.MouseActions.rotateDrag);
    this.stage.mouseControls.add("drag-left+right", NGL.MouseActions.zoomDrag);
  }

  @HostListener('window:resize')
  onResize(){
    this.stage?.handleResize()
  }

  ngOnDestroy(){
    this.changes?.unsubscribe()
  }

  ionViewWillEnter(){
    this.active = true
    this.refreshView()
    this.checkIfFavorite()
  }

  ionViewDidEnter(){
    this.stage.handleResize()
    this.presentToast()
  }

  ionViewWillLeave(){
    this.active = false
  }

  async refreshView(){
    const request = ++this.renderRequest
    const file = this.currentChem.file
    const name = this.currentChem.getName()
    this.stage.removeAllComponents()
    this.stage.setSpin(false);
    this.unavailable = ''
    this.notice = file ? 'From file ' + file.fileName + (file.count > 1 ? ` (structure 1 of ${file.count})` : '') : ''
    this.rendered = false
    if(file && !file.sdf3d){
      this.unavailable = '3D view not available: this file has no 3D coordinates.'
      return
    }
    try{
      let sdf = file?.sdf3d
      if(!file){
        const structure = (await this.offline.get(name)) ?? await this.pubchem.getStructure3d(name)
        if(request !== this.renderRequest){
          return
        }
        sdf = structure.sdf
        this.notice = structure.is3d ? '' : 'PubChem has no 3D structure for this compound; showing it flat.'
      }
      const component = await this.stage.loadFile(new Blob([sdf], { type: 'text/plain' }), { ext: "sdf" })
      if(request !== this.renderRequest){
        this.stage.removeComponent(component)
        return
      }
      component.addRepresentation( "ball+stick", { multipleBond: true } );
      this.stage.autoView();
      this.rendered = true
    }
    catch(err){
      console.log(err)
      if(request === this.renderRequest){
        this.unavailable = file ? "This file's structure can't be shown in 3D." : "The 3D structure couldn't be loaded. Check your connection."
      }
    }
  }

  async captureView(caption:string){
    const blob:Blob = await this.stage.makeImage({ factor: 1, antialias: true, trim: false, transparent: false })
    const bitmap = await createImageBitmap(blob)
    return composeShareImage(bitmap, bitmap.width, bitmap.height, caption)
  }

  async search(event,first:boolean){
    try{
      await this.currentChem.setName(this.searchQuery)
    }
    catch(err){
      if(first){
        setTimeout(() => {this.search(event,false)}, 500);
      }
      else{
        this.presentNoChemical(err)
      }
      return
    }
    this._popSearch()
    this.checkIfFavorite()
  }

  //SDF
  addFavorite(){
    this.favoriteService.addFavorite(this.currentChem.getName())
    this.favorite = true
  }

  checkIfFavorite(){
    //files can't be favorited, their names mean nothing to PubChem
    this.favorite = !this.currentChem.file && this.favoriteService.favoritesContains(this.currentChem.getName())
  }

  removeFavorite(){
    this.favoriteService.removeFavorite(this.currentChem.getName())
    this.favorite = false
  }

  async presentToast() {
    const toast = await this.toastController.create({
      message: 'Drag With Two Fingers to Rotate the Model',
      duration: 2000,
      position: "middle",
      cssClass: "toast"
    });
    toast.present();
  }

  async shareView(){
    try{
      const name = this.currentChem.getName()
      const caption = name + ' ' + this.currentChem.getFormula()
      const link = this.currentChem.file ? undefined : this.pubchem.getPageLink(name)
      const image = await this.captureView(caption)
      if(!image){
        throw new Error('the captured view is blank')
      }
      await this.shareService.share(image, caption, link)
    }
    catch(err){
      console.log(err)
      const alert = await this.alertController.create({
        header: "Couldn't Share",
        message: 'No image of this view could be shared.',
        buttons: ['OK']
      });
      await alert.present();
    }
  }

  _popSearch(){
    console.log("popping")
    this.popSearch =false
    setTimeout(() => {this.popSearch = true}, 500);
  }

  async presentNoChemical (err?:unknown) {
    const status = err instanceof HttpErrorResponse ? err.status : undefined
    let header = 'Chemical Not Found'
    let message = 'Your chemical cannot be found in the PubChem database.'
    if(status === 0){
      header = 'No Connection'
      message = 'Only saved favorites are available offline.'
    }
    else if(status !== undefined && status >= 500){
      header = 'PubChem Unavailable'
      message = 'PubChem is not responding. Please try again later.'
    }
    const alert = await this.alertController.create({ header, message, buttons: ['OK'] });
    await alert.present();
  }

}

