import fs from "fs";
import path from "path";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).send("Method not allowed");
  }

  try {
    const filePath = path.join(
      process.cwd(),
      "views",
      "watches.html"
    );

    const html = await fs.promises.readFile(filePath, "utf8");

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");

    return res.status(200).send(html);
  } catch (error) {
    console.error("Watches HTML error:", error);
    return res.status(500).send("Unable to load views/watches.html");
  }
}