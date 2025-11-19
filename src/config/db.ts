
import mongoose from 'mongoose';
import config from '.';


const connectDB = async () => {
  console.log('Connecting to MongoDB at:', config.mongoUri);
  try {
    await mongoose.connect(config.mongoUri as string || '', {
      dbName: config.dbName as string,
    });
    console.log('MongoDB Connected...');
  } catch (error) {
    console.error('MongoDB Connection Error:', error);
    process.exit(1);
  }
};

export default connectDB;
