import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore} from '../db.js';
import {createServer} from '../server.js';
import {mkdtempSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

test('review deletes enrollment document metadata and blocks later downloads',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'onme-security-'));process.env.DOCUMENT_DIR=path.join(dir,'documents');const s=createStore(path.join(dir,'app.sqlite'));try{s.bootstrapAdmin('admin@test.example','long-admin-password-123');const admin=s.login({email:'admin@test.example',password:'long-admin-password-123'}).user;const student=s.register({name:'Student',email:'student@test.example',password:'long-password-123',role:'student'}).user;const pdf=Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF').toString('base64');s.submitVerification(student,{university:'Test University',document:pdf});const file=s.db.prepare('SELECT filename FROM verification_documents WHERE user_id=?').get(student.id).filename;assert.equal(existsSync(path.join(dir,'documents',file)),true);s.decideVerification(admin,student.id,false,'Not legible');assert.equal(existsSync(path.join(dir,'documents',file)),false);assert.throws(()=>s.readVerificationDocument(admin,student.id),{status:404});assert.equal(s.db.prepare('SELECT COUNT(*) AS n FROM verification_documents').get().n,0)}finally{s.close();rmSync(dir,{recursive:true,force:true});delete process.env.DOCUMENT_DIR}
});
test('logout everywhere revokes all sessions and requires authentication',async()=>{
 const s=createStore();const server=createServer(s);await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const account=s.register({name:'Tester',email:'tester@test.example',password:'long-password-123',role:'supporter'});const second=s.login({email:'tester@test.example',password:'long-password-123'});const base='http://127.0.0.1:'+server.address().port;assert.equal((await fetch(base+'/api/auth/logout-all',{method:'POST',body:'{}'})).status,401);const response=await fetch(base+'/api/auth/logout-all',{method:'POST',headers:{Cookie:'onme_session='+account.token},body:'{}'});assert.equal(response.status,200);assert.equal(s.session(account.token),null);assert.equal(s.session(second.token),null)}finally{await new Promise(r=>server.close(r));s.close()}
});
