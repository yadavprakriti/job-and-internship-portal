import mongoose from 'mongoose';
const schema=new mongoose.Schema({name:{type:String,required:true,trim:true},email:{type:String,required:true,unique:true,lowercase:true,trim:true},password:{type:String,required:true,select:false},role:{type:String,enum:['candidate','recruiter','admin'],default:'candidate'},phone:String,location:String,headline:String,bio:String,skills:[String],companyName:String},{timestamps:true});
export default mongoose.model('User',schema);
