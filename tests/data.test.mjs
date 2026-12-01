import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
await import('../bets-data.js');
const D = globalThis.PLBetsData;
const historical = JSON.parse(readFileSync(new URL('../data/bets.json', import.meta.url)));
const base = {id:'test',date:'2026-12-01',league:'PL',match:'Arsenal vs Chelsea',market:'BTTS Yes',analysis:'',stake:2,odds:2.5,result:'Pending'};
const documentOf = bets => ({version:1,updatedAt:null,bets});
test('all 70 historical records, five nonstandard profits and original fields survive migration', () => {
    D.validate(historical);
    assert.equal(historical.bets.length,70);
    const s = D.stats(historical.bets);
    assert.equal(s.units,16.45); assert.equal(s.wins,38); assert.equal(s.total,70);
    assert.equal(s.winRate.toFixed(1),'54.3'); assert.equal(s.roi.toFixed(1),'23.5');
    assert.equal(historical.bets.filter(b => b.result==='Void').length,2);
    assert.equal(historical.bets.filter(b => b.result==='Won' && Math.abs(b.recordedProfit - (b.odds-1))>.01).length,5);
    for (const b of historical.bets) {
        assert.equal(b.date,b.legacy.fields.Date); assert.equal(b.analysis,b.legacy.fields.Analysis);
        assert.equal(D.profit(b),Number(b.legacy.fields.Units));
        assert.equal(b.match,b.legacy.fields.Match); assert.equal(b.market,b.legacy.fields.Market);
    }
});
test('all five settlement calculations include stake and total cashout return', () => {
    for (const [result, expected] of [['Pending',0],['Won',3],['Lost',-2],['Void',0],['Cashout',-.75]]) {
        const b = {...base,result,cashoutReturn:1.25}; D.validate(documentOf([b])); assert.equal(D.profit(b),expected);
    }
    assert.equal(D.profit({...base,stake:.1,odds:1.7,result:'Won'}),.07);
});
test('ROI uses actual settled stakes; pending bets do not change statistics', () => {
    const bets = [{...base,result:'Won'}, {...base,id:'lost',result:'Lost',stake:1}];
    assert.equal(D.stats(bets).roi,2/3*100);
    const withPending = D.stats([...bets,{...base,id:'pending',stake:100}]);
    assert.equal(withPending.profit,2); assert.equal(withPending.staked,3);
    assert.equal(withPending.total,2); assert.equal(withPending.wins,1); assert.equal(withPending.winRate,50);
    assert.equal(withPending.pending,1);
});
test('empty and all-pending statistics are finite zeroes', () => {
    for (const bets of [[],[base]]) for (const value of Object.values(D.stats(bets))) assert(Number.isFinite(value));
    assert.equal(D.stats([base]).roi,0); assert.equal(D.stats([base]).winRate,0);
});
test('void and cashout count as settled; void is zero profit and cashout uses returned stake', () => {
    const s = D.stats([{...base,result:'Void'}, {...base,id:'cash',result:'Cashout',cashoutReturn:3}]);
    assert.equal(s.total,2); assert.equal(s.units,1); assert.equal(s.roi,25); assert.equal(s.wins,0);
});
test('sort dates handle both historical formats and kickoff times consistently', () => {
    assert.equal(D.dateKey('11 May 2026 | 21:00'),D.dateKey('2026-05-11 21:00'));
    assert.equal(D.dateKey('03 May 2026'),D.dateKey('2026-05-03'));
    assert(Number.isNaN(D.dateKey('2026-02-30'))); assert(Number.isNaN(D.dateKey('2026-13-01')));
});
test('reject malformed values rather than publish corrupt statistics', () => {
    for (const patch of [{date:'nonsense'},{stake:0},{stake:NaN},{stake:1.001},{odds:1},{result:'Win'},{result:'Cashout',cashoutReturn:-1},{result:'Cashout',cashoutReturn:NaN},{result:'Cashout',cashoutReturn:1.001},{league:'OTHER'},{match:''},{recordedProfit:1}]) {
        assert.throws(() => D.validate(documentOf([{...base,...patch}])));
    }
    assert.throws(() => D.validate(documentOf([base,base])));
    assert.throws(() => D.validate({...historical,version:2}));
});
