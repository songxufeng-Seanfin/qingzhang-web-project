/**
 * 返回某个宿舍成员关联的历史共同账单。
 *
 * 只要成员曾经是参与者、付款人或已结算对象，就属于历史账单关联。
 * 这些关系会影响历史均摊金额与结算记录，因此不能通过删除成员来改写。
 */
export function getRoomMemberBillReferences(bills, memberId) {
  if (!Array.isArray(bills)) return []

  return bills.filter((bill) => {
    const participantIds = Array.isArray(bill.participantIds) ? bill.participantIds : []
    const settledMemberIds = Array.isArray(bill.settledMemberIds) ? bill.settledMemberIds : []

    return participantIds.includes(memberId)
      || bill.payerId === memberId
      || settledMemberIds.includes(memberId)
  })
}

/**
 * 删除成员前统一校验，确保不会改变已有账单的参与人数、付款人或结算状态。
 * 校验函数只读取 room，不会修改传入的数据。
 */
export function assertRoomMemberCanBeRemoved(room, memberId) {
  const members = Array.isArray(room?.members) ? room.members : []
  const memberExists = members.some((member) => member.id === memberId)

  if (!memberExists) {
    throw new Error('未找到要删除的宿舍成员')
  }

  if (members.length <= 1) {
    throw new Error('至少保留一名宿舍成员')
  }

  const relatedBills = getRoomMemberBillReferences(room?.bills, memberId)
  if (relatedBills.length > 0) {
    throw new Error(
      `该成员已关联 ${relatedBills.length} 笔历史共同账单，不能直接删除。为避免改变历史分摊金额和结算记录，请先处理相关共同账单，或保留该成员。`,
    )
  }

  return true
}


/**
 * 安全地从宿舍当前成员列表中移除成员。
 * 返回新的 room 对象，但沿用原来的 bills 数组，不修改或重算历史账单。
 */
export function removeRoomMemberFromRoom(room, memberId) {
  assertRoomMemberCanBeRemoved(room, memberId)
  return {
    ...room,
    members: room.members.filter((member) => member.id !== memberId),
  }
}
