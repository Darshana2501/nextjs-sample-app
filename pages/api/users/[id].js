

import clientPromise from "../../../lib/mongodb";
import { ObjectId } from "mongodb";
import { hashPassword } from "../../../lib/password";

export default async function handler(req, res) {
  try {
    const { id } = req.query;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account ID",
      });
    }

    const client = await clientPromise;
    const accounts = client.db("demo").collection("accounts");
    const accountId = new ObjectId(id);

    // UPDATE ACCOUNT
    if (req.method === "PUT") {
      const { fullName, email, mobile, password } = req.body;

      if (!fullName?.trim() || !email?.trim() || !mobile?.trim()) {
        return res.status(400).json({
          success: false,
          message: "Name, email and mobile are required",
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

      const duplicate = await accounts.findOne({
        _id: { $ne: accountId },
        $or: [
          { email: cleanEmail },
          { mobile: cleanMobile },
        ],
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email or mobile number already exists",
        });
      }

      const updateData = {
        name: fullName.trim(),
        email: cleanEmail,
        mobile: cleanMobile,
        updatedAt: new Date(),
      };

      // CHANGE PASSWORD ONLY IF A NEW PASSWORD IS ENTERED
      if (password) {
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

        updateData.password = await hashPassword(password);
      }

      const result = await accounts.updateOne(
        { _id: accountId },
        { $set: updateData }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Account not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Account updated successfully",
      });
    }

    // DELETE ACCOUNT
    if (req.method === "DELETE") {
      const result = await accounts.deleteOne({
        _id: accountId,
      });

      if (result.deletedCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Account not found",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Account deleted successfully",
      });
    }

    res.setHeader("Allow", ["PUT", "DELETE"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  } catch (error) {
    console.error("Account API Error:", error);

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
