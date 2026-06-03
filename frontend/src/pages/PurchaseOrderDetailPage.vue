<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <RouterLink to="/purchase-orders" class="back-btn" title="Back to list">&#8592;</RouterLink>
        <div>
          <h2>Purchase Order Detail</h2>
          <p class="muted">{{ po?.poNumber || '-' }} &mdash; Purchase Order information detail</p>
        </div>
      </div>
      <div class="btn-group" v-if="po">
        <button v-if="po.status === 'DRAFT'" class="btn btn-primary" @click="handleSubmit">Submit PO</button>
      </div>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    <p v-if="loading" class="muted">Loading...</p>

    <div class="card-panel" v-if="po">
      <p class="form-section-title">PO Header</p>
      <div class="form-row">
        <div class="form-group">
          <label>PO Number</label>
          <input :value="po.poNumber" disabled />
        </div>
        <div class="form-group">
          <label>Vendor Name</label>
          <input :value="po.vendorName" disabled />
        </div>
        <div class="form-group">
          <label>Status</label>
          <span class="status-badge" :class="po.status.toLowerCase()">{{ po.status }}</span>
        </div>
      </div>
    </div>

    <div class="card-panel" v-if="po">
      <p class="form-section-title">PO Lines</p>
      <table>
        <thead>
          <tr>
            <th style="width:50px">Line</th>
            <th>Item Code</th>
            <th>Item Name</th>
            <th>QTY Ordered</th>
            <th>QTY Received</th>
            <th>UOM</th>
            <th>Unit Price</th>
            <th>Site</th>
            <th>PR Source</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="line in po.lines" :key="line.id">
            <td>{{ line.lineNo }}</td>
            <td>{{ line.itemCode }}</td>
            <td>{{ line.itemName }}</td>
            <td>{{ line.qtyOrdered }}</td>
            <td>{{ line.qtyReceived }}</td>
            <td>{{ line.uom }}</td>
            <td>{{ line.unitPrice }}</td>
            <td>{{ line.siteCode }}</td>
            <td>
              <span v-for="alloc in line.allocations" :key="alloc.prLineId">
                {{ alloc.prNumber }}
              </span>
            </td>
          </tr>
          <tr v-if="!po.lines || po.lines.length === 0">
            <td colspan="9" class="empty-row">No lines found.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { api } from '../api.js';

const props = defineProps({ id: String });
const route = useRoute();
const po = ref(null);
const errorMessage = ref('');
const loading = ref(true);

async function load() {
  errorMessage.value = '';
  try {
    po.value = await api.getPurchaseOrder(props.id || route.params.id);
  } catch (err) {
    errorMessage.value = `Failed to load purchase order: ${err.message}`;
  } finally {
    loading.value = false;
  }
}

async function handleSubmit() {
  errorMessage.value = '';
  try {
    po.value = await api.submitPurchaseOrder(po.value.id);
  } catch (err) {
    errorMessage.value = err.message;
  }
}

onMounted(load);
</script>
