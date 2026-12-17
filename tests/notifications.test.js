import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore,HttpError} from '../db.js';
const password='a-very-secure-password-123';
function setup(){const s=createStore();s.bootstrapAdmin('admin@onme.test','a-very-long-admin-password');const admin=s.login({email:'admin@onme.test',password:'a-very-long-admin-password'}).user;const student=s.register({name:'Student',email:'student@onme.test',password,role:'student'}).user;const supporter=s.register({name:'Supporter',email:'supporter@onme.test',password,role:'supporter'}).user;return {s,admin,student,supporter}}
test('notifications are private and mark-read is account-scoped',()=>{const {s,student,supporter}=setup();try{s.notifications.send(student.id,'test','Private message');const n=s.notifications.list(student);assert.equal(n.length,1);assert.equal(s.notifications.list(supporter).length,0);assert.throws(()=>s.notifications.markRead(supporter,n[0].id),e=>e instanceof HttpError&&e.status===404);assert.equal(s.notifications.markRead(student,n[0].id).ok,true);assert.ok(s.notifications.list(student)[0].read_at);assert.throws(()=>s.notifications.list(null),e=>e.status===401)}finally{s.close()}});
test('student review and pledge lifecycle issue notifications',()=>{const {s,admin,student,supporter}=setup();try{s.submitVerification(student,{university:'Sample University'});s.decideVerification(admin,student.id,true);assert.equal(s.notifications.list(student)[0].type,'verification');const verified=s.getUser(student.id);const wish=s.createWish(verified,{title:'Study book',category:'Education',price:500,description:'For my studies'});const pledge=s.pledge(supporter,wish.id);assert.equal(s.notifications.list(student)[0].type,'pledge');s.confirmReceived(verified,pledge.id);assert.equal(s.notifications.list(supporter)[0].type,'received')}finally{s.close()}});
test('business approval and moderation notify the business',()=>{const {s,admin,supporter}=setup();try{s.partners.submitProfile(supporter,'OnMe Coffee','');s.partners.decideProfile(admin,supporter.id,true);assert.equal(s.notifications.list(supporter)[0].type,'business');const opportunity=s.partners.submitOpportunity(supporter,{title:'Campus tickets',kind:'event',description:'Tickets for students'});s.partners.decideSubmission(admin,opportunity.id,true);assert.ok(s.notifications.list(supporter).some(n=>n.type==='opportunity'))}finally{s.close()}});
test('notifications HTTP API requires auth and enforces record ownership',async()=>{
  const {s,student,supporter}=setup();
  const {createServer}=await import('../server.js');
  const server=createServer(s);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  try{
    assert.equal((await fetch(base+'/api/notifications')).status,401);
    const token=s.login({email:'student@onme.test',password}).token;
    const t2=s.login({email:'supporter@onme.test',password}).token;
    s.notifications.send(student.id,'test','Only visible to student');
    const response=await fetch(base+'/api/notifications',{headers:{Cookie:'onme_session='+token}});
    assert.equal(response.status,200);
    const {items}=await response.json();
    assert.equal(items.length,1);
    assert.equal((await fetch(base+'/api/notifications/'+items[0].id+'/read',{method:'POST',headers:{Cookie:'onme_session='+t2,'Content-Type':'application/json'},body:'{}'})).status,404);
    assert.equal((await fetch(base+'/api/notifications/'+items[0].id+'/read',{method:'POST',headers:{Cookie:'onme_session='+token,'Content-Type':'application/json'},body:'{}'})).status,200);
    assert.ok(s.notifications.list(student)[0].read_at);
  } finally {await new Promise(resolve=>server.close(resolve));s.close()}
});
