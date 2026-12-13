import { createRouter, createWebHistory } from 'vue-router'
import DashboardPage from '../pages/DashboardPage.vue'
import LedgerPage from '../pages/LedgerPage.vue'
import RoomPage from '../pages/RoomPage.vue'
import StatisticsPage from '../pages/StatisticsPage.vue'
import ProfilePage from '../pages/ProfilePage.vue'

// 课程要求至少 4 个基于路由的视图，本项目规划 5 个一级页面。
const routes = [
  { path: '/', name: 'dashboard', component: DashboardPage, meta: { title: '首页总览' } },
  { path: '/ledger', name: 'ledger', component: LedgerPage, meta: { title: '个人账本' } },
  { path: '/room', name: 'room', component: RoomPage, meta: { title: '宿舍分摊' } },
  { path: '/statistics', name: 'statistics', component: StatisticsPage, meta: { title: '数据统计' } },
  { path: '/profile', name: 'profile', component: ProfilePage, meta: { title: '用户中心' } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0, behavior: 'smooth' }),
})

export default router
