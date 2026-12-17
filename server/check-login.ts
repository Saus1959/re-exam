// Usage (from the server folder):  node check-login.ts user@example.com 'password'
import bcrypt from "bcryptjs";
import { connectDB } from "./lib/mongodb.ts";
import { User } from "./models/User.ts";

try {
  process.loadEnvFile();
} catch {
  console.log("! .env not found in this folder");
}

const [email = "", password = ""] = process.argv.slice(2);
const db = await connectDB();
console.log("database:", db.connection.name);
console.log(
  "ADMIN_EMAIL set:",
  Boolean(process.env.ADMIN_EMAIL),
  "| ADMIN_PASSWORD set:",
  Boolean(process.env.ADMIN_PASSWORD),
);

const users = await User.find().select("email role").lean();
console.log(
  `users in this database (${users.length}):`,
  users.map((u) => `${u.email} [${u.role}]`).join(", ") || "none",
);

const user = await User.findOne({ email: email.trim().toLowerCase() });
if (!user) console.log(`RESULT: no user "${email}" in this database`);
else {
  console.log("hash looks like bcrypt:", /^\$2[aby]\$/.test(user.passwordHash));
  console.log(
    "password matches:",
    await bcrypt.compare(password, user.passwordHash),
  );
}
await db.disconnect();
