import { reactive, watch } from 'vue'
import { createId, currentMonthString, todayString, yuanToFen } from './format'
import { removeRoomMemberFromRoom } from './roomMembers'

// localStorage 中唯一的数据键名。清除该键会恢复到初始演示数据。
const STORAGE_KEY = 'qingzhang-demo-v1'

// 首次打开项目时生成几条示例账单，方便老师直接查看页面效果。
function sampleTransactions() {
  const month = currentMonthString()
  const [year, monthNumber] = month.split('-').map(Number)
  const dateOf = (day) => `${year}-${String(monthNumber).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return [
    { id: createId('tx'), type: 'expense', title: '午餐', category: '餐饮', amountFen: yuanToFen(22.5), date: dateOf(2), note: '食堂二楼' },
    { id: createId('tx'), type: 'expense', title: '地铁出行', category: '交通', amountFen: yuanToFen(6), date: dateOf(3), note: '' },
    { id: createId('tx'), type: 'income', title: '生活费', category: '生活费', amountFen: yuanToFen(1200), date: dateOf(4), note: '家里转入' },
    { id: createId('tx'), type: 'expense', title: '教材资料', category: '学习', amountFen: yuanToFen(48), date: dateOf(6), note: '' },
    { id: createId('tx'), type: 'expense', title: '日用品', category: '购物', amountFen: yuanToFen(35.8), date: dateOf(8), note: '' },
    { id: createId('tx'), type: 'expense', title: '奶茶', category: '餐饮', amountFen: yuanToFen(13), date: dateOf(10), note: '' },
  ]
}

// 统一生成项目初始状态：演示用户、个人账单分类和宿舍共同账单。
function createInitialState() {
  const today = todayString()
  const memberA = { id: createId('member'), name: '我' }
  const memberB = { id: createId('member'), name: '室友 A' }
  const memberC = { id: createId('member'), name: '室友 B' }
  return {
    currentUser: { id: 'local-user', username: 'student', nickname: '青账用户' },
    isLoggedIn: true,
    users: [{ id: 'local-user', username: 'student', password: '123456', nickname: '青账用户' }],
    transactions: sampleTransactions(),
    incomeCategories: ['生活费', '兼职', '奖学金', '其他收入'],
    expenseCategories: ['餐饮', '交通', '购物', '学习', '娱乐', '医疗', '其他支出'],
    room: {
      name: '我的宿舍',
      members: [memberA, memberB, memberC],
      bills: [
        {
          id: createId('bill'), title: '宿舍日用品', amountFen: yuanToFen(90), payerId: memberA.id,
          date: today, note: '洗衣液、纸巾', participantIds: [memberA.id, memberB.id, memberC.id],
          settledMemberIds: [memberA.id],
        },
      ],
    },
  }
}

// 从浏览器读取上次保存的数据；首次使用或数据损坏时回退到初始状态。
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createInitialState()
    const parsed = JSON.parse(raw)
    // 对旧版本或缺少字段的数据进行兜底，避免页面因字段不存在而报错。
    const initial = createInitialState()
    return {
      ...initial,
      ...parsed,
      room: { ...initial.room, ...(parsed.room || {}) },
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : initial.transactions,
      users: Array.isArray(parsed.users) ? parsed.users : initial.users,
    }
  } catch (error) {
    console.warn('读取本地数据失败，已恢复演示数据：', error)
    return createInitialState()
  }
}

export const state = reactive(loadState())

// 监听数据变化并自动写入 localStorage；页面刷新后仍能读取之前的数据。
watch(state, (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch (error) {
    console.error('保存数据失败，可能是浏览器存储空间不足：', error)
  }
}, { deep: true })

// 个人账单新增：生成唯一 ID 并放到列表最前面。
export function addTransaction(payload) {
  state.transactions.unshift({ id: createId('tx'), ...payload })
}

// 个人账单编辑：按 ID 找到原记录，只替换本次修改的字段。
export function updateTransaction(id, payload) {
  const index = state.transactions.findIndex((item) => item.id === id)
  if (index !== -1) state.transactions[index] = { ...state.transactions[index], ...payload }
}

// 个人账单删除：过滤掉目标 ID，其余记录保持不变。
export function deleteTransaction(id) {
  state.transactions = state.transactions.filter((item) => item.id !== id)
}

// 宿舍成员新增：先去掉首尾空格，再检查空名称和重名。
export function addRoomMember(name) {
  const cleanName = String(name || '').trim()
  if (!cleanName) throw new Error('成员名称不能为空')
  if (state.room.members.some((member) => member.name === cleanName)) throw new Error('成员名称已存在')
  state.room.members.push({ id: createId('member'), name: cleanName })
}

export function removeRoomMember(id) {
  // 有历史账单引用该成员时禁止删除，避免改变原账单的均摊人数、付款人和结算记录。
  // 如果成员从未参与过任何历史账单，则可以安全地从当前成员列表中移除。
  state.room = removeRoomMemberFromRoom(state.room, id)
}

// 宿舍共同账单新增：付款人已先垫付，因此默认标记为已结算。
export function addRoomBill(payload) {
  state.room.bills.unshift({
    id: createId('bill'),
    ...payload,
    settledMemberIds: [payload.payerId], // 付款人已先行垫付，默认视为已结算。
  })
}

// 修改某位参与者的结算状态；付款人不需要再次向自己结算。
export function toggleRoomBillSettlement(billId, memberId, settled) {
  const bill = state.room.bills.find((item) => item.id === billId)
  if (!bill || bill.payerId === memberId) return
  const ids = new Set(bill.settledMemberIds)
  if (settled) ids.add(memberId)
  else ids.delete(memberId)
  bill.settledMemberIds = [...ids]
}

export function deleteRoomBill(id) {
  state.room.bills = state.room.bills.filter((bill) => bill.id !== id)
}

// 注册本地演示用户；注意本项目不具备服务器端账户认证能力。
export function registerUser({ username, password, nickname }) {
  if (state.users.some((user) => user.username.toLowerCase() === username.toLowerCase())) {
    throw new Error('该用户名已经注册')
  }
  const user = { id: createId('user'), username, password, nickname: nickname || username }
  state.users.push(user)
  state.currentUser = { id: user.id, username: user.username, nickname: user.nickname }
  state.isLoggedIn = true
}

// 与当前浏览器保存的演示账户匹配用户名和密码。
export function loginUser({ username, password }) {
  const user = state.users.find((item) => item.username === username && item.password === password)
  if (!user) throw new Error('用户名或密码不正确')
  state.currentUser = { id: user.id, username: user.username, nickname: user.nickname }
  state.isLoggedIn = true
}

export function logoutUser() {
  state.isLoggedIn = false
}

export function updateNickname(nickname) {
  const cleanName = String(nickname || '').trim()
  if (!cleanName) throw new Error('昵称不能为空')
  state.currentUser.nickname = cleanName
  const user = state.users.find((item) => item.id === state.currentUser.id)
  if (user) user.nickname = cleanName
}

// 从 JSON 备份恢复数据。导入前应由页面提醒用户先导出旧数据。
export function replaceAllData(imported) {
  const required = ['transactions', 'room', 'users']
  if (!imported || !required.every((key) => key in imported)) throw new Error('文件格式不正确，不是完整的青账备份文件')
  state.transactions = imported.transactions
  state.room = imported.room
  state.users = imported.users
  state.incomeCategories = imported.incomeCategories || state.incomeCategories
  state.expenseCategories = imported.expenseCategories || state.expenseCategories
  state.currentUser = imported.currentUser || state.currentUser
  state.isLoggedIn = Boolean(imported.isLoggedIn)
}

// 将整个响应式状态恢复为默认演示数据。
export function resetDemoData() {
  const initial = createInitialState()
  Object.keys(state).forEach((key) => delete state[key])
  Object.assign(state, initial)
}
