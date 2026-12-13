<script setup>
import { computed, reactive, ref } from 'vue'
import { Plus, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHeader from '../components/PageHeader.vue'
import { state, addRoomMember, removeRoomMember, addRoomBill, toggleRoomBillSettlement, deleteRoomBill } from '../utils/storage'
import { roomMemberSummary, getBillShares } from '../utils/finance'
import { getRoomMemberBillReferences } from '../utils/roomMembers'
import { formatMoney, formatDate, fenToYuan, yuanToFen, todayString } from '../utils/format'

// 成员输入框、账单弹窗和账单表单状态。
const memberName = ref('')
const dialogVisible = ref(false)
const form = reactive({ title: '', amount: '', payerId: '', date: todayString(), note: '', participantIds: [] })
// 使用统一计算函数统计每位成员的累计应付、已结算和待结算金额。
const summaries = computed(() => roomMemberSummary(state.room))
const allPending = computed(() => summaries.value.reduce((sum, item) => sum + item.pendingFen, 0))

// 新增成员前由数据层检查名称是否为空或重复；页面负责提示操作结果。
function addMember() {
  try {
    addRoomMember(memberName.value)
    memberName.value = ''
    ElMessage.success('成员已添加')
  } catch (error) { ElMessage.warning(error.message) }
}

// 只允许删除没有历史账单关联的成员，避免重算历史均摊金额或改写付款记录。
async function removeMember(member) {
  if (state.room.members.length <= 1) {
    ElMessage.warning('至少保留一名宿舍成员')
    return
  }

  const relatedBills = getRoomMemberBillReferences(state.room.bills, member.id)
  if (relatedBills.length > 0) {
    ElMessage.warning(`该成员关联了 ${relatedBills.length} 笔历史共同账单，为保护原始分摊和结算记录，当前不能直接删除。`)
    return
  }

  try {
    await ElMessageBox.confirm(
      `成员「${member.name}」没有关联历史共同账单，确定删除吗？`,
      '移除成员',
      { type: 'warning' },
    )
  } catch {
    return // 用户取消或关闭确认框，不执行删除。
  }

  try {
    removeRoomMember(member.id)
    ElMessage.success('成员已移除')
  } catch (error) {
    // 数据层保留二次校验，避免页面状态变化时绕过历史数据保护。
    ElMessage.warning(error.message || '成员删除失败')
  }
}

// 打开共同账单弹窗时，默认让现有成员全部参与，付款人默认选第一位成员。
function openBillDialog() {
  Object.assign(form, { title: '', amount: '', payerId: state.room.members[0]?.id || '', date: todayString(), note: '', participantIds: state.room.members.map((item) => item.id) })
  dialogVisible.value = true
}

// 校验账单名称、金额、参与人和付款人关系后再保存。
function saveBill() {
  const amount = Number(form.amount)
  if (!form.title.trim()) return ElMessage.warning('请填写账单名称')
  if (!Number.isFinite(amount) || amount <= 0 || !/^\d+(\.\d{1,2})?$/.test(String(form.amount))) return ElMessage.warning('金额必须大于 0，且最多保留两位小数')
  if (!form.participantIds.length) return ElMessage.warning('至少选择一位参与分摊的成员')
  if (!form.participantIds.includes(form.payerId)) return ElMessage.warning('付款人必须属于本次参与分摊的成员')
  addRoomBill({ title: form.title.trim(), amountFen: yuanToFen(amount), payerId: form.payerId, date: form.date, note: form.note.trim(), participantIds: [...form.participantIds] })
  dialogVisible.value = false
  ElMessage.success('宿舍账单已添加，分摊金额已自动计算')
}

// 根据成员 ID 查找姓名；成员已被移除时显示兜底文字。
function memberNameById(id) {
  return state.room.members.find((item) => item.id === id)?.name || '已移除成员'
}
// 只要有一位参与者尚未结算，该笔共同账单就显示“待结算”。
function billStatus(bill) {
  const shares = getBillShares(bill)
  const pending = shares.some((share) => !bill.settledMemberIds.includes(share.memberId))
  return pending ? '待结算' : '已结清'
}
// 删除共同账单前进行二次确认。
async function deleteBill(bill) {
  try {
    await ElMessageBox.confirm(`确定删除「${bill.title}」吗？`, '删除账单', { type: 'warning' })
    deleteRoomBill(bill.id)
    ElMessage.success('账单已删除')
  } catch { /* 用户取消 */ }
}
</script>

<template>
  <div>
    <PageHeader title="宿舍分摊" description="记录宿舍共同开支，自动计算每位成员的均摊金额。">
      <el-button type="primary" :icon="Plus" @click="openBillDialog">新增共同账单</el-button>
    </PageHeader>

    <section class="room-banner panel">
      <div class="room-banner-title"><div class="room-house-icon"><el-icon><House /></el-icon></div><div><span>当前账本</span><h2>{{ state.room.name }}</h2><p>{{ state.room.members.length }} 位成员 · 本地多人账本模拟</p></div></div>
      <div class="room-total"><span>所有成员待结算合计</span><strong>{{ formatMoney(allPending) }}</strong></div>
    </section>

    <div class="content-grid room-grid">
      <section class="panel">
        <div class="panel-heading"><div><h3>宿舍成员</h3><p>管理参与共同消费的成员</p></div><el-tag type="success" effect="light">{{ state.room.members.length }} 人</el-tag></div>
        <div class="member-add-row"><el-input v-model="memberName" placeholder="输入新成员姓名" maxlength="12" @keyup.enter="addMember"/><el-button type="primary" @click="addMember">添加成员</el-button></div>
        <div class="member-card-list">
          <div v-for="member in summaries" :key="member.id" class="member-card-row">
            <el-avatar :size="40">{{ member.name.slice(0, 1) }}</el-avatar>
            <div class="member-card-info"><strong>{{ member.name }}</strong><span>累计应付 {{ formatMoney(member.owedFen) }}</span></div>
            <div class="member-card-balance"><strong>{{ formatMoney(member.pendingFen) }}</strong><span>待结算</span></div>
            <el-button text type="danger" :icon="Delete" circle aria-label="移除成员" @click="removeMember(member)" />
          </div>
        </div>
      </section>

      <section class="panel split-explain">
        <div class="panel-heading"><div><h3>分摊规则</h3><p>当前版本采用平均分摊</p></div><el-icon class="rule-icon"><ScaleToOriginal /></el-icon></div>
        <div class="rule-formula"><span>单人应付金额</span><strong>账单总额 ÷ 参与人数</strong></div>
        <p class="rule-note">金额以“分”为单位进行计算，无法整除的余数按成员顺序逐分分配，保证所有人的分摊金额之和等于账单总额。</p>
        <div class="rule-example"><span>计算示例</span><div><strong>¥100.00</strong><el-icon><ArrowRight /></el-icon><strong>¥33.34 / ¥33.33 / ¥33.33</strong></div><small>三人共同参与，分摊总额仍为 100.00 元。</small></div>
      </section>
    </div>

    <section class="panel bill-panel">
      <div class="panel-heading"><div><h3>共同账单</h3><p>查看付款人、参与人及结算状态</p></div><span class="bill-count">{{ state.room.bills.length }} 笔账单</span></div>
      <div v-if="state.room.bills.length" class="room-bill-list">
        <article v-for="bill in state.room.bills" :key="bill.id" class="room-bill-card">
          <div class="bill-main"><div class="bill-icon"><el-icon><Receipt /></el-icon></div><div><strong>{{ bill.title }}</strong><span>{{ formatDate(bill.date) }} · {{ bill.note || '无备注' }}</span><small>付款人：{{ memberNameById(bill.payerId) }} · 参与 {{ bill.participantIds.length }} 人</small></div></div>
          <div class="bill-amount"><strong>{{ formatMoney(bill.amountFen) }}</strong><el-tag :type="billStatus(bill) === '已结清' ? 'success' : 'warning'" effect="light">{{ billStatus(bill) }}</el-tag></div>
          <div class="bill-shares">
            <div v-for="share in getBillShares(bill)" :key="share.memberId" class="share-line">
              <span>{{ memberNameById(share.memberId) }}</span><strong>{{ formatMoney(share.amountFen) }}</strong>
              <el-tag v-if="bill.payerId === share.memberId" size="small" type="info">付款人</el-tag>
              <el-checkbox v-else :model-value="bill.settledMemberIds.includes(share.memberId)" @change="(checked) => toggleRoomBillSettlement(bill.id, share.memberId, checked)">已结算</el-checkbox>
            </div>
          </div>
          <div class="bill-actions"><el-button link type="danger" @click="deleteBill(bill)">删除账单</el-button></div>
        </article>
      </div>
      <el-empty v-else description="还没有共同账单，点击右上角新增一笔" :image-size="80" />
    </section>

    <el-dialog v-model="dialogVisible" title="新增宿舍共同账单" width="540px">
      <el-form label-position="top">
        <el-form-item label="账单名称" required><el-input v-model="form.title" placeholder="例如：水电费、宿舍用品" maxlength="30" /></el-form-item>
        <div class="form-two-columns"><el-form-item label="总金额（元）" required><el-input v-model="form.amount" type="number" min="0.01" step="0.01" placeholder="0.00" /></el-form-item><el-form-item label="日期"><el-date-picker v-model="form.date" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item></div>
        <el-form-item label="付款人"><el-select v-model="form.payerId" style="width: 100%"><el-option v-for="member in state.room.members" :key="member.id" :label="member.name" :value="member.id" /></el-select></el-form-item>
        <el-form-item label="参与分摊成员"><el-checkbox-group v-model="form.participantIds"><el-checkbox v-for="member in state.room.members" :key="member.id" :value="member.id">{{ member.name }}</el-checkbox></el-checkbox-group></el-form-item>
        <el-form-item label="备注"><el-input v-model="form.note" placeholder="选填" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialogVisible = false">取消</el-button><el-button type="primary" @click="saveBill">保存并计算</el-button></template>
    </el-dialog>
  </div>
</template>
