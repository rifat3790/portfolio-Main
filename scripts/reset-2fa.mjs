// Lost the phone? Run `npm run reset-2fa` on your own computer. It needs the database address in .env.local.
// It removes the connected authenticator app; the next login then shows a new QR code.
import mongoose from 'mongoose';

await mongoose.connect(process.env.MONGODB_URI);
const { deletedCount } = await mongoose.connection.collection('adminauths').deleteOne({ _id: 'admin' });
console.log(deletedCount ? 'Done. Log in now and scan the new QR code.' : 'No authenticator was connected.');
await mongoose.disconnect();
