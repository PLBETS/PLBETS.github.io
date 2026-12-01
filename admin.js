import {savedToken, rememberToken, forgetToken} from './token-storage.js';
import {GitHubStorage, repository} from './github-storage.js';
const D = globalThis.PLBetsData;
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let dialog, client = null, connectingClient = null, session = 0, draft = null, sha = '', selected = null;
let dirty = false, formDirty = false, busy = false, retryDoc = null, opener;
const $ = id => dialog.querySelector('#'+id);
function message(text, error = false) {
    $('admin-message').textContent = text;
    $('admin-message').className = error ? 'admin-message error' : 'admin-message';
}
function changed() { return dirty || formDirty; }
function setBusy(value) {
    busy = value;
    $('admin-auth').disabled = value;
    $('admin-work').disabled = value;
    $('admin-close').disabled = value;
    dialog.setAttribute('aria-busy', String(value));
}
function endSession() {
    session++; connectingClient?.dispose(); connectingClient = null;
    setBusy(false);
    client?.dispose(); client = null; draft = null; sha = ''; selected = null;
    dirty = false; formDirty = false; retryDoc = null;
    $('admin-token').value = '';
    $('admin-auth').hidden = false;
    $('admin-work').hidden = true;
    $('admin-list').replaceChildren();
    $('admin-form').reset();
}
function disconnect() {
    if (busy) return;
    if (changed() && !confirm('Discard unpublished changes and forget this device’s saved token?')) return;
    const removed = forgetToken();
    endSession();
    message(removed ? 'Disconnected. The saved token was removed from this browser.' : 'Disconnected. Browser storage could not be cleared; clear site data in your browser settings.', !removed);
}
function close() {
    if (busy) return;
    if (changed() && !confirm('Discard unpublished changes and close the panel?')) return;
    endSession();
    dialog.close();
    opener?.focus();
}
function makeDialog() {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'admin.css'; document.head.append(css);
    dialog = document.createElement('dialog');
    dialog.id = 'plbets-admin'; dialog.setAttribute('aria-labelledby','admin-title');
    dialog.innerHTML = `
        <header class="admin-header"><div><h2 id="admin-title">PLBETS ADMIN</h2><p>Manage bets and publish to GitHub</p></div><button id="admin-close" type="button">Close</button></header>
        <p id="admin-message" class="admin-message" role="status" aria-live="polite"></p>
        <fieldset id="admin-auth"><legend>Connect to GitHub</legend>
            <p>Repository: <strong>${repository.name}</strong> · Branch: <strong>${repository.branch}</strong></p>
            <p>Use a fine-grained token with access to this repository and <strong>Contents: Read and write</strong>. Remembering this device saves the token in this browser. Use Disconnect & forget device to remove it. Only enable this on your own device.</p>
            <form id="admin-connect-form" autocomplete="off"><label for="admin-token">Fine-grained GitHub token</label>
                <input id="admin-token" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" required placeholder="github_pat_…">
                <label class="admin-check"><input id="admin-remember" type="checkbox" checked> Remember this device</label><button type="submit">Connect</button></form>
            <button id="admin-forget" type="button">Forget saved token</button>
            <p><a href="ADMIN_SETUP.md" target="_blank" rel="noopener noreferrer">Setup and token instructions</a></p>
        </fieldset>
        <fieldset id="admin-work" hidden><legend>Bet editor</legend>
            <div class="admin-actions"><button id="admin-disconnect" type="button">Disconnect & forget device</button><button id="admin-new" type="button">New bet</button><button id="admin-publish" type="button" class="admin-primary">Save & Publish</button><button id="admin-reload" type="button">Reload from GitHub</button><button id="admin-export" type="button">Export draft</button></div>
            <p id="admin-summary"></p>
            <p class="admin-help">Changes stay in this panel until Save & Publish. GitHub Pages may take a few minutes to update for other visitors.</p>
            <div class="admin-columns">
                <section><label for="admin-search">Find a bet</label><input id="admin-search" type="search" placeholder="Search match, market, league or result"><div id="admin-list" class="admin-list"></div></section>
                <form id="admin-form" autocomplete="off">
                    <h3 id="admin-form-title">New bet</h3>
                    <label for="admin-date">Date / local kickoff time</label><input id="admin-date" name="date" type="text" placeholder="2026-12-01 20:00" required><small>YYYY-MM-DD or YYYY-MM-DD HH:mm. Existing date labels are preserved.</small>
                    <label for="admin-league">League</label><select id="admin-league" name="league"><option>PL</option><option>CL</option><option>EL</option></select>
                    <label for="admin-match">Match</label><input id="admin-match" name="match" maxlength="20000" placeholder="Arsenal vs Chelsea" required>
                    <label for="admin-market">Market / selection</label><input id="admin-market" name="market" maxlength="20000" placeholder="BTTS Yes">
                    <label for="admin-analysis">Analysis</label><textarea id="admin-analysis" name="analysis" rows="3" maxlength="20000"></textarea>
                    <div class="admin-pair"><div><label for="admin-odds">Decimal odds</label><input id="admin-odds" name="odds" type="number" min="1.000001" max="10000" step="any" required></div><div><label for="admin-stake">Stake (u)</label><input id="admin-stake" name="stake" type="number" min="0.01" max="1000000" step="0.01" required></div></div>
                    <label for="admin-result">Result</label><select id="admin-result" name="result">${D.RESULTS.map(r => `<option>${r}</option>`).join('')}</select>
                    <div id="admin-cashout-wrap" hidden><label for="admin-cashout">Cashout return (u, includes returned stake)</label><input id="admin-cashout" name="cashoutReturn" type="number" min="0" step="0.01"></div>
                    <div id="admin-legacy" hidden><p>Historical recorded profit is retained when you edit descriptive fields. Changing odds, stake or result recalculates it.</p><label class="admin-check"><input id="admin-recalculate" type="checkbox"> Recalculate this historical result using stake and odds</label></div>
                    <p id="admin-profit" aria-live="polite"></p>
                    <div class="admin-actions"><button type="submit" class="admin-primary">Apply to draft</button><button id="admin-delete" type="button" class="admin-danger" hidden>Delete bet</button></div>
                </form>
            </div>
        </fieldset>`;
    document.body.append(dialog);
    $('admin-close').addEventListener('click', close);
    $('admin-forget').addEventListener('click', disconnect);
    $('admin-disconnect').addEventListener('click', disconnect);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    $('admin-connect-form').addEventListener('submit', connect);
    $('admin-form').addEventListener('submit', event => { event.preventDefault(); applyForm(); });
    $('admin-form').addEventListener('input', () => { formDirty = true; retryDoc = null; preview(); summary(); });
    $('admin-form').addEventListener('change', () => { formDirty = true; retryDoc = null; preview(); summary(); });
    $('admin-new').addEventListener('click', () => {
        if (formDirty && !confirm('Discard the changes in the current form?')) return;
        fillForm(null); message('New bet. Fill in the form, then apply to draft or publish.');
    });
    $('admin-delete').addEventListener('click', () => {
        const bet = draft.bets.find(b => b.id === selected);
        if (!bet || !confirm('Delete '+bet.match+' from the draft? This is published only when you save.')) return;
        draft.bets = draft.bets.filter(b => b.id !== selected);
        dirty = true; retryDoc = null; fillForm(null); renderList(); summary(); message('Bet deleted from draft. Save & Publish to commit the deletion.');
    });
    $('admin-search').addEventListener('input', renderList);
    $('admin-list').addEventListener('click', event => {
        const button = event.target.closest('button[data-bet-id]');
        if (!button) return;
        if (formDirty && !confirm('Discard the changes in the current form?')) return;
        fillForm(draft.bets.find(b => b.id === button.dataset.betId));
        renderList();
    });
    $('admin-publish').addEventListener('click', publish);
    $('admin-reload').addEventListener('click', reload);
    $('admin-export').addEventListener('click', () => {
        if (formDirty && !applyForm()) return;
        const blob = new Blob([JSON.stringify(draft,null,2)+'\n'], {type:'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'plbets-draft.json'; a.click();
        setTimeout(() => URL.revokeObjectURL(url),1000);
        message('Draft exported. The file contains bets only, never your token.');
    });
    window.addEventListener('beforeunload', event => { if (changed()) { event.preventDefault(); event.returnValue = ''; } });
    window.addEventListener('pagehide', () => { endSession(); if (dialog.open) dialog.close(); });
}
export function openAdmin() {
    if (!dialog) makeDialog();
    if (dialog.open) return;
    opener = document.activeElement;
    dialog.showModal();
    const controlled = !!navigator.serviceWorker?.controller;
    $('admin-token').disabled = controlled;
    if (controlled) message('An old service worker still controls this page. Close this panel and reload before entering a token. If it persists, clear site data for plbets.github.io, then reload.',true);
    else {
        const token = savedToken();
        if (token) {
            $('admin-token').value = token;
            connect({preventDefault() {}});
        } else { message('Connect to load the latest bets directly from GitHub.'); $('admin-token').focus(); }
    }
}
async function connect(event) {
    event.preventDefault();
    if (busy || navigator.serviceWorker?.controller) return;
    let candidate;
    let token = $('admin-token').value.trim();
    const remember = $('admin-remember').checked;
    try { candidate = new GitHubStorage(token); }
    catch (error) { message(error.message,true); return; }
    finally { $('admin-token').value = ''; }
    const startedSession = session; connectingClient = candidate;
    setBusy(true); message('Connecting to GitHub…');
    try {
        const result = await candidate.read();
        if (startedSession !== session) { candidate.dispose(); return; }
        connectingClient = null;
        client?.dispose(); client = candidate; draft = structuredClone(result.doc); sha = result.sha;
        dirty = false; retryDoc = null;
        $('admin-auth').hidden = true; $('admin-work').hidden = false; $('admin-search').value = '';
        fillForm(null); renderList(); summary();
        const stored = remember ? rememberToken(token) : forgetToken();
        token = '';
        message(!stored ? 'Connected, but browser storage is unavailable. You may need to enter the token again. Clear site data if an older token needs removing.' : remember ? 'Connected. This browser will remember your token until you disconnect, clear site data, or the token expires.' : 'Connected for this session only.');
    } catch (error) { candidate.dispose(); if (error.status === 401) forgetToken(); if (startedSession === session) message(error.message,true); }
    finally { token = ''; if (startedSession === session) { connectingClient = null; setBusy(false); } }
}
function fillForm(bet) {
    selected = bet?.id || null;
    $('admin-form').reset();
    for (const key of ['date','league','match','market','analysis','odds','stake','result','cashoutReturn']) {
        const fallback = {league:'PL',stake:1,result:'Pending'}[key] ?? '';
        $('admin-form').elements.namedItem(key).value = bet?.[key] ?? fallback;
    }
    $('admin-form-title').textContent = bet ? 'Edit bet' : 'New bet';
    $('admin-delete').hidden = !bet;
    $('admin-legacy').hidden = bet?.recordedProfit === undefined;
    formDirty = false; preview(); summary();
}
function formBet() {
    const old = draft.bets.find(b => b.id === selected);
    const result = {...old, id:old?.id || crypto.randomUUID()};
    const fields = $('admin-form').elements;
    for (const key of ['date','league','match','market','analysis','result']) result[key] = fields.namedItem(key).value.trim();
    for (const key of ['odds','stake']) result[key] = fields.namedItem(key).value === '' ? NaN : Number(fields.namedItem(key).value);
    if (result.result === 'Cashout') result.cashoutReturn = fields.cashoutReturn.value === '' ? NaN : Number(fields.cashoutReturn.value);
    else delete result.cashoutReturn;
    if (!old || $('admin-recalculate').checked || ['odds','stake','result','cashoutReturn'].some(k => result[k] !== old[k])) delete result.recordedProfit;
    return result;
}
function preview() {
    const isCashout = $('admin-result').value === 'Cashout';
    $('admin-cashout-wrap').hidden = !isCashout;
    $('admin-cashout').disabled = !isCashout;
    $('admin-cashout').required = isCashout;
    try {
        const b = formBet();
        const value = D.profit(b);
        $('admin-profit').textContent = b.result === 'Pending' ? 'Pending: excluded from profit, ROI and win rate.' :
            Number.isFinite(value) ? 'Net profit: '+(value>=0?'+':'')+value.toFixed(2)+'u'+(b.recordedProfit !== undefined ? ' (historical recorded value)' : '') : 'Enter stake, odds and any cashout return to calculate profit.';
    } catch { $('admin-profit').textContent = ''; }
}
function applyForm() {
    if (!$('admin-form').reportValidity()) return false;
    try {
        const bet = formBet();
        const next = {...draft, bets:selected ? draft.bets.map(b => b.id === selected ? bet : b) : [...draft.bets, bet]};
        D.validate(next); draft = next; dirty = true; retryDoc = null;
        fillForm(bet); renderList(); summary(); message('Bet applied to draft. Save & Publish to update the website.');
        return true;
    } catch (error) { message(error.message,true); return false; }
}
function summary() {
    if (!draft) return;
    const s = D.stats(draft.bets);
    $('admin-summary').textContent = `${draft.bets.length} bets · ${s.total} settled · ${s.pending} pending · ${s.units>=0?'+':''}${s.units.toFixed(2)}u · ROI ${s.roi.toFixed(1)}% · Win rate ${s.winRate.toFixed(1)}% · ${changed() ? 'Unpublished changes' : 'Up to date'}`;
}
function renderList() {
    const term = $('admin-search').value.toLowerCase();
    const rows = [...draft.bets].sort((a,b) => D.dateKey(b.date)-D.dateKey(a.date))
        .filter(b => [b.match,b.market,b.result,b.league,b.date].join(' ').toLowerCase().includes(term));
    $('admin-list').innerHTML = rows.length ? rows.map(b => `<button type="button" data-bet-id="${esc(b.id)}" class="admin-bet${b.id===selected?' selected':''}"><strong>${esc(b.match)}</strong><span>${esc(b.date)} · ${esc(b.league)} · ${esc(b.result)}</span><span>${esc(b.market)} @ ${esc(b.odds)} · ${b.stake}u · ${D.profit(b).toFixed(2)}u net</span></button>`).join('') : '<p>No matching bets.</p>';
}
async function publish() {
    if (busy || !client) return;
    if (formDirty && !applyForm()) return;
    if (!dirty) { message('There are no unpublished changes.'); return; }
    const startedSession = session;
    setBusy(true); message('Saving bets to GitHub…');
    retryDoc ||= {...structuredClone(draft), updatedAt:new Date().toISOString()};
    try {
        const result = await client.publish(retryDoc, sha);
        if (startedSession !== session) return;
        sha = result.sha; draft = structuredClone(retryDoc); dirty = false; retryDoc = null;
        D.accept(structuredClone(draft));
        summary(); message('Published to GitHub'+(result.commit ? ' (commit '+result.commit.slice(0,7)+')' : '')+'. This page is updated. GitHub Pages may take a few minutes to update for everyone else.');
    } catch (error) { if (startedSession === session) message(error.message,true); }
    finally { if (startedSession === session) setBusy(false); }
}
async function reload() {
    if (busy || !client || (changed() && !confirm('Discard unpublished changes and reload the latest bets from GitHub? Export your draft first if you need to keep it.'))) return;
    const startedSession = session;
    setBusy(true); message('Loading latest bets from GitHub…');
    try {
        const latest = await client.read();
        if (startedSession !== session) return;
        draft = structuredClone(latest.doc); sha = latest.sha;
        dirty = false; retryDoc = null; fillForm(null); renderList(); summary(); message('Loaded the latest GitHub data.');
    } catch (error) { if (startedSession === session) message(error.message,true); }
    finally { if (startedSession === session) setBusy(false); }
}
