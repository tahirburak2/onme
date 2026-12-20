import {HttpError} from './db.js';

export function createPrivacyService(db){
 function exportAccount(user){
  if(!user)throw new HttpError(401,'Please sign in first.');
  const id=user.id;
  const profile=db.prepare("SELECT id,name,email,role,university,verification,created_at FROM users WHERE id=?").get(id);
  const bio=db.prepare('SELECT bio FROM profiles WHERE user_id=?').get(id)?.bio||'';
  const rejectionReason=db.prepare('SELECT reason FROM verification_decisions WHERE user_id=?').get(id)?.reason||'';
  const wishes=db.prepare('SELECT id,title,category,price_cents,currency,description,reason,product_url,image_url,quantity,status,is_draft,created_at,updated_at,archived_at FROM wishes WHERE user_id=? ORDER BY created_at,id').all(id);
  const pledges=db.prepare('SELECT id,wish_id,status,created_at FROM pledges WHERE supporter_id=? ORDER BY created_at,id').all(id);
  const fulfillments=db.prepare('SELECT pledge_id,wish_id,status,updated_at FROM fulfillment_states WHERE supporter_id=? OR student_id=? ORDER BY updated_at,pledge_id').all(id,id);
  const fulfillmentHistory=db.prepare('SELECT e.pledge_id,e.event_type,e.created_at FROM fulfillment_events e JOIN fulfillment_states f ON f.pledge_id=e.pledge_id WHERE f.supporter_id=? OR f.student_id=? ORDER BY e.created_at,e.rowid').all(id,id);
  const notifications=db.prepare('SELECT type,message,created_at,read_at FROM notifications WHERE user_id=? ORDER BY created_at,rowid').all(id);
  const activity=db.prepare('SELECT event_type,entity_id,created_at FROM audit_events WHERE actor_id=? ORDER BY created_at,rowid').all(id);
  const savedOpportunityIds=db.prepare('SELECT opportunity_id FROM saved_opportunities WHERE user_id=?').all(id).map(row=>row.opportunity_id);
  const business=db.prepare('SELECT business_name,website,status,created_at FROM business_profiles WHERE user_id=?').get(id)||null;
  const opportunitySubmissions=db.prepare('SELECT title,kind,description,location,external_url,status,created_at,reviewed_at FROM opportunity_submissions WHERE user_id=? ORDER BY created_at,id').all(id);
  return {exported_at:new Date().toISOString(),profile:{...profile,bio,rejection_reason:rejectionReason},wishes,pledges,fulfillments,fulfillmentHistory,notifications,activity,savedOpportunityIds,business,opportunitySubmissions};
 }
 return {exportAccount};
}
