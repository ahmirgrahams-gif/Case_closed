"use strict";
const fs=require("node:fs/promises");
const path=require("node:path");
const sharp=require("sharp");
const root=path.resolve(__dirname,"..");
const asset=name=>path.join(root,"assets",name);
async function writeIco(source,filename){
  const sizes=[16,24,32,48,64,128,256];
  const images=await Promise.all(sizes.map(async size=>({size,data:await sharp(source,{density:384}).resize(size,size,{fit:"contain"}).png().toBuffer()})));
  const header=Buffer.alloc(6+images.length*16);
  header.writeUInt16LE(1,2);header.writeUInt16LE(images.length,4);
  let offset=header.length;
  images.forEach(({size,data},i)=>{
    const at=6+i*16;
    header.writeUInt8(size===256?0:size,at);header.writeUInt8(size===256?0:size,at+1);
    header.writeUInt16LE(1,at+4);header.writeUInt16LE(32,at+6);
    header.writeUInt32LE(data.length,at+8);header.writeUInt32LE(offset,at+12);offset+=data.length;
  });
  await fs.writeFile(asset(filename),Buffer.concat([header,...images.map(x=>x.data)]));
}
async function bmp(svg,width,height,filename){
  const {data,info}=await sharp(Buffer.from(svg)).resize(width,height).flatten({background:"#ffffff"}).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const rowBytes=Math.ceil(width*3/4)*4;
  const out=Buffer.alloc(54+rowBytes*height);
  out.write("BM");out.writeUInt32LE(out.length,2);out.writeUInt32LE(54,10);
  out.writeUInt32LE(40,14);out.writeInt32LE(width,18);out.writeInt32LE(height,22);
  out.writeUInt16LE(1,26);out.writeUInt16LE(24,28);out.writeUInt32LE(rowBytes*height,34);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const from=(y*width+x)*info.channels,to=54+(height-1-y)*rowBytes+x*3;
    out[to]=data[from+2];out[to+1]=data[from+1];out[to+2]=data[from];
  }
  await fs.writeFile(asset(filename),out);
}
async function main(){
  const source=await fs.readFile(asset("case-closed-mark.svg"));
  const installerSource=await fs.readFile(asset("case-closed-installer-mark.svg"));
  // Preserve the original app/startup identity; the refined mark belongs to setup.
  await writeIco(source,"case-closed.ico");
  await writeIco(installerSource,"installer.ico");
  await sharp(source,{density:384}).resize(1024,1024).png().toFile(asset("case-closed.png"));

  // Template images use black alpha shapes; macOS supplies light/dark menu-bar tint.
  const tray='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 6h6l2 2h10v4M3 6v13h8" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="15" cy="15" r="4" fill="none" stroke="black" stroke-width="2"/><path d="m18 18 4 4" stroke="black" stroke-width="2" stroke-linecap="round"/></svg>';
  for(const [size,name] of [[16,"case-closedTemplate.png"],[32,"case-closedTemplate@2x.png"]])await sharp(Buffer.from(tray)).resize(size,size).png().toFile(asset(name));

  const mark=installerSource.toString().replace(/^[\s\S]*?<svg[^>]*>/,"").replace(/<\/svg>\s*$/,"");
  const sidebar=`<svg xmlns="http://www.w3.org/2000/svg" width="164" height="314" viewBox="0 0 164 314"><rect width="164" height="314" fill="#181c23"/><path d="M0 245 164 160v154H0z" fill="#20252d"/><g transform="translate(24 28) scale(.19)">${mark}</g><g font-family="Arial,sans-serif"><text x="24" y="160" font-size="22" font-weight="700" fill="#f3eee6">Case</text><text x="24" y="186" font-size="22" font-weight="700" fill="#f3eee6">Closed AI</text><rect x="24" y="207" width="28" height="3" rx="1.5" fill="#c08368"/><text x="24" y="244" font-size="11" fill="#c7c5c0">A clearer path</text><text x="24" y="261" font-size="11" fill="#c7c5c0">to a working device.</text><text x="24" y="292" font-size="8.5" fill="#9299a4">GUIDED TROUBLESHOOTING</text></g></svg>`;
  const installerHeader=`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="57"><rect width="150" height="57" fill="white"/><g transform="translate(4 7) scale(.084)">${mark}</g><g font-family="Arial,sans-serif"><text x="55" y="26" font-size="12" font-weight="700" fill="#242934">Case Closed AI</text><text x="55" y="41" font-size="9" fill="#666d76">Device support</text></g></svg>`;
  await bmp(sidebar,164,314,"installer-sidebar.bmp");
  await bmp(installerHeader,150,57,"installer-header.bmp");
  await sharp(Buffer.from(sidebar)).resize(328,628).png().toFile(asset("installer-sidebar-preview.png"));

  // Finder draws the real app and Applications icons at the configured coordinates.
  const dmg=`<svg xmlns="http://www.w3.org/2000/svg" width="660" height="440" viewBox="0 0 660 440"><rect width="660" height="440" fill="#f5f3ef"/><rect y="337" width="660" height="103" fill="#ebe7e0"/><g font-family="Arial,sans-serif"><text x="330" y="62" text-anchor="middle" font-size="27" font-weight="700" fill="#222832">Case Closed AI</text><text x="330" y="94" text-anchor="middle" font-size="14" fill="#646a72">Drag the app to Applications to install.</text><text x="330" y="379" text-anchor="middle" font-size="12" fill="#626872">Open Case Closed AI from Applications when the copy finishes.</text><text x="330" y="402" text-anchor="middle" font-size="11" fill="#858890">macOS 11 or later · Apple Silicon + Intel · Review build</text></g><path d="M300 225h55m-12-12 12 12-12 12" fill="none" stroke="#a37c64" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  await sharp(Buffer.from(dmg)).png().toFile(asset("dmg-background.png"));
  console.log("Generated 1024px app icon, Windows installer artwork and macOS installation/menu-bar assets.");
}
main().catch(err=>{console.error(err);process.exitCode=1;});
