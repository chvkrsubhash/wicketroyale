import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../apps/api/src/config/database.js';
import { UserModel } from '../apps/api/src/models/User.js';
import { WalletModel } from '../apps/api/src/models/Economy.js';
import { RatingModel } from '../apps/api/src/models/Gameplay.js';

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const username = process.env.ADMIN_USERNAME || 'WR_Admin';
  const password = process.env.ADMIN_PASSWORD;
  const role = process.env.ADMIN_ROLE === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'ADMIN';

  if (!email || !password || password.length < 10) {
    console.error('Usage: set ADMIN_EMAIL and ADMIN_PASSWORD (min 10 chars) in environment.');
    process.exit(1);
  }

  await connectDatabase();
  const passwordHash = await bcrypt.hash(password, 12);
  const existing = await UserModel.findOne({ email: email.toLowerCase() });
  if (existing) {
    existing.role = role;
    existing.passwordHash = passwordHash;
    existing.emailVerified = true;
    await existing.save();
    console.log(`Updated admin account for ${email} (${role}).`);
  } else {
    const user = await UserModel.create({
      username,
      email: email.toLowerCase(),
      passwordHash,
      role,
      emailVerified: true,
    });
    await WalletModel.create({ userId: user._id, balance: 1000, lifetimeEarned: 1000 });
    await RatingModel.create({ userId: user._id, username: user.username });
    console.log(`Created admin account ${username} <${email}> (${role}).`);
  }
  await disconnectDatabase();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

