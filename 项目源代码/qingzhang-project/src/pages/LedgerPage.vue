<script setup>
import { computed, reactive, ref } from 'vue'
import { Plus, Search } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import PageHeader from '../components/PageHeader.vue'
import { state, addTransaction, updateTransaction, deleteTransaction } from '../utils/storage'
import { yuanToFen, fenToYuan, formatMoney, formatDate, todayString } from '../utils/format'

// 控制新增/编辑弹窗，以及当前正在编辑的账单 ID。
const dialogVisible = ref(false)
const editingId = ref('')
const filters = reactive({ keyword: '', type: 'all', category: 'all', month: '' })
const form = reactive({ type: 'expense', title: '', category: '餐饮', amount: '', date: todayString(), note: '' })
// 根据收支类型切换可选分类，收入和支出使用不同的分类列表。
const categories = computed(() => form.type === 'income' ? state.incomeCategories : state.expenseCategories)
// 按类型、分类、月份和关键词逐层筛选，结果只用于展示，不修改原始数据。
const filteredRows = computed(() => state.transactions
  .filter((item) => filters.type === 'all' || item.type === filters.type)
  .filter((item) => filters.category === 'all' || item.category === filters.category)
  .filter((item) => !filters.month || item.date.startsWith(filters.month))
  .filter((item) => !filters.keyword || `${item.title} ${item.note} ${item.category}`.toLowerCase().includes(filters.keyword.toLowerCase()))
  .sort((a, b) => b.date.localeCompare(a.date)))
const totalIncome = computed(() => filteredRows.value.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amountFen, 0))
const totalExpense = computed(() => filteredRows.value.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amountFen, 0))

// 清空表单并恢复默认值，避免上一次编辑内容残留到下一次新增。
function resetForm() {
  Object.assign(form, { type: 'expense', title: '', category: '餐饮', amount: '', date: todayString(), note: '' })
}

// 新增模式：清除编辑 ID，重置表单后打开弹窗。
function openCreate() {
  editingId.value = ''
  resetForm()
  dialogVisible.value = true
}

// 编辑模式：把已有账单内容回填到表单，金额从“分”换算为“元”显示。
function openEdit(row) {
  editingId.value = row.id
  Object.assign(form, { ...row, amount: fenToYuan(row.amountFen) })
  dialogVisible.value = true
}

function handleTypeChange() {
  form.category = categories.value[0] || ''
}

// 保存前先校验必填项和金额格式，再统一转换成整数分写入数据仓库。
function saveTransaction() {
  const title = form.title.trim()
  const amount = Number(form.amount)
  if (!title) return ElMessage.warning('请填写账单名称')
  if (!Number.isFinite(amount) || amount <= 0 || !/^\d+(\.\d{1,2})?$/.test(String(form.amount))) return ElMessage.warning('金额必须大于 0，且最多保留两位小数')
  if (!form.date) return ElMessage.warning('请选择日期')
  const payload = { type: form.type, title, category: form.category, amountFen: yuanToFen(amount), date: form.date, note: form.note.trim() }
  if (editingId.value) updateTransaction(editingId.value, payload)
  else addTransaction(payload)
  dialogVisible.value = false
  ElMessage.success(editingId.value ? '账单已更新' : '账单已添加')
}

