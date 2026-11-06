<!--
Copyright (c) Fast Forward, LLC. All rights reserved.
Licensed under the MIT License. See LICENSE file in the project root for full license information.
-->
<template><span data-adapter-config :field="field"></span></template>
<script>
    import { inject } from 'vue';
    import { deepCopy } from '../js/common.js';
    export default {
        props: {
            field: { type: String },
            formatter: { type: Function }
        },
        data() {
            return {
                config: {},
                resultset: null,
            }
        },
        watch: {
            field(newVal, oldVal) {
                this.config = inject('_DataAdapter.Config_');
                if (oldVal && this.config && this.config[oldVal])
                    delete this.config[oldVal];
                this.$nextTick(() => {
                    if (newVal && this.config)
                        this.config[newVal] = this.formatter;
                });
            },
            formatter(newVal, oldVal) {
                if (this.field && this.config)
                    this.config[this.field] = newVal;
            }
        },
        created() {
            this.config = inject('_DataAdapter.Config_');
            console.log('created:', this.config);
            if (this.field && this.formatter && this.config)
                this.config[this.field] = this.formatter;
        }
    };</script>