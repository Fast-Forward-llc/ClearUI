<!--
Copyright (c) Fast Forward, LLC. All rights reserved.
Licensed under the MIT License. See LICENSE file in the project root for full license information.
-->
<template>
    <div>
        <slot name="config" :config="iconfig"></slot>
        <slot :resultset="resultset" :trigger="triggerValue" ></slot>
    </div>
</template>
<script>
    import { provide } from 'vue';
    import { deepCopy } from '../js/common.js';
    export default {
        props: {
            dataset: null,
            config: null,
            deepWatch: { type: Boolean, default: false },
            triggerOn: null,
            disabled: { type: Boolean, default: false },
        },
        data() {
            return {
                resultset: null,
                processDataQueued: false,
                triggerValue: null
            }
        },
        methods: {
            QueueProcessData(dataset, triggerVal) {
                if (this.disabled) return;
                if (triggerVal) this.pendingTrigger = triggerVal;
                if (this.processDataQueued) return;
                this.processDataQueued = true;
                this.$nextTick(() => {
                    this.processDataQueued = false;
                    this.ProcessData(dataset);
                    if (this.pendingTrigger) this.triggerValue = this.pendingTrigger;
                    this.pendingTrigger = null;
                });
            },
            ProcessData(newVal) {
                if (this.disabled) return;
                this.tmpData = deepCopy(newVal);
                if (Array.isArray(newVal)) this.ProcessArray(this.tmpData);
                else this.ProcessObject(this.tmpData);
                this.resultset = this.tmpData;
                this.$emit('change', this.resultset);
            },
            ProcessArray(data) {
                data.forEach((item, index) => {
                    this.ProcessObject(item);
                });
            },
            ProcessObject(data) {
                if (!data) return;
                if (typeof data != 'object') return;
                console.log('ProcessObject', this.dataset);
                let fields = Object.keys(this.iconfig);
                fields.forEach((field) => {
                    if (typeof this.iconfig[field] !== 'function') return;
                    if (field in data) this.ApplyFormatter(data, field, this.iconfig[field]);
                    else if (field.includes('.')) this.ApplyPath(data, field.split('.'), this.iconfig[field]);
                });
            },
            ApplyPath(target, path, formatter) {
                if (!target || typeof target !== 'object') return;
                if (Array.isArray(target)) {
                    target.forEach(item => this.ApplyPath(item, path, formatter));
                    return;
                }
                const [key, ...rest] = path;
                if (!rest.length) {
                    this.ApplyFormatter(target, key, formatter);
                    return;
                }
                this.ApplyPath(target[key], rest, formatter);
            },
            ApplyFormatter(target, key, formatter) {
                if (target[key] == undefined) return;
                target[key] = formatter(target[key]);
            }
        },
        watch: {
            triggerOn(newVal) {
                if (this.disabled) return;
                if (!newVal || this.triggerValue == newVal) {
                    this.triggerValue = newVal;
                    return;
                }
                this.QueueProcessData(this.dataset, newVal);
            },
            dataset: {
                handler(newVal, oldVal) {
                    this.QueueProcessData(newVal);
                },
                immediate: true
            },
            config: {
                handler(newVal) {
                    console.log('config changed:', newVal);
                    Object.assign(this.iconfig, newVal);
                },
                deep: true,
                immediate: true
            }
        },
        setup() {
            const iconfig = { qwerty: () => console.log('qwerty') };
            console.log('setup:', iconfig);
            provide('_DataAdapter.Config_', iconfig);
            return {
                iconfig

            };
        },
        created() {
            this.$watch(
                () => this.dataset?.length ?? 0,
                (newLength, oldLength) => {
                    this.QueueProcessData(this.dataset);
                }
            )
            if (this.deepWatch) {
                this.$watch(
                    () => this.dataset,
                    (newVal, oldVal) => {
                        this.QueueProcessData(newVal);
                    },
                    { deep: true }
                );
            }
        }
    };
</script>