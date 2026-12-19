import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../db.js';
import {mkdtempSync,mkdirSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

test('enrollment document directory rejects symlinks and broad access',()=>{
 const base=mkdtempSync(path.join(tmpdir(),'onme-dir-'));const old=process.env.DOCUMENT_DIR;try{const privateDir=path.join(base,'private');mkdirSync(privateDir,{mode:0o700});const link=path.join(base,'link');symlinkSync(privateDir,link);process.env.DOCUMENT_DIR=link;assert.throws(()=>createStore(),/private, non-symlink/);const broad=path.join(base,'broad');mkdirSync(broad,{mode:0o755});process.env.DOCUMENT_DIR=broad;assert.throws(()=>createStore(),/private, non-symlink/)}finally{if(old===undefined)delete process.env.DOCUMENT_DIR;else process.env.DOCUMENT_DIR=old;rmSync(base,{recursive:true,force:true})}
});
test('new logins cap concurrent sessions and remove expired records',()=>{
 const s=createStore();try{const account=s.register({name:'Tester',email:'tester-v010@test.example',password:'long-password-123',role:'supporter'});const tokens=[account.token];for(let i=0;i<6;i++)tokens.push(s.login({email:'tester-v010@test.example',password:'long-password-123'}).token);assert.equal(s.session(tokens[0]),null);assert.equal(s.session(tokens[1]),null);assert.ok(s.session(tokens.at(-1)));assert.equal(s.db.prepare('SELECT count(*) AS n FROM sessions').get().n,5);s.db.prepare('UPDATE sessions SET expires_at=? WHERE token_hash=(SELECT token_hash FROM sessions LIMIT 1)').run('2000-01-01T00:00:00.000Z');s.login({email:'tester-v010@test.example',password:'long-password-123'});assert.equal(s.db.prepare('SELECT count(*) AS n FROM sessions').get().n,5)}finally{s.close()}
});
