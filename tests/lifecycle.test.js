import test from 'node:test';
import assert from 'node:assert/strict';
import {createStore,HttpError} from '../db.js';
import {createServer} from '../server.js';

function fixture(){
  const store=createStore();
  store.bootstrapAdmin('admin@onme.test','long-unique-admin-password');
  const admin=store.login({email:'admin@onme.test',password:'long-unique-admin-password'}).user;
  const student=store.register({name:'Student Example',email:'student@onme.test',password:'student-test-password',role:'student'}).user;
  const supporter=store.register({name:'Supporter Example',email:'supporter@onme.test',password:'supporter-test-password',role:'supporter'}).user;
  const other=store.register({name:'Other Supporter',email:'other@onme.test',password:'other-test-password',role:'supporter'}).user;
  store.submitVerification(student,{university:'Example University'});
  const approved=store.decideVerification(admin,student.id,true);
  const wish=store.createWish(approved,{title:'Study notebook',category:'Education',price:120});
  return {store,admin,approved,supporter,other,wish};
}
function errorStatus(fn,status){assert.throws(fn,e=>e instanceof HttpError&&e.status===status)}

test('supporter can cancel active pledge; wish becomes available again; audit retained',()=>{
  const {store:s,admin,approved,supporter,other,wish}=fixture();
  try{
    const p=s.pledge(supporter,wish.id);
    errorStatus(()=>s.cancelPledge(other,p.id),403);
    errorStatus(()=>s.cancelPledge(approved,p.id),403);
    assert.deepEqual(s.cancelPledge(supporter,p.id),{ok:true});
    assert.equal(s.listWishes()[0].status,'open');
    const second=s.pledge(other,wish.id);
    assert.equal(second.status,'pledged');
    assert.ok(s.listAudit(admin).some(e=>e.event_type==='pledge.cancelled'));
  }finally{s.close()}
});

test('only owner can confirm actual receipt; receipt is final and cannot be cancelled',()=>{
  const {store:s,admin,approved,supporter,other,wish}=fixture();
  try{
    const p=s.pledge(supporter,wish.id);
    errorStatus(()=>s.confirmReceived(supporter,p.id),403);
    assert.deepEqual(s.confirmReceived(approved,p.id),{ok:true});
    assert.equal(s.listWishes()[0].status,'closed');
    assert.equal(s.listPledges(supporter)[0].status,'received');
    errorStatus(()=>s.cancelPledge(supporter,p.id),409);
    errorStatus(()=>s.confirmReceived(approved,p.id),409);
    errorStatus(()=>s.pledge(other,wish.id),409);
    assert.ok(s.listAudit(admin).some(e=>e.event_type==='pledge.received'));
  }finally{s.close()}
});

test('API rejects invalid JSON payload shapes and unauthorized audit access',async()=>{
  const s=createStore(),server=createServer(s);
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base=`http://127.0.0.1:${server.address().port}`;
  try{
    const invalid=await fetch(base+'/api/auth/login',{method:'POST',body:'[]'});
    assert.equal(invalid.status,400);
    const denied=await fetch(base+'/api/admin/audit');
    assert.equal(denied.status,401);
  }finally{await new Promise(resolve=>server.close(resolve));s.close()}
});
