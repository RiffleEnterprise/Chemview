import { Component, NgZone, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { FavoriteService } from '../services/favorite.service';
import { CurrentChemService } from '../services/current-chem.service';
import { Router } from '@angular/router';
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
  empty:boolean = true

  //special for admob
  //TODO make an android banner, both platforms use the iOS unit right now
  private readonly bannerAdId = 'ca-app-pub-7436607995177518/9807257626'
  private admobSetup:Promise<void>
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
    private zone:NgZone)
    {
    this.admobSetup = this.setupAdMob()
  }

  private async setupAdMob(){
    //ads only exist in the native app
    if(!Capacitor.isNativePlatform()){
      return
    }
    this.sizeListener = await AdMob.addListener(BannerAdPluginEvents.SizeChanged, size => {
      this.zone.run(() => {
        if(size.height > 0){
          this.lastBannerHeight = size.height
        }
        this.bannerHeight = this.visible ? size.height : 0
      })
    })
    await AdMob.initialize()
    await AdMob.requestTrackingAuthorization()
  }

  private async showBanner(){
    try{
      await this.admobSetup
      //the user may have left the tab while we were waiting
      if(!this.visible || !Capacitor.isNativePlatform()){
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
  }

  ngOnDestroy(){
    this.sizeListener?.remove()
  }

  removeFavorite(favorite){
    console.log(favorite)
    this.favoriteService.removeFavorite(favorite)
    this.favorites = this.favoriteService.getFavorites()
  }

  load(favorite){
    this.currentChemService.setName(favorite)
    this.router.navigate(['tabs/tab1'])
  }
  
  ionViewWillLeave(){
    this.visible = false
    this.hideBanner()
    console.log("leaving")
  }

}
