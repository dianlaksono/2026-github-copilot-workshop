<template>
  <div class="card-panel">
    <p class="form-section-title">Allocate PR Lines</p>

    <table>
      <thead>
        <tr>
          <th style="width: 40px">
            <input
              type="checkbox"
              :checked="allChecked"
              :indeterminate="someChecked && !allChecked"
              @change="toggleAll($event.target.checked)"
            />
          </th>
          <th>PR Number</th>
          <th style="width: 50px">Line</th>
          <th>Item Code</th>
          <th>Item Name</th>
          <th style="width: 70px">UOM</th>
          <th style="width: 110px">QTY Requested</th>
          <th style="width: 90px">QTY Open</th>
          <th style="width: 120px">Allocate QTY</th>
          <th style="width: 110px">Unit Price</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="line in lines" :key="line.prLineId" :class="{ selected: line.checked }">
          <td>
            <input type="checkbox" v-model="line.checked" />
          </td>
          <td>{{ line.prNumber }}</td>
          <td>{{ line.lineNo }}</td>
          <td>{{ line.itemCode }}</td>
          <td>{{ line.itemName }}</td>
          <td>{{ line.uom }}</td>
          <td>{{ line.qtyRequested }}</td>
          <td>{{ line.qtyOpen }}</td>
          <td>
            <input
              v-model.number="line.qtyOrdered"
              type="number"
              min="0"
              :max="line.qtyOpen"
              step="0.01"
              placeholder="0"
              :disabled="!line.checked"
              :class="{ 'input-error': line.checked && line.qtyOrdered > line.qtyOpen }"
            />
            <span v-if="line.checked && line.qtyOrdered > line.qtyOpen" class="field-error">
              Exceeds open qty
            </span>
          </td>
          <td>
            <input
              v-model.number="line.unitPrice"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              :disabled="!line.checked"
            />
          </td>
        </tr>
        <tr v-if="lines.length === 0">
          <td colspan="10" class="empty-row">No open PR lines available.</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  lines: {
    type: Array,
    required: true,
  },
});

const allChecked = computed(() => props.lines.length > 0 && props.lines.every((l) => l.checked));
const someChecked = computed(() => props.lines.some((l) => l.checked));

function toggleAll(checked) {
  props.lines.forEach((l) => (l.checked = checked));
}
</script>

<style scoped>
table {
  width: 100%;
  border-collapse: collapse;
}

table th,
table td {
  padding: 10px 12px;
  text-align: left;
  font-size: 13px;
  border-bottom: 1px solid var(--border);
}

table th {
  background: var(--table-header);
  font-weight: 600;
  color: var(--text-muted);
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

tr.selected {
  background: rgba(255, 64, 129, 0.04);
}

table input[type='number'] {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid var(--border);
  border-radius: var(--radius-input);
  font-family: inherit;
  font-size: 13px;
}

table input[type='number']:focus {
  border-color: var(--primary);
  outline: none;
}

table input[type='number']:disabled {
  background: var(--bg);
  color: var(--text-muted);
  cursor: not-allowed;
}

.input-error {
  border-color: #e53935 !important;
}

.field-error {
  display: block;
  font-size: 11px;
  color: #e53935;
  margin-top: 2px;
}

.empty-row {
  text-align: center;
  color: var(--text-muted);
  padding: 24px;
  font-size: 13px;
}
</style>
