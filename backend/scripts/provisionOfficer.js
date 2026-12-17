const dotenv = require("dotenv");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

dotenv.config();

const connectDB = require("../config/db");
const Officer = require("../models/Officer");

function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const val = argv[i + 1];
      if (val && !val.startsWith("--")) {
        result[key] = val;
        i += 1;
      }
    }
  }
  return result;
}

async function provisionOfficer() {
  const args = parseArgs(process.argv.slice(2));
  const username = (args.username || process.env.OFFICER_USERNAME || "")
    .trim()
    .toLowerCase();
  const password = args.password || process.env.OFFICER_PASSWORD || "";
  const fullName = (args.fullName || process.env.OFFICER_FULL_NAME || "").trim();
  const role = ["officer", "admin"].includes(args.role) ? args.role : "officer";
  const department = (
    args.department || "Social Welfare Department"
  ).trim();
  const district = (args.district || "All").trim();

  if (!username || !password || !fullName) {
    console.error(
      "Usage: node scripts/provisionOfficer.js --username <id> --password <secret> --fullName \"<Name>\" [--role officer|admin] [--department \"...\"] [--district \"...\"]"
    );
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("Officer password must be at least 8 characters long.");
    process.exit(1);
  }

  try {
    await connectDB();
    const passwordHash = await bcrypt.hash(password, 12);

    const officer = await Officer.findOneAndUpdate(
      { username },
      {
        username,
        fullName,
        passwordHash,
        role,
        department,
        district,
        isActive: true
      },
      { upsert: true, returnDocument: "after", runValidators: true }
    );

    console.log(
      `Provisioned ${officer.role} account '${officer.username}' (${officer.fullName}) successfully.`
    );
  } catch (error) {
    console.error("Officer provisioning failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

provisionOfficer();
