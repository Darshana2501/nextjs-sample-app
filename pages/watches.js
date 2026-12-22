import Head from "next/head";

export default function Watches() {
  return (
    <>
      <Head>
        <title>Students World | Watches & Eyewear</title>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1"
        />
      </Head>

      <main
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100%",
          overflow: "hidden",
          margin: 0,
          padding: 0
        }}
      >
        <iframe
          src="/api/watches-html"
          title="Students World Watches"
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            border: "none"
          }}
        />
      </main>
    </>
  );
}


