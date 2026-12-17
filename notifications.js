import {randomUUID} from 'node:crypto';
import {HttpError} from './db.js';

export function createNotificationService(db){
  db.exec(`CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL,
    read_at TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);`);
  function send(userId,type,message){
    if(!userId)return;
    db.prepare('INSERT INTO notifications(id,user_id,type,message,created_at) VALUES(?,?,?,?,?)')
      .run(randomUUID(),userId,type,String(message).slice(0,250),new Date().toISOString());
  }
  function list(user){
    if(!user)throw new HttpError(401,'Please sign in first.');
    return db.prepare('SELECT id,type,message,created_at,read_at FROM notifications WHERE user_id=? ORDER BY created_at DESC, rowid DESC LIMIT 60').all(user.id);
  }
  function markRead(user,id){
    if(!user)throw new HttpError(401,'Please sign in first.');
    const result=db.prepare('UPDATE notifications SET read_at=COALESCE(read_at,?) WHERE id=? AND user_id=?')
      .run(new Date().toISOString(),id,user.id);
    if(!result.changes)throw new HttpError(404,'Notification not found.');
    return {ok:true};
  }
  return {send,list,markRead};
}
