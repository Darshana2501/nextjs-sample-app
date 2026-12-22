
import clientPromise from "../../../lib/mongodb";

// Normalize collection value
function normalizeCollection(value) {
  const collection = String(value || "both")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]/g, "");

  if (["forher", "her", "women", "woman", "female"].includes(collection)) {
    return "forher";
  }

  if (["forhim", "him", "men", "man", "male"].includes(collection)) {
    return "forhim";
  }

  return "both";
}

export default async function handler(req, res) {
  try {
    const client = await clientPromise;
    const db = client.db("demo");
    const collection = db.collection("products");

    // GET ALL PRODUCTS
    if (req.method === "GET") {
      const products = await collection
        .find({})
        .sort({ createdAt: -1 })
        .toArray();

      return res.status(200).json(products);
    }

    // SAVE NEW PRODUCT
    if (req.method === "POST") {
      const body = req.body;

      let product;

      // SHOPPING CARD WITH FOUR IMAGES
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

        const validItems = body.items.every(
          (item) =>
            item.name &&
            item.image &&
            item.price !== "" &&
            item.price !== undefined
        );

        if (!validItems) {
          return res.status(400).json({
            message: "All four items need a name, price and image",
          });
        }

        product = {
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
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      } else {
        // ORIGINAL CATALOG PRODUCT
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

        product = {
          name,
          category,
          description,
          price: Number(price),
          stock: Number(stock || 0),
          image,

          // SAVE PRODUCT COLLECTION
          collection: normalizeCollection(productCollection),

          cardType: "catalog",
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }

      const result = await collection.insertOne(product);

      return res.status(201).json({
        ...product,
        _id: result.insertedId.toString(),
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

