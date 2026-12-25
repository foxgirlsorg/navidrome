export const BLOCKED_SET = 'BLOCKED_SET'

export const setBlocked = (ids) => ({ type: BLOCKED_SET, ids })

export const blockedReducer = (state = { ids: null }, action) =>
  action.type === BLOCKED_SET ? { ids: action.ids } : state
