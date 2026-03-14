import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['Inventory Manager', 'Warehouse Staff', 'Admin'],
    default: 'Warehouse Staff',
  },
  profile_picture: {
    type: String,
    default: '',
  },
  phone: {
    type: String,
    default: '',
  },
  department: {
    type: String,
    default: '',
  }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
