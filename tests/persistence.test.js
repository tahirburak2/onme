import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createStore} from '../db.js';
test('SQLite persists registrations and published wishes between restarts',()=>{const dir=mkdtempSync(path.join(os.tmpdir(),'onme-'));try{const file=path.join(dir,'store.sqlite');let s=createStore(file);s.bootstrapAdmin('admin@example.com','this-admin-password-is-very-long');const student=s.register({name:'Persistent Student',email:'student@example.com',password:'long-password-123',role:'student'}).user;s.submitVerification(student,{university:'Nisantasi University'});const admin=s.login({email:'admin@example.com',password:'this-admin-password-is-very-long'}).user;const approved=s.decideVerification(admin,student.id,true);s.createWish(approved,{title:'Study book',category:'Education',price:80});s.close();s=createStore(file);assert.equal(s.listWishes().length,1);assert.equal(s.login({email:'student@example.com',password:'long-password-123'}).user.verification,'verified');s.close()}finally{rmSync(dir,{recursive:true,force:true})}});
