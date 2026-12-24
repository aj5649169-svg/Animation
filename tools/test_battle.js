const fs=require('fs'); const {createCanvas}=require('@napi-rs/canvas');
const {registerFonts}=require('../src/engine/draw'); registerFonts();
const b=require('../src/scenes/s04_battle');
const jobs=[['S04',b.buildS04,[16.7,17.6,18.6]],['S05',b.buildS05,[19.3,20.1,21.4]],['S06',b.buildS06,[23.0,25.4,27.9,29.4]],['S07',b.buildS07,[30.3,32.6]]];
for (const [id,fn,times] of jobs) {
  const m=fn(); const s=m.summary(); console.log(id,'counts fg',s.foreground.total,'bg',s.background.total,'pass',s.pass);
  for (const t of times) {
    const c=createCanvas(1920,1080); const ctx=c.getContext('2d');
    const t1=Date.now(); m.draw(ctx,t,Math.round(t*60));
    fs.writeFileSync(`work/preview/${id}_${String(t).replace('.','_')}.png`, c.toBuffer('image/png'));
    console.log(id,t,'ms',Date.now()-t1);
  }
}
