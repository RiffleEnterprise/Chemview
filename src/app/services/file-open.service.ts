import { Injectable, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular/lazy';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Encoding, Filesystem } from '@capacitor/filesystem';
import { CurrentChemService } from './current-chem.service';
import { fileExtension, MAX_FILE_BYTES, parseStructureFile, StructureFileError, SUPPORTED_EXTENSIONS } from './structure-file';

/** Handles structure files sent to the app from Files, Mail or AirDrop */
@Injectable({
  providedIn: 'root'
})
export class FileOpenService {

  constructor(
    private currentChem:CurrentChemService,
    private router:Router,
    private alertController:AlertController,
    private zone:NgZone) { }

  start(){
    if(Capacitor.isNativePlatform()){
      //the native side holds the event until this listener exists, so this also covers cold starts
      App.addListener('appUrlOpen', ({ url }) => this.zone.run(() => this.open(url)))
    }
  }

  async open(url:string){
    if(!url.startsWith('file:')){
      return
    }
    try{
      const fileName = decodeURIComponent(url.slice(url.lastIndexOf('/') + 1))
      if(!SUPPORTED_EXTENSIONS.includes(fileExtension(fileName))){
        throw new StructureFileError('Only .sdf, .mol and .smi files can be opened.')
      }
      const { size } = await Filesystem.stat({ path: url })
      if(size > MAX_FILE_BYTES){
        throw new StructureFileError(`This file is too large. The limit is ${MAX_FILE_BYTES / 1024 / 1024} MB.`)
      }
      const { data } = await Filesystem.readFile({ path: url, encoding: Encoding.UTF8 })
      this.currentChem.setFile(await parseStructureFile(fileName, data as string))
      await this.router.navigateByUrl('/tabs/tab1')
    }
    catch(err){
      console.log(err)
      const alert = await this.alertController.create({
        header: "Couldn't Open File",
        message: err instanceof StructureFileError ? err.message : 'The file could not be read.',
        buttons: ['OK']
      })
      await alert.present()
    }
    finally{
      //iOS hands us a copy in Documents/Inbox that would otherwise pile up
      if(url.includes('/Documents/Inbox/')){
        await Filesystem.deleteFile({ path: url }).catch(err => console.log(err))
      }
    }
  }
}
