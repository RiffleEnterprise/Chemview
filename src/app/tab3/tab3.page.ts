import { Component, NgZone, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { FavoriteService } from '../services/favorite.service';
import { CurrentChemService } from '../services/current-chem.service';
import { OfflineStoreService } from '../services/offline-store.service';
import { AlertController } from '@ionic/angular/lazy';
import { Subscription } from 'rxjs';
import { Router } from '@angular/router';
import { AdConsentService, PRIVACY_POLICY_URL } from '../services/ad-consent.service';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { AdMob, BannerAdPluginEvents, BannerAdPosition } from '@capacitor-community/admob';

@Component({
    selector: 'app-tab3',
    templateUrl: 'tab3.page.html',
    styleUrls: ['tab3.page.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class Tab3Page implements OnDestroy {
  favorites=[]
  readonly privacyPolicyUrl = PRIVACY_POLICY_URL
  empty:boolean = true
  //favorites that have a saved copy on this device
  savedOffline = new Set<string>()
  private offlineChanges:Subscription

  //special for admob
  //TODO make an android banner, both platforms use the iOS unit right now
  private readonly bannerAdId = 'ca-app-pub-7436607995177518/9807257626'
  private admobSetup:Promise<boolean>
  private bannerCreated = false
  private visible = false
  private sizeListener:PluginListenerHandle
  //height of the banner overlaying the top of the page, so the header can move below it
  bannerHeight = 0
  private lastBannerHeight = 0

  constructor(
    private favoriteService:FavoriteService,
    private currentChemService:CurrentChemService,
    private router:Router,
    private zone:NgZone,
    private offline:OfflineStoreService,
    private alertController:AlertController,
    readonly consent:AdConsentService)
    {
    this.offlineChanges = offline.changes.subscribe(() => this.checkOffline())
  }

  /** Resolves true when a banner may be shown. */
  private async setupAdMob(){
    //ads only exist in the native app
    if(!Capacitor.isNativePlatform()){
      return false
    }
    this.sizeListener ??= await AdMob.addListener(BannerAdPluginEvents.SizeChanged, size => {
      this.zone.run(() => {
        if(size.height > 0){
          this.lastBannerHeight = size.height
        }
        this.bannerHeight = this.visible ? size.height : 0
      })
    })
    return this.consent.prepare()
  }

  private async showBanner(){
    try{
      const allowed = await (this.admobSetup = this.setupAdMob())
      //the user may have left the tab while we were waiting
      if(!allowed || !this.visible){
        return
      }
      if(this.bannerCreated){
        await AdMob.resumeBanner()
        this.bannerHeight = this.lastBannerHeight
      }
      else{
        this.bannerCreated = true
        await AdMob.showBanner({ adId: this.bannerAdId, position: BannerAdPosition.TOP_CENTER })
      }
      if(!this.visible){
        await this.hideBanner()
      }
    }
    catch(err){
      console.log(err)
    }
  }

  private async hideBanner(){
    this.bannerHeight = 0
    if(this.bannerCreated){
      await AdMob.hideBanner().catch(err => console.log(err))
    }
  }

  ionViewWillEnter(){
    this.visible = true
    this.showBanner()
    this.favorites = this.favoriteService.getFavorites()
    this.empty = this.favorites.length == 0
    this.checkOffline()
  }

  private async checkOffline(){
    const saved = new Set<string>()
    for(const favorite of this.favorites){
      if(await this.offline.get(favorite)){
        saved.add(favorite)
      }
    }
    this.savedOffline = saved
  }

  ngOnDestroy(){
    this.sizeListener?.remove()
    this.offlineChanges.unsubscribe()
  }

  removeFavorite(favorite){
    console.log(favorite)
    this.favoriteService.removeFavorite(favorite)
    this.favorites = this.favoriteService.getFavorites()
    this.empty = this.favorites.length == 0
  }

  async load(favorite){
    try{
      await this.currentChemService.setName(favorite)
    }
    catch(err){
      console.log(err)
      const alert = await this.alertController.create({
        header: "Couldn't Load Favorite",
        message: 'This favorite has not been saved for offline use yet. Connect to the internet and try again.',
        buttons: ['OK']
      })
      await alert.present()
      return
    }
    this.router.navigate(['tabs/tab1'])
  }
  
  ionViewWillLeave(){
    this.visible = false
    this.hideBanner()
    console.log("leaving")
  }

}
