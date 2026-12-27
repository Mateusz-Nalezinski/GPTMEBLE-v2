'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
function run(args){const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});if(r.status!==0)process.exit(r.status||1);}
for(const f of fs.readdirSync(path.join(root,'app')).filter(f=>f.endsWith('.js')))run(['--check','app/'+f]);
const packs=fs.readdirSync(path.join(root,'app/extensions')).filter(f=>f.endsWith('.json')).map(f=>'app/extensions/'+f);
if(!packs.length)throw Error('Brak przykładu rozszerzenia');
run(['scripts/validate-extension.cjs',...packs]);
run(['--test',...fs.readdirSync(path.join(root,'tests')).filter(f=>f.endsWith('.test.cjs')&&!f.endsWith('-browser.test.cjs')).map(f=>'tests/'+f)]);
