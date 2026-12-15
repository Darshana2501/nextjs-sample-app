
import crypto from "crypto";
import { getEnv } from "@/lib/env";

export function getImageKitConfig() {
  const publicKey = getEnv("IMAGEKIT_PUBLIC_KEY");
  const privateKey = getEnv("IMAGEKIT_PRIVATE_KEY");
  const urlEndpoint = getEnv("IMAGEKIT_URL_ENDPOINT");

  if (!publicKey || !privateKey || !urlEndpoint) {
    throw new Error("ImageKit environment variables are missing");
  }

  return { publicKey, privateKey, urlEndpoint };
}

// Generate ImageKit upload authentication
export function getUploadAuthParams() {
  const { publicKey, privateKey } = getImageKitConfig();

  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 30 * 60;

  const signature = crypto
    .createHmac("sha1", privateKey)
    .update(token + expire)
    .digest("hex");

  return {
    token,
    expire,
    signature,
    publicKey,
  };
}

// Delete ImageKit file
export async function deleteImageKitFile(fileId) {
  const { privateKey } = getImageKitConfig();

  const response = await fetch(
    `https://api.imagekit.io/v1/files/${fileId}`,
    {
      method: "DELETE",
      headers: {
        Authorization:
          "Basic " +
          Buffer.from(`${privateKey}:`).toString("base64"),
      },
    }
  );

  if (!response.ok && response.status !== 404) {
    const body = await response.json().catch(() => ({}));

    throw new Error(
      body.message || "Could not delete ImageKit file"
    );
  }
}

