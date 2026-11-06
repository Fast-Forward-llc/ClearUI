<!--
Copyright (c) Fast Forward, LLC. All rights reserved.
Licensed under the MIT License. See LICENSE file in the project root for full license information.
-->
<template>
    <div>
        <slot name="config" :config="iconfig"></slot>
        <slot :resultset="resultset"></slot>
    </div>
</template>
<script>
    import { provide } from 'vue';
    import { deepCopy } from '../js/common.js';
    export default {
        props: {
            dataset: null,
            config: null,
        },
        data() {
            return {
                resultset: null,
            }
        },
        methods: {
            ProcessData(newVal) {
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
                console.log('ProcessObject',this.dataset);
                let fields = Object.keys(this.iconfig);
                fields.forEach((field) => {
                    if (data[field] == undefined) return;
                    if (typeof this.iconfig[field] !== 'function') return;
                    data[field] = this.iconfig[field](data[field]);
                });
            }
        },
        watch: {
            dataset: {
                handler(newVal, oldVal) {
                    this.$nextTick(()=>this.ProcessData(this.dataset));
                },
                deep: true,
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
            const iconfig = {qwerty:()=>console.log('qwerty')};
            console.log('setup:', iconfig);
            provide('_DataAdapter.Config_', iconfig);
            return {
                iconfig 

            };
        }
    };</script>