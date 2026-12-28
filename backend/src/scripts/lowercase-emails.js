// One-off: lowercases emails of users who signed up before emails were stored in lowercase.
// Without this, someone saved as "Hitesh@x.com" couldn't log in, because login now looks up "hitesh@x.com".
// Run once from the backend folder:  node src/scripts/lowercase-emails.js
// Add --dry-run to only print what would change.
import "dotenv/config";
import mongoose from "mongoose";

const dryRun = process.argv.includes("--dry-run");

await mongoose.connect(process.env.MONGO_URL);
const users = mongoose.connection.collection("users");

// users whose email has at least one capital letter (or stray spaces)
const toFix = await users
  .find({ email: { $regex: /[A-Z]|^\s|\s$/ } })
  .project({ email: 1 })
  .toArray();

let updated = 0;
let clashes = 0;
for (const user of toFix) {
  const normalized = user.email.trim().toLowerCase();

  // another account already uses the lowercase version: two accounts for one person.
  // Don't guess which to keep, just report it.
  const clash = await users.findOne({ email: normalized, _id: { $ne: user._id } });
  if (clash) {
    console.log(
      `CLASH: "${user.email}" (${user._id}) vs "${clash.email}" (${clash._id}), fix by hand`
    );
    clashes++;
    continue;
  }

  console.log(`${dryRun ? "would update" : "updating"}: "${user.email}" -> "${normalized}"`);
  if (!dryRun) await users.updateOne({ _id: user._id }, { $set: { email: normalized } });
  updated++;
}

console.log(
  `\n${toFix.length} found, ${updated} ${dryRun ? "to update" : "updated"}, ${clashes} clashes`
);
await mongoose.disconnect();
