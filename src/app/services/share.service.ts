import { Injectable } from '@angular/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

const PADDING = 40
const MIN_WIDTH = 600

/**
 * Puts a rendered view on a white background, cropped to what was drawn, with a caption.
 * Returns null when nothing was drawn, so a blank image is never shared.
 */
export function composeShareImage(source:CanvasImageSource, width:number, height:number, caption:string):HTMLCanvasElement | null{
  if(!width || !height){
    return null
  }
  const full = document.createElement('canvas')
  full.width = width
  full.height = height
  const context = full.getContext('2d', { willReadFrequently: true })
  context.fillStyle = 'white'
  context.fillRect(0, 0, width, height)
  context.drawImage(source, 0, 0, width, height)

  const pixels = context.getImageData(0, 0, width, height).data
  let left = width, top = height, right = -1, bottom = -1
  for(let y = 0; y < height; y++){
    for(let x = 0; x < width; x++){
      const i = (y * width + x) * 4
      if(Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) < 240){
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
  }
  if(right < 0){
    return null
  }

  const drawnWidth = right - left + 1
  const drawnHeight = bottom - top + 1
  const image = document.createElement('canvas')
  image.width = Math.max(drawnWidth + 2 * PADDING, MIN_WIDTH)
  const fontSize = Math.round(image.width / 24)
  image.height = drawnHeight + 3 * PADDING + fontSize
  const output = image.getContext('2d')
  output.fillStyle = 'white'
  output.fillRect(0, 0, image.width, image.height)
  output.drawImage(full, left, top, drawnWidth, drawnHeight,
    (image.width - drawnWidth) / 2, PADDING, drawnWidth, drawnHeight)
  output.fillStyle = 'black'
  output.font = `${fontSize}px -apple-system, sans-serif`
  output.textAlign = 'center'
  output.textBaseline = 'top'
  output.fillText(caption, image.width / 2, drawnHeight + 2 * PADDING, image.width - 2 * PADDING)
  return image
}

@Injectable({
  providedIn: 'root'
})
export class ShareService {

  /** Opens the share sheet with the image and, for PubChem compounds, a link */
  async share(image:HTMLCanvasElement, title:string, link?:string){
    const { uri } = await Filesystem.writeFile({
      path: 'share/' + (title.replace(/[^\w-]+/g, '_').slice(0, 60) || 'structure') + '.png',
      data: image.toDataURL('image/png').split(',')[1],
      directory: Directory.Cache,
      recursive: true
    })
    try{
      await Share.share({ title, text: title, url: link, files: [uri] })
    }
    catch(err){
      if(!/cancel/i.test(err?.message)){
        throw err
      }
    }
  }
}
