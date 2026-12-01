import { json } from '@sveltejs/kit';
import { query, getCachedData, setCachedData, verifySession, serverError, getKolkataMonthYear, isAdminRequest, getKolkataDateString, getIncomePerOrder } from '$lib/server/db.js';
import { maskPhone, areaOnly } from '$lib/server/privacy.js';

export async function GET({ url, cookies }) {
  try {
    const sessionToken = cookies.get('zomswi_admin_session');
    const isAdmin = Boolean(sessionToken && verifySession(sessionToken));

    const monthYear = url.searchParams.get('month_year') || getKolkataMonthYear();
    const zone_id = url.searchParams.get('zone_id') || 'all';
    const includeHidden = isAdmin && url.searchParams.get('include_hidden') === 'true';

    const cacheKey = `bootstrap_${monthYear}_${zone_id}_${isAdmin ? 'adm' : 'pub'}_${includeHidden ? 'allz' : 'visz'}`;
    const cached = getCachedData(cacheKey);
    if (cached) {
      return json(cached, { headers: { 'Cache-Control': 'no-store' } });
    }

    const todayStr = getKolkataDateString();
    const dayStartIso = new Date(`${todayStr}T00:00:00+05:30`).toISOString();
    const dayEndIso = new Date(Date.parse(dayStartIso) + 24 * 60 * 60 * 1000).toISOString();

    // 1. Zones query
    const zonesWhereClause = includeHidden ? '' : 'WHERE COALESCE(z.is_visible, true) = true';
    const zonesPromise = query(`
      SELECT z.*, 
        COUNT(DISTINCT r.id) as total_restaurants,
        COUNT(DISTINCT CASE WHEN o.status = 'Ordered' THEN r.id END) as ordered_count
      FROM zones z
      LEFT JOIN restaurants r ON r.zone_id = z.id
      LEFT JOIN orders o ON o.restaurant_id = r.id AND o.month_year = ?
      ${zonesWhereClause}
      GROUP BY z.id, z.name, z.description, z.is_visible, z.created_at
      ORDER BY z.id ASC
    `, [monthYear]);

    // 2. Stats query with today orders
    const statsPromise = query(`
      SELECT 
        (SELECT COUNT(*) FROM zones WHERE COALESCE(is_visible, true) = true) as total_zones,
        (SELECT COUNT(*) FROM restaurants r JOIN zones z ON r.zone_id = z.id WHERE COALESCE(z.is_visible, true) = true) as total_restaurants,
        (SELECT COUNT(*) FROM orders o JOIN restaurants r ON o.restaurant_id = r.id JOIN zones z ON r.zone_id = z.id WHERE o.month_year = ? AND o.status = 'Ordered' AND COALESCE(z.is_visible, true) = true) as total_ordered,
        (SELECT COUNT(*) FROM orders o JOIN restaurants r ON o.restaurant_id = r.id JOIN zones z ON r.zone_id = z.id WHERE o.status = 'Ordered' AND o.ordered_at >= ? AND o.ordered_at < ? AND COALESCE(z.is_visible, true) = true) as today_ordered
    `, [monthYear, dayStartIso, dayEndIso]);

    // 3. Restaurants query
    let restSql = `
      SELECT 
        r.*, 
        z.name as zone_name,
        z.is_visible as zone_is_visible,
        COALESCE(o.status, 'Pending') as order_status,
        o.platform_used,
        o.time_slot,
        o.notes,
        o.receiver_id,
        o.receiver_name,
        o.receiver_address,
        o.receiver_phone,
        o.ordered_at
      FROM restaurants r
      JOIN zones z ON r.zone_id = z.id
      LEFT JOIN orders o ON o.restaurant_id = r.id AND o.month_year = ?
      WHERE 1=1
    `;
    const restParams = [monthYear];
    if (!includeHidden) {
      restSql += ` AND COALESCE(z.is_visible, true) = true`;
    }
    if (zone_id && zone_id !== 'all') {
      restSql += ` AND r.zone_id = ?`;
      restParams.push(zone_id);
    }
    restSql += ` ORDER BY r.is_seeded DESC, r.distance ASC, r.id ASC`;
    const restPromise = query(restSql, restParams);

    // 4. Receivers query
    const receiversPromise = query(`
      SELECT 
        r.id,
        r.name,
        r.address,
        r.phone,
        r.created_at,
        COALESCE(SUM(CASE WHEN h.ordered_at >= ? AND h.ordered_at < ? AND h.status = 'Ordered' THEN 1 ELSE 0 END), 0) AS today_order_count,
        0 AS month_order_count,
        COALESCE(SUM(CASE WHEN h.status = 'Ordered' THEN 1 ELSE 0 END), 0) AS total_order_count
      FROM order_receiver r
      LEFT JOIN order_history h ON (h.receiver_id = r.id OR (h.receiver_id IS NULL AND LOWER(TRIM(h.receiver_name)) = LOWER(TRIM(r.name))))
      GROUP BY r.id, r.name, r.address, r.phone, r.created_at
      ORDER BY total_order_count DESC, r.name ASC
    `, [dayStartIso, dayEndIso]);

    // 5. Time slots query
    const slotsPromise = query('SELECT * FROM time_slots ORDER BY display_order ASC, id ASC');

    // 6. Income rate
    const incomePromise = getIncomePerOrder();

    const [rawZones, statRows, rawRestaurants, rawReceivers, timeSlots, incomePerOrder] = await Promise.all([
      zonesPromise,
      statsPromise,
      restPromise,
      receiversPromise,
      slotsPromise,
      incomePromise
    ]);

    const zones = rawZones.map(z => ({
      ...z,
      total_restaurants: Number(z.total_restaurants || 0),
      ordered_count: Number(z.ordered_count || 0)
    }));

    const statRow = statRows[0] || {};
    const totalZones = parseInt(statRow.total_zones || 0, 10);
    const totalRest = parseInt(statRow.total_restaurants || 0, 10);
    const totalOrdered = parseInt(statRow.total_ordered || 0, 10);
    const todayOrdered = parseInt(statRow.today_ordered || 0, 10);
    const totalPending = totalRest - totalOrdered;
    const rate = Number(incomePerOrder || 130);

    const stats = {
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

    let restaurants = rawRestaurants;
    if (!isAdmin) {
      restaurants = restaurants.map(r => ({
        ...r,
        platform_used: null,
        notes: null,
        receiver_id: null,
        receiver_name: null,
        receiver_address: null,
        receiver_phone: null
      }));
    }

    const receivers = rawReceivers.map(r => ({
      ...r,
      phone: isAdmin ? r.phone : maskPhone(r.phone),
      address: isAdmin ? r.address : areaOnly(r.address),
      today_order_count: Number(r.today_order_count || 0),
      month_order_count: Number(r.month_order_count || 0),
      total_order_count: Number(r.total_order_count || 0)
    }));

    const resPayload = {
      success: true,
      zones,
      stats,
      restaurants,
      receivers,
      time_slots: timeSlots
    };

    setCachedData(cacheKey, resPayload, 60000);
    return json(resPayload, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return serverError(err, '/api/bootstrap');
  }
}
