const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const directory=path.resolve(__dirname,'../tests');
// The legacy auth-rebuild script uses real accounts and mutates the live backend.
const files=fs.readdirSync(directory).filter(name=>name.endsWith('.test.cjs')&&name!=='auth-rebuild.test.cjs').map(name=>path.join(directory,name));
const result=spawnSync(process.execPath,['--test',...files],{stdio:'inherit'});
process.exit(result.status??1);
