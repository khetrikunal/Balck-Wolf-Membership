import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SUPABASE_URL = process.env.VITE_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing Supabase credentials. Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const PUBLIC_DIR = path.join(__dirname, "..", "public");
const PRODUCT_FOLDER = "906-CROCODILE-POLYSTER-POLO-20261120T043516Z-1-001";
const PRODUCT_PATH = path.join(PUBLIC_DIR, PRODUCT_FOLDER, "906-CROCODILE-POLYSTER-POLO");

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

async function ensureCategory() {
  const { data, error } = await supabase
    .from("categories")
    .upsert(
      { name: "Polos", slug: "polos", description: "Premium polo shirts", sort_order: 6, is_active: true },
      { onConflict: "slug" }
    )
    .select()
    .single();
  if (error) throw error;
  return data.id;
}

async function createProduct(categoryId: string) {
  const { data, error } = await supabase
    .from("products")
    .insert({
      category_id: categoryId,
      name: "906 Crocodile Polyester Polo",
      slug: "906-crocodile-polyester-polo",
      description: `**Premium crocodile-texture polyester polo** crafted for the modern wardrobe.

*Relaxed fit with structured collar*
*Breathable polyester blend with subtle texture*
*Three colourways: True Navy, Charcoal, Steel Grey*
*Embroidered crocodile logo detail*
*Versatile styling — dress up or down*

Available in sizes S–XXL. Model is 6'1" (185cm) wearing size L.`,
      regular_price: 2499,
      member_price: 1999,
      is_featured: true,
      is_new_arrival: true,
      is_exclusive: false,
      is_customizable: false,
      status: "active",
    })
    .select()
    .single();
  if (error) throw error;
  return data.id;
}

async function uploadImage(filePath: string, storagePath: string) {
  const fileBuffer = fs.readFileSync(filePath);
  const fileName = path.basename(filePath);
  const mimeType = fileName.endsWith(".png") ? "image/png" : fileName.endsWith(".webp") ? "image/webp" : "image/jpeg";

  const { error } = await supabase.storage.from("product-images").upload(storagePath, fileBuffer, {
    contentType: mimeType,
    upsert: true,
  });
  if (error) throw error;
  return storagePath;
}

async function addProductImage(productId: string, storagePath: string, alt: string, sortOrder: number) {
  const { error } = await supabase.from("product_images").insert({
    product_id: productId,
    storage_path: storagePath,
    alt,
    sort_order: sortOrder,
  });
  if (error) throw error;
}

async function addVariant(productId: string, size: string, color: string, stock: number) {
  const { error } = await supabase.from("product_variants").insert({
    product_id: productId,
    size,
    color,
    stock,
    low_stock_threshold: 5,
    is_active: true,
    price_override: null,
    member_price_override: null,
  });
  if (error) throw error;
}

async function main() {
  console.log("🚀 Starting product seeding...");

  const categoryId = await ensureCategory();
  console.log("✅ Category ready:", categoryId);

  const productId = await createProduct(categoryId);
  console.log("✅ Product created:", productId);

  const colors = [
    { name: "TRUE NAVY", folder: "TRUE NAVY", images: ["IMG_20260924_192608.jpg.jpeg", "IMG_20260924_192619.jpg.jpeg", "IMG_20260924_192634.jpg.jpeg", "IMG_20260924_192642.jpg.jpeg", "pic 2.jpeg"] },
    { name: "CHARCOAL", folder: "CHARCOAL", images: ["IMG_20260804_173254.jpg.jpeg", "IMG_20260804_173305.jpg.jpeg", "IMG_20260804_173318.jpg.jpeg", "IMG_20260804_173330.jpg.jpeg", "pic 3.jpeg"] },
    { name: "STEEL GREY", folder: "STEEL GREY", images: ["IMG_20260804_173339.jpg.jpeg", "IMG_20260804_173349.jpg.jpeg", "IMG_20260804_173357.jpg.jpeg", "IMG_20260804_173403.jpg.jpeg", "IMG_20260804_173409.jpg.jpeg"] },
  ];

  const catalogImages = [
    { file: "906-CROCODILE-POLYSTER-POLO-CATALOGUE.jpeg", alt: "906 Crocodile Polyester Polo - Catalogue view" },
    { file: "CHARCOAL-906-CROCODILE-POLYSTER-POLO.jpeg", alt: "Charcoal colourway" },
    { file: "NAVY-906-CROCODILE-POLYSTER-POLO.jpeg", alt: "True Navy colourway" },
    { file: "STEELGREY-906-CROCODILE-POLYSTER-POLO.jpeg", alt: "Steel Grey colourway" },
    { file: "pic 4.jpeg", alt: "Product detail" },
  ];

  let sortOrder = 0;

  for (const color of colors) {
    for (const imgFile of color.images) {
      const filePath = path.join(PRODUCT_PATH, color.folder, imgFile);
      if (!fs.existsSync(filePath)) {
        console.warn(`⚠️  File not found: ${filePath}`);
        continue;
      }
      const ext = path.extname(imgFile).toLowerCase();
      const storagePath = `${productId}/${color.name.toLowerCase().replace(" ", "-")}-${sortOrder}${ext}`;
      await uploadImage(filePath, storagePath);
      await addProductImage(productId, storagePath, `${color.name} - View ${sortOrder + 1}`, sortOrder);
      console.log(`  📸 Uploaded: ${color.name} - ${imgFile}`);
      sortOrder++;
    }
  }

  for (const catImg of catalogImages) {
    const filePath = path.join(PRODUCT_PATH, catImg.file);
    if (!fs.existsSync(filePath)) {
      console.warn(`⚠️  Catalog file not found: ${filePath}`);
      continue;
    }
    const ext = path.extname(catImg.file).toLowerCase();
    const storagePath = `${productId}/catalog-${sortOrder}${ext}`;
    await uploadImage(filePath, storagePath);
    await addProductImage(productId, storagePath, catImg.alt, sortOrder);
    console.log(`  📸 Uploaded catalog: ${catImg.file}`);
    sortOrder++;
  }

  const sizes = ["S", "M", "L", "XL", "XXL"];
  for (const color of colors) {
    for (const size of sizes) {
      await addVariant(productId, size, color.name, 10);
    }
  }
  console.log("✅ Variants created for all colors and sizes");

  console.log("\n🎉 Seeding complete! Product ID:", productId);
  console.log("   View at: /product/906-crocodile-polyester-polo");
}

main().catch((e) => {
  console.error("❌ Error:", e);
  process.exit(1);
});