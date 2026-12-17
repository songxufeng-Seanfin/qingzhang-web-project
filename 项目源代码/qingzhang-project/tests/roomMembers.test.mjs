import assert from 'node:assert/strict'
import {
  assertRoomMemberCanBeRemoved,
  getRoomMemberBillReferences,
  removeRoomMemberFromRoom,
} from '../src/utils/roomMembers.js'

const roomWithHistory = {
  members: [
    { id: 'a', name: '成员 A' },
    { id: 'b', name: '成员 B' },
    { id: 'c', name: '成员 C' },
  ],
  bills: [
    {
      id: 'bill-1',
      amountFen: 10000,
      payerId: 'a',
      participantIds: ['a', 'b', 'c'],
      settledMemberIds: ['a'],
    },
  ],
}

// 1. 参与过历史账单的成员不能删除。
assert.throws(
  () => assertRoomMemberCanBeRemoved(roomWithHistory, 'b'),
  /关联 1 笔历史共同账单/,
)

// 2. 即使没有出现在参与人列表中，只要是付款人也不能删除。
const payerOnlyRoom = {
  members: [{ id: 'a' }, { id: 'b' }],
  bills: [{ id: 'bill-2', payerId: 'b', participantIds: ['a'], settledMemberIds: ['a'] }],
}
assert.throws(() => assertRoomMemberCanBeRemoved(payerOnlyRoom, 'b'), /历史共同账单/)

// 3. 即使数据不完整，只要结算记录引用该成员，也不能删除。
const settledOnlyRoom = {
  members: [{ id: 'a' }, { id: 'b' }],
  bills: [{ id: 'bill-3', payerId: 'a', participantIds: ['a'], settledMemberIds: ['b'] }],
}
assert.throws(() => assertRoomMemberCanBeRemoved(settledOnlyRoom, 'b'), /历史共同账单/)

// 4. 从未关联历史账单的新增成员可以删除。
const removableRoom = {
  members: [{ id: 'a' }, { id: 'b' }, { id: 'new-member' }],
  bills: [{ id: 'bill-4', payerId: 'a', participantIds: ['a', 'b'], settledMemberIds: ['a'] }],
}
assert.equal(assertRoomMemberCanBeRemoved(removableRoom, 'new-member'), true)

// 5. 不存在的成员不能删除。
assert.throws(() => assertRoomMemberCanBeRemoved(removableRoom, 'missing'), /未找到/)

// 6. 最后一名成员不能删除。
assert.throws(
  () => assertRoomMemberCanBeRemoved({ members: [{ id: 'only' }], bills: [] }, 'only'),
  /至少保留一名/,
)

// 7. 校验过程不得改写历史账单数据。
const before = structuredClone(roomWithHistory)
assert.throws(() => assertRoomMemberCanBeRemoved(roomWithHistory, 'b'))
assert.deepEqual(roomWithHistory, before)

// 8. 历史账单关联查询应同时检查参与人、付款人和结算人。
assert.equal(getRoomMemberBillReferences(roomWithHistory.bills, 'a').length, 1)
assert.equal(getRoomMemberBillReferences([], 'a').length, 0)

// 9. 真正执行删除时，只更新成员列表，历史账单数组保持原样且不被重算。
const roomBeforeRemoval = {
  members: [...removableRoom.members],
  bills: removableRoom.bills.map((bill) => ({ ...bill })),
}
const roomAfterRemoval = removeRoomMemberFromRoom(removableRoom, 'new-member')
assert.deepEqual(roomAfterRemoval.members.map((member) => member.id), ['a', 'b'])
assert.equal(roomAfterRemoval.bills, removableRoom.bills)
assert.equal(roomAfterRemoval.bills[0], removableRoom.bills[0])
assert.deepEqual(removableRoom, roomBeforeRemoval)

// 10. 对有历史账单关联的成员执行删除会失败，且账单对象和成员列表均不变。
const historyBeforeRemoval = structuredClone(roomWithHistory)
assert.throws(() => removeRoomMemberFromRoom(roomWithHistory, 'b'), /历史共同账单/)
assert.deepEqual(roomWithHistory, historyBeforeRemoval)

console.log('宿舍成员删除保护测试通过：10 项。')
