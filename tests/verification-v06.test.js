import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createStore} from '../db.js';
import {createServer} from '../server.js';

test('private enrollment document, decision, profile and notifications',async()=>{
 const dir=mkdtempSync(path.join(tmpdir(),'onme-v06-'));process.env.DOCUMENT_DIR=path.join(dir,'documents');
 const store=createStore(path.join(dir,'test.sqlite'));
 store.bootstrapAdmin('admin@test.example','long-admin-password-123');
 const password='long-password-123';
 const student=store.register({name:'Student',email:'student@test.example',password,role:'student'});
 const other=store.register({name:'Other',email:'other@test.example',password,role:'supporter'});
 const admin=store.login({email:'admin@test.example',password:'long-admin-password-123'});
 const server=createServer(store);await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const call=(route,token,method='GET',body)=>fetch(base+route,{method,headers:{Cookie:'onme_session='+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
 try{
  const png=Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF').toString('base64');
  assert.equal((await call('/api/verification',student.token,'POST',{university:'Test University',document:Buffer.from('fake pdf').toString('base64')})).status,413);
  assert.equal((await call('/api/verification',other.token,'POST',{university:'Test University',document:png})).status,403);
  assert.equal((await call('/api/verification',student.token,'POST',{university:'Test University',document:png})).status,200);
  assert.equal((await call('/api/admin/verifications/'+student.user.id+'/document',other.token)).status,403);
  assert.equal((await call('/api/admin/verifications/'+student.user.id+'/document',student.token)).status,403);
  assert.equal((await call('/api/admin/verifications/'+student.user.id+'/document',admin.token)).status,200);
  assert.equal((await call('/data/verification-documents/foo',student.token)).status,404);
  assert.equal((await call('/api/profile',student.token,'PATCH',{name:'New Name',bio:'About me'})).status,200);
  assert.equal((await call('/api/profile',other.token,'PATCH',{name:'Other Name',bio:'Hi'})).status,200);
  assert.equal(store.getUser(student.user.id).name,'New Name');
  assert.equal((await call('/api/admin/verifications/'+student.user.id,admin.token,'PATCH',{approved:false,reason:'Document unreadable'})).status,200);
  assert.equal(store.getUser(student.user.id).rejection_reason,'Document unreadable');
  assert.equal(store.notifications.list(store.getUser(student.user.id)).length,2);
  assert.equal((await call('/api/wishes',student.token,'POST',{title:'Book',description:'',category:'Education',price:10})).status,403);
  assert.equal((await call('/api/verification',student.token,'POST',{university:'Test University',document:png})).status,200);
  assert.equal((await call('/api/admin/verifications/'+student.user.id,admin.token,'PATCH',{approved:true})).status,200);
  assert.equal(store.getUser(student.user.id).verification,'verified');
 }finally{await new Promise(r=>server.close(r));store.close();rmSync(dir,{recursive:true,force:true});delete process.env.DOCUMENT_DIR}
});
