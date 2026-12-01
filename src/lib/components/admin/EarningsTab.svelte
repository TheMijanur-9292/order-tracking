<script>
  import { onMount } from 'svelte';
  import { getPageList, PAGE_SIZE } from '$lib/utils/pagination.js';
  import { buildEarningsCsv, triggerDownload } from '$lib/utils/csv.js';

  export let incomePerOrder = 130;
  export let openEditIncome;
  export let visibleZones = [];
  export let timeSlots = [];
  export let currentMonth = '';
  export let showToast = () => {};

  let monthFilter = currentMonth || 'all';
  let zoneFilter = 'all';
  let slotFilter = 'all';
  let platformFilter = 'all';
  let searchQuery = '';

  let isLoading = false;
  let availableMonths = [];
  let summary = {
    all_time_orders: 0,
    all_time_income: 0,
    selected_month_orders: 0,
    selected_month_income: 0,
    today_orders: 0,
    today_income: 0
  };
  let monthlyHistory = [];
  let slotBreakdown = [];
  let platformBreakdown = [];
  let zoneBreakdown = [];
  let ledger = [];
  let page = 1;

  $: totalPages = Math.ceil(ledger.length / PAGE_SIZE) || 1;
  $: paginatedLedger = ledger.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  export async function fetchEarnings() {
    isLoading = true;
    try {
      const params = new URLSearchParams({
        month_year: monthFilter,
        zone_id: zoneFilter,
        time_slot: slotFilter,
        platform: platformFilter,
        search: searchQuery
      });
      const res = await fetch(`/api/earnings?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        summary = data.summary || summary;
        monthlyHistory = data.monthly_history || [];
        slotBreakdown = data.slot_breakdown || [];
        platformBreakdown = data.platform_breakdown || [];
        zoneBreakdown = data.zone_breakdown || [];
        ledger = data.ledger || [];
        availableMonths = data.available_months || [];
        if (data.income_per_order) {
          incomePerOrder = data.income_per_order;
        }
      } else {
        showToast(data.error || 'Failed to load earnings', 'error');
      }
    } catch (err) {
      console.error('Error fetching earnings:', err);
      showToast('Error loading earnings data', 'error');
    } finally {
      isLoading = false;
    }
  }

  function handleFilterChange() {
    page = 1;
    fetchEarnings();
  }

  function exportCSV() {
    if (ledger.length === 0) {
      return showToast('No earnings records to export', 'error');
    }
    const csvContent = buildEarningsCsv(ledger, incomePerOrder);
    const encodedUri = encodeURI(csvContent);
    triggerDownload(encodedUri, `Earnings_Report_${monthFilter}_${new Date().toISOString().slice(0, 10)}.csv`);
    showToast('Exported Earnings Report to CSV!');
  }

  onMount(() => {
    fetchEarnings();
  });
</script>

<div class="tab-content-animated" style="display:flex; flex-direction:column; gap:1.5rem;">

  <!-- EARNINGS HEADER BANNER & RATE CONTROL -->
  <div class="admin-box-card" style="background:linear-gradient(135deg, rgba(16,185,129,0.1), rgba(14,165,233,0.06)); border:1.5px solid rgba(16,185,129,0.3); border-radius:var(--radius-lg); padding:1.4rem;">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">
      <div style="display:flex; align-items:center; gap:0.75rem;">
        <div style="width:42px; height:42px; border-radius:10px; background:rgba(16,185,129,0.18); color:#10b981; display:flex; align-items:center; justify-content:center; font-size:1.3rem;">
          <i class="fa-solid fa-wallet"></i>
        </div>
        <div>
          <h2 style="font-size:1.25rem; font-weight:800; margin:0; display:flex; align-items:center; gap:0.5rem; color:var(--text-main);">
            Earnings & Revenue Module
            <span style="font-size:0.7rem; font-weight:700; background:rgba(16,185,129,0.15); color:#10b981; padding:0.18rem 0.55rem; border-radius:12px; border:1px solid rgba(16,185,129,0.3);">
              REAL EARNED ONLY
            </span>
          </h2>
          <p style="font-size:0.82rem; color:var(--text-muted); margin:0.15rem 0 0 0;">
            Real-time track of actual income generated from fulfilled food orders
          </p>
        </div>
      </div>

      <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
        <div style="background:var(--bg-card); border:1px solid rgba(16,185,129,0.35); padding:0.45rem 0.9rem; border-radius:var(--radius-md); display:flex; align-items:center; gap:0.5rem;">
          <span style="font-size:0.8rem; color:var(--text-muted); font-weight:600;">Income / Order:</span>
          <span style="font-size:1.15rem; font-weight:800; color:#10b981;">₹{incomePerOrder}</span>
        </div>
        <button 
          class="btn btn-emerald" 
          on:click={openEditIncome} 
          style="padding:0.5rem 0.95rem; font-size:0.84rem; background:linear-gradient(135deg, #10b981, #059669); border:none; display:flex; align-items:center; gap:0.45rem; box-shadow:0 2px 8px rgba(16,185,129,0.25);"
        >
          <i class="fa-solid fa-pen-to-square"></i> Set Rate
        </button>
        <button 
          class="btn btn-outline" 
          on:click={exportCSV} 
          style="padding:0.5rem 0.85rem; font-size:0.84rem; display:flex; align-items:center; gap:0.45rem;"
          title="Download CSV report"
        >
          <i class="fa-solid fa-file-csv"></i> Export CSV
        </button>
      </div>
    </div>
  </div>

  <!-- REALIZED INCOME METRIC CARDS (REAL DATA ONLY - NO ESTIMATIONS) -->
  <div class="metrics-grid" style="grid-template-columns:repeat(auto-fit, minmax(230px, 1fr));">
    
    <!-- CARD 1: ALL-TIME TOTAL EARNED -->
    <div class="metric-card card-ordered" style="border-left:4px solid #10b981;">
      <div class="metric-icon" style="background:rgba(16,185,129,0.12); color:#10b981;">
        <i class="fa-solid fa-sack-dollar"></i>
      </div>
      <div class="metric-data">
        <span class="metric-label">All-Time Total Income</span>
        <span class="metric-value" style="color:#10b981;">
          {#if isLoading}
            <span class="skeleton-shimmer" style="width: 75px; height: 30px; display: inline-block;"></span>
          {:else}
            ₹{summary.all_time_income.toLocaleString('en-IN')}
          {/if}
        </span>
        <span style="font-size:0.74rem; color:var(--text-muted); margin-top:0.15rem;">
          <i class="fa-solid fa-circle-check" style="color:#10b981;"></i> {summary.all_time_orders} total fulfilled orders
        </span>
      </div>
    </div>

    <!-- CARD 2: SELECTED MONTH EARNED -->
    <div class="metric-card card-total" style="border-left:4px solid #3b82f6;">
      <div class="metric-icon" style="background:rgba(59,130,246,0.12); color:#3b82f6;">
        <i class="fa-solid fa-calendar-check"></i>
      </div>
      <div class="metric-data">
        <span class="metric-label">{monthFilter === 'all' ? 'Filtered Period Income' : `${monthFilter} Realized Income`}</span>
        <span class="metric-value" style="color:#3b82f6;">
          {#if isLoading}
            <span class="skeleton-shimmer" style="width: 75px; height: 30px; display: inline-block;"></span>
          {:else}
            ₹{summary.selected_month_income.toLocaleString('en-IN')}
          {/if}
        </span>
        <span style="font-size:0.74rem; color:var(--text-muted); margin-top:0.15rem;">
          <i class="fa-solid fa-boxes-stacked" style="color:#3b82f6;"></i> {summary.selected_month_orders} orders in this view
        </span>
      </div>
    </div>

    <!-- CARD 3: TODAY'S EARNED INCOME -->
    <div class="metric-card card-pending" style="border-left:4px solid #8b5cf6;">
      <div class="metric-icon" style="background:rgba(139,92,246,0.12); color:#8b5cf6;">
        <i class="fa-solid fa-bolt"></i>
      </div>
      <div class="metric-data">
        <span class="metric-label">Today's Realized Income</span>
        <span class="metric-value" style="color:#8b5cf6;">
          {#if isLoading}
            <span class="skeleton-shimmer" style="width: 65px; height: 30px; display: inline-block;"></span>
          {:else}
            ₹{summary.today_income.toLocaleString('en-IN')}
          {/if}
        </span>
        <span style="font-size:0.74rem; color:var(--text-muted); margin-top:0.15rem;">
          <i class="fa-solid fa-clock" style="color:#8b5cf6;"></i> {summary.today_orders} orders placed today
        </span>
      </div>
    </div>

  </div>

  <!-- MONTHLY BREAKDOWN & CATEGORY ANALYTICS GRID -->
  <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(320px, 1fr)); gap:1.2rem;">
    
    <!-- MONTH-BY-MONTH INCOME HISTORY -->
    <div class="admin-box-card" style="padding:1.2rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
        <h3 style="font-size:1rem; font-weight:700; margin:0; display:flex; align-items:center; gap:0.5rem;">
          <i class="fa-solid fa-chart-column" style="color:#3b82f6;"></i> Monthly Income Breakdown
        </h3>
        <span style="font-size:0.75rem; color:var(--text-muted);">{monthlyHistory.length} Month(s)</span>
      </div>

      {#if monthlyHistory.length === 0}
        <div style="text-align:center; padding:1.5rem; color:var(--text-muted); font-size:0.85rem;">
          No completed orders yet.
        </div>
      {:else}
        <div style="display:flex; flex-direction:column; gap:0.6rem;">
          {#each monthlyHistory as item}
            <div style="background:var(--input-bg); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:0.75rem 1rem; display:flex; justify-content:space-between; align-items:center;">
              <div style="display:flex; align-items:center; gap:0.6rem;">
                <span style="font-family:monospace; font-weight:700; font-size:0.9rem; color:var(--text-main);">{item.month_year}</span>
                {#if item.month_year === currentMonth}
                  <span style="font-size:0.65rem; background:rgba(59,130,246,0.12); color:#3b82f6; padding:0.1rem 0.4rem; border-radius:6px; font-weight:700;">Current</span>
                {/if}
              </div>
              <div style="display:flex; align-items:center; gap:1rem;">
                <span style="font-size:0.8rem; color:var(--text-muted);">{item.total_orders} orders</span>
                <span style="font-size:0.95rem; font-weight:800; color:#10b981;">₹{item.total_income.toLocaleString('en-IN')}</span>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>

    <!-- TIME SLOT & PLATFORM DISTRIBUTION -->
    <div class="admin-box-card" style="padding:1.2rem;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
        <h3 style="font-size:1rem; font-weight:700; margin:0; display:flex; align-items:center; gap:0.5rem;">
          <i class="fa-solid fa-utensils" style="color:#f59e0b;"></i> Income by Time Slot & Platform
        </h3>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.8rem;">
        <!-- By Time Slot -->
        <div style="background:var(--input-bg); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:0.8rem;">
          <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:0.5rem;">By Time Slot</div>
          {#if slotBreakdown.length === 0}
            <div style="font-size:0.78rem; color:var(--text-muted);">No data</div>
          {:else}
            <div style="display:flex; flex-direction:column; gap:0.4rem;">
              {#each slotBreakdown as slot}
                <div style="display:flex; justify-content:space-between; font-size:0.82rem;">
                  <span>{slot.slot_name} ({slot.total_orders})</span>
                  <strong style="color:#10b981;">₹{slot.total_income}</strong>
                </div>
              {/each}
            </div>
          {/if}
        </div>

        <!-- By Platform -->
        <div style="background:var(--input-bg); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:0.8rem;">
          <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:0.5rem;">By Platform</div>
          {#if platformBreakdown.length === 0}
            <div style="font-size:0.78rem; color:var(--text-muted);">No data</div>
          {:else}
            <div style="display:flex; flex-direction:column; gap:0.4rem;">
              {#each platformBreakdown as plat}
                <div style="display:flex; justify-content:space-between; font-size:0.82rem;">
                  <span>{plat.platform} ({plat.total_orders})</span>
                  <strong style="color:#10b981;">₹{plat.total_income}</strong>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      </div>

      <!-- Top Earning Zones -->
      {#if zoneBreakdown.length > 0}
        <div style="margin-top:0.8rem; background:var(--input-bg); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:0.8rem;">
          <div style="font-size:0.75rem; font-weight:700; color:var(--text-muted); text-transform:uppercase; margin-bottom:0.4rem;">Top Earning Zones</div>
          <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            {#each zoneBreakdown as z}
              <span style="font-size:0.75rem; background:var(--bg-card); border:1px solid var(--border-color); padding:0.2rem 0.5rem; border-radius:6px;">
                {z.zone_name}: <strong style="color:#10b981;">₹{z.total_income}</strong> ({z.total_orders})
              </span>
            {/each}
          </div>
        </div>
      {/if}
    </div>

  </div>

  <!-- ORDER EARNINGS LEDGER & TRANSACTIONS TABLE -->
  <div class="admin-box-card" style="padding:1.4rem;">
    
    <!-- FILTERS TOOLBAR -->
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.2rem;">
      <div style="display:flex; align-items:center; gap:0.6rem; flex-wrap:wrap;">
        
        <!-- Month Selector -->
        <select 
          class="form-control" 
          bind:value={monthFilter} 
          on:change={handleFilterChange}
          style="width:auto; padding:0.4rem 0.8rem; font-size:0.84rem;"
        >
          <option value="all">📅 All Time (All Months)</option>
          {#each availableMonths as m}
            <option value={m}>📅 {m} {m === currentMonth ? '(Current)' : ''}</option>
          {/each}
        </select>

        <!-- Zone Selector -->
        <select 
          class="form-control" 
          bind:value={zoneFilter} 
          on:change={handleFilterChange}
          style="width:auto; padding:0.4rem 0.8rem; font-size:0.84rem;"
        >
          <option value="all">📍 All Zones</option>
          {#each visibleZones as z}
            <option value={z.id}>{z.name}</option>
          {/each}
        </select>

        <!-- Time Slot Selector -->
        <select 
          class="form-control" 
          bind:value={slotFilter} 
          on:change={handleFilterChange}
          style="width:auto; padding:0.4rem 0.8rem; font-size:0.84rem;"
        >
          <option value="all">⏰ All Time Slots</option>
          {#each timeSlots as slot}
            <option value={slot.slot_name}>{slot.slot_name}</option>
          {/each}
        </select>

        <!-- Platform Selector -->
        <select 
          class="form-control" 
          bind:value={platformFilter} 
          on:change={handleFilterChange}
          style="width:auto; padding:0.4rem 0.8rem; font-size:0.84rem;"
        >
          <option value="all">🛵 All Platforms</option>
          <option value="Swiggy">Swiggy</option>
          <option value="Zomato">Zomato</option>
        </select>
      </div>

      <!-- Search Input -->
      <div style="min-width:240px; position:relative;">
        <input 
          type="text" 
          class="form-control" 
          placeholder="Search restaurant or receiver..." 
          bind:value={searchQuery}
          on:input={handleFilterChange}
          style="padding:0.4rem 0.8rem 0.4rem 2rem; font-size:0.84rem;"
        />
        <i class="fa-solid fa-search" style="position:absolute; left:0.75rem; top:50%; transform:translateY(-50%); color:var(--text-muted); font-size:0.8rem;"></i>
      </div>
    </div>

    <!-- TABLE HEADER -->
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
      <h3 style="font-size:1.05rem; font-weight:800; margin:0; display:flex; align-items:center; gap:0.5rem;">
        <i class="fa-solid fa-receipt" style="color:#10b981;"></i> Fulfilled Orders Earnings Ledger
      </h3>
      <span style="font-size:0.8rem; color:var(--text-muted);">
        Showing <strong>{ledger.length}</strong> fulfilled order(s)
      </span>
    </div>

    {#if isLoading}
      <div style="text-align:center; padding:3rem; color:var(--text-muted);">
        <i class="fa-solid fa-circle-notch fa-spin fa-2x" style="color:#10b981; margin-bottom:0.5rem;"></i>
        <div>Loading earnings records...</div>
      </div>
    {:else if ledger.length === 0}
      <div style="text-align:center; padding:3rem 1rem; color:var(--text-muted); background:var(--input-bg); border-radius:var(--radius-md);">
        <i class="fa-solid fa-receipt fa-3x" style="opacity:0.3; margin-bottom:0.75rem;"></i>
        <h4 style="margin:0 0 0.3rem 0; font-size:1.1rem; color:var(--text-main);">No Fulfilled Orders Found</h4>
        <p style="margin:0; font-size:0.85rem;">No orders have been fulfilled for the selected filter criteria.</p>
      </div>
    {:else}
      <div class="table-responsive">
        <table class="admin-table">
          <thead>
            <tr>
              <th>#ID</th>
              <th>Date & Time</th>
              <th>Month</th>
              <th>Restaurant & Zone</th>
              <th>Receiver</th>
              <th>Slot & Platform</th>
              <th style="text-align:right;">Earned Income</th>
            </tr>
          </thead>
          <tbody>
            {#each paginatedLedger as item}
              <tr>
                <td><span class="badge-id">#{item.id}</span></td>
                <td>
                  <span style="font-size:0.82rem; color:var(--text-muted);">
                    {item.ordered_at ? new Date(item.ordered_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) : 'N/A'}
                  </span>
                </td>
                <td>
                  <span style="font-size:0.78rem; font-weight:700; background:var(--input-bg); border:1px solid var(--border-color); padding:0.15rem 0.5rem; border-radius:6px;">
                    {item.month_year}
                  </span>
                </td>
                <td>
                  <div style="font-weight:700; color:var(--text-main); font-size:0.9rem;">{item.restaurant_name}</div>
                  <div style="font-size:0.75rem; color:var(--text-muted);">
                    <i class="fa-solid fa-location-dot"></i> {item.zone_name || 'Kolkata'}
                  </div>
                </td>
                <td>
                  <div style="font-size:0.85rem; font-weight:600;">{item.receiver_name || 'N/A'}</div>
                  {#if item.receiver_phone}
                    <div style="font-size:0.75rem; color:var(--text-muted);"><i class="fa-solid fa-phone"></i> {item.receiver_phone}</div>
                  {/if}
                </td>
                <td>
                  <div style="display:flex; gap:0.35rem; flex-wrap:wrap;">
                    <span style="font-size:0.72rem; padding:0.1rem 0.45rem; background:rgba(59,130,246,0.12); color:#3b82f6; border-radius:4px; font-weight:600;">
                      {item.time_slot || 'Lunch'}
                    </span>
                    <span style="font-size:0.72rem; padding:0.1rem 0.45rem; background:rgba(245,158,11,0.12); color:#f59e0b; border-radius:4px; font-weight:600;">
                      {item.platform_used || 'Swiggy/Zomato'}
                    </span>
                  </div>
                </td>
                <td style="text-align:right;">
                  <span style="display:inline-flex; align-items:center; gap:0.3rem; background:rgba(16,185,129,0.15); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-weight:800; font-size:0.92rem; padding:0.25rem 0.65rem; border-radius:12px;">
                    <i class="fa-solid fa-plus" style="font-size:0.75rem;"></i> ₹{incomePerOrder}
                  </span>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>

      <!-- PAGINATION CONTROLS -->
      {#if totalPages > 1}
        <div class="pagination-wrapper" style="margin-top:1rem; display:flex; justify-content:space-between; align-items:center;">
          <span style="font-size:0.8rem; color:var(--text-muted);">
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
          <div class="pagination-btns" style="display:flex; gap:0.3rem;">
            <button class="btn btn-sm btn-outline" disabled={page === 1} on:click={() => page--}>
              <i class="fa-solid fa-chevron-left"></i> Prev
            </button>
            {#each getPageList(page, totalPages) as p}
              {#if p === '...'}
                <span class="pagination-ellipsis">...</span>
              {:else}
                <button class="btn btn-sm {page === p ? 'btn-primary' : 'btn-outline'}" on:click={() => page = p}>
                  {p}
                </button>
              {/if}
            {/each}
            <button class="btn btn-sm btn-outline" disabled={page === totalPages} on:click={() => page++}>
              Next <i class="fa-solid fa-chevron-right"></i>
            </button>
          </div>
        </div>
      {/if}
    {/if}

  </div>

</div>
