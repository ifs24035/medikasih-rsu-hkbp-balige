import { ActionType, loadAdminConfig, loadAdminUser } from './action';

export const adminUserReducer = (state = loadAdminUser(), action) =>
  action.type === ActionType.SET_ADMIN_USER ? action.payload.user : state;

export const adminConfigReducer = (state = loadAdminConfig(), action) =>
  action.type === ActionType.SET_ADMIN_CONFIG ? action.payload.config : state;
