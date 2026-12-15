
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import { getUploadAuthParams } from "@/lib/imagekit";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  }

  try {
    const session = await getServerSession(req, res, authOptions);

    if (!session) {
      return res.status(401).json({
        success: false,
        message: "Please sign in first",
      });
    }

    const data = getUploadAuthParams();

    res.setHeader("Cache-Control", "no-store");

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("ImageKit authentication error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}

