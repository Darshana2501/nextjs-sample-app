
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import clientPromise from "@/lib/mongodb";
import { getImageKitConfig } from "@/lib/imagekit";

const allowedCategories = [
  "forhim",
  "forher",
  "luxury",
  "sport",
  "eyewear",
  "optical",
];

async function getCollection() {
  const client = await clientPromise;
  return client.db("demo").collection("images");
}

export default async function handler(req, res) {
  try {
    const collection = await getCollection();

    // Public access: return only the image URL for one category.
    if (req.method === "GET" && req.query.category) {
      const category = String(req.query.category).toLowerCase();

      if (!allowedCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category",
        });
      }

      const image = await collection.findOne(
        { category },
        {
          sort: { createdAt: -1 },
          projection: { _id: 0, url: 1 },
        }
      );

      return res.status(200).json({
        success: true,
        data: image ? image.url : null,
      });
    }

    // All other operations require login.
    const session = await getServerSession(req, res, authOptions);

    if (!session?.user?.email) {
      return res.status(401).json({
        success: false,
        message: "Please sign in first",
      });
    }

    const owner = session.user.email;

    if (req.method === "GET") {
      const images = await collection
        .find({ owner })
        .sort({ createdAt: -1 })
        .toArray();

      return res.status(200).json({
        success: true,
        data: images,
      });
    }

    if (req.method === "POST") {
      const {
        fileId,
        name,
        url,
        thumbnailUrl,
        width,
        height,
        size,
        category,
      } = req.body || {};

      if (!fileId || !url) {
        return res.status(400).json({
          success: false,
          message: "fileId and url are required",
        });
      }

      if (category && !allowedCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: "Invalid category",
        });
      }

      const { urlEndpoint } = getImageKitConfig();

      if (!url.startsWith(urlEndpoint)) {
        return res.status(400).json({
          success: false,
          message: "Invalid image url",
        });
      }

      const image = {
        owner,
        fileId,
        name,
        url,
        thumbnailUrl,
        width,
        height,
        size,
        ...(category ? { category } : {}),
        createdAt: new Date(),
      };

      const result = await collection.insertOne(image);

      return res.status(201).json({
        success: true,
        data: { _id: result.insertedId, ...image },
      });
    }

    return res.status(405).json({
      success: false,
      message: "Method not allowed",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
}


