import 'dotenv/config';
import express from 'express'; import mongoose from 'mongoose'; import cors from 'cors'; import helmet from 'helmet';
import auth from './routes/auth.js'; import jobs from './routes/jobs.js'; import applications from './routes/applications.js'; import admin from './routes/admin.js';
const app=express(); app.use(helmet()); app.use(cors({origin:process.env.CLIENT_URL||'http://localhost:5173'})); app.use(express.json({limit:'1mb'}));
app.get('/api/health',(_,res)=>res.json({status:'ok',service:'CareerConnect API'}));
app.use('/api/auth',auth); app.use('/api/jobs',jobs); app.use('/api/applications',applications); app.use('/api/admin',admin);
app.use((req,res)=>res.status(404).json({message:'Route not found'})); app.use((err,req,res,next)=>{console.error(err);res.status(err.status||500).json({message:err.message||'Server error'});});
if(!process.env.MONGO_URI||!process.env.JWT_SECRET){console.error('Set MONGO_URI and JWT_SECRET in server/.env');process.exit(1)}
mongoose.connect(process.env.MONGO_URI).then(()=>app.listen(process.env.PORT||5000,()=>console.log('API running on port '+(process.env.PORT||5000)))).catch(e=>{console.error(e.message);process.exit(1)});
