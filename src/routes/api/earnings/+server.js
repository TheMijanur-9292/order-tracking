import { json } from '@sveltejs/kit';
import { query, serverError, getKolkataMonthYear, getIncomePerOrder, getKolkataDateString, isAdminRequest } from '$lib/server/db.js';

export async function GET({ url, cookies }) {
  try {
    const isAdmin = isAdminRequest(cookies);
    if (!isAdmin) {
      return json({ success: false, error: 'Unauthorized: Admin login required' }, { status: 401 });
    }

    const currentMonth = getKolkataMonthYear();
    const todayStr = getKolkataDateString();
    const dayStartIso = new Date(`${todayStr}T00:00:00+05:30`).toISOString();
    const dayEndIso = new Date(Date.parse(dayStartIso) + 24 * 60 * 60 * 1000).toISOString();

    const monthFilter = url.searchParams.get('month_year') || 'all';
    const zoneFilter = url.searchParams.get('zone_id') || 'all';
    const slotFilter = url.searchParams.get('time_slot') || 'all';
    const platformFilter = url.searchParams.get('platform') || 'all';
    const searchQuery = (url.searchParams.get('search') || '').trim().toLowerCase();

    const rate = Number(await getIncomePerOrder()) || 130;

    // 1. Get all-time completed orders count
    const allTimeRes = await query("SELECT COUNT(*) as count FROM orders WHERE status = 'Ordered'");
    const allTimeOrders = parseInt(allTimeRes[0]?.count || 0, 10);
    const allTimeIncome = allTimeOrders * rate;

    // 2. Get today's completed orders (IST)
    const todayRes = await query(
      "SELECT COUNT(*) as count FROM orders WHERE status = 'Ordered' AND ordered_at >= ? AND ordered_at < ?",
      [dayStartIso, dayEndIso]
    );
    const todayOrders = parseInt(todayRes[0]?.count || 0, 10);
    const todayIncome = todayOrders * rate;

    // 3. Monthly breakdown history
    const monthlyHistoryRes = await query(`
      SELECT month_year, COUNT(*) as total_orders
      FROM orders
      WHERE status = 'Ordered'
      GROUP BY month_year
      ORDER BY month_year DESC
    `);
    const monthlyHistory = monthlyHistoryRes.map(m => ({
      month_year: m.month_year,
      total_orders: parseInt(m.total_orders, 10),
      total_income: parseInt(m.total_orders, 10) * rate
    }));

    // Extract available distinct months for dropdown
    const availableMonths = monthlyHistory.map(m => m.month_year);
    if (!availableMonths.includes(currentMonth)) {
      availableMonths.unshift(currentMonth);
    }

    // 4. Time slot breakdown (for the selected month or all-time)
    let slotSql = "SELECT COALESCE(time_slot, 'Lunch') as slot_name, COUNT(*) as count FROM orders WHERE status = 'Ordered'";
    const slotParams = [];
    if (monthFilter && monthFilter !== 'all') {
      slotSql += " AND month_year = ?";
      slotParams.push(monthFilter);
    }
    slotSql += " GROUP BY COALESCE(time_slot, 'Lunch') ORDER BY count DESC";
    const slotRes = await query(slotSql, slotParams);
    const slotBreakdown = slotRes.map(s => ({
      slot_name: s.slot_name,
      total_orders: parseInt(s.count, 10),
      total_income: parseInt(s.count, 10) * rate
    }));

    // 5. Platform breakdown
    let platSql = "SELECT COALESCE(platform_used, 'Swiggy/Zomato') as platform, COUNT(*) as count FROM orders WHERE status = 'Ordered'";
    const platParams = [];
    if (monthFilter && monthFilter !== 'all') {
      platSql += " AND month_year = ?";
      platParams.push(monthFilter);
    }
    platSql += " GROUP BY COALESCE(platform_used, 'Swiggy/Zomato') ORDER BY count DESC";
    const platRes = await query(platSql, platParams);
    const platformBreakdown = platRes.map(p => ({
      platform: p.platform,
      total_orders: parseInt(p.count, 10),
      total_income: parseInt(p.count, 10) * rate
    }));

    // 6. Zone breakdown
    let zoneSql = `
      SELECT COALESCE(z.name, 'Unknown Zone') as zone_name, COUNT(*) as count 
      FROM orders o
      LEFT JOIN restaurants r ON o.restaurant_id = r.id
      LEFT JOIN zones z ON r.zone_id = z.id
      WHERE o.status = 'Ordered'
    `;
    const zoneParams = [];
    if (monthFilter && monthFilter !== 'all') {
      zoneSql += " AND o.month_year = ?";
      zoneParams.push(monthFilter);
    }
    zoneSql += " GROUP BY COALESCE(z.name, 'Unknown Zone') ORDER BY count DESC LIMIT 10";
    const zoneRes = await query(zoneSql, zoneParams);
    const zoneBreakdown = zoneRes.map(z => ({
      zone_name: z.zone_name,
      total_orders: parseInt(z.count, 10),
      total_income: parseInt(z.count, 10) * rate
    }));

    // 7. Ledger Query (completed orders list with full details)
    let ledgerSql = `
      SELECT 
        o.id,
        o.restaurant_id,
        o.month_year,
        o.status,
        o.platform_used,
        o.time_slot,
        o.notes,
        o.receiver_id,
        o.receiver_name,
        o.receiver_address,
        o.receiver_phone,
        o.ordered_at,
        r.name as restaurant_name,
        r.distance as restaurant_distance,
        r.address as restaurant_address,
        r.swiggy_url,
        r.zomato_url,
        z.name as zone_name,
        z.id as zone_id
      FROM orders o
      LEFT JOIN restaurants r ON o.restaurant_id = r.id
      LEFT JOIN zones z ON r.zone_id = z.id
      WHERE o.status = 'Ordered'
    `;
    const ledgerParams = [];

    if (monthFilter && monthFilter !== 'all') {
      ledgerSql += " AND o.month_year = ?";
      ledgerParams.push(monthFilter);
    }
    if (zoneFilter && zoneFilter !== 'all') {
      ledgerSql += " AND z.id = ?";
      ledgerParams.push(parseInt(zoneFilter, 10));
    }
    if (slotFilter && slotFilter !== 'all') {
      ledgerSql += " AND o.time_slot = ?";
      ledgerParams.push(slotFilter);
    }
    if (platformFilter && platformFilter !== 'all') {
      ledgerSql += " AND o.platform_used = ?";
      ledgerParams.push(platformFilter);
    }

    ledgerSql += " ORDER BY o.ordered_at DESC, o.id DESC";

    const ledgerRows = await query(ledgerSql, ledgerParams);

    // Apply text search filter in memory
    let filteredLedger = ledgerRows;
    if (searchQuery) {
      filteredLedger = ledgerRows.filter(item => {
        return (
          (item.restaurant_name && item.restaurant_name.toLowerCase().includes(searchQuery)) ||
          (item.zone_name && item.zone_name.toLowerCase().includes(searchQuery)) ||
          (item.receiver_name && item.receiver_name.toLowerCase().includes(searchQuery)) ||
          (item.receiver_phone && item.receiver_phone.toLowerCase().includes(searchQuery)) ||
          (item.month_year && item.month_year.toLowerCase().includes(searchQuery))
        );
      });
    }

    const selectedMonthOrders = filteredLedger.length;
    const selectedMonthIncome = selectedMonthOrders * rate;

    const responseData = {
      success: true,
      income_per_order: rate,
      month_filter: monthFilter,
      available_months: availableMonths,
      summary: {
        all_time_orders: allTimeOrders,
        all_time_income: allTimeIncome,
        selected_month_orders: selectedMonthOrders,
        selected_month_income: selectedMonthIncome,
        today_orders: todayOrders,
        today_income: todayIncome
      },
      monthly_history: monthlyHistory,
      slot_breakdown: slotBreakdown,
      platform_breakdown: platformBreakdown,
      zone_breakdown: zoneBreakdown,
      ledger: filteredLedger
    };

    return json(responseData, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    return serverError(err, '/api/earnings');
  }
}
