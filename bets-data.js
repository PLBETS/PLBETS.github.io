/* Shared data rules. All amounts are units; 1u is the historical flat stake. */
(function (root) {
    'use strict';
    const RESULTS = ['Pending', 'Won', 'Lost', 'Void', 'Cashout'];
    const round = n => Math.round((n + Number.EPSILON) * 100) / 100;
    function dateKey(value) {
        const text = String(value).trim();
        let m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/.exec(text);
        if (!m) {
            const old = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})(?:\s*\|\s*(\d{2}):(\d{2}))?$/.exec(text);
            if (!old) return NaN;
            const month = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(old[2].toLowerCase())+1;
            if (!month) return NaN;
            m = [text, old[3], String(month), old[1], old[4], old[5]];
        }
        const [year, month, day, hour, minute] = m.slice(1).map(v => Number(v || 0));
        if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return NaN;
        const time = Date.UTC(year, month-1, day, hour, minute);
        const d = new Date(time);
        return d.getUTCMonth() === month-1 && d.getUTCDate() === day ? time : NaN;
    }
    function profit(bet) {
        if (bet.result === 'Pending') return 0;
        if (typeof bet.recordedProfit === 'number') return bet.recordedProfit;
        switch (bet.result) {
            case 'Won': return round(bet.stake * (bet.odds - 1));
            case 'Lost': return -bet.stake;
            case 'Void': return 0;
            case 'Cashout': return round(bet.cashoutReturn - bet.stake);
            default: throw new Error('Unknown bet result.');
        }
    }
    function validate(doc) {
        if (!doc || doc.version !== 1 || !Array.isArray(doc.bets)) throw new Error('Unsupported or invalid bets.json format.');
        if (doc.updatedAt !== null && (typeof doc.updatedAt !== 'string' || !Number.isFinite(Date.parse(doc.updatedAt)))) throw new Error('Invalid data update timestamp.');
        const ids = new Set();
        for (const b of doc.bets) {
            if (!b || typeof b.id !== 'string' || !b.id || ids.has(b.id)) throw new Error('Missing or duplicate bet ID.');
            ids.add(b.id);
            if (typeof b.date !== 'string' || !Number.isFinite(dateKey(b.date))) throw new Error('Invalid date for ' + b.id + '. Use YYYY-MM-DD or YYYY-MM-DD HH:mm.');
            if (!['PL','CL','EL'].includes(b.league)) throw new Error('Invalid league for ' + b.id + '.');
            for (const key of ['match','analysis','market']) {
                if (typeof b[key] !== 'string' || b[key].length > 20000 || (key === 'match' && !b[key].trim())) throw new Error('Invalid ' + key + ' for ' + b.id + '.');
            }
            if (!Number.isFinite(b.odds) || b.odds <= 1 || b.odds > 10000) throw new Error('Decimal odds must be greater than 1 and at most 10,000.');
            if (!Number.isFinite(b.stake) || b.stake <= 0 || b.stake > 1000000 || Math.abs(round(b.stake)-b.stake) > 1e-8) throw new Error('Stake must be positive, with at most two decimals.');
            if (!RESULTS.includes(b.result)) throw new Error('Invalid result for ' + b.id + '.');
            if (b.recordedProfit !== undefined && (!b.legacy || !Number.isFinite(b.recordedProfit) || b.recordedProfit < -b.stake || Math.abs(round(b.recordedProfit)-b.recordedProfit)>1e-8)) throw new Error('Invalid historical profit for ' + b.id + '.');
            if (b.result === 'Pending' && b.recordedProfit !== undefined) throw new Error('Pending bets cannot have recorded profit.');
            if (b.result === 'Cashout' && (!Number.isFinite(b.cashoutReturn) || b.cashoutReturn < 0 || Math.abs(round(b.cashoutReturn)-b.cashoutReturn)>1e-8)) throw new Error('Cashout return must be zero or more, with at most two decimals.');
            if (!Number.isFinite(profit(b))) throw new Error('Invalid calculated profit.');
        }
        return doc;
    }
    function stats(bets) {
        const settled = bets.filter(b => b.result !== 'Pending');
        const wins = settled.filter(b => b.result === 'Won').length;
        const units = round(settled.reduce((n,b) => n + profit(b), 0));
        const staked = round(settled.reduce((n,b) => n + b.stake, 0));
        return {total:settled.length, pending:bets.length-settled.length, wins, units, profit:units, staked,
            winRate:settled.length ? wins / settled.length * 100 : 0, roi:staked ? units / staked * 100 : 0};
    }
    function publicBet(b) {
        const labels = {Pending:'Pending',Won:'Win',Lost:'Loss',Void:'Void',Cashout:'Cashout'};
        return {...b, results:b.legacy?.fields?.Results === 'Draw' && b.result === 'Void' ? 'Draw' : labels[b.result], units:(profit(b)>=0?'+':'')+profit(b).toFixed(2)};
    }
    let current = null, active = null;
    function accept(doc) {
        validate(doc);
        // A Pages build may briefly serve an older revision after a successful commit.
        if (current?.updatedAt && (!doc.updatedAt || doc.updatedAt < current.updatedAt)) return current;
        current = doc;
        root.dispatchEvent(new CustomEvent('plbets:data', {detail:doc}));
        return doc;
    }
    async function load() {
        if (active) return active;
        active = (async () => {
            const response = await fetch('data/bets.json?t='+Date.now(), {cache:'no-store', credentials:'omit', redirect:'error'});
            if (!response.ok) throw new Error('Could not load betting data (HTTP '+response.status+').');
            return accept(await response.json());
        })();
        try { return await active; } finally { active = null; }
    }
    root.PLBetsData = Object.freeze({RESULTS, round, dateKey, profit, validate, stats, publicBet, load, accept});
    if (typeof module !== 'undefined') module.exports = root.PLBetsData;
    if (typeof document !== 'undefined') {
        setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 60000);
        root.addEventListener('focus', () => load().catch(() => {}));
    }
})(typeof window !== 'undefined' ? window : globalThis);
