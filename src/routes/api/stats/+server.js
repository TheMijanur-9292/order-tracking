import { json } from '@sveltejs/kit';
import { query, getCachedData, setCachedData, serverError, getKolkataMonthYear, getIncomePerOrder, getKolkataDateString } from '$lib/server/db.js';

export async function GET({ url }) {
  try {
    const monthYear = url.searchParams.get('month_year') || getKolkataMonthYear();
    const cacheKey = `stats_${monthYear}`;

    const cached = getCachedData(cacheKey);
    if (cached) {
      return json(cached, { headers: { 'Cache-Control': 'no-store' } });
    }

    const todayStr = getKolkataDateString();
    const dayStartIso = new Date(`${todayStr}T00:00:00+05:30`).toISOString();
    const dayEndIso = new Date(Date.parse(dayStartIso) + 24 * 60 * 60 * 1000).toISOString();

    const [rows, incomePerOrder] = await Promise.all([
      query(`
        SELECT 
          (SELECT COUNT(*) FROM zones WHERE COALESCE(is_visible, true) = true) as total_zones,
          (SELECT COUNT(*) FROM restaurants r JOIN zones z ON r.zone_id = z.id WHERE COALESCE(z.is_visible, true) = true) as total_restaurants,
          (SELECT COUNT(*) FROM orders o JOIN restaurants r ON o.restaurant_id = r.id JOIN zones z ON r.zone_id = z.id WHERE o.month_year = ? AND o.status = 'Ordered' AND COALESCE(z.is_visible, true) = true) as total_ordered,
          (SELECT COUNT(*) FROM orders o JOIN restaurants r ON o.restaurant_id = r.id JOIN zones z ON r.zone_id = z.id WHERE o.status = 'Ordered' AND o.ordered_at >= ? AND o.ordered_at < ? AND COALESCE(z.is_visible, true) = true) as today_ordered
      `, [monthYear, dayStartIso, dayEndIso]),
      getIncomePerOrder()
    ]);

    const statRow = rows[0] || {};
    const totalZones = parseInt(statRow.total_zones || 0, 10);
    const totalRest = parseInt(statRow.total_restaurants || 0, 10);
    const totalOrdered = parseInt(statRow.total_ordered || 0, 10);
    const todayOrdered = parseInt(statRow.today_ordered || 0, 10);
    const totalPending = totalRest - totalOrdered;
    const rate = Number(incomePerOrder || 130);

    const resPayload = {
      success: true,
      month_year: monthYear,
      total_zones: totalZones,
      total_restaurants: totalRest,
      total_ordered: totalOrdered,
      today_ordered: todayOrdered,
      total_pending: totalPending < 0 ? 0 : totalPending,
      income_per_order: rate,
      total_income: totalOrdered * rate,
      today_income: todayOrdered * rate,
      potential_income: Math.max(0, totalPending) * rate,
      projected_max_income: totalRest * rate
    };

    setCachedData(cacheKey, resPayload, 60000);
    return json(resPayload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return serverError(err, '/api/stats');
  }
}
