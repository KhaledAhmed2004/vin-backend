import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  uid: { type: String, required: true, unique: true },
  email: { type: String },
  name: { type: String },
  photoURL: { type: String },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);

export default User;
