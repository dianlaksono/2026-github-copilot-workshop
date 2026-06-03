<template>
  <section>
    <div class="page-header">
      <div class="page-header-left">
        <div>
          <h2>Purchase Orders</h2>
          <p class="muted">Manage purchase orders created from approved requisitions</p>
        </div>
      </div>
      <RouterLink to="/purchase-orders/new" class="btn btn-outline">+ New PO</RouterLink>
    </div>

    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>

    <div class="card-panel">
      <table>
        <thead>
          <tr>
            <th>PO Number</th>
            <th>Vendor</th>
            <th>Status</th>
            <th>Created At</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="5" class="empty-row">Loading...</td>
          </tr>
          <tr v-else-if="items.length === 0">
            <td colspan="5" class="empty-row">No purchase orders yet.</td>
          </tr>
          <tr v-for="item in items" :key="item.id">
            <td><RouterLink :to="`/purchase-orders/${item.id}`">{{ item.poNumber }}</RouterLink></td>
            <td>{{ item.vendorName }}</td>
            <td><span class="status-badge" :class="item.status.toLowerCase()">{{ item.status }}</span></td>
            <td>{{ new Date(item.createdAt).toLocaleDateString() }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { api } from '../api.js';

const items = ref([]);
const loading = ref(true);
const errorMessage = ref('');

onMounted(async () => {
  try {
    const data = await api.listPurchaseOrders();
    items.value = data.items || [];
  } catch (err) {
    errorMessage.value = `Failed to load purchase orders: ${err.message}`;
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.empty-row {
  text-align: center;
  color: var(--text-muted);
  padding: 32px;
  font-size: 14px;
}
</style>
