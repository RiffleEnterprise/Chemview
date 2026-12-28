import { Injectable } from '@angular/core';

// saving images is disabled; restoring it needs: import domtoimage from 'dom-to-image';

@Injectable({
  providedIn: 'root'
})
export class ImageSaverService {

  constructor() { }
  /**
   * Takes a DOM element as input and saves it to camera roll as png
   */
  // async saveImage(domElement){
  //   let pngURL:string = await this._domElementToPNG(domElement)
  //   await this.photoLibrary.requestAuthorization().then(() => {
  //     this.photoLibrary.saveImage(pngURL,"ChemView").then(() =>{
  //       console.log("image save successful")
  //     }).catch(err => console.log("image save failed"))
  //   })
  //   .catch(err => console.log('permissions weren\'t granted'));

  // }
  
  // async _domElementToPNG(domElement):Promise<string>{
  //   let answer:string
  //   await domtoimage.toPng(domElement).then(dataUrl=>{
  //     answer = dataUrl
  //   })
  //   return await answer
  // }  
}

