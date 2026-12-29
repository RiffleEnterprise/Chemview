import { Component, ChangeDetectionStrategy, HostListener, OnInit } from '@angular/core';
import { FavoriteService } from './services/favorite.service';
import { FileOpenService } from './services/file-open.service';

@Component({
    selector: 'app-root',
    templateUrl: 'app.component.html',
    styleUrls: ['app.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AppComponent implements OnInit {
  constructor(private favorites:FavoriteService, private fileOpen:FileOpenService) {
  }

  ngOnInit(){
    this.fileOpen.start()
    this.backfill()
  }

  /** save offline copies of older favorites whenever there is a connection */
  @HostListener('window:online')
  backfill(){
    this.favorites.backfill()
  }
}
