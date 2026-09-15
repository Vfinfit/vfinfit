const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=__dirname;
execFileSync(process.execPath,[path.join(root,'scripts/sync-assets.cjs')],{stdio:'inherit'});
// Dependencies are lockfile-managed; builds never silently install or update packages.
execFileSync(process.execPath,[path.join(root,'website/node_modules/vite/bin/vite.js'),'build'],{cwd:path.join(root,'website'),stdio:'inherit'});
const dist=path.join(root,'website/dist');
for(const name of ['invoice-generator.html','mobile.html','mobile-preview.html','manifest.json','favicon.ico'])if(fs.existsSync(path.join(root,name)))fs.copyFileSync(path.join(root,name),path.join(dist,name));
// Legacy HTML remains archived in docs; the built dashboard comes from its React entry.
console.log('Build ready: website/dist/new.html and website/dist/dashboard.html');
