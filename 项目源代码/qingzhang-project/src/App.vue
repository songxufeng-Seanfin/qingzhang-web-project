<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import ScrollTopButton from './components/ScrollTopButton.vue'
import { state } from './utils/storage'

const route = useRoute()
// 根据当前路由元信息显示顶部标题，避免每个页面重复维护标题。
const pageTitle = computed(() => route.meta.title || '青账')

// 统一维护侧边导航项目；新增一级页面时，在这里补充入口。
const menus = [
  { path: '/', title: '首页总览', icon: 'DataBoard' },
  { path: '/ledger', title: '个人账本', icon: 'Wallet' },
  { path: '/room', title: '宿舍分摊', icon: 'UserFilled' },
  { path: '/statistics', title: '数据统计', icon: 'TrendCharts' },
  { path: '/profile', title: '用户中心', icon: 'User' },
]
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">青</div>
        <div><strong>青账</strong><span>QING ZHANG</span></div>
      </div>
      <div class="side-caption">工作台</div>
      <nav class="side-nav">
        <router-link v-for="menu in menus" :key="menu.path" :to="menu.path" class="nav-item" :class="{ active: route.path === menu.path }">
          <el-icon><component :is="menu.icon" /></el-icon>
          <span>{{ menu.title }}</span>
          <el-icon v-if="route.path === menu.path" class="nav-arrow"><ArrowRight /></el-icon>
        </router-link>
      </nav>
      <div class="sidebar-bottom">
        <div class="help-card">
          <div class="help-icon"><el-icon><InfoFilled /></el-icon></div>
          <strong>本地演示模式</strong>
          <p>数据保存在当前浏览器，不会上传至服务器。</p>
        </div>
        <div class="sidebar-foot">青账 · Web 课程设计</div>
      </div>
    </aside>

    <section class="main-column">
      <header class="topbar">
        <div class="breadcrumb"><span>青账</span><el-icon><ArrowRight /></el-icon><strong>{{ pageTitle }}</strong></div>
        <div class="topbar-right">
          <span class="local-badge"><i></i> 本地数据已启用</span>
          <router-link to="/profile" class="user-chip">
            <el-avatar :size="32">{{ (state.currentUser.nickname || '青').slice(0, 1) }}</el-avatar>
            <span>{{ state.currentUser.nickname || '青账用户' }}</span>
            <el-icon><ArrowDown /></el-icon>
          </router-link>
        </div>
      </header>
      <main class="page-content">
        <router-view v-slot="{ Component }">
          <transition name="page-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
      <footer class="app-footer">© 2026 青账 · 个人记账与宿舍费用分摊系统 <span>仅供课程设计演示使用</span></footer>
    </section>
    <ScrollTopButton />
  </div>
</template>
