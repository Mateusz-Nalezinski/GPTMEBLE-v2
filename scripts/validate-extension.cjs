'use strict';
const fs=require('node:fs');
const {validate}=require('../app/extensions.js');
if(process.argv.length<3){console.error('Podaj plik JSON');process.exitCode=1;}
for(const file of process.argv.slice(2)){
  try{
    if(fs.statSync(file).size>1024*1024)throw Error('Limit 1 MiB');
    validate(JSON.parse(fs.readFileSync(file,'utf8')));
    console.log('PASS '+file);
  }catch(e){console.error('FAIL '+file+': '+e.message);process.exitCode=1;}
}
