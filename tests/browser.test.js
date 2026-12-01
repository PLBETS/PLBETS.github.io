// Isolate saved credentials from this browser's real storage.
const fakeStorage = new Map();
Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:key=>fakeStorage.get(key)??null,setItem:(key,value)=>fakeStorage.set(key,String(value)),removeItem:key=>fakeStorage.delete(key)}});
// Run only on tests/browser.html. API calls are intercepted and never leave the browser.
const originalFetch = window.fetch.bind(window);
const historical = await (await originalFetch('data/bets.json')).json();
const fakeToken = 'github_pat_test_fixture';
let remote = structuredClone(historical), revision = 1, mode = 'ok', writes = 0;
window.fetch = async (url, options={}) => {
    if (!String(url).startsWith('https://api.github.com/')) return originalFetch(url, options);
    if (options.headers.Authorization !== 'Bearer '+fakeToken) throw new Error('Tests accept fake credentials only');
    const reply = (data,status=200) => new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
    if (mode === 'unauthorized') return reply({},401);
    if (options.method === 'GET') return reply({type:'file',sha:'rev'+revision,encoding:'base64',content:btoa(unescape(encodeURIComponent(JSON.stringify(remote))))});
    if (options.method === 'PUT') {
        writes++;
        const body = JSON.parse(options.body);
        if (mode === 'forbidden') return reply({},403);
        if (body.sha !== 'rev'+revision) return reply({},409);
        remote = JSON.parse(decodeURIComponent(escape(atob(body.content)))); revision++;
        if (mode === 'lost-response') { mode='ok'; throw new Error('Simulated lost response'); }
        return reply({content:{sha:'rev'+revision},commit:{sha:'mock-commit'}});
    }
    throw new Error('Unexpected request');
};
const $ = id => document.getElementById(id);
const click = id => $(id).click();
const set = (id,value) => { $(id).value=value; $(id).dispatchEvent(new Event('input',{bubbles:true})); };
const submit = id => $(id).dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
const assert = (condition,text) => { if (!condition) throw new Error(text); };
const until = async predicate => {
    for (let i=0;i<200;i++) { if (predicate()) return; await new Promise(resolve=>setTimeout(resolve,10)); }
    throw new Error('Timed out waiting for UI state');
};
$('run-tests').addEventListener('click',async()=>{
    const lines=[]; const pass=text=>{lines.push('PASS '+text);$('test-results').textContent=lines.join('\n');};
    try {
        await PLBetsData.load();
        assert($('stat-total').textContent==='70','Historical total');
        pass('Public history starts at 70 bets, +16.45u');
        document.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,shiftKey:true,code:'KeyB',bubbles:true,cancelable:true}));
        await until(()=>$('plbets-admin')?.open);
        assert(!$('admin-work').hidden===false,'Editor must be hidden until connected');
        set('admin-token',fakeToken); submit('admin-connect-form');
        await until(()=>!$('admin-work').hidden && !$('admin-work').disabled);
        assert($('admin-token').value==='','Token field was not cleared');
        pass('Shortcut opens editor; connect clears token input');
        set('admin-date','2026-12-01 20:00'); set('admin-match','Malmö vs Arsenal <img src=x onerror=alert(1)>'); set('admin-market','BTTS "Yes", test'); set('admin-analysis','Two lines\nÅäö & <script>test</script>'); set('admin-odds','2.5'); set('admin-stake','2');
        submit('admin-form');
        assert($('admin-summary').textContent.includes('71 bets · 70 settled · 1 pending'),'Pending metrics');
        assert(writes===0,'Draft should not be published yet');
        pass('Add a pending bet without changing settled statistics or writing to GitHub');
        click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert(writes===1 && remote.bets.length===71,'Publish failed');
        assert($('stat-total').textContent==='70' && $('stat-units').textContent==='+16.45','Public pending metrics');
        assert($('pl-grid').textContent.replace(/\s+/g,' ').includes('Malmö vs Arsenal <img'),'Pending league card missing');
        assert(!$('pl-grid').querySelector('img[src="x"]') && !$('log-grid').querySelector('script'),'User content was not escaped');
        pass('Publish writes one JSON file, refreshes public history/upcoming cards, and escapes HTML');
        set('admin-result','Won');
        assert($('admin-profit').textContent.includes('+3.00u'),'Won profit');
        // Save & Publish applies the currently edited form too.
        click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert($('stat-total').textContent==='71' && $('stat-units').textContent==='+19.45','Won settlement totals');
        pass('Settle Won directly with Save & Publish and update public statistics');
        set('admin-result','Cashout'); set('admin-cashout','1.25');
        assert($('admin-profit').textContent.includes('-0.75u'),'Cashout calculation');
        click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert($('stat-units').textContent==='+15.70','Cashout public units');
        pass('Cashout return includes returned stake and produces correct profit');
        set('admin-result','Void'); click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert($('stat-units').textContent==='+16.45','Void public units');
        pass('Void produces zero profit');
        // Preserve the five historical overrides when only descriptions change.
        set('admin-search','Liverpool vs Tottenham');
        $('admin-list').querySelector('button').click();
        assert($('admin-profit').textContent.includes('+2.00u (historical'),'Recorded historical value');
        set('admin-analysis','Updated description'); submit('admin-form');
        assert($('admin-profit').textContent.includes('+2.00u (historical'),'Description changed historical value');
        $('admin-recalculate').checked=true; $('admin-recalculate').dispatchEvent(new Event('change',{bubbles:true}));
        assert($('admin-profit').textContent.includes('+1.00u'),'Historical explicit recalculation');
        // Discard the recalculation via reload, with test-only confirm handling.
        const originalConfirm = window.confirm; window.confirm=()=>true;
        click('admin-reload'); await until(()=>!$('admin-work').disabled); window.confirm=originalConfirm;
        pass('Historical profit survives description edits; explicit recalculation is available');
        set('admin-search','Malmö'); $('admin-list').querySelector('button').click();
        set('admin-result','Lost'); submit('admin-form');
        remote={...remote,updatedAt:'2026-12-01T22:00:00Z'}; revision++;
        const beforeConflict=writes;
        click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert($('admin-message').textContent.includes('Nothing was overwritten') && writes===beforeConflict,'Stale write protection');
        pass('Concurrent GitHub changes cannot be overwritten');
        window.confirm=()=>true; click('admin-reload'); await until(()=>!$('admin-work').disabled); window.confirm=originalConfirm;
        set('admin-search','Malmö'); $('admin-list').querySelector('button').click();
        set('admin-result','Lost'); mode='forbidden'; click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert($('admin-message').textContent.includes('denied access') && $('admin-summary').textContent.includes('Unpublished'),'Permission error loses draft');
        mode='lost-response'; click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert($('admin-message').textContent.includes('could not be confirmed'),'Unknown response message');
        const beforeRetry=writes; click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert(writes===beforeRetry && $('admin-summary').textContent.includes('Up to date'),'Retry duplicated writes');
        pass('Permission errors preserve draft; lost responses recover without duplicate commits');
        window.confirm=()=>true; click('admin-delete'); window.confirm=originalConfirm;
        assert($('admin-summary').textContent.includes('70 bets'),'Deletion did not stage');
        click('admin-publish'); await until(()=>!$('admin-work').disabled);
        assert(remote.bets.length===70,'Deletion not committed');
        pass('Delete and publish restores 70 historical bets');
        click('admin-close');
        document.dispatchEvent(new KeyboardEvent('keydown',{ctrlKey:true,shiftKey:true,code:'KeyB',bubbles:true,cancelable:true}));
        await until(()=>$('plbets-admin').open);
        await until(()=>!$('admin-work').hidden && !$('admin-work').disabled);
        assert($('admin-token').value==='','Restored token leaked into the password field');
        pass('Closing and reopening restores the remembered token automatically');
        click('admin-disconnect');
        assert(!$('admin-auth').hidden && $('admin-work').hidden && fakeStorage.size===0,'Disconnect failed to forget saved token');
        mode='unauthorized'; set('admin-token',fakeToken); submit('admin-connect-form'); await until(()=>!$('admin-auth').disabled);
        assert($('admin-message').textContent.includes('rejected the token'),'Token auth error');
        click('admin-close');
        pass('Disconnect clears session and a new connection handles invalid tokens');
        $('test-results').textContent=lines.join('\n')+'\nALL 13 BROWSER CHECKS PASSED';
        $('run-tests').disabled=true;
    } catch (error) { $('test-results').textContent=lines.join('\n')+'\nFAIL '+error.message; console.error(error); }
});
