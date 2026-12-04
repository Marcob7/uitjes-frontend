// Isolated test API: only published fixture records are returned.
import http from "node:http";
const records = [
  { id: 1, slug: "t-stokpaardje", title: "'t Stokpaardje", city: "alkmaar", kind: "food_drink", category: "Eten & drinken", address: "Vrouwenstraat 1", description: "Restaurant aan de Vrouwenstraat 1 in Alkmaar.", is_free: false, tags: [], start_at: null, end_at: null },
  { id: 2, slug: "testmuseum", title: "Testmuseum", city: "alkmaar", kind: "activity", category: "Museum", tags: ["gezin"], is_free: true, start_at: null, end_at: null },
];
http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost:3199");
  res.setHeader("Content-Type", "application/json");
  if (url.pathname === "/api/city-content/") {
    const city = url.searchParams.get("city");
    if (city === "amersfoort") { res.writeHead(503).end('{}'); return; }
    res.end(JSON.stringify({ results: records.filter((record) => record.city === city), has_more: false }));
    return;
  }
  const match = url.pathname.match(/^\/api\/events\/by-slug\/([^/]+)\/$/);
  const record = match && records.find((item) => item.slug === match[1]);
  if (record) { res.end(JSON.stringify(record)); return; }
  res.writeHead(404).end('{}');
}).listen(3199, "localhost");
