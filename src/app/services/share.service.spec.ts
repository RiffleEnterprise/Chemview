import { composeShareImage } from './share.service';

function canvas(draw?: (context: CanvasRenderingContext2D) => void) {
  const element = document.createElement('canvas');
  element.width = element.height = 200;
  const context = element.getContext('2d');
  draw?.(context);
  return element;
}

describe('composeShareImage', () => {
  it('refuses a blank view, transparent or white', () => {
    expect(composeShareImage(canvas(), 200, 200, 'Water')).toBeNull();
    const white = canvas(context => {
      context.fillStyle = 'white';
      context.fillRect(0, 0, 200, 200);
    });
    expect(composeShareImage(white, 200, 200, 'Water')).toBeNull();
    expect(composeShareImage(canvas(), 0, 0, 'Water')).toBeNull();
  });

  it('keeps the drawing on a white background', () => {
    const image = composeShareImage(canvas(context => context.fillRect(20, 30, 50, 40)), 200, 200, 'Water');
    const context = image.getContext('2d');
    expect(context.getImageData(0, 0, 1, 1).data[0]).toBe(255);
    expect(context.getImageData(image.width / 2, 60, 1, 1).data[0]).toBe(0);
  });
});
