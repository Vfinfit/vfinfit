const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..');
const publicDir=path.join(root,'website','public');
// Explicit allowlist: do not republish legacy scripts containing demo records or keys.
for(const name of ['auth-core.js','supabase-auth.js']){
 for(const target of [path.join(publicDir,'js'),path.join(root,'dashboard','js')]){fs.mkdirSync(target,{recursive:true});fs.copyFileSync(path.join(root,'js',name),path.join(target,name));}
}
for(const name of ['dashboard.html','invoice-generator.html']) fs.copyFileSync(path.join(root,name),path.join(root,'dashboard',name));
console.log('Canonical portal assets synchronized.');
