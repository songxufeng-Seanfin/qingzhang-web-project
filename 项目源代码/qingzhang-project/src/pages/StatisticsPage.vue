<script setup>
import { computed, ref } from 'vue'
import PageHeader from '../components/PageHeader.vue'
import ChartPanel from '../components/ChartPanel.vue'
import { state } from '../utils/storage'
import { categoryExpenseData, monthlyTrendData, roomMemberSummary } from '../utils/finance'
import { currentMonthString, formatMoney } from '../utils/format'

// 饼图按所选月份统计；趋势图固定查看最近六个月。
const selectedMonth = ref(currentMonthString())
const pieData = computed(() => categoryExpenseData(state.transactions, selectedMonth.value))
const trendData = computed(() => monthlyTrendData(state.transactions, 6))
const members = computed(() => roomMemberSummary(state.room))
const totalExpenseFen = computed(() => state.transactions.filter((item) => item.type === 'expense' && item.date.startsWith(selectedMonth.value)).reduce((sum, item) => sum + item.amountFen, 0))

// ECharts 饼图配置：显示当前月份不同消费分类的金额占比。
const pieOption = computed(() => ({
  tooltip: { trigger: 'item', formatter: '{b}: ¥{c} ({d}%)' },
  legend: { bottom: 0, left: 'center', itemWidth: 10, itemHeight: 10, textStyle: { color: '#778399' } },
  series: [{ type: 'pie', radius: ['48%', '72%'], center: ['50%', '43%'], avoidLabelOverlap: true, itemStyle: { borderRadius: 7, borderColor: '#fff', borderWidth: 3 }, label: { show: false }, emphasis: { label: { show: true, fontSize: 16, fontWeight: 700, formatter: '¥{c}' } }, data: pieData.value }],
}))
// ECharts 折线图配置：对比最近六个月的收入和支出变化。
const trendOption = computed(() => ({
  tooltip: { trigger: 'axis', valueFormatter: (value) => `¥${Number(value).toFixed(2)}` },
  legend: { top: 0, right: 8, textStyle: { color: '#778399' } },
  grid: { left: 18, right: 18, top: 42, bottom: 20, containLabel: true },
  xAxis: { type: 'category', boundaryGap: false, data: trendData.value.map((item) => item.month), axisLine: { lineStyle: { color: '#e6ebf2' } }, axisLabel: { color: '#8b96a8' } },
  yAxis: { type: 'value', axisLabel: { color: '#8b96a8', formatter: (value) => `¥${value}` }, splitLine: { lineStyle: { color: '#eef1f5' } } },
  series: [
    { name: '收入', type: 'line', smooth: true, symbolSize: 7, data: trendData.value.map((item) => item.income), lineStyle: { width: 3, color: '#4389e8' }, itemStyle: { color: '#4389e8' }, areaStyle: { color: 'rgba(67,137,232,.08)' } },
    { name: '支出', type: 'line', smooth: true, symbolSize: 7, data: trendData.value.map((item) => item.expense), lineStyle: { width: 3, color: '#f2a45c' }, itemStyle: { color: '#f2a45c' }, areaStyle: { color: 'rgba(242,164,92,.08)' } },
  ],
}))
// ECharts 柱状图配置：比较宿舍成员累计应承担的共同费用。
const roomOption = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (value) => `¥${Number(value).toFixed(2)}` },
  grid: { left: 18, right: 18, top: 18, bottom: 20, containLabel: true },
  xAxis: { type: 'category', data: members.value.map((item) => item.name), axisLabel: { color: '#8b96a8' }, axisLine: { lineStyle: { color: '#e6ebf2' } } },
  yAxis: { type: 'value', axisLabel: { color: '#8b96a8', formatter: (value) => `¥${value}` }, splitLine: { lineStyle: { color: '#eef1f5' } } },
  series: [{ name: '累计应付', type: 'bar', barWidth: 34, data: members.value.map((item) => item.owedFen / 100), itemStyle: { color: '#69a3ef', borderRadius: [6, 6, 0, 0] } }],
}))
</script>

<template>
  <div>
    <PageHeader title="数据统计" description="通过图表查看个人消费结构、收支趋势和宿舍费用分布。">
      <el-date-picker v-model="selectedMonth" type="month" value-format="YYYY-MM" placeholder="选择统计月份" />
    </PageHeader>

    <div class="analytics-highlight"><div><span>{{ selectedMonth }} · 个人支出</span><strong>{{ formatMoney(totalExpenseFen) }}</strong></div><div class="analytics-note"><el-icon><DataAnalysis /></el-icon><span>图表根据当前浏览器保存的账单实时生成</span></div></div>

    <div class="chart-grid">
      <section class="panel chart-panel"><div class="panel-heading"><div><h3>消费分类占比</h3><p>所选月份的支出构成</p></div><el-tag effect="plain">分类分析</el-tag></div><ChartPanel :option="pieOption" height="310px" /><el-empty v-if="!pieData.length" description="该月份暂无支出数据" :image-size="64" /></section>
      <section class="panel chart-panel"><div class="panel-heading"><div><h3>月度收支趋势</h3><p>最近六个月收入与支出变化</p></div><el-tag effect="plain">趋势分析</el-tag></div><ChartPanel :option="trendOption" height="310px" /></section>
      <section class="panel chart-panel room-chart-panel"><div class="panel-heading"><div><h3>宿舍成员累计分摊</h3><p>各成员参与共同账单的应付金额</p></div><el-tag effect="plain">宿舍分析</el-tag></div><ChartPanel :option="roomOption" height="280px" /><p class="chart-footnote">说明：本图按宿舍共同账单的参与情况计算，不代表成员个人全部消费。</p></section>
    </div>
  </div>
</template>
