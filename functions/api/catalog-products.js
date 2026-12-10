const verifiedAdditionIds = new Set([
  1937, 6194, 6199, 6216, 6221, 6226, 6236, 6241, 6246, 6306, 6311, 6316, 6321, 6326, 6331, 6336, 6341, 6346, 6368, 6373, 6382, 6395, 6404, 6417, 6439, 6444, 6454, 6459, 6469,
].map((sourceId) => "00000000-0000-5c00-8000-" + String(sourceId).padStart(12, "0")));

const identity = (value) => String(value ?? "").trim().toLowerCase();
const isRealProduct = (product) =>
  !/^stage-[01]-[0-2]$/i.test(product.sku ?? "") &&
  !/^staging sample (arrival|sale) [1-3]$/i.test(product.name ?? "");

export async function onRequestGet({ env, request }) {
  const { results } = await env.DB.prepare(
    "SELECT id, details FROM admin_records WHERE kind = 'products' AND json_extract(details, '$.status') = 'active' ORDER BY updated_at DESC, id"
  ).all();
  const products = results.map(({ id, details }) => {
    const { name, sku, category, subcategory, description, description_html, isNew, price, stock, photo_url, photo_url_2, photo_url_3, photo_url_4, video_url, weightPrices, originalPrice, cashPrice, subcategories, categoryMemberships, extraPhotos, displayName } = JSON.parse(details);
    return { id, name, sku, category, subcategory, description, description_html, isNew, price, stock, photo_url, photo_url_2, photo_url_3, photo_url_4, video_url, weightPrices, originalPrice, cashPrice, subcategories, categoryMemberships, extraPhotos, displayName };
  });
  const hostname = new URL(request.url).hostname;
  if (/^[a-z0-9-]+\.skunklaofficial\.pages\.dev$/.test(hostname)) {
    let liveProducts;
    try {
      const live = await fetch("https://skunklaofficial.com/api/catalog-products", {
        redirect: "error",
        headers: { Accept: "application/json" },
      });
      if (!live.ok) throw new Error("Catalog unavailable");
      liveProducts = await live.json();
      if (!Array.isArray(liveProducts)) throw new Error("Unexpected catalog response");
    } catch {
      return Response.json({ error: "The catalog is temporarily unavailable." }, {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const existing = liveProducts.filter(isRealProduct);
    const ids = new Set(existing.map((product) => product.id));
    const skus = new Set(existing.map((product) => identity(product.sku)).filter(Boolean));
    const names = new Set(existing.map((product) => identity(product.name)));
    const additions = products.filter((product) =>
      verifiedAdditionIds.has(product.id) &&
      isRealProduct(product) &&
      !ids.has(product.id) &&
      !skus.has(identity(product.sku)) &&
      !names.has(identity(product.name))
    );
    return Response.json([...existing, ...additions], {
      headers: { "Cache-Control": "no-store" },
    });
  }
  return Response.json(products, { headers: { "Cache-Control": "no-store" } });
}