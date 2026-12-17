

import clientPromise from "../../../lib/mongodb";
import { hashPassword } from "../../../lib/password";

export default async function handler(req, res) {
  try {
    const client = await clientPromise;
    const accounts = client.db("demo").collection("accounts");

    // FETCH ALL ACCOUNTS
    if (req.method === "GET") {
      const data = await accounts
        .find({})
        .project({ password: 0 })
        .sort({ createdAt: -1 })
        .toArray();

      return res.status(200).json({
        success: true,
        data: data.map((account) => ({
          _id: account._id.toString(),
          fullName: account.name,
          email: account.email,
          mobile: account.mobile,
          password: "••••••••",
          createdAt: account.createdAt,
        })),
      });
    }

    // CREATE ACCOUNT FROM USERS PAGE
    if (req.method === "POST") {
      const { fullName, email, mobile, password } = req.body;

      if (!fullName?.trim() || !email?.trim() || !mobile?.trim() || !password) {
        return res.status(400).json({
          success: false,
          message: "All fields are required",
        });
      }

      const cleanEmail = email.trim().toLowerCase();
      const cleanMobile = mobile.trim();

      if (!/^[6-9][0-9]{9}$/.test(cleanMobile)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid 10-digit mobile number",
        });
      }

      if (
        password.length < 8 ||
        !/[A-Za-z]/.test(password) ||
        !/[0-9]/.test(password) ||
        !/[^A-Za-z0-9\s]/.test(password) ||
        /\s/.test(password)
      ) {
        return res.status(400).json({
          success: false,
          message: "Password must contain at least 8 characters, a letter, a number and a special character, without spaces",
        });
      }

      const existing = await accounts.findOne({
        $or: [
          { email: cleanEmail },
          { mobile: cleanMobile },
        ],
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: "Email or mobile number already exists",
        });
      }

      const hashedPassword = await hashPassword(password);

      const result = await accounts.insertOne({
        name: fullName.trim(),
        email: cleanEmail,
        mobile: cleanMobile,
        password: hashedPassword,
        createdAt: new Date(),
      });

      return res.status(201).json({
        success: true,
        message: "User added successfully",
        id: result.insertedId.toString(),
      });
    }

    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  } catch (error) {
    console.error("Accounts API Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email or mobile number already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "MongoDB operation failed",
    });
  }
}
