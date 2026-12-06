import { ActionType, loadAccounts, loadSessionUser } from './action';

export const isAuthLoginReducer = (state = Boolean(loadSessionUser()), action) =>
  action.type === ActionType.SET_IS_AUTH_LOGIN ? action.payload.status : state;

export const authUserReducer = (state = loadSessionUser(), action) =>
  action.type === ActionType.SET_AUTH_USER ? action.payload.user : state;

export const accountsReducer = (state = loadAccounts(), action) =>
  action.type === ActionType.SET_ACCOUNTS ? action.payload.accounts : state;
