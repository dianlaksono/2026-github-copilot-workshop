import { describe, test, expect, vi, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import RequisitionCreatePage from '../RequisitionCreatePage.vue';

vi.mock('../../api', () => ({
  api: {
    createRequisition: vi.fn(),
  },
}));

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    RouterLink: {
      name: 'RouterLink',
      template: '<a><slot /></a>',
      props: ['to'],
    },
    useRouter: () => ({ push: vi.fn() }),
  };
});

import { api } from '../../api';

describe('RequisitionCreatePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('renders page heading', () => {
    const wrapper = mount(RequisitionCreatePage);

    expect(wrapper.find('h2').text()).toBe('Create Purchase Requisition');
  });

  test('renders PR header fields', () => {
    const wrapper = mount(RequisitionCreatePage);

    const labels = wrapper.findAll('label').map((l) => l.text());
    expect(labels).toContain('Requester Name');
    expect(labels).toContain('Department');
    expect(labels).toContain('PR Title');
    expect(labels).toContain('Notes');
  });

  test('renders one line row by default', () => {
    const wrapper = mount(RequisitionCreatePage);

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(1);
  });

  test('adds a new line row when clicking New Line', async () => {
    const wrapper = mount(RequisitionCreatePage);

    await wrapper.find('button[type="button"]').trigger('click');

    const rows = wrapper.findAll('tbody tr');
    expect(rows).toHaveLength(2);
  });

  test('removing a line is blocked when only one line remains', async () => {
    const wrapper = mount(RequisitionCreatePage);

    // The remove button for the sole line
    const removeBtn = wrapper.find('.btn-danger-icon');
    await removeBtn.trigger('click');

    // Should still have 1 line
    expect(wrapper.findAll('tbody tr')).toHaveLength(1);
  });

  test('removing a line works when more than one line exists', async () => {
    const wrapper = mount(RequisitionCreatePage);

    // Add a second line
    await wrapper.find('button[type="button"]').trigger('click');
    expect(wrapper.findAll('tbody tr')).toHaveLength(2);

    // Remove the first line
    await wrapper.findAll('.btn-danger-icon')[0].trigger('click');
    expect(wrapper.findAll('tbody tr')).toHaveLength(1);
  });

  test('shows error message when API call fails', async () => {
    api.createRequisition.mockRejectedValue(new Error('Server error'));

    const wrapper = mount(RequisitionCreatePage);

    await wrapper.find('form').trigger('submit');
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(wrapper.find('.error').text()).toBe('Server error');
  });

  test('renders Save As Draft and Cancel buttons', () => {
    const wrapper = mount(RequisitionCreatePage);

    expect(wrapper.find('button[type="submit"]').text()).toBe('Save As Draft');
    const cancelLink = wrapper.findAll('a').find((a) => a.text() === 'Cancel');
    expect(cancelLink).toBeDefined();
  });
});
