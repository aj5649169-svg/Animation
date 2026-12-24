const fs=require('fs'); const {createCanvas}=require('@napi-rs/canvas');
const {DetailTracker}=require('../src/engine/detail'); const {registerFonts}=require('../src/engine/draw'); registerFonts();
const maps=require('../src/art/maps');
for (const [name,fn] of [['world',maps.buildWorldMap],['region',maps.buildRegionMap],['california',maps.buildCaliforniaMap],['county',maps.buildCountyMap]]) {
  const tracker=new DetailTracker(name); const env={createCanvas,W:3840,H:2160,designW:1920,designH:1080,tracker};
  const t0=Date.now(); const m=fn(env); console.log(name,'build',Date.now()-t0, JSON.stringify(tracker.summary()));
  const c=createCanvas(1920,1080); const ctx=c.getContext('2d'); ctx.drawImage(m.layer,0,0,1920,1080);
  fs.writeFileSync(`work/preview/map_${name}.png`, c.toBuffer('image/png'));
}
