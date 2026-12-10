import catalogSnapshot from "../../review/catalog-snapshot.js";

export async function onRequestGet({ env, request }) {
  if (/^[a-z0-9-]+\.skunklaofficial\.pages\.dev$/.test(new URL(request.url).hostname)) {
    return Response.json(catalogSnapshot, { headers: { "Cache-Control": "no-store" } });
  }

  const { results } = await env.DB.prepare(
    "SELECT id, details FROM admin_records WHERE kind = 'products' AND json_extract(details, '$.status') = 'active' ORDER BY updated_at DESC, id"
  ).all();
  const products = results.map(({ id, details }) => {
    const { name, sku, category, subcategory, description, description_html, isNew, price, stock, photo_url, photo_url_2, photo_url_3, photo_url_4, video_url, weightPrices, originalPrice, cashPrice, subcategories, categoryMemberships, extraPhotos, displayName } = JSON.parse(details);
    return { id, name, sku, category, subcategory, description, description_html, isNew, price, stock, photo_url, photo_url_2, photo_url_3, photo_url_4, video_url, weightPrices, originalPrice, cashPrice, subcategories, categoryMemberships, extraPhotos, displayName };
  });
  return Response.json(products, { headers: { "Cache-Control": "no-store" } });
}