// Gives the Windows program its face and name (icon, version info) and locks the back doors Electron leaves open. node brand.mjs <tools> <exe> <ico> <version>
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {pathToFileURL} from 'url';
const [tools,exe,ico,ver]=process.argv.slice(2),req=createRequire(path.join(tools,'x.js')),load=n=>import(pathToFileURL(req.resolve(n)));
let R;try{R=await load('resedit')}catch{R=await import(pathToFileURL(path.join(tools,'node_modules/resedit/dist/index.js')))}R=R.NtExecutable?R:R.default;
const pe=R.NtExecutable.from(fs.readFileSync(exe),{ignoreCert:true}),res=R.NtExecutableResource.from(pe),I=R.Data.IconFile.from(fs.readFileSync(ico));
for(const g of R.Resource.IconGroupEntry.fromEntries(res.entries))R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,I.icons.map(i=>i.data));
const v=R.Resource.VersionInfo.fromEntries(res.entries)[0],[a,b,c]=ver.split('.').map(Number),lang={lang:1033,codepage:1200};
v.setFileVersion(a,b,c,0,1033);v.setProductVersion(a,b,c,0,1033);v.setStringValues(lang,{ProductName:'Slop Party',FileDescription:'Slop Party',CompanyName:'Slop Party',InternalName:'Slop Party',OriginalFilename:'Slop Party.exe',LegalCopyright:'Built on Electron (MIT licence, see LICENSE.electron.txt)'});
v.outputToResourceEntries(res.entries);res.outputResource(pe);fs.writeFileSync(exe,Buffer.from(pe.generate()));
const F=req('@electron/fuses'),{flipFuses,FuseVersion,FuseV1Options:o}=F.flipFuses?F:await load('@electron/fuses');
await flipFuses(exe,{version:FuseVersion.V1,[o.RunAsNode]:false,[o.EnableNodeOptionsEnvironmentVariable]:false,[o.EnableNodeCliInspectArguments]:false,[o.GrantFileProtocolExtraPrivileges]:false});
const back=R.NtExecutableResource.from(R.NtExecutable.from(fs.readFileSync(exe),{ignoreCert:true})),n=R.Resource.VersionInfo.fromEntries(back.entries)[0].getStringValues(lang);
if(n.ProductName!=='Slop Party')throw Error('the name did not stick');console.log('branded:',n.ProductName,n.FileVersion||ver,'icons:',R.Resource.IconGroupEntry.fromEntries(back.entries).map(g=>g.icons.length).join('+'));