// 删除前要求用户二次确认，防止误删账单。
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除「${row.title}」这笔账单吗？`, '删除确认', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' })
    deleteTransaction(row.id)
    ElMessage.success('账单已删除')
  } catch { /* 用户取消删除时不执行操作 */ }
}

// 一键恢复全部筛选条件。
function resetFilters() {
  Object.assign(filters, { keyword: '', type: 'all', category: 'all', month: '' })
}
</script>

<template>
  <div>
    <PageHeader title="个人账本" description="管理每一笔收入与支出，支持新增、编辑、删除和筛选。">
      <el-button type="primary" :icon="Plus" @click="openCreate">新增账单</el-button>
    </PageHeader>

    <div class="ledger-summary-grid">
      <div class="ledger-summary income-summary"><span>筛选结果收入</span><strong>{{ formatMoney(totalIncome) }}</strong></div>
      <div class="ledger-summary expense-summary"><span>筛选结果支出</span><strong>{{ formatMoney(totalExpense) }}</strong></div>
      <div class="ledger-summary balance-summary"><span>筛选结果结余</span><strong>{{ formatMoney(totalIncome - totalExpense) }}</strong></div>
    </div>

    <section class="panel">
      <div class="filter-toolbar">
        <el-input v-model="filters.keyword" placeholder="搜索名称、分类或备注" clearable :prefix-icon="Search" class="filter-search" />
        <el-select v-model="filters.type" placeholder="收支类型" style="width: 130px"><el-option label="全部类型" value="all"/><el-option label="收入" value="income"/><el-option label="支出" value="expense"/></el-select>
        <el-select v-model="filters.category" placeholder="全部分类" style="width: 140px"><el-option label="全部分类" value="all"/><el-option v-for="item in [...new Set([...state.incomeCategories, ...state.expenseCategories])]" :key="item" :label="item" :value="item"/></el-select>
        <el-date-picker v-model="filters.month" type="month" value-format="YYYY-MM" placeholder="选择月份" style="width: 150px" />
        <el-button @click="resetFilters">重置</el-button>
      </div>

      <el-table :data="filteredRows" stripe style="width: 100%" empty-text="没有找到符合条件的账单">
        <el-table-column label="账单名称" min-width="170"><template #default="{ row }"><div class="table-title"><span class="table-dot" :class="row.type"></span><strong>{{ row.title }}</strong></div></template></el-table-column>
        <el-table-column prop="category" label="分类" width="120" />
        <el-table-column prop="date" label="日期" width="130"><template #default="{ row }">{{ formatDate(row.date) }}</template></el-table-column>
        <el-table-column label="金额" width="150" align="right"><template #default="{ row }"><strong :class="row.type === 'income' ? 'money-income' : 'money-expense'">{{ row.type === 'income' ? '+' : '-' }}{{ formatMoney(row.amountFen) }}</strong></template></el-table-column>
        <el-table-column prop="note" label="备注" min-width="150" show-overflow-tooltip />
        <el-table-column label="操作" width="140" fixed="right"><template #default="{ row }"><el-button link type="primary" @click="openEdit(row)">编辑</el-button><el-button link type="danger" @click="handleDelete(row)">删除</el-button></template></el-table-column>
      </el-table>
      <div class="table-footnote">共 {{ filteredRows.length }} 条记录 · 数据自动保存在当前浏览器</div>
    </section>

    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑账单' : '新增账单'" width="520px" destroy-on-close>
      <el-form label-position="top" :model="form">
        <el-form-item label="收支类型"><el-radio-group v-model="form.type" @change="handleTypeChange"><el-radio-button value="expense">支出</el-radio-button><el-radio-button value="income">收入</el-radio-button></el-radio-group></el-form-item>
        <el-form-item label="账单名称" required><el-input v-model="form.title" maxlength="30" placeholder="例如：午餐、生活费" /></el-form-item>
        <div class="form-two-columns">
          <el-form-item label="金额（元）" required><el-input v-model="form.amount" type="number" min="0.01" step="0.01" placeholder="0.00" /></el-form-item>
          <el-form-item label="分类"><el-select v-model="form.category" style="width: 100%"><el-option v-for="item in categories" :key="item" :label="item" :value="item" /></el-select></el-form-item>
        </div>
        <el-form-item label="日期" required><el-date-picker v-model="form.date" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></el-form-item>
        <el-form-item label="备注"><el-input v-model="form.note" type="textarea" :rows="2" maxlength="100" show-word-limit placeholder="可填写消费说明（选填）" /></el-form-item>
      </el-form>
      <template #footer><el-button @click="dialogVisible = false">取消</el-button><el-button type="primary" @click="saveTransaction">保存账单</el-button></template>
    </el-dialog>
  </div>
</template>
