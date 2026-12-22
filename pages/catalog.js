
import { useState, useEffect, useRef } from "react";
import { upload } from "@imagekit/next";

const createEmptyShoppingItem = () => ({
  name: "",
  price: "",
  image: "",
  sponsored: false,
});

export default function Catalog() {
  const [products, setProducts] = useState([]);

  // ORIGINAL CATALOG STATE
  const [editingId, setEditingId] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    category: "",
    description: "",
    price: "",
    stock: "",
    image: "",
    collection: "both",
  });

  // SHOPPING CARD STATE
  const [shoppingEditingId, setShoppingEditingId] = useState(null);
  const [shoppingLoading, setShoppingLoading] = useState(false);

  const shoppingFormRef = useRef(null);

  const [shoppingForm, setShoppingForm] = useState({
    sectionTitle: "Keep shopping for bed pillows & pillow covers",
    items: Array.from({ length: 4 }, createEmptyShoppingItem),
  });

  const [shoppingImageFiles, setShoppingImageFiles] = useState(
    Array(4).fill(null)
  );

  const [shoppingPreviews, setShoppingPreviews] = useState(
    Array(4).fill("")
  );

  // FETCH PRODUCTS
  const fetchProducts = async () => {
    const res = await fetch("/api/products");
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Failed to load products");
    }

    setProducts(Array.isArray(data) ? data : data.products || []);
  };

  useEffect(() => {
    fetchProducts().catch(console.error);
  }, []);

  // ORIGINAL FORM INPUT CHANGE
  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // ORIGINAL IMAGE SELECT
  const handleImage = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      return;
    }

    if (preview.startsWith("blob:")) {
      URL.revokeObjectURL(preview);
    }

    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  // COMMON IMAGEKIT UPLOAD
  const uploadProductImage = async (file) => {
    const authResponse = await fetch("/api/imagekit/auth", {
      method: "GET",
      cache: "no-store",
    });

    const authText = await authResponse.text();
    let authResult;

    try {
      authResult = JSON.parse(authText);
    } catch {
      throw new Error(
        "Authentication API did not return valid JSON. Check /api/imagekit/auth"
      );
    }

    if (!authResponse.ok) {
      throw new Error(
        authResult.message ||
          `ImageKit authentication failed: ${authResponse.status}`
      );
    }

    if (authResult.success === false) {
      throw new Error(
        authResult.message || "ImageKit authentication failed"
      );
    }

    const auth = authResult.data || authResult;

    if (
      !auth.token ||
      !auth.signature ||
      !auth.expire ||
      !auth.publicKey
    ) {
      throw new Error("ImageKit authentication details are incomplete");
    }

    const result = await upload({
      file,
      fileName: file.name,
      publicKey: auth.publicKey,
      token: auth.token,
      expire: auth.expire,
      signature: auth.signature,
      useUniqueFileName: true,
    });

    if (!result || !result.url) {
      throw new Error("ImageKit did not return an image URL");
    }

    return result.url;
  };

  // ORIGINAL IMAGE UPLOAD
  const uploadImage = async () => {
    if (!imageFile) {
      return form.image;
    }

    return uploadProductImage(imageFile);
  };

  // ORIGINAL SAVE OR UPDATE PRODUCT
  const handleSave = async (e) => {
    e.preventDefault();

    const isEditing = Boolean(editingId);

    try {
      setLoading(true);

      const image = await uploadImage();

      if (!image) {
        throw new Error("Please select a product image");
      }

      const productData = {
        ...form,
        image,
        price: Number(form.price),
        stock: Number(form.stock || 0),
        collection: form.collection || "both",
        cardType: "catalog",
      };

      const response = await fetch(
        editingId
          ? `/api/products/${editingId}`
          : "/api/products",
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(productData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save product");
      }

      await fetchProducts();
      resetForm();

      alert(
        isEditing
          ? "Product updated successfully!"
          : "Product saved successfully!"
      );
    } catch (error) {
      console.error("Product save error:", error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  // ORIGINAL EDIT PRODUCT
  const handleEdit = (product) => {
    setEditingId(product._id);

    setForm({
      name: product.name || "",
      category: product.category || "",
      description: product.description || "",
      price: product.price ?? "",
      stock: product.stock ?? "",
      image: product.image || "",
      collection: product.collection || "both",
    });

    setImageFile(null);
    setPreview(product.image || "");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ORIGINAL RESET FORM
  const resetForm = () => {
    if (preview.startsWith("blob:")) {
      URL.revokeObjectURL(preview);
    }

    setEditingId(null);
    setImageFile(null);
    setPreview("");

    setForm({
      name: "",
      category: "",
      description: "",
      price: "",
      stock: "",
      image: "",
      collection: "both",
    });
  };

  // SHOPPING SECTION TITLE CHANGE
  const handleShoppingTitleChange = (e) => {
    setShoppingForm((prev) => ({
      ...prev,
      sectionTitle: e.target.value,
    }));
  };

  // CHANGE INDIVIDUAL PRODUCT ATTRIBUTES
  const handleShoppingItemChange = (index, e) => {
    const { name, value, type, checked } = e.target;

    setShoppingForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index
          ? {
              ...item,
              [name]: type === "checkbox" ? checked : value,
            }
          : item
      ),
    }));
  };

  // SELECT INDIVIDUAL PRODUCT IMAGE
  const handleShoppingImage = (index, e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please select an image file");
      return;
    }

    setShoppingPreviews((prev) => {
      if (prev[index]?.startsWith("blob:")) {
        URL.revokeObjectURL(prev[index]);
      }

      const updated = [...prev];
      updated[index] = URL.createObjectURL(file);
      return updated;
    });

    setShoppingImageFiles((prev) => {
      const updated = [...prev];
      updated[index] = file;
      return updated;
    });
  };

  // UPLOAD ALL FOUR IMAGES
  const uploadShoppingImages = async () => {
    const uploadedItems = await Promise.all(
      shoppingForm.items.map(async (item, index) => {
        let image = item.image;

        if (shoppingImageFiles[index]) {
          image = await uploadProductImage(shoppingImageFiles[index]);
        }

        if (!image) {
          throw new Error(`Please upload image ${index + 1}`);
        }

        if (!item.name.trim()) {
          throw new Error(`Please enter product name ${index + 1}`);
        }

        if (item.price === "" || Number(item.price) < 0) {
          throw new Error(
            `Please enter a valid price for product ${index + 1}`
          );
        }

        return {
          name: item.name.trim(),
          price: Number(item.price),
          image,
          sponsored: Boolean(item.sponsored),
        };
      })
    );

    return uploadedItems;
  };

  // SAVE OR UPDATE ONE SHOPPING CARD
  const handleShoppingSave = async (e) => {
    e.preventDefault();

    const isEditing = Boolean(shoppingEditingId);

    try {
      setShoppingLoading(true);

      const items = await uploadShoppingImages();

      const productData = {
        name: shoppingForm.sectionTitle,
        category: "",
        description: "",
        price: 0,
        stock: 0,
        image: items[0].image,
        sectionTitle: shoppingForm.sectionTitle,
        items,
        cardType: "shopping",
      };

      const response = await fetch(
        shoppingEditingId
          ? `/api/products/${shoppingEditingId}`
          : "/api/products",
        {
          method: shoppingEditingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(productData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save shopping card");
      }

      await fetchProducts();
      resetShoppingForm();

      alert(
        isEditing
          ? "Shopping card updated successfully!"
          : "Shopping card saved successfully!"
      );
    } catch (error) {
      console.error("Shopping card save error:", error);
      alert(error.message);
    } finally {
      setShoppingLoading(false);
    }
  };

  // EDIT SHOPPING CARD - SCROLL TO SECOND FORM
  const handleShoppingEdit = (product) => {
    const oldItems =
      Array.isArray(product.items) && product.items.length
        ? product.items
        : [];

    const items = Array.from({ length: 4 }, (_, index) => {
      const item = oldItems[index];

      return item
        ? {
            name: item.name || "",
            price: item.price ?? "",
            image: item.image || "",
            sponsored: Boolean(item.sponsored),
          }
        : createEmptyShoppingItem();
    });

    setShoppingEditingId(product._id);

    setShoppingForm({
      sectionTitle: product.sectionTitle || "",
      items,
    });

    setShoppingImageFiles(Array(4).fill(null));
    setShoppingPreviews(items.map((item) => item.image || ""));

    setTimeout(() => {
      shoppingFormRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  };

  // RESET SHOPPING FORM
  const resetShoppingForm = () => {
    shoppingPreviews.forEach((image) => {
      if (image.startsWith("blob:")) {
        URL.revokeObjectURL(image);
      }
    });

    setShoppingEditingId(null);

    setShoppingForm({
      sectionTitle: "Keep shopping for bed pillows & pillow covers",
      items: Array.from({ length: 4 }, createEmptyShoppingItem),
    });

    setShoppingImageFiles(Array(4).fill(null));
    setShoppingPreviews(Array(4).fill(""));
  };

  // PRICE FORMAT
  const formatPrice = (price) => {
    const amount = Number(price || 0).toFixed(2);
    const [whole, decimal] = amount.split(".");

    return {
      whole: Number(whole).toLocaleString("en-IN"),
      decimal,
    };
  };

  // SEPARATE PRODUCTS
  const catalogProducts = products.filter(
    (product) => product.cardType !== "shopping"
  );

  const shoppingProducts = products.filter(
    (product) => product.cardType === "shopping"
  );

  return (
    <div className="catalog">
      <b>Product Catalog</b>

      {/* FIRST FORM - ORIGINAL PRODUCT CATALOG */}

      <div className="form-card">
        <b>{editingId ? "Edit Product" : "Add New Product"}</b>

        <form onSubmit={handleSave}>
          <label>Upload Product Image</label>

          <input
            type="file"
            accept="image/*"
            onChange={handleImage}
          />

          {preview && (
            <img
              src={preview}
              className="preview"
              alt="Product Preview"
            />
          )}

          <label>Product Name</label>

          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Enter product name"
            required
          />

          <label>Category</label>

          <input
            type="text"
            name="category"
            value={form.category}
            onChange={handleChange}
            placeholder="Enter category"
          />

          <label>Collection</label>

          <select
            name="collection"
            value={form.collection}
            onChange={handleChange}
            required
          >
            <option value="forHer">For Her</option>
            <option value="forHim">For Him</option>
            <option value="both">Both</option>
          </select>

          <label>Description</label>

          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Enter description"
          />

          <label>Price</label>

          <input
            type="number"
            name="price"
            value={form.price}
            onChange={handleChange}
            placeholder="Enter price"
            min="0"
            step="0.01"
            required
          />

          <label>Stock Quantity</label>

          <input
            type="number"
            name="stock"
            value={form.stock}
            onChange={handleChange}
            placeholder="Enter quantity"
            min="0"
          />

          <div className="buttons">
            <button type="submit" disabled={loading}>
              {loading
                ? "Uploading and Saving..."
                : editingId
                ? "Update Product"
                : "Save Product"}
            </button>

            {editingId && (
              <button
                type="button"
                className="cancel"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* FIRST FORM - ORIGINAL CATALOG CARDS */}

      <h2>All Products ({catalogProducts.length})</h2>

      <div className="product-grid">
        {catalogProducts.map((product) => (
          <article className="product-card" key={product._id}>
            <div className="media-wrap">
              <div className="image-frame">
                <img
                  className="product-image"
                  src={product.image}
                  alt={product.name}
                />

                <button
                  className="edit-btn"
                  type="button"
                  onClick={() => handleEdit(product)}
                >
                  <span>Edit</span>
                </button>
              </div>
            </div>

            <div className="card-body">
              <span className="category-badge">
                {product.category || "Uncategorized"}
              </span>

              <h3 className="product-name">{product.name}</h3>

              <p className="product-description">
                {product.description}
              </p>

              <div className="card-footer">
                <div className="price-block">
                  <span className="price-currency">₹</span>

                  <span className="price-whole">
                    {Number(product.price || 0).toLocaleString("en-IN", {
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>

                <div className="stock-pill">
                  <span className="stock-dot"></span>

                  <span>
                    {Number(product.stock) > 0
                      ? `In Stock · ${product.stock} left`
                      : "Out of Stock"}
                  </span>
                </div>
              </div>
            </div>
          </article>
        ))}

        {catalogProducts.length === 0 && (
          <p>No catalog products available.</p>
        )}
      </div>

      {/* SECOND FORM - FOUR PRODUCTS */}

      <div className="shopping-form-card" ref={shoppingFormRef}>
        <b>
          {shoppingEditingId
            ? "Edit Shopping Card"
            : "Create Shopping Card"}
        </b>

        <form onSubmit={handleShoppingSave}>
          <label>Section Heading</label>

          <input
            type="text"
            value={shoppingForm.sectionTitle}
            onChange={handleShoppingTitleChange}
            placeholder="Enter section heading"
            required
          />

          {shoppingForm.items.map((item, index) => (
            <div className="shopping-item-form" key={index}>
              <h3>Product {index + 1}</h3>

              <label>Upload Product Image {index + 1}</label>

              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleShoppingImage(index, e)}
                required={!item.image}
              />

              {shoppingPreviews[index] && (
                <img
                  src={shoppingPreviews[index]}
                  className="shopping-preview"
                  alt={`Product ${index + 1} preview`}
                />
              )}

              <label>Product Name</label>

              <input
                type="text"
                name="name"
                value={item.name}
                onChange={(e) => handleShoppingItemChange(index, e)}
                placeholder="Enter product name"
                required
              />

              <label>Sponsored</label>

              <div className="shopping-checkbox">
                <input
                  type="checkbox"
                  name="sponsored"
                  checked={item.sponsored}
                  onChange={(e) => handleShoppingItemChange(index, e)}
                />

                <span>Show Sponsored label</span>
              </div>

              <label>Price (₹)</label>

              <input
                type="number"
                name="price"
                value={item.price}
                onChange={(e) => handleShoppingItemChange(index, e)}
                placeholder="Enter product price"
                min="0"
                step="0.01"
                required
              />
            </div>
          ))}

          <div className="buttons">
            <button type="submit" disabled={shoppingLoading}>
              {shoppingLoading
                ? "Uploading Four Images and Saving..."
                : shoppingEditingId
                ? "Update Shopping Card"
                : "Save Shopping Card"}
            </button>

            {shoppingEditingId && (
              <button
                type="button"
                className="cancel"
                onClick={resetShoppingForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* SECOND DISPLAY - ONE CARD WITH FOUR PRODUCTS */}

      {shoppingProducts.map((product) => {
        const items =
          Array.isArray(product.items) && product.items.length
            ? product.items
            : [
                {
                  name: product.name,
                  price: product.price,
                  image: product.image,
                  sponsored: product.sponsored,
                },
              ];

        return (
          <div className="shopping-section" key={product._id}>
            <div className="shopping-heading">
              <h2>{product.sectionTitle}</h2>

              <button
                type="button"
                className="shopping-card-edit"
                onClick={() => handleShoppingEdit(product)}
              >
                Edit Card
              </button>
            </div>

            <div className="shopping-grid">
              {items.map((item, index) => {
                const price = formatPrice(item.price);

                return (
                  <article
                    className="shopping-card"
                    key={`${product._id}-${index}`}
                  >
                    <div className="shopping-image-frame">
                      <img src={item.image} alt={item.name} />
                    </div>

                    <div className="shopping-card-body">
                      {item.sponsored && (
                        <div className="sponsored-label">
                          Sponsored
                          <span>i</span>
                        </div>
                      )}

                      <h3 title={item.name}>{item.name}</h3>

                      <div className="shopping-price">
                        <span>₹</span>
                        <strong>{price.whole}</strong>
                        <sup>{price.decimal}</sup>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        );
      })}

      {shoppingProducts.length === 0 && (
        <p className="empty-message">
          No shopping cards added yet.
        </p>
      )}

      {/* CSS */}

      <style jsx>{`
        .catalog {
          padding: 30px;
          background: #f4f4f4;
          min-height: 100vh;
          color: #222;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        b {
          display: block;
          text-align: center;
          margin-bottom: 30px;
        }

        /* ORIGINAL FORM */

        .form-card {
          max-width: 600px;
          margin: 0 auto 40px;
          background: white;
          padding: 25px;
          border-radius: 8px;
          box-shadow: 0 2px 8px #0002;
        }

        label {
          display: block;
          margin: 15px 0 7px;
          font-weight: 600;
        }

        input:not([type="checkbox"]),
        textarea,
        select {
          width: 100%;
          padding: 11px;
          border: 1px solid #ccc;
          border-radius: 5px;
          box-sizing: border-box;
          font-size: 15px;
        }

        select {
          background: white;
        }

        textarea {
          min-height: 90px;
          resize: vertical;
        }

        .preview,
        .shopping-preview {
          width: 130px;
          height: 130px;
          object-fit: contain;
          margin-top: 10px;
        }

        .buttons {
          display: flex;
          gap: 10px;
          margin-top: 20px;
        }

        .buttons button {
          background: #ff9900;
          color: white;
          border: none;
          padding: 12px 20px;
          border-radius: 5px;
          cursor: pointer;
        }

        .buttons button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .buttons .cancel {
          background: #555;
        }

        /* ORIGINAL CATALOG GRID */

        .product-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
          gap: 24px;
          margin-top: 20px;
          align-items: stretch;
        }

        .product-card {
          position: relative;
          width: 100%;
          background: #ffffff;
          border-radius: 22px;
          border: 1px solid rgba(24, 24, 27, 0.08);
          box-shadow:
            0 14px 34px -10px rgba(24, 24, 27, 0.09),
            0 2px 8px -2px rgba(24, 24, 27, 0.04);
          overflow: hidden;
          transition:
            transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
            box-shadow 0.28s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .product-card:hover {
          transform: translateY(-4px);
          box-shadow:
            0 20px 42px -12px rgba(24, 24, 27, 0.13),
            0 4px 12px -2px rgba(24, 24, 27, 0.05);
        }

        .media-wrap {
          position: relative;
          padding: 10px 10px 0;
        }

        .image-frame {
          position: relative;
          width: 100%;
          aspect-ratio: 4 / 3;
          border-radius: 14px;
          overflow: hidden;
          background: #F5F3EF;
        }

        .product-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .product-card:hover .product-image {
          transform: scale(1.035);
        }

        .edit-btn {
          position: absolute;
          top: 12px;
          right: 12px;
          z-index: 2;
          display: inline-flex;
          align-items: center;
          height: 34px;
          padding: 0 12px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.85);
          background: rgba(255, 255, 255, 0.86);
          backdrop-filter: blur(12px);
          color: #18181B;
          font-size: 12.5px;
          font-weight: 600;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(24, 24, 27, 0.1);
        }

        .edit-btn:hover {
          background: #18181B;
          color: #fff;
        }

        .card-body {
          padding: 18px 20px 20px;
        }

        .category-badge {
          display: inline-flex;
          align-items: center;
          padding: 4px 10px;
          border-radius: 999px;
          background: #F4F2EE;
          color: #57534E;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          margin-bottom: 10px;
          overflow-wrap: anywhere;
        }

        .product-name {
          font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
          font-size: 20px;
          font-weight: 700;
          line-height: 1.25;
          color: #18181B;
          margin: 0 0 8px;
          overflow-wrap: anywhere;
        }

        .product-description {
          font-size: 13.5px;
          line-height: 1.55;
          color: #52525B;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          overflow-wrap: anywhere;
          min-height: 42px;
        }

        .card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: 18px;
          padding-top: 15px;
          border-top: 1px solid #F1F0ED;
        }

        .price-block {
          display: flex;
          align-items: baseline;
          gap: 2px;
          font-variant-numeric: tabular-nums;
          color: #18181B;
          min-width: 0;
        }

        .price-currency {
          font-size: 15px;
          font-weight: 600;
          color: #52525B;
        }

        .price-whole {
          font-size: 23px;
          font-weight: 700;
          line-height: 1;
          overflow-wrap: anywhere;
        }

        .stock-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 10px;
          border-radius: 999px;
          background: #ECFDF5;
          border: 1px solid rgba(16, 185, 129, 0.18);
          color: #065F46;
          font-size: 12px;
          font-weight: 600;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .stock-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #10B981;
          box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
          flex-shrink: 0;
        }

        /* SECOND FORM */

        .shopping-form-card {
          max-width: 600px;
          margin: 50px auto 40px;
          padding: 25px;
          background: white;
          border-radius: 10px;
          box-shadow: 0 2px 8px #0002;
          scroll-margin-top: 20px;
        }

        .shopping-form-card h2 {
          margin-top: 0;
        }

        .shopping-item-form {
          padding: 18px;
          margin-top: 22px;
          background: #f8f8f8;
          border: 1px solid #e5e5e5;
          border-radius: 10px;
        }

        .shopping-item-form h3 {
          margin: 0;
          color: #222;
        }

        .shopping-checkbox {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 8px;
        }

        .shopping-checkbox input {
          width: 17px;
          height: 17px;
          cursor: pointer;
        }

        .shopping-checkbox span {
          font-size: 14px;
        }

        /* ONE SHOPPING CARD WITH FOUR PRODUCTS */

        .shopping-section {
          max-width: 400px;
          margin: 30px auto 40px;
          padding: 15px;
          background: white;
          border: 1px solid #ddd;
          border-radius: 16px;
          box-shadow: 0 2px 8px #0001;
        }

        .shopping-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 15px;
        }

        .shopping-heading h2 {
          margin: 0;
          font-size: 20px;
          line-height: 1.3;
          font-weight: 700;
          color: #111;
        }

        .shopping-card-edit {
          flex-shrink: 0;
          padding: 7px 13px;
          border: 1px solid #ddd;
          border-radius: 20px;
          background: white;
          cursor: pointer;
          font-size: 12px;
        }

        .shopping-card-edit:hover {
          background: #222;
          color: white;
        }

        .shopping-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .shopping-card {
          min-width: 0;
          max-width: 260px;
          padding: 8px;
          background: #fff;
          border: 1px solid #eee;
          border-radius: 14px;
          overflow: hidden;
        }

        .shopping-image-frame {
          width: 100%;
          aspect-ratio: 4 / 3;
          overflow: hidden;
          background: #f5f3ef;
          border-radius: 10px;
        }

        .shopping-image-frame img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          display: block;
        }

        .shopping-card-body {
          padding: 9px 5px 5px;
        }

        .sponsored-label {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          margin-bottom: 5px;
          color: #222;
        }

        .sponsored-label span {
          width: 13px;
          height: 13px;
          display: inline-flex;
          justify-content: center;
          align-items: center;
          border-radius: 50%;
          background: #333;
          color: white;
          font-size: 9px;
        }

        .shopping-card-body h3 {
          margin: 0 0 8px;
          font-size: 14px;
          font-weight: 600;
          color: #18181b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .shopping-price {
          display: inline-flex;
          align-items: flex-start;
          gap: 2px;
          white-space: nowrap;
          flex-wrap: nowrap;
          color: #18181b;
          font-variant-numeric: tabular-nums;
        }

        .shopping-price > span {
          font-size: 14px;
          margin-top: 3px;
        }

        .shopping-price strong {
          font-size: 21px;
          font-weight: 700;
          line-height: 1.1;
        }

        .shopping-price sup {
          font-size: 11px;
          line-height: 1;
          margin-top: 2px;
          flex-shrink: 0;
        }

        .empty-message {
          text-align: center;
          padding: 25px;
          color: #666;
        }

        /* RESPONSIVE */

        @media (max-width: 600px) {
          .catalog {
            padding: 15px;
          }

          .product-grid {
            grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
            gap: 16px;
          }

          .shopping-section {
            padding: 12px;
          }

          .shopping-heading h2 {
            font-size: 19px;
          }

          .shopping-grid {
            gap: 9px;
          }

          .shopping-card {
            padding: 7px;
          }

          .shopping-card-body h3 {
            font-size: 14px;
          }

          .shopping-price strong {
            font-size: 21px;
          }
        }

        @media (max-width: 400px) {
          .product-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}





