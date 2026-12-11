import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
export function createApp(path=process.env.DB_PATH || 'eventora.db', secret=process.env.JWT_SECRET || '') {
 if(!secret) throw Error('Set JWT_SECRET');
 const db=new DatabaseSync(path); db.exec(`PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE,password TEXT,role TEXT); CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,code TEXT UNIQUE,name TEXT,venue TEXT,category TEXT,date TEXT,price INTEGER,seats INTEGER CHECK(seats>=0)); CREATE TABLE IF NOT EXISTS bookings(id TEXT PRIMARY KEY,user_id TEXT REFERENCES users(id),event_id TEXT REFERENCES events(id),tickets INTEGER,total INTEGER,booked_at TEXT,status TEXT);`);
 if(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?,?)').run(randomUUID(),process.env.ADMIN_EMAIL.toLowerCase(),bcrypt.hashSync(process.env.ADMIN_PASSWORD,10),'admin');
 const app=express(); app.use(cors()); app.use(express.json());
 const fail=(status:number,message:string)=>Object.assign(Error(message),{status});
 const positive=(n:any)=>Number.isSafeInteger(n)&&n>=1;
 const event=(id:string):any=>{const e=db.prepare('SELECT * FROM events WHERE id=?').get(id); if(!e)throw fail(404,'Event not found');return e;};
 const tx=(fn:()=>any)=>{db.exec('BEGIN IMMEDIATE');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}};
 app.post('/api/auth/register',(q,r)=>{const {email,password}=q.body;if(typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72)throw fail(400,'Valid email and password of 8–72 bytes required');db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(randomUUID(),email.trim().toLowerCase(),bcrypt.hashSync(password,10),'user');r.status(201).json({message:'Registered'});});
 app.post('/api/auth/login',(q,r)=>{const u:any=db.prepare('SELECT * FROM users WHERE email=?').get(String(q.body.email).trim().toLowerCase());if(!u||typeof q.body.password!=='string'||!bcrypt.compareSync(q.body.password,u.password))throw fail(401,'Invalid credentials');r.json({token:jwt.sign({id:u.id,role:u.role},secret,{expiresIn:'2h'}),role:u.role});});
 app.use('/api',(q:any,r,next)=>{try{q.user=jwt.verify(String(q.headers.authorization||'').replace(/^Bearer /,''),secret);next();}catch{next(fail(401,'Login required'));}});
 const admin=(q:any,r:any,next:any)=>q.user.role==='admin'?next():next(fail(403,'Admin only'));
 const fields=(b:any)=>{if(!['code','name','venue','category'].every(k=>typeof b[k]==='string'&&b[k].trim())||!Number.isFinite(Date.parse(b.date))||!Number.isSafeInteger(b.price)||b.price<0||!Number.isSafeInteger(b.seats)||b.seats<0)throw fail(400,'Invalid event details; price must be integer paise');return [b.code.trim().toUpperCase(),b.name.trim(),b.venue.trim(),b.category.trim(),new Date(b.date).toISOString(),b.price,b.seats];};
 app.post('/api/events',admin,(q,r)=>{const id=randomUUID();db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?,?,?)').run(id,...fields(q.body));r.status(201).json(event(id));});
 const search=(q:any,r:any)=>{let rows:any[]=db.prepare('SELECT * FROM events WHERE date>? ORDER BY date').all(new Date().toISOString());for(const k of ['name','venue','category'])if(q.query[k])rows=rows.filter(e=>e[k].toLowerCase().includes(String(q.query[k]).toLowerCase()));for(const [key,field,op] of [['from','date','min'],['to','date','max'],['minPrice','price','min'],['maxPrice','price','max']])if(q.query[key]!==undefined){const v=field==='date'?Date.parse(q.query[key]):Number(q.query[key]);if(!Number.isFinite(v))throw fail(400,'Invalid filter');rows=rows.filter(e=>{const x=field==='date'?Date.parse(e[field]):e[field];return op==='min'?x>=v:x<=v;});}r.json(rows);};
 app.get('/api/events',search);app.get('/api/events/search',search);
 app.put('/api/events/:id',admin,(q,r)=>{const e=event(q.params.id);const f=fields({...e,...q.body,seats:e.seats});db.prepare('UPDATE events SET code=?,name=?,venue=?,category=?,date=?,price=?,seats=? WHERE id=?').run(...f,e.id);r.json(event(e.id));});
 app.delete('/api/events/:id',admin,(q,r)=>{event(q.params.id);if(db.prepare('SELECT id FROM bookings WHERE event_id=?').get(q.params.id))throw fail(409,'Cannot delete event with booking history');db.prepare('DELETE FROM events WHERE id=?').run(q.params.id);r.status(204).end();});
 app.post('/api/events/:id/add-seats',admin,(q,r)=>{const e=event(q.params.id);if(!positive(q.body.seats)||!Number.isSafeInteger(e.seats+q.body.seats))throw fail(400,'Invalid seat count');db.prepare('UPDATE events SET seats=seats+? WHERE id=?').run(q.body.seats,e.id);r.json(event(e.id));});
 app.post('/api/events/:id/book',(q:any,r)=>{const b=tx(()=>{const e=event(q.params.id),n=q.body.tickets;if(!positive(n)||n>e.seats||!Number.isSafeInteger(n*e.price))throw fail(400,'Invalid ticket count or insufficient seats');if(Date.parse(e.date)<=Date.now())throw fail(400,'Event has started');const id=randomUUID();db.prepare('UPDATE events SET seats=seats-? WHERE id=?').run(n,e.id);db.prepare('INSERT INTO bookings VALUES(?,?,?,?,?,?,?)').run(id,q.user.id,e.id,n,n*e.price,new Date().toISOString(),'confirmed');return db.prepare('SELECT * FROM bookings WHERE id=?').get(id);});r.status(201).json(b);});
 app.get('/api/bookings/me',(q:any,r)=>r.json(db.prepare('SELECT b.*,e.name,e.date FROM bookings b JOIN events e ON e.id=b.event_id WHERE user_id=? ORDER BY booked_at DESC').all(q.user.id)));
 app.post('/api/bookings/:id/cancel',(q:any,r)=>{tx(()=>{const b:any=db.prepare('SELECT * FROM bookings WHERE id=?').get(q.params.id);if(!b)throw fail(404,'Booking not found');if(b.user_id!==q.user.id)throw fail(403,'Not your booking');if(b.status!=='confirmed'||Date.parse(event(b.event_id).date)<=Date.now())throw fail(400,'Booking cannot be cancelled');db.prepare("UPDATE bookings SET status='cancelled' WHERE id=?").run(b.id);db.prepare('UPDATE events SET seats=seats+? WHERE id=?').run(b.tickets,b.event_id);});r.json({message:'Cancelled'});});

app.use((e:any,q:any,r:any,next:any)=>{
    if(e.type === 'entity.parse.failed'){
        return r.status(400).json({
            error: 'Invalid JSON request body'
        });
    }

    const duplicate = String(e.message).includes('UNIQUE constraint');

    r.status(e.status || (duplicate ? 409 : 500)).json({
        error: duplicate
            ? 'Email or event code already exists'
            : e.status
                ? e.message
                : 'Server error'
    });
});

return {app,db};

}
if(process.argv[1]?.endsWith('server.ts'))createApp().app.listen(4000,()=>console.log('API on port 4000'));
