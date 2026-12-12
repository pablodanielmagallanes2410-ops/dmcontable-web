// Tipo de cambio: cierre SBS publicado por el BCRP (series PD04639PD compra y PD04640PD venta).
// SUNAT toma como tipo de cambio de cada día la cotización de cierre SBS del día anterior.
const MES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, set: 9, sep: 9, oct: 10, nov: 11, dic: 12 };
const iso = d => d.toISOString().slice(0, 10);

export default async () => {
  const lima = new Date(Date.now() - 5 * 3600e3);
  const url = `https://estadisticas.bcrp.gob.pe/estadisticas/series/api/PD04639PD-PD04640PD/json/${iso(new Date(lima - 20 * 864e5))}/${iso(lima)}`;
  try {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; dmcontable-web)" } });
    const txt = (await r.text()).replace(/^﻿/, "").trim();
    const j = JSON.parse(txt);
    const rows = (j.periods || []).map(p => {
      const m = /^(\d{1,2})\.([A-Za-zé]{3})\.(\d{2})$/.exec(String(p.name).trim());
      const c = parseFloat(p.values && p.values[0]), v = parseFloat(p.values && p.values[1]);
      if (!m || !MES[m[2].toLowerCase()] || !(c > 2 && c < 6) || !(v > 2 && v < 6)) return null;
      return { fecha: `20${m[3]}-${String(MES[m[2].toLowerCase()]).padStart(2, "0")}-${m[1].padStart(2, "0")}`, compra: c, venta: v };
    }).filter(Boolean);
    if (!rows.length) throw new Error("sin datos");
    const last = rows[rows.length - 1];
    return new Response(JSON.stringify({ ...last, fuente: "BCRP - TC Sistema bancario SBS" }), {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=900",
        "netlify-cdn-cache-control": "public, durable, s-maxage=3600, stale-while-revalidate=86400"
      }
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: "no disponible" }), { status: 502, headers: { "content-type": "application/json", "cache-control": "no-store" } });
  }
};
