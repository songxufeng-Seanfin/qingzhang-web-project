import { fenToYuan } from './format'

// 计算指定月份的收入、支出、结余和账单数量，金额始终使用整数分。
export function transactionSummary(transactions, monthPrefix) {
  const current = transactions.filter((item) => item.date?.startsWith(monthPrefix))
  const incomeFen = current.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amountFen, 0)
  const expenseFen = current.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amountFen, 0)
  return { incomeFen, expenseFen, balanceFen: incomeFen - expenseFen, count: current.length }
}

// 均摊时先转成整数“分”，余数按参与人顺序逐一分配，确保金额合计严格等于原账单。
export function splitAmount(amountFen, participantIds) {
  if (!Array.isArray(participantIds) || participantIds.length === 0) return []
  const base = Math.floor(amountFen / participantIds.length)
  const remainder = amountFen - base * participantIds.length
  return participantIds.map((memberId, index) => ({
    memberId,
    amountFen: base + (index < remainder ? 1 : 0),
  }))
}

// 根据一笔宿舍共同账单，返回每位参与成员需要承担的金额。
export function getBillShares(bill) {
  return splitAmount(bill.amountFen, bill.participantIds || [])
}

// 汇总每位成员在全部宿舍共同账单中的应付、已结算和待结算金额。
export function roomMemberSummary(room) {
  return (room.members || []).map((member) => {
    let owedFen = 0
    let settledFen = 0
    let pendingFen = 0
    for (const bill of room.bills || []) {
      const share = getBillShares(bill).find((item) => item.memberId === member.id)
      if (!share) continue
      owedFen += share.amountFen
      if ((bill.settledMemberIds || []).includes(member.id)) settledFen += share.amountFen
      else pendingFen += share.amountFen
    }
    return { ...member, owedFen, settledFen, pendingFen }
  })
}

// 汇总所选月份各支出分类的金额，转换为 ECharts 可识别的数据结构。
export function categoryExpenseData(transactions, monthPrefix) {
  const totals = new Map()
  transactions
    .filter((item) => item.type === 'expense' && item.date?.startsWith(monthPrefix))
    .forEach((item) => totals.set(item.category, (totals.get(item.category) || 0) + item.amountFen))
  return [...totals.entries()].map(([name, value]) => ({ name, value: fenToYuan(value) }))
}

// 生成最近若干个月的收入/支出趋势数据；没有记录的月份显示为 0。
export function monthlyTrendData(transactions, monthCount = 6) {
  const result = []
  const now = new Date()
  for (let offset = monthCount - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const monthItems = transactions.filter((item) => item.date?.startsWith(key))
    const income = monthItems.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amountFen, 0)
    const expense = monthItems.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amountFen, 0)
    result.push({ month: `${date.getMonth() + 1}月`, income: fenToYuan(income), expense: fenToYuan(expense) })
  }
  return result
}
