<script setup>
import { computed, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHeader from '../components/PageHeader.vue'
import { state, loginUser, registerUser, logoutUser, updateNickname, replaceAllData, resetDemoData } from '../utils/storage'

// 用户中心包含本地演示登录/注册、昵称设置和数据备份恢复。
const mode = ref('login')
const authForm = reactive({ username: '', password: '', nickname: '' })
const nicknameInput = ref(state.currentUser.nickname)
const fileInput = ref(null)
const accountLabel = computed(() => state.isLoggedIn ? '已登录本地演示账户' : '当前未登录')

// 本地演示认证：先做用户名和密码格式校验，再调用数据层匹配或创建账户。
function submitAuth() {
  // 表单采用基础正则校验；注意这里只是本地演示认证，不具备真实网站的安全性。
  if (!/^[a-zA-Z0-9_]{3,16}$/.test(authForm.username)) return ElMessage.warning('用户名需为 3-16 位字母、数字或下划线')
  if (authForm.password.length < 6) return ElMessage.warning('密码至少需要 6 位')
  try {
    if (mode.value === 'login') loginUser(authForm)
    else registerUser(authForm)
    authForm.password = ''
    ElMessage.success(mode.value === 'login' ? '登录成功' : '注册成功')
  } catch (error) { ElMessage.error(error.message) }
}

// 保存昵称时调用数据层统一校验，并同步更新当前演示用户资料。
function saveNickname() {
  try {
    updateNickname(nicknameInput.value)
    ElMessage.success('昵称已保存')
  } catch (error) { ElMessage.warning(error.message) }
}

// 将当前浏览器内的演示数据序列化为 JSON 文件，供用户备份。
function exportData() {
  const backup = {
    exportedAt: new Date().toISOString(),
    app: 'QingZhang',
    ...JSON.parse(JSON.stringify(state)),
  }
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `青账数据备份_${new Date().toISOString().slice(0, 10)}.json`
  anchor.click()
  URL.revokeObjectURL(url)
  ElMessage.success('备份文件已生成')
}

function chooseImport() { fileInput.value?.click() }
// 读取用户选中的 JSON 文件，解析成功后整体恢复本地状态。
async function importData(event) {
  const file = event.target.files?.[0]
  if (!file) return
  try {
    const parsed = JSON.parse(await file.text())
    replaceAllData(parsed)
    ElMessage.success('数据恢复成功')
  } catch (error) {
    ElMessage.error(error.message || '文件无法读取，请检查 JSON 格式')
  } finally {
    event.target.value = ''
  }
}

// 恢复初始演示数据前二次确认，避免用户意外丢失当前记录。
async function resetData() {
  try {
    await ElMessageBox.confirm('此操作会将当前浏览器中的青账数据恢复为初始演示数据，无法撤销。建议先导出备份。', '重置数据', { type: 'warning', confirmButtonText: '确认重置', cancelButtonText: '取消' })
    resetDemoData()
    nicknameInput.value = state.currentUser.nickname
    ElMessage.success('演示数据已重置')
  } catch { /* 用户取消 */ }
}
</script>

<template>
  <div>
    <PageHeader title="用户中心" description="管理本地演示账户、个人资料与数据备份。" />

    <div class="profile-grid">
      <section class="panel profile-card">
        <div class="panel-heading"><div><h3>账户信息</h3><p>{{ accountLabel }}</p></div><el-tag :type="state.isLoggedIn ? 'success' : 'info'">{{ state.isLoggedIn ? '在线' : '未登录' }}</el-tag></div>
        <div v-if="state.isLoggedIn" class="profile-user"><el-avatar :size="64">{{ state.currentUser.nickname.slice(0, 1) }}</el-avatar><div><strong>{{ state.currentUser.nickname }}</strong><span>@{{ state.currentUser.username }}</span></div></div>
        <div v-if="state.isLoggedIn" class="profile-settings">
          <el-form label-position="top"><el-form-item label="修改昵称"><el-input v-model="nicknameInput" maxlength="16" /></el-form-item><el-button type="primary" @click="saveNickname">保存昵称</el-button><el-button @click="logoutUser">退出登录</el-button></el-form>
        </div>
        <div v-else class="auth-box">
          <el-radio-group v-model="mode" class="auth-tabs"><el-radio-button value="login">登录</el-radio-button><el-radio-button value="register">注册</el-radio-button></el-radio-group>
          <el-form label-position="top" @submit.prevent="submitAuth">
            <el-form-item label="用户名"><el-input v-model="authForm.username" autocomplete="username" placeholder="3-16 位字母、数字或下划线" /></el-form-item>
            <el-form-item v-if="mode === 'register'" label="昵称"><el-input v-model="authForm.nickname" placeholder="请输入昵称（选填）" /></el-form-item>
            <el-form-item label="密码"><el-input v-model="authForm.password" type="password" show-password autocomplete="current-password" placeholder="至少 6 位" @keyup.enter="submitAuth" /></el-form-item>
            <el-button type="primary" class="full-button" @click="submitAuth">{{ mode === 'login' ? '登录' : '创建本地账户' }}</el-button>
          </el-form>
          <p class="auth-tip">演示账户：student / 123456。注册信息仅保存在当前浏览器。</p>
        </div>
      </section>

      <section class="panel backup-card">
        <div class="panel-heading"><div><h3>数据备份与恢复</h3><p>将本地数据导出为 JSON 文件，方便保存和迁移。</p></div><el-icon class="backup-icon"><FolderOpened /></el-icon></div>
        <div class="backup-action"><div><strong>导出数据</strong><span>下载个人账单、宿舍成员和共同账单备份。</span></div><el-button type="primary" plain @click="exportData">导出 JSON</el-button></div>
        <div class="backup-action"><div><strong>恢复数据</strong><span>选择此前导出的青账 JSON 文件。</span></div><el-button plain @click="chooseImport">选择文件</el-button><input ref="fileInput" type="file" accept=".json,application/json" hidden @change="importData" /></div>
        <div class="backup-action"><div><strong>恢复初始数据</strong><span>清空当前修改并重新载入演示账单。</span></div><el-button type="danger" plain @click="resetData">重置数据</el-button></div>
        <el-alert title="隐私与安全说明" type="warning" :closable="false" show-icon description="这是课程设计用的纯前端演示。账号密码保存在浏览器本地，不加密、不具备真实身份认证能力；请勿填写真实常用密码或敏感信息。" />
      </section>
    </div>

    <section class="panel about-panel"><div class="panel-heading"><div><h3>项目说明</h3><p>青账 · 个人记账与宿舍费用分摊系统</p></div><el-tag>Web 课程设计</el-tag></div><div class="about-tags"><el-tag effect="plain">Vue 3</el-tag><el-tag effect="plain">Vue Router</el-tag><el-tag effect="plain">Element Plus</el-tag><el-tag effect="plain">ECharts</el-tag><el-tag effect="plain">jQuery</el-tag><el-tag effect="plain">localStorage</el-tag></div><p>本项目采用纯前端架构，提供个人收支管理、宿舍费用均摊和数据可视化功能。所有数据默认保存在当前浏览器中，不提供跨设备同步。</p></section>
  </div>
</template>
