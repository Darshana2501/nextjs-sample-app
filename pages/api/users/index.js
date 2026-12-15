
import clientPromise from "../../../lib/mongodb";
import bcrypt from "bcryptjs";

export default async function handler(req, res) {
  try {
    const client = await clientPromise;
    const db = client.db("demo");
    const users = db.collection("users");

    // GET ALL USERS
    if (req.method === "GET") {
      const data = await users.find({})
        .project({ passwordHash: 1, fullName: 1, email: 1, mobile: 1, createdAt: 1 })
        .sort({ createdAt: -1 })
        .toArray();

      return res.status(200).json({
        success: true,
        data: data.map(user => ({
          ...user,
          _id: user._id.toString(),
          password: "••••••••"
        }))
      });
    }

    // ADD NEW USER
    if (req.method === "POST") {
      const { fullName, email, mobile, password } = req.body;

      if (!fullName || !email || !mobile || !password) {
        return res.status(400).json({
          success: false,
          message: "All fields are required"
        });
      }

      if (!/^\d{10}$/.test(mobile)) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid 10-digit mobile number"
        });
      }

      const existing = await users.findOne({
        $or: [{ email }, { mobile }]
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          message: "Email or mobile number already exists"
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const result = await users.insertOne({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        mobile: mobile.trim(),
        passwordHash,
        createdAt: new Date()
      });

      return res.status(201).json({
        success: true,
        message: "User added successfully",
        id: result.insertedId
      });
    }

    res.setHeader("Allow", ["GET", "POST"]);
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });

  } catch (error) {
    console.error("Users API Error:", error);

    return res.status(500).json({
      success: false,
      message: "MongoDB operation failed",
      error: error.message
    });
  }
}
