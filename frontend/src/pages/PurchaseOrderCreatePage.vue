<template>
  <section>
    <!-- Page header -->
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/purchase-orders" class="back-btn" title="Back to list">&#8592;</RouterLink>
        <div>
          <h2>Create Purchase Order</h2>
          <p class="muted">Allocate approved PR lines to a new Purchase Order</p>
        </div>
      </div>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <p v-if="loading" class="muted">Loading open PR lines...</p>

    <form v-else @submit.prevent="handleSubmit">
      <!-- PO Header -->
      <PoHeaderForm v-model="form.header" />

      <!-- Summary bar -->
      <div class="summary-bar">
        <div class="summary-item">
          <span class="summary-label">Selected Lines</span>
          <span class="summary-value">{{ selectedLines.length }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">Estimated Total</span>
          <span class="summary-value">{{ estimatedTotal }}</span>
        </div>
      </div>

      <!-- Line allocation table -->
      <PoLineTable :lines="allPrLines" />

      <!-- Action buttons -->
      <div class="btn-group">
        <RouterLink to="/purchase-orders" class="btn btn-outline">Cancel</RouterLink>
        <button class="btn btn-primary" type="submit">Save As Draft</button>
      </div>
    </form>
  </section>
</template>

<script setup>
import { reactive, ref, computed, onMounted } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import PoHeaderForm from '../components/PoHeaderForm.vue';
import PoLineTable from '../components/PoLineTable.vue';
import { api } from '../api.js';

const router = useRouter();
const errorMessage = ref('');
const loading = ref(true);

const allPrLines = reactive([]);

const form = reactive({
  header: { vendorName: '' },
});

onMounted(async () => {
  try {
    const data = await api.listAllOpenPrLines();
    const lines = data.lines || [];
    allPrLines.push(
      ...lines.map((l) => ({
        ...l,
        checked: false,
        qtyOrdered: null,
        unitPrice: l.estUnitPrice || 0,
      }))
    );
  } catch (err) {
    errorMessage.value = `Failed to load open PR lines: ${err.message}`;
  } finally {
    loading.value = false;
  }
});

const selectedLines = computed(() => allPrLines.filter((l) => l.checked));

const estimatedTotal = computed(() => {
  const total = selectedLines.value.reduce(
    (sum, l) => sum + (l.qtyOrdered || 0) * (l.unitPrice || 0),
    0
  );
  return total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
});

async function handleSubmit() {
  errorMessage.value = '';

  if (!form.header.vendorName.trim()) {
    errorMessage.value = 'Vendor Name is required.';
    return;
  }

  if (selectedLines.value.length === 0) {
    errorMessage.value = 'Please select at least one PR line to allocate.';
    return;
  }

  for (const line of selectedLines.value) {
    if (!line.qtyOrdered || line.qtyOrdered <= 0) {
      errorMessage.value = `Line "${line.itemName}": Allocate QTY must be greater than 0.`;
      return;
    }
    if (line.qtyOrdered > line.qtyOpen) {
      errorMessage.value = `Line "${line.itemName}": Allocate QTY (${line.qtyOrdered}) exceeds remaining open qty (${line.qtyOpen}).`;
      return;
    }
  }

  const payload = {
    vendorName: form.header.vendorName.trim(),
    lines: selectedLines.value.map((l) => ({
      prLineId: l.prLineId,
      itemCode: l.itemCode,
      itemName: l.itemName,
      qtyOrdered: l.qtyOrdered,
      uom: l.uom,
      unitPrice: l.unitPrice,
      siteCode: l.siteCode,
      requiredDate: l.requiredDate || null,
    })),
  };

  try {
    const created = await api.createPurchaseOrder(payload);
    router.push(`/purchase-orders/${created.id}`);
  } catch (err) {
    errorMessage.value = err.message;
  }
}
</script>

<style scoped>
.summary-bar {
  display: flex;
  justify-content: space-between;
  background: var(--white);
  border-radius: var(--radius-card);
  padding: 20px 32px;
  margin-bottom: 24px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.summary-item:last-child {
  align-items: flex-end;
}

.summary-label {
  font-size: 12px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 600;
}

.summary-value {
  font-size: 1.6rem;
  font-weight: 700;
  color: var(--text);
}
</style>
