
import clientPromise from "../../../lib/mongodb";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";

export default async function handler(req, res) {
  try {
    const { id } = req.query;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }

    const client = await clientPromise;
    const db = client.db("demo");
    const users = db.collection("users");

    const userId = new ObjectId(id);

    // UPDATE USER
    if (req.method === "PUT") {
      const { fullName, email, mobile, password } = req.body;

      if (!fullName || !email || !mobile) {
        return res.status(400).json({
          success: false,
          message: "Full name, email and mobile are required"
        });
      }

      if (!/^\d{10}$/.test(mobile)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid 10-digit mobile number"
        });
      }

      const duplicate = await users.findOne({
        _id: { $ne: userId },
        $or: [
          { email: email.trim().toLowerCase() },
          { mobile: mobile.trim() }
        ]
      });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email or mobile number already exists"
        });
      }

      const updateData = {
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        updatedAt: new Date()
      };

      if (password && password.trim()) {
        updateData.passwordHash = await bcrypt.hash(password, 12);
      }

      const result = await users.updateOne(
        { _id: userId },
        { $set: updateData }
      );

      if (!result.matchedCount) {
        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }

      return res.status(200).json({
        success: true,
        message: "User updated successfully"
      });
    }

    // DELETE USER
    if (req.method === "DELETE") {
      const result = await users.deleteOne({ _id: userId });

      if (!result.deletedCount) {
        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }

      return res.status(200).json({
        success: true,
        message: "User deleted successfully"
      });
    }

    res.setHeader("Allow", ["PUT", "DELETE"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });

  } catch (error) {
    console.error("User ID API Error:", error);

    return res.status(500).json({
      success: false,
      message: "User operation failed",
      error: error.message
    });
  }
}
