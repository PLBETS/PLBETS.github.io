import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
for(const filename of ['script.js','betlog-stats.js']) test(filename+' supports Coventry and Hull on public cards',()=>{
 let source=readFileSync(new URL('../'+filename,import.meta.url),'utf8');
 const end=filename==='script.js'?source.indexOf("window.addEventListener('plbets:data'"):source.indexOf('// Event listeners');
 const context={}; vm.createContext(context);vm.runInContext(source.slice(0,end)+'\nglobalThis.logo=getLogo;globalThis.card=getMatchHTML;',context);
 for(const name of ['Coventry','Coventry City']) assert(context.logo(name).endsWith('/coventry.png'));
 for(const name of ['Hull','Hull City']) assert(context.logo(name).endsWith('/hull.png'));
 const html=context.card('Coventry vs Hull');assert.equal((html.match(/class="team-logo"/g)||[]).length,2);
});
