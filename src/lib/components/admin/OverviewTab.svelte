<script>
  export let isLoadingAllData;
  export let totalRestaurants = 0;
  export let totalZones = 0;
  export let totalOrdered = 0;
  export let todayOrdered = 0;
  export let totalPending = 0;
  export let incomePerOrder = 130;
  export let receivers = [];
  export let timeSlots = [];
  export let selectAdminTab;
  export let openAddRest;
  export let activeTab;
  export let openAddRec;
  export let fetchOrderHistory;
  export let orderHistoryList = [];
  export let openEditIncome;

  $: monthlyIncome = totalOrdered * (Number(incomePerOrder) || 130);
  $: todayIncome = todayOrdered * (Number(incomePerOrder) || 130);
  $: potentialIncome = totalPending * (Number(incomePerOrder) || 130);
  $: maxPotentialIncome = totalRestaurants * (Number(incomePerOrder) || 130);
  $: progressPercent = totalRestaurants > 0 ? Math.min(100, Math.round((totalOrdered / totalRestaurants) * 100)) : 0;
</script>

<div class="tab-content-animated" style="display:flex; flex-direction:column; gap:1.5rem;">

  <!-- SMART PER ORDER INCOME & EARNINGS CARD -->
  <div class="admin-box-card" style="background:linear-gradient(135deg, rgba(16,185,129,0.08), rgba(59,130,246,0.05)); border:1.5px solid rgba(16,185,129,0.3); border-radius:var(--radius-lg); padding:1.4rem;">
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem; margin-bottom:1.2rem;">
      <div style="display:flex; align-items:center; gap:0.6rem;">
        <div style="width:36px; height:36px; border-radius:8px; background:rgba(16,185,129,0.15); color:#10b981; display:flex; align-items:center; justify-content:center; font-size:1.1rem;">
          <i class="fa-solid fa-wallet"></i>
        </div>
        <div>
          <h2 style="font-size:1.15rem; font-weight:800; margin:0; display:flex; align-items:center; gap:0.5rem; color:var(--text-main);">
            Order Earnings & Income
            <span style="font-size:0.7rem; font-weight:700; background:rgba(16,185,129,0.15); color:#10b981; padding:0.15rem 0.5rem; border-radius:12px; border:1px solid rgba(16,185,129,0.3);">
              LIVE ANALYTICS
            </span>
          </h2>
          <p style="font-size:0.8rem; color:var(--text-muted); margin:0.1rem 0 0 0;">Dynamic real-time earnings calculation across all monthly food orders</p>
        </div>
      </div>

      <div style="display:flex; align-items:center; gap:0.6rem;">
        <div style="background:var(--bg-card); border:1px solid rgba(16,185,129,0.35); padding:0.4rem 0.85rem; border-radius:var(--radius-md); display:flex; align-items:center; gap:0.5rem;">
          <span style="font-size:0.78rem; color:var(--text-muted); font-weight:600;">Rate / Order:</span>
          <span style="font-size:1.05rem; font-weight:800; color:#10b981;">₹{incomePerOrder}</span>
        </div>
        <button class="btn btn-emerald" on:click={openEditIncome} style="padding:0.45rem 0.85rem; font-size:0.82rem; background:linear-gradient(135deg, #10b981, #059669); border:none; display:flex; align-items:center; gap:0.4rem;">
          <i class="fa-solid fa-pen-to-square"></i> Set Rate
        </button>
      </div>
    </div>

    <!-- Income Metrics 3-Column Grid -->
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:1rem;">
      
      <!-- Month Earnings -->
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1rem; display:flex; align-items:center; gap:0.85rem; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
        <div style="width:44px; height:44px; border-radius:10px; background:rgba(16,185,129,0.12); color:#10b981; display:flex; align-items:center; justify-content:center; font-size:1.25rem;">
          <i class="fa-solid fa-coins"></i>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600; text-transform:uppercase; letter-spacing:0.4px;">Month's Total Income</div>
          <div style="font-size:1.4rem; font-weight:900; color:#10b981; margin-top:0.1rem;">
            {#if isLoadingAllData}
              <span class="skeleton-shimmer" style="width:70px; height:26px; display:inline-block;"></span>
            {:else}
              ₹{monthlyIncome.toLocaleString('en-IN')}
            {/if}
          </div>
          <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.1rem;">
            <i class="fa-solid fa-circle-check" style="color:#10b981;"></i> {totalOrdered} orders × ₹{incomePerOrder}
          </div>
        </div>
      </div>

      <!-- Today Earnings -->
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1rem; display:flex; align-items:center; gap:0.85rem; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
        <div style="width:44px; height:44px; border-radius:10px; background:rgba(59,130,246,0.12); color:#3b82f6; display:flex; align-items:center; justify-content:center; font-size:1.25rem;">
          <i class="fa-solid fa-bolt"></i>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600; text-transform:uppercase; letter-spacing:0.4px;">Today's Income</div>
          <div style="font-size:1.4rem; font-weight:900; color:#3b82f6; margin-top:0.1rem;">
            {#if isLoadingAllData}
              <span class="skeleton-shimmer" style="width:60px; height:26px; display:inline-block;"></span>
            {:else}
              ₹{todayIncome.toLocaleString('en-IN')}
            {/if}
          </div>
          <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.1rem;">
            <i class="fa-solid fa-clock" style="color:#3b82f6;"></i> {todayOrdered} orders placed today
          </div>
        </div>
      </div>

      <!-- Potential Remaining -->
      <div style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1rem; display:flex; align-items:center; gap:0.85rem; box-shadow:0 2px 6px rgba(0,0,0,0.03);">
        <div style="width:44px; height:44px; border-radius:10px; background:rgba(245,158,11,0.12); color:#f59e0b; display:flex; align-items:center; justify-content:center; font-size:1.25rem;">
          <i class="fa-solid fa-arrow-trend-up"></i>
        </div>
        <div>
          <div style="font-size:0.75rem; color:var(--text-muted); font-weight:600; text-transform:uppercase; letter-spacing:0.4px;">Pending Potential</div>
          <div style="font-size:1.4rem; font-weight:900; color:#f59e0b; margin-top:0.1rem;">
            {#if isLoadingAllData}
              <span class="skeleton-shimmer" style="width:70px; height:26px; display:inline-block;"></span>
            {:else}
              ₹{potentialIncome.toLocaleString('en-IN')}
            {/if}
          </div>
          <div style="font-size:0.72rem; color:var(--text-muted); margin-top:0.1rem;">
            <i class="fa-solid fa-hourglass-half" style="color:#f59e0b;"></i> {totalPending} joints remaining
          </div>
        </div>
      </div>

    </div>

    <!-- Monthly Target Progress Bar -->
    <div style="margin-top:1.1rem; background:var(--bg-card); padding:0.75rem 1rem; border-radius:var(--radius-md); border:1px solid var(--border-color);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem; font-size:0.78rem;">
        <span style="color:var(--text-muted); font-weight:600;">
          Monthly Target Completion: <strong style="color:#10b981;">{progressPercent}%</strong> ({totalOrdered}/{totalRestaurants} restaurants)
        </span>
        <span style="color:var(--text-muted); font-weight:600;">
          Target Potential: <strong style="color:var(--text-main);">₹{maxPotentialIncome.toLocaleString('en-IN')}</strong>
        </span>
      </div>
      <div style="width:100%; height:8px; background:var(--border-color); border-radius:10px; overflow:hidden;">
        <div style="width:{progressPercent}%; height:100%; background:linear-gradient(90deg, #10b981, #3b82f6); border-radius:10px; transition:width 0.4s ease;"></div>
      </div>
    </div>
  </div>

  <!-- CORE SYSTEM METRICS -->
  <div class="metrics-grid">
    <div class="metric-card card-total">
      <div class="metric-icon"><i class="fa-solid fa-store"></i></div>
      <div class="metric-data">
        <span class="metric-label">Total Restaurants</span>
        <span class="metric-value">
          {#if isLoadingAllData}
            <span class="skeleton-shimmer" style="width: 50px; height: 30px; display: inline-block;"></span>
          {:else}
            {totalRestaurants}
          {/if}
        </span>
      </div>
    </div>

    <div class="metric-card card-zones">
      <div class="metric-icon"><i class="fa-solid fa-map-location-dot"></i></div>
      <div class="metric-data">
        <span class="metric-label">Active Zones</span>
        <span class="metric-value">
          {#if isLoadingAllData}
            <span class="skeleton-shimmer" style="width: 40px; height: 30px; display: inline-block;"></span>
          {:else}
            {totalZones}
          {/if}
        </span>
      </div>
    </div>

    <div class="metric-card" style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.2rem; display:flex; align-items:center; gap:1rem;">
      <div class="metric-icon" style="background:rgba(168,85,247,0.12); color:#a855f7;"><i class="fa-solid fa-users"></i></div>
      <div class="metric-data">
        <span class="metric-label">Saved Receivers</span>
        <span class="metric-value">
          {#if isLoadingAllData}
            <span class="skeleton-shimmer" style="width: 45px; height: 30px; display: inline-block;"></span>
          {:else}
            {receivers.length}
          {/if}
        </span>
      </div>
    </div>

    <div class="metric-card" style="background:var(--bg-card); border:1px solid var(--border-color); border-radius:var(--radius-md); padding:1.2rem; display:flex; align-items:center; gap:1rem;">
      <div class="metric-icon" style="background:rgba(245,158,11,0.12); color:#f59e0b;"><i class="fa-solid fa-clock"></i></div>
      <div class="metric-data">
        <span class="metric-label">Time Slots</span>
        <span class="metric-value">
          {#if isLoadingAllData}
            <span class="skeleton-shimmer" style="width: 40px; height: 30px; display: inline-block;"></span>
          {:else}
            {timeSlots.length}
          {/if}
        </span>
      </div>
    </div>
  </div>

  <!-- QUICK ACTION CARDS -->
  <div class="quick-cards-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:1.2rem;">
    <div class="admin-box-card" style="border-color: rgba(236, 72, 153, 0.35); background: linear-gradient(135deg, rgba(236, 72, 153, 0.05), rgba(139, 92, 246, 0.05));">
      <h3><i class="fa-solid fa-wand-magic-sparkles" style="color:#ec4899;"></i> Smart Order Suggestion</h3>
      <p style="font-size:0.85rem; color:var(--text-muted); margin:0.4rem 0 1rem 0;">AI suggestions based on Zone & Distance from previous months' history.</p>
      <button class="btn btn-purple" style="background: linear-gradient(135deg, #ec4899, #8b5cf6); border:none;" on:click={() => selectAdminTab('suggestions')}><i class="fa-solid fa-sparkles"></i> Open Suggestions</button>
    </div>

    <div class="admin-box-card">
      <h3><i class="fa-solid fa-square-plus" style="color:var(--primary-accent)"></i> Quick Add Restaurant</h3>
      <p style="font-size:0.85rem; color:var(--text-muted); margin:0.4rem 0 1rem 0;">Add new food joint to any Kolkata zone instantly.</p>
      <button class="btn btn-primary" on:click={openAddRest}><i class="fa-solid fa-plus"></i> Add Restaurant</button>
    </div>

    <div class="admin-box-card">
      <h3><i class="fa-solid fa-clock" style="color:var(--amber-accent)"></i> Manage Time Slots</h3>
      <p style="font-size:0.85rem; color:var(--text-muted); margin:0.4rem 0 1rem 0;">Configure Breakfast, Lunch, Snacks, Dinner & Night slots.</p>
      <button class="btn btn-emerald" on:click={() => activeTab = 'timeslots'}><i class="fa-solid fa-gear"></i> Time Slots ({timeSlots.length})</button>
    </div>

    <div class="admin-box-card">
      <h3><i class="fa-solid fa-user-plus" style="color:var(--purple-accent)"></i> Quick Add Receiver</h3>
      <p style="font-size:0.85rem; color:var(--text-muted); margin:0.4rem 0 1rem 0;">Save new receiver delivery name, phone & address.</p>
      <button class="btn btn-purple" on:click={openAddRec}><i class="fa-solid fa-plus"></i> Add Receiver</button>
    </div>

    <div class="admin-box-card">
      <h3><i class="fa-solid fa-clock-rotate-left" style="color:var(--emerald-accent)"></i> View Order History</h3>
      <p style="font-size:0.85rem; color:var(--text-muted); margin:0.4rem 0 1rem 0;">Check full logs, receivers, time slots & export CSV reports.</p>
      <button class="btn btn-emerald" on:click={() => { activeTab = 'history'; fetchOrderHistory(); }}><i class="fa-solid fa-receipt"></i> Order History ({orderHistoryList.length})</button>
    </div>
  </div>
</div>
