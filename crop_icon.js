const Jimp = require('jimp');

async function main() {
  try {
    console.log('Reading image...');
    const image = await Jimp.read('assets/icon.png');
    console.log('Autocropping...');
    // autocrop removes the matching background color (usually from the top-left pixel)
    image.autocrop({
      tolerance: 0.05,
      cropOnlyFrames: false,
    });
    
    // Check if the resulting image is roughly square
    const w = image.bitmap.width;
    const h = image.bitmap.height;
    
    if (w !== h) {
       console.log(`Image is not square after crop (${w}x${h}). Slicing into a square...`);
       const size = Math.min(w, h);
       image.crop((w - size) / 2, (h - size) / 2, size, size);
    }
    
    console.log(`Final dimensions: ${image.bitmap.width}x${image.bitmap.height}`);
    
    await image.write('assets/icon.png');
    await image.write('assets/adaptive-icon.png');
    await image.write('assets/android-icon-foreground.png');
    console.log('Done!');
  } catch (err) {
    console.error(err);
  }
}

main();
