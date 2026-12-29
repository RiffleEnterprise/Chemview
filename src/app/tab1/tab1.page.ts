import { Component, HostListener, OnInit, ChangeDetectionStrategy, OnDestroy } from '@angular/core';
import { Platform } from '@ionic/angular/lazy';
import { PubchemService } from '../services/pubchem.service';
import { CurrentChemService } from '../services/current-chem.service';
import { FavoriteService } from '../services/favorite.service';

import { ModalController } from '@ionic/angular/lazy';
import { TwodSettingsPage } from '../popups/twod-settings/twod-settings.page';
import { Settings,DefaultSettings } from '../models/settings';
import { SettingsService } from '../services/settings.service';
import { OfflineStoreService } from '../services/offline-store.service';
import { composeShareImage, ShareService } from '../services/share.service';
import { HttpErrorResponse } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { AlertController } from '@ionic/angular/lazy';
import SmilesDrawer from 'smiles-drawer/app.js';

@Component({
    selector: 'app-tab1',
    templateUrl: 'tab1.page.html',
    styleUrls: ['tab1.page.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class Tab1Page implements OnInit, OnDestroy {

  //why the view is empty, or something worth knowing about what is shown
  unavailable = ''
  notice = ''
  //true once something has been drawn that can be shared
  rendered = false
  private active = false
  private renderRequest = 0
  private changes:Subscription
  private drawerReady:() => void
  private readonly ready = new Promise<void>(resolve => this.drawerReady = resolve)


  popSearch = true
  searchQuery:string;

  //used to draw 2d figure
  smilesDrawer;
  //is the current chemical a favorite? TODO implement this
  favorite:boolean = false 
  settings:Settings = new DefaultSettings
  initalized:boolean = false
  constructor(private platform: Platform,
    private pubchem: PubchemService, 
    public currentChem:CurrentChemService,
    private favoriteService: FavoriteService,
    public modalController: ModalController,
    private shareService:ShareService,
    private settingsService:SettingsService,
    private alertController:AlertController,
    private offline:OfflineStoreService,) 
  {
  }

  async ngOnInit(){
    this.changes = this.currentChem.changes.subscribe(() => {
      if(this.active){
        this.checkIfFavorite()
        this.refreshView()
      }
    })
    this.settings = await this.settingsService.init()
    await this._setSettingDimensions()
    this.smilesDrawer = await new SmilesDrawer.Drawer(this.settings);
    this.drawerReady()
    this.refreshView()
  }

  // the drawing has a fixed pixel size, so redraw after rotation. Only width
  // changes count: the keyboard changes the height
  @HostListener('window:resize')
  onResize(){
    if(!this.smilesDrawer || this.platform.width() === this.settings.width){
      return
    }
    this._setSettingDimensions()
    this.refreshDrawer()
    this.refreshView()
  }

  ngOnDestroy(){
    this.changes?.unsubscribe()
  }

  private _setSettingDimensions(){
    this.settings.height = this.platform.height()
    this.settings.width = this.platform.width()
  }

  ionViewWillEnter(){
    this.active = true
    this.checkIfFavorite()
    this.refreshView()
  }

  ionViewWillLeave(){
    this.active = false
  }

  refreshDrawer(){
    this.smilesDrawer = new SmilesDrawer.Drawer(this.settings)
  }
  
  async refreshView(){
    const request = ++this.renderRequest
    const file = this.currentChem.file
    const name = this.currentChem.getName()
    this.unavailable = ''
    this.notice = file ? this.describeFile() : ''
    this.rendered = false
    await this.ready

    let smiles:string
    try{
      smiles = file ? file.smiles : (await this.offline.get(name))?.smiles ?? await this.pubchem.getSmiles(name)
    }
    catch(err){
      console.log(err)
    }
    if(request !== this.renderRequest){
      return
    }
    this.clearCanvas()
    if(!smiles){
      this.unavailable = file ? "This file's structure can't be drawn in 2D." : "The 2D structure couldn't be loaded. Check your connection."
      return
    }
    SmilesDrawer.parse(smiles, (tree) => {
      this.smilesDrawer.draw(tree, 'twod', 'light', false);
      this.rendered = true
    }, (err) => {
      console.log(err);
      this.clearCanvas()
      this.unavailable = "This structure can't be drawn in 2D."
    })
  }

  private describeFile(){
    const { fileName, count } = this.currentChem.file
    return 'From file ' + fileName + (count > 1 ? ` (structure 1 of ${count})` : '')
  }

  private clearCanvas(){
    const canvas = document.getElementById('twod') as HTMLCanvasElement
    const context = canvas?.getContext('2d')
    context?.save()
    context?.setTransform(1, 0, 0, 1, 0, 0)
    context?.clearRect(0, 0, canvas.width, canvas.height)
    context?.restore()
  }

  async captureView(caption:string){
    const canvas = document.getElementById('twod') as HTMLCanvasElement
    return composeShareImage(canvas, canvas.width, canvas.height, caption)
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

  async showSettings(){
    const modal = await this.modalController.create({
      component: TwodSettingsPage,
    });
    modal.onWillDismiss().then(()=>{
      this.settings = this.settingsService.getSettings()
      this._setSettingDimensions()
      console.log(this.settings)
      this.refreshDrawer()
      this.refreshView()
    })
    return await modal.present();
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
