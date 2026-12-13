<script setup>
import { onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({ option: { type: Object, required: true }, height: { type: String, default: '300px' } })
const chartElement = ref(null)
let chart = null
let resizeObserver = null

// 首次渲染时创建 ECharts 实例，后续数据变化时只更新配置。
function renderChart() {
  if (!chartElement.value) return
  if (!chart) chart = echarts.init(chartElement.value)
  // notMerge 保证筛选月份或数据变化时旧配置不会残留。
  chart.setOption(props.option, { notMerge: true })
}

// 等待 DOM 挂载后初始化图表，并监听容器宽度变化以适配窗口。
onMounted(async () => {
  await nextTick()
  renderChart()
  resizeObserver = new ResizeObserver(() => chart?.resize())
  resizeObserver.observe(chartElement.value)
})

watch(() => props.option, () => renderChart(), { deep: true })

// 页面离开时释放监听器和图表实例，避免重复进入页面造成资源累积。
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div ref="chartElement" class="chart-canvas" :style="{ height }" />
</template>
