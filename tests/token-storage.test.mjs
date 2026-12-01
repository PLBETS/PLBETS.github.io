import {test,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {savedToken,rememberToken,forgetToken} from '../token-storage.js';
afterEach(()=>{delete globalThis.localStorage;});
test('remembers on the same origin across new sessions and forget removes it',()=>{
 const values=new Map();
 globalThis.localStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 assert.equal(savedToken(),''); assert(rememberToken('fake-local-test'));
 assert.equal(savedToken(),'fake-local-test'); assert(forgetToken()); assert.equal(savedToken(),'');
});
test('blocked storage fails gracefully without pretending the token was saved',()=>{
 globalThis.localStorage={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');},removeItem(){throw Error('blocked');}};
 assert.equal(savedToken(),'');assert.equal(rememberToken('fake'),false);assert.equal(forgetToken(),false);
});
