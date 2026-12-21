// Copyright (c) Fast Forward, LLC. All rights reserved.
// Licensed under the MIT License. See LICENSE file in the project root for full license information.

import { describe, it, expect } from 'vitest';
import { h, reactive } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import CuiDataAdapter from '../VueComponents/cui-DataAdapter.vue';
import CuiDataAdapterConfig from '../VueComponents/cui-DataAdapterConfig.vue';

const upper = v => String(v).toUpperCase();
const currency = v => '$' + Number(v).toFixed(2);

const lastChange = wrapper => wrapper.emitted('change').at(-1)[0];
const triggerSlot = { default: p => h('span', { class: 'trigger' }, p.trigger == null ? '' : String(p.trigger)) };
const triggerText = wrapper => wrapper.find('.trigger').text();

describe('cui-data-adapter', () => {
    describe('code-defined config', () => {
        it('transforms the fields of a single object', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'bob', total: 5 }, config: { name: upper, total: currency } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'BOB', total: '$5.00' });
        });

        it('transforms every object in an array', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: [{ name: 'a' }, { name: 'b' }], config: { name: upper } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual([{ name: 'A' }, { name: 'B' }]);
        });

        it('leaves unconfigured fields untouched', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'bob', age: 30 }, config: { name: upper } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'BOB', age: 30 });
        });

        it('ignores configured fields missing from the dataset', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'bob' }, config: { name: upper, missing: upper } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'BOB' });
        });

        it('ignores config entries that are not functions', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'bob' }, config: { name: 'not a function' } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'bob' });
        });

        it('does not modify the original dataset', async () => {
            const dataset = { name: 'bob' };
            const wrapper = mount(CuiDataAdapter, { props: { dataset, config: { name: upper } } });
            await flushPromises();
            expect(dataset.name).toBe('bob');
            expect(lastChange(wrapper)).not.toBe(dataset);
        });

        it('handles a null dataset without error', async () => {
            const wrapper = mount(CuiDataAdapter, { props: { dataset: null, config: { name: upper } } });
            await flushPromises();
            expect(wrapper.vm.resultset ?? null).toBeNull();
        });
    });

    describe('declarative config', () => {
        const mountDeclarative = (dataset, extraProps = {}) => mount(CuiDataAdapter, {
            props: { dataset, ...extraProps },
            slots: {
                config: () => [
                    h(CuiDataAdapterConfig, { field: 'name', formatter: upper }),
                    h(CuiDataAdapterConfig, { field: 'total', formatter: currency })
                ]
            }
        });

        it('applies formatters from cui-data-adapter-config children', async () => {
            const wrapper = mountDeclarative({ name: 'bob', total: 5 });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'BOB', total: '$5.00' });
        });

        it('applies formatters to arrays', async () => {
            const wrapper = mountDeclarative([{ name: 'a', total: 1 }, { name: 'b', total: 2 }]);
            await flushPromises();
            expect(lastChange(wrapper)).toEqual([
                { name: 'A', total: '$1.00' },
                { name: 'B', total: '$2.00' }
            ]);
        });

        it('combines declarative and code-defined config', async () => {
            const wrapper = mountDeclarative({ name: 'bob', total: 5, tag: 'x' }, { config: { tag: upper } });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'BOB', total: '$5.00', tag: 'X' });
        });
    });

    describe('nested fields', () => {
        it('formats a nested property using dotted notation', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { customer: { name: 'bob' } }, config: { 'customer.name': upper } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ customer: { name: 'BOB' } });
        });

        it('supports multiple levels of nesting', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { a: { b: { c: 5 } } }, config: { 'a.b.c': currency } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ a: { b: { c: '$5.00' } } });
        });

        it('applies to each object when the path crosses an array', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { items: [{ price: 1 }, { price: 2 }] }, config: { 'items.price': currency } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ items: [{ price: '$1.00' }, { price: '$2.00' }] });
        });

        it('applies to nested properties of each object in an array dataset', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: [{ c: { n: 'a' } }, { c: { n: 'b' } }], config: { 'c.n': upper } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual([{ c: { n: 'A' } }, { c: { n: 'B' } }]);
        });

        it('ignores paths whose segments are missing or null', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { a: null, b: {} }, config: { 'a.x': upper, 'b.x': upper, 'z.y': upper } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ a: null, b: {} });
        });

        it('prefers a literal key that contains a dot', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { 'a.b': 'x', a: { b: 'y' } }, config: { 'a.b': upper } }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ 'a.b': 'X', a: { b: 'y' } });
        });

        it('works with declarative config', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { customer: { name: 'bob' } } },
                slots: { config: () => h(CuiDataAdapterConfig, { field: 'customer.name', formatter: upper }) }
            });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ customer: { name: 'BOB' } });
        });
    });

    describe('slots', () => {
        it('exposes the resultset to the default slot', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'bob' }, config: { name: upper } },
                slots: { default: props => h('span', { class: 'out' }, props.resultset?.name ?? '') }
            });
            await flushPromises();
            expect(wrapper.find('.out').text()).toBe('BOB');
        });
    });

    describe('reprocessing', () => {
        it('reprocesses when the dataset reference changes', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'a' }, config: { name: upper } }
            });
            await flushPromises();
            await wrapper.setProps({ dataset: { name: 'b' } });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'B' });
        });

        it('reprocesses when the array length changes', async () => {
            const dataset = [{ name: 'a' }];
            const wrapper = mount(CuiDataAdapter, { props: { dataset, config: { name: upper } } });
            await flushPromises();
            const count = wrapper.emitted('change').length;
            await wrapper.setProps({ dataset: [...dataset, { name: 'b' }] });
            await flushPromises();
            expect(wrapper.emitted('change').length).toBeGreaterThan(count);
            expect(lastChange(wrapper)).toEqual([{ name: 'A' }, { name: 'B' }]);
        });

        it('batches multiple triggers in one tick into a single run', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: [{ name: 'a' }], config: { name: upper }, triggerOn: 1 },
                slots: triggerSlot
            });
            await flushPromises();
            const count = wrapper.emitted('change').length;
            await wrapper.setProps({ dataset: [{ name: 'a' }, { name: 'b' }], triggerOn: 2 });
            await flushPromises();
            expect(wrapper.emitted('change').length).toBe(count + 1);
            expect(triggerText(wrapper)).toBe('2');
        });

        it('detects nested changes when deepWatch is true', async () => {
            const dataset = reactiveDataset({ name: 'a' });
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset, config: { name: upper }, deepWatch: true }
            });
            await flushPromises();
            dataset.name = 'b';
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'B' });
        });

        it('does not detect nested changes when deepWatch is false', async () => {
            const dataset = reactiveDataset({ name: 'a' });
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset, config: { name: upper }, deepWatch: false }
            });
            await flushPromises();
            const count = wrapper.emitted('change').length;
            dataset.name = 'b';
            await flushPromises();
            expect(wrapper.emitted('change').length).toBe(count);
        });
    });

    describe('triggerOn', () => {
        it('reprocesses when triggerOn goes from unset to a value', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'a' }, config: { name: upper }, deepWatch: false },
                slots: triggerSlot
            });
            await flushPromises();
            expect(triggerText(wrapper)).toBe('');
            const count = wrapper.emitted('change').length;
            await wrapper.setProps({ triggerOn: 1 });
            await flushPromises();
            expect(wrapper.emitted('change').length).toBe(count + 1);
            expect(triggerText(wrapper)).toBe('1');
        });

        it('reprocesses when the value changes to a different non-empty value', async () => {
            const dataset = { name: 'a' };
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset, config: { name: upper }, deepWatch: false, triggerOn: 1 },
                slots: triggerSlot
            });
            await flushPromises();
            const count = wrapper.emitted('change').length;
            await wrapper.setProps({ triggerOn: 2 });
            await flushPromises();
            expect(wrapper.emitted('change').length).toBe(count + 1);
            expect(triggerText(wrapper)).toBe('2');
            await wrapper.setProps({ triggerOn: 3 });
            await flushPromises();
            expect(triggerText(wrapper)).toBe('3');
        });

        it('does not reprocess when the new value is falsy', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'a' }, config: { name: upper }, deepWatch: false, triggerOn: 1 },
                slots: triggerSlot
            });
            await flushPromises();
            const count = wrapper.emitted('change').length;
            await wrapper.setProps({ triggerOn: 0 });
            await flushPromises();
            expect(wrapper.emitted('change').length).toBe(count);
            expect(triggerText(wrapper)).toBe('0');
        });

        it('passes the trigger value to the default slot after processing', async () => {
            const seen = [];
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'a' }, config: { name: upper }, deepWatch: false },
                slots: { default: p => { seen.push({ trigger: p.trigger, resultset: p.resultset }); return h('span'); } }
            });
            await flushPromises();
            await wrapper.setProps({ triggerOn: 5 });
            await flushPromises();
            const last = seen.at(-1);
            expect(last.trigger).toBe(5);
            expect(last.resultset).toEqual({ name: 'A' });
        });
    });

    describe('disabled', () => {
        it('does not process or emit when disabled', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'a' }, config: { name: upper }, disabled: true }
            });
            await flushPromises();
            expect(wrapper.emitted('change')).toBeFalsy();
        });

        it('ignores dataset changes while disabled and keeps the last resultset', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'a' }, config: { name: upper } }
            });
            await flushPromises();
            await wrapper.setProps({ disabled: true });
            await wrapper.setProps({ dataset: { name: 'b' } });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'A' });
            expect(wrapper.vm.resultset).toEqual({ name: 'A' });
        });

        it('does not reprocess on re-enable until the next trigger', async () => {
            const wrapper = mount(CuiDataAdapter, {
                props: { dataset: { name: 'a' }, config: { name: upper }, disabled: true }
            });
            await flushPromises();
            await wrapper.setProps({ disabled: false });
            await flushPromises();
            expect(wrapper.emitted('change')).toBeFalsy();
            await wrapper.setProps({ dataset: { name: 'b' } });
            await flushPromises();
            expect(lastChange(wrapper)).toEqual({ name: 'B' });
        });
    });
});

function reactiveDataset(obj) {
    return reactive(obj);
}
