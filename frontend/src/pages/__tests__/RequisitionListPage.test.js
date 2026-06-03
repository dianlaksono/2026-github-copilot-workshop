import { describe, test, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { RouterLink } from 'vue-router';
import RequisitionListPage from '../RequisitionListPage.vue';

// Mock the api module
vi.mock('../../api', () => ({
  api: {
    listRequisitions: vi.fn(),
  },
}));

import { api } from '../../api';

const stubRouterLink = {
  name: 'RouterLink',
  template: '<a><slot /></a>',
  props: ['to'],
};

describe('RequisitionListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders page heading and New PR button', async () => {
    api.listRequisitions.mockResolvedValue({ items: [] });

    const wrapper = mount(RequisitionListPage, {
      global: { stubs: { RouterLink: stubRouterLink } },
    });

    expect(wrapper.find('h2').text()).toBe('Purchase Requisitions');
    expect(wrapper.text()).toContain('+ New PR');
  });

  test('renders a row for each requisition returned by the API', async () => {
    api.listRequisitions.mockResolvedValue({
      items: [
        {
          id: 'pr-1',
          prNumber: 'PR-2026-0001',
          requesterName: 'Rina',
          departmentName: 'Ops',
          title: 'Spare parts',
          status: 'APPROVED',
          neededByDate: '2026-06-15',
        },
        {
          id: 'pr-2',
          prNumber: 'PR-2026-0002',
          requesterName: 'Budi',
          departmentName: 'IT',
          title: 'Laptops',
          status: 'DRAFT',
          neededByDate: null,
        },
      ],
    });

    const wrapper = mount(RequisitionListPage, {
      global: { stubs: { RouterLink: stubRouterLink } },
    });

    // Wait for onMounted async call to resolve
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(rows[0].text()).toContain('PR-2026-0001');
    expect(rows[0].text()).toContain('Rina');
    expect(rows[0].text()).toContain('APPROVED');
    expect(rows[1].text()).toContain('PR-2026-0002');
    expect(rows[1].text()).toContain('Budi');
    expect(rows[1].text()).toContain('DRAFT');
  });

  test('shows dash when neededByDate is null', async () => {
    api.listRequisitions.mockResolvedValue({
      items: [
        {
          id: 'pr-1',
          prNumber: 'PR-2026-0001',
          requesterName: 'Rina',
          departmentName: 'Ops',
          title: 'Spare parts',
          status: 'DRAFT',
          neededByDate: null,
        },
      ],
    });

    const wrapper = mount(RequisitionListPage, {
      global: { stubs: { RouterLink: stubRouterLink } },
    });

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.find('tbody').text()).toContain('-');
  });

  test('shows error message when API call fails', async () => {
    api.listRequisitions.mockRejectedValue(new Error('Network error'));

    const wrapper = mount(RequisitionListPage, {
      global: { stubs: { RouterLink: stubRouterLink } },
    });

    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.error').text()).toBe('Network error');
  });

  test('renders table headers', async () => {
    api.listRequisitions.mockResolvedValue({ items: [] });

    const wrapper = mount(RequisitionListPage, {
      global: { stubs: { RouterLink: stubRouterLink } },
    });

    const headers = wrapper.findAll('thead th');
    expect(headers.map((h) => h.text())).toEqual([
      'PR Number',
      'Requester',
      'Department',
      'Title',
      'Status',
      'Needed By',
    ]);
  });
});
