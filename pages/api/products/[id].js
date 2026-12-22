
import clientPromise from "../../../lib/mongodb";
import { ObjectId } from "mongodb";

// Normalize collection value
function normalizeCollection(value) {
  const collection = String(value || "both")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  if (["forher", "her", "women", "woman", "female"].includes(collection)) {
    return "forHer";
  }

  if (["forhim", "him", "men", "man", "male"].includes(collection)) {
    return "forHim";
  }

  return "both";
}

export default async function handler(req, res) {
  try {
    const { id } = req.query;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid product ID",
      });
    }

    const client = await clientPromise;
    const db = client.db("demo");
    const collection = db.collection("products");

    if (req.method === "PUT") {
      const body = req.body;

      // SHOPPING CARD UPDATE
      if (body.cardType === "shopping") {
        if (
          !body.sectionTitle ||
          !Array.isArray(body.items) ||
          body.items.length !== 4
        ) {
          return res.status(400).json({
            message: "Section title and four shopping items are required",
          });
        }

        const updatedProduct = {
          name: body.sectionTitle,
          category: "",
          description: "",
          price: 0,
          stock: 0,
          image: body.items[0].image,
          sectionTitle: body.sectionTitle,
          items: body.items.map((item) => ({
            name: item.name,
            price: Number(item.price),
            image: item.image,
            sponsored: Boolean(item.sponsored),
          })),
          cardType: "shopping",
          updatedAt: new Date(),
        };

        const result = await collection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedProduct }
        );

        if (result.matchedCount === 0) {
          return res.status(404).json({
            message: "Product not found",
          });
        }

        return res.status(200).json({
          ...updatedProduct,
          _id: id,
        });
      }

      // ORIGINAL CATALOG PRODUCT UPDATE
      const {
        name,
        category,
        description,
        price,
        stock,
        image,
        collection: productCollection,
      } = body;

      if (!name || !image || price === "" || price === undefined) {
        return res.status(400).json({
          message: "Name, image and price are required",
        });
      }

      const updatedProduct = {
        name,
        category,
        description,
        price: Number(price),
        stock: Number(stock || 0),
        image,

        // SAVE SELECTED COLLECTION
        collection: normalizeCollection(productCollection),

        cardType: "catalog",
        updatedAt: new Date(),
      };

      const result = await collection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updatedProduct }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({
          message: "Product not found",
        });
      }

      return res.status(200).json({
        ...updatedProduct,
        _id: id,
      });
    }

    return res.status(405).json({
      message: "Method not allowed",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
}

