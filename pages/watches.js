
import fs from "fs";
import path from "path";

export default function Watches({ html }) {
  return (
    <div
      style={{ width: "100%", minHeight: "100vh" }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export async function getStaticProps() {
  const filePath = path.join(
    process.cwd(),
    "views",
    "watches.html"
  );

  const html = fs.readFileSync(filePath, "utf8");

  return {
    props: { html },
  };
}

