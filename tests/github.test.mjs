import {test,afterEach} from 'node:test';
import assert from 'node:assert/strict';
await import('../bets-data.js');
const {GitHubStorage} = await import('../github-storage.js');
const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const doc = {version:1,updatedAt:null,bets:[]};
const encoded = data => Buffer.from(JSON.stringify(data),'utf8').toString('base64');
const response = (data,status=200) => ({ok:status<300,status,json:async()=>data});
const file = (sha='old',data=doc) => ({type:'file',encoding:'base64',sha,content:encoded(data)});
// Deliberately fake fixture, never a real credential.
const fake = 'github_pat_test_fixture';
test('uses only fixed GitHub HTTPS endpoint, main branch and memory-held auth',async()=>{
    const calls=[];
    const unicode={...doc,bets:[{id:'one',date:'2026-12-01',league:'PL',match:'Malmö vs Arsenal',market:'Över',analysis:'åäö "quoted", comma\nsecond line <script>',stake:1,odds:2,result:'Won'}]};
    globalThis.fetch=async(url,options)=>{
        calls.push({url,options});
        return options.method==='GET'?response(file()):response({content:{sha:'new'},commit:{sha:'commit'}});
    };
    const api=new GitHubStorage(fake);
    const read=await api.read(); assert.equal(read.sha,'old');
    assert.equal((await api.publish(unicode,'old')).sha,'new');
    const put=calls.find(c=>c.options.method==='PUT'); const payload=JSON.parse(put.options.body);
    assert.equal(payload.branch,'main'); assert.equal(payload.sha,'old');
    assert.deepEqual(JSON.parse(Buffer.from(payload.content,'base64').toString('utf8')),unicode);
    assert(!put.options.body.includes(fake));
    for(const c of calls){
        assert.equal(new URL(c.url).origin,'https://api.github.com');
        assert.equal(new URL(c.url).pathname,'/repos/PLBETS/PLBETS.github.io/contents/data/bets.json');
        assert.equal(c.options.headers.Authorization,'Bearer '+fake);
        assert.equal(c.options.credentials,'omit'); assert.equal(c.options.redirect,'error');
    }
    api.dispose(); await assert.rejects(api.read(),/Session ended/);
});
test('concurrent changes are rejected without PUT',async()=>{
    let writes=0; globalThis.fetch=async(url,o)=>{if(o.method==='PUT')writes++;return response(file('other'));};
    await assert.rejects(new GitHubStorage(fake).publish({...doc,updatedAt:'2026-12-01T20:00:00Z'},'old'),/Nothing was overwritten/);
    assert.equal(writes,0);
});
test('retry recovers an already committed identical draft without another write',async()=>{
    globalThis.fetch=async(url,o)=>{assert.equal(o.method,'GET');return response(file('new'));};
    const result=await new GitHubStorage(fake).publish(doc,'old'); assert.equal(result.recovered,true);
});
test('clear actionable errors for auth, permission, missing file, conflict, protected branch and server failure',async()=>{
    for(const [status,pattern] of [[401,/token/],[403,/permission/],[404,/data\/bets.json/],[409,/conflicting/],[422,/direct commits/],[429,/rate limit/],[500,/HTTP 500/]]) {
        globalThis.fetch=async()=>response({},status); await assert.rejects(new GitHubStorage(fake).read(),pattern);
    }
});
test('PUT conflicts are also caught when another session writes after the preflight GET',async()=>{
    globalThis.fetch=async(url,o)=>o.method==='GET'?response(file()):response({},409);
    await assert.rejects(new GitHubStorage(fake).publish(doc,'old'),/conflicting/);
});
test('network and unknown publish outcomes retain retry instructions',async()=>{
    globalThis.fetch=async()=>{throw new Error('network');};
    await assert.rejects(new GitHubStorage(fake).read(),/Cannot reach GitHub/);
    globalThis.fetch=async(url,o)=>{if(o.method==='GET')return response(file());throw new Error('timeout');};
    await assert.rejects(new GitHubStorage(fake).publish(doc,'old'),/Retry Save & Publish/);
});
test('corrupt data and malformed credentials are rejected',async()=>{
    assert.throws(()=>new GitHubStorage('classic-secret'),/fine-grained/);
    globalThis.fetch=async()=>response({...file(),content:encoded({bad:true})});
    await assert.rejects(new GitHubStorage(fake).read(),/format/);
    globalThis.fetch=async()=>response({...file(),content:'!!!'});
    await assert.rejects(new GitHubStorage(fake).read(),/UTF-8 JSON/);
});
test('disconnect invalidates an authenticated request that was already in flight',async()=>{
    let release;
    globalThis.fetch=()=>new Promise(resolve=>{release=resolve;});
    const api=new GitHubStorage(fake); const pending=api.read();
    api.dispose(); release(response(file()));
    await assert.rejects(pending,/Session ended/);
});
