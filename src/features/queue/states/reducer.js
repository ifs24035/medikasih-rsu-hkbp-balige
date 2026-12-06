import { ActionType, loadReadNotifications, loadTickets } from './action';

export const ticketsReducer = (state = loadTickets(), action) =>
  action.type === ActionType.SET_TICKETS ? action.payload.tickets : state;

export const readNotificationsReducer = (state = loadReadNotifications(), action) =>
  action.type === ActionType.SET_READ_NOTIFICATIONS ? action.payload.ids : state;
