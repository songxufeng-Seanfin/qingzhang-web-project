<script setup>
import { computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { useRouter } from 'vue-router'
import PageHeader from '../components/PageHeader.vue'
import StatCard from '../components/StatCard.vue'
import { state } from '../utils/storage'
import { transactionSummary, roomMemberSummary } from '../utils/finance'
import { currentMonthString, formatMoney, formatDate } from '../utils/format'

const router = useRouter()

// 首页的数据均从统一状态仓库读取，并通过 computed 自动响应账单变化。
const summary = computed(() => transactionSummary(state.transactions, currentMonthString()))
const memberSummary = computed(() => roomMemberSummary(state.room))
// 汇总宿舍成员尚未确认的金额，供首页提醒卡片使用。
const pendingFen = computed(() => memberSummary.value.reduce((sum, member) => sum + member.pendingFen, 0))
// 复制数组后再排序，避免直接改变原始账单的存储顺序。
const recentTransactions = computed(() => [...state.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5))
const greeting = computed(() => state.currentUser.nickname || '青账用户')
</script>

<template>
  <div>
    <PageHeader title="首页总览" description="欢迎回来，查看你的收支情况与宿舍账单动态。">
      <el-button type="primary" :icon="Plus" @click="router.push('/ledger')">记一笔</el-button>
    </PageHeader>

    <section class="welcome-banner">
      <div>
        <span class="banner-kicker">PERSONAL FINANCE OVERVIEW</span>
        <h2>{{ greeting }}，今天也要理性记账。</h2>
        <p>每一笔记录都清晰可见，让日常开支更有规划。</p>
      </div>
      <div class="banner-art"><div class="art-circle"></div><div class="art-card"><span>本月结余</span><strong>{{ formatMoney(summary.balanceFen) }}</strong><small>收支一目了然</small></div></div>
    </section>

    <div class="stats-grid">
      <StatCard label="本月收入" :value="formatMoney(summary.incomeFen)" hint="本月所有收入记录" icon="Wallet" tone="blue" />
      <StatCard label="本月支出" :value="formatMoney(summary.expenseFen)" hint="本月所有支出记录" icon="ShoppingBag" tone="orange" />
      <StatCard label="本月结余" :value="formatMoney(summary.balanceFen)" hint="收入减去支出" icon="Coin" tone="green" />
      <StatCard label="宿舍待结算" :value="formatMoney(pendingFen)" hint="所有成员未确认的分摊金额" icon="UserFilled" tone="purple" />
    </div>

    <div class="content-grid dashboard-grid">
      <section class="panel">
        <div class="panel-heading"><div><h3>最近账单</h3><p>近期个人收支记录</p></div><el-button text type="primary" @click="router.push('/ledger')">查看全部 <el-icon><ArrowRight /></el-icon></el-button></div>
        <div v-if="recentTransactions.length" class="transaction-list">
          <div v-for="item in recentTransactions" :key="item.id" class="transaction-row">
            <div class="transaction-symbol" :class="item.type"><el-icon><component :is="item.type === 'income' ? 'Top' : 'Bottom'" /></el-icon></div>
            <div class="transaction-info"><strong>{{ item.title }}</strong><span>{{ item.category }} · {{ formatDate(item.date) }}</span></div>
            <strong class="transaction-amount" :class="item.type">{{ item.type === 'income' ? '+' : '-' }}{{ formatMoney(item.amountFen) }}</strong>
          </div>
        </div>
        <el-empty v-else description="还没有账单记录" :image-size="72" />
      </section>

      <section class="panel room-summary-panel">
        <div class="panel-heading"><div><h3>宿舍分摊概览</h3><p>{{ state.room.name }} · {{ state.room.members.length }} 位成员</p></div><el-button text type="primary" @click="router.push('/room')">进入分摊 <el-icon><ArrowRight /></el-icon></el-button></div>
        <div class="member-mini-list">
          <div v-for="member in memberSummary" :key="member.id" class="member-mini-row">
            <el-avatar :size="34">{{ member.name.slice(0, 1) }}</el-avatar>
            <div class="member-mini-name"><strong>{{ member.name }}</strong><span>累计分摊 {{ formatMoney(member.owedFen) }}</span></div>
            <div class="member-mini-amount"><strong>{{ formatMoney(member.pendingFen) }}</strong><span>待结算</span></div>
          </div>
        </div>
        <div class="room-tip"><el-icon><InfoFilled /></el-icon><span>当前为本地模拟账本，所有成员记录保存在此浏览器。</span></div>
      </section>
    </div>
  </div>
</template>
