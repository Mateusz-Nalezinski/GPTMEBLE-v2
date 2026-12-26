'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {validate}=require('../app/extensions.js');
const pack=require('../app/extensions/basic-cabinet.json');
test('poprawne rozszerzenie zwraca projekt V2',()=>assert.deepEqual(validate(pack),pack.project));
for(const [name,mutate] of [
 ['nieznana wersja',x=>x.format='gptmeble.extension/v2'],
 ['nieznany klucz',x=>x.command='echo'],
 ['HTML',x=>x.project.name='<img>'],
 ['wymiar ujemny',x=>x.project.furniture[0].cabinets[0].w=-1],
 ['duplikat ID',x=>x.project.furniture[0].cabinets[0].tree.b.id='a1'],
 ['nieznane okucie',x=>x.project.furniture[0].cabinets[0].kit={kind:'new'}],
 ['błędny podział',x=>x.project.furniture[0].cabinets[0].tree.ratio=0],
 ['prototype pollution',x=>Object.defineProperty(x.project,'__proto__',{value:{},enumerable:true})]
])test('odrzucono: '+name,()=>{const x=structuredClone(pack);mutate(x);assert.throws(()=>validate(x));});
