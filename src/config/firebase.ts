import admin from 'firebase-admin';
import config from './index'; 
admin.initializeApp({
  credential: admin.credential.cert(config.serviceAccount as admin.ServiceAccount),
});

export default admin;