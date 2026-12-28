// Registers Tessel Bank's page actions with the agent runtime ("actions.module" in the
// manifest). Here the visitor is on Tessel Bank itself and confirms a transfer in the
// runtime's dialog; partners get transfers only through the bridge, in Tessel Bank's window.
import { balanceAction, pageTransferAction, payableAction, transactionsAction } from "./bridge/bank-api.js";

export function registerActions(actions) {
  actions.register(balanceAction());
  actions.register(payableAction());
  actions.register(transactionsAction());
  actions.register(pageTransferAction());
}
