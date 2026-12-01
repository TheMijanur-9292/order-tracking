import { json } from '@sveltejs/kit';
import { getIncomePerOrder, setIncomePerOrder, verifySession, serverError } from '$lib/server/db.js';
import { broadcastLiveUpdate } from '$lib/server/liveUpdates.js';

export async function GET() {
  try {
    const incomePerOrder = await getIncomePerOrder();
    return json({ success: true, income_per_order: incomePerOrder });
  } catch (err) {
    return serverError(err, '/api/settings/income');
  }
}

export async function POST({ request, cookies }) {
  const sessionToken = cookies.get('zomswi_admin_session');
  if (!sessionToken || !verifySession(sessionToken)) {
    return json({ success: false, error: 'Unauthorized. Please login as Admin to modify income settings.' }, { status: 401 });
  }

  try {
    const { income_per_order } = await request.json();
    const amount = Number(income_per_order);
    if (isNaN(amount) || amount < 0) {
      return json({ success: false, error: 'Please enter a valid positive number for income per order' }, { status: 400 });
    }

    const updated = await setIncomePerOrder(amount);
    await broadcastLiveUpdate();

    return json({ success: true, income_per_order: updated, message: `Per order income updated to ₹${updated}` });
  } catch (err) {
    return serverError(err, '/api/settings/income');
  }
}
