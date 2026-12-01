<script>
  import { createEventDispatcher } from 'svelte';

  export let showModal = false;
  export let incomePerOrder = 130;
  export let totalOrdered = 0;
  export let todayOrdered = 0;
  export let totalRestaurants = 0;
  export let isSaving = false;

  const dispatch = createEventDispatcher();

  let tempRate = incomePerOrder;

  $: if (showModal) {
    tempRate = incomePerOrder;
  }

  const presets = [100, 120, 130, 140, 150, 180, 200];

  function setPreset(p) {
    tempRate = p;
  }

  function handleSave() {
    const val = Number(tempRate);
    if (isNaN(val) || val < 0) return;
    dispatch('save', { rate: val });
  }

  function handleClose() {
    dispatch('close');
  }

  function handleKeydown(e) {
    if (e.key === 'Escape' && showModal && !isSaving) {
      handleClose();
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

{#if showModal}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div class="modal-backdrop" on:click|self={handleClose}>
    <div class="modal-card" style="max-width: 500px; border-top: 4px solid var(--emerald-accent);">
      <div class="modal-header" style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div style="display:flex; align-items:center; gap:0.75rem;">
          <div style="width:40px; height:40px; border-radius:10px; background:rgba(16,185,129,0.12); color:#10b981; display:flex; align-items:center; justify-content:center; font-size:1.2rem;">
            <i class="fa-solid fa-indian-rupee-sign"></i>
          </div>
          <div>
            <h2 style="font-size:1.2rem; font-weight:700; margin:0;">Per Order Income Rate</h2>
            <p style="font-size:0.8rem; color:var(--text-muted); margin:0.15rem 0 0 0;">Set dynamic earning amount for each completed food order</p>
          </div>
        </div>
        <button class="btn-icon" on:click={handleClose} disabled={isSaving} aria-label="Close modal">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="modal-body" style="padding:1.25rem 0; display:flex; flex-direction:column; gap:1.2rem;">
        
        <!-- Input Field with Currency Prefix -->
        <div class="form-group" style="margin:0;">
          <label for="income-input" style="font-size:0.85rem; font-weight:600; color:var(--text-main); margin-bottom:0.4rem; display:block;">
            Income Amount (Per Order)
          </label>
          <div style="position:relative; display:flex; align-items:center;">
            <span style="position:absolute; left:1rem; font-weight:700; font-size:1.15rem; color:#10b981;">₹</span>
            <input
              id="income-input"
              type="number"
              min="0"
              step="1"
              bind:value={tempRate}
              class="form-control"
              style="padding-left:2.4rem; font-size:1.25rem; font-weight:700; color:var(--text-main); background:var(--bg-main); border:2px solid rgba(16,185,129,0.4); border-radius:var(--radius-md); height:50px;"
              placeholder="130"
              disabled={isSaving}
            />
            <span style="position:absolute; right:1rem; font-size:0.85rem; color:var(--text-muted); font-weight:600;">/ order</span>
          </div>
        </div>

        <!-- Quick Presets -->
        <div>
          <span style="font-size:0.75rem; font-weight:600; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.5px; display:block; margin-bottom:0.4rem;">
            Quick Presets
          </span>
          <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
            {#each presets as p}
              <button
                type="button"
                class="btn-preset"
                class:active={Number(tempRate) === p}
                on:click={() => setPreset(p)}
                disabled={isSaving}
                style="padding:0.35rem 0.75rem; font-size:0.82rem; font-weight:600; border-radius:var(--radius-sm); border:1px solid var(--border-color); background:var(--bg-main); color:var(--text-main); cursor:pointer; transition:all 0.15s ease;"
              >
                ₹{p} {#if p === 130}<span style="font-size:0.68rem; opacity:0.8;">(Def)</span>{/if}
              </button>
            {/each}
          </div>
        </div>

        <!-- Live Calculation Preview Card -->
        <div style="background:linear-gradient(135deg, rgba(16,185,129,0.06), rgba(59,130,246,0.06)); border:1px solid rgba(16,185,129,0.25); border-radius:var(--radius-md); padding:1rem; display:flex; flex-direction:column; gap:0.75rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px dashed var(--border-color); padding-bottom:0.5rem;">
            <span style="font-size:0.82rem; color:var(--text-muted); display:flex; align-items:center; gap:0.4rem;">
              <i class="fa-solid fa-calculator" style="color:#10b981;"></i> Calculation at Rate:
            </span>
            <span style="font-weight:700; color:#10b981; font-size:0.95rem;">₹{Number(tempRate) || 0} / order</span>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
            <div style="background:var(--bg-card); padding:0.6rem 0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-color);">
              <div style="font-size:0.75rem; color:var(--text-muted);">This Month's Income</div>
              <div style="font-size:1.1rem; font-weight:800; color:#10b981; margin-top:0.15rem;">
                ₹{((Number(tempRate) || 0) * totalOrdered).toLocaleString('en-IN')}
              </div>
              <div style="font-size:0.7rem; color:var(--text-muted); margin-top:0.1rem;">({totalOrdered} orders completed)</div>
            </div>

            <div style="background:var(--bg-card); padding:0.6rem 0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-color);">
              <div style="font-size:0.75rem; color:var(--text-muted);">Today's Income</div>
              <div style="font-size:1.1rem; font-weight:800; color:#3b82f6; margin-top:0.15rem;">
                ₹{((Number(tempRate) || 0) * todayOrdered).toLocaleString('en-IN')}
              </div>
              <div style="font-size:0.7rem; color:var(--text-muted); margin-top:0.1rem;">({todayOrdered} orders today)</div>
            </div>
          </div>

          <div style="font-size:0.78rem; color:var(--text-muted); display:flex; justify-content:space-between; align-items:center; padding-top:0.25rem;">
            <span>Projected Max Earning ({totalRestaurants} total joints):</span>
            <span style="font-weight:700; color:var(--text-main);">₹{((Number(tempRate) || 0) * totalRestaurants).toLocaleString('en-IN')}</span>
          </div>
        </div>

      </div>

      <div class="modal-footer" style="display:flex; justify-content:flex-end; gap:0.75rem; padding-top:1rem; border-top:1px solid var(--border-color);">
        <button class="btn btn-secondary" on:click={handleClose} disabled={isSaving}>Cancel</button>
        <button class="btn btn-emerald" on:click={handleSave} disabled={isSaving || isNaN(Number(tempRate)) || Number(tempRate) < 0} style="background:linear-gradient(135deg, #10b981, #059669); border:none; min-width:140px;">
          {#if isSaving}
            <i class="fa-solid fa-spinner fa-spin"></i> Saving...
          {:else}
            <i class="fa-solid fa-floppy-disk"></i> Save Rate
          {/if}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .btn-preset.active {
    background: rgba(16,185,129,0.15) !important;
    border-color: #10b981 !important;
    color: #10b981 !important;
  }
  .btn-preset:hover:not(:disabled) {
    border-color: #10b981;
  }
</style>
