// The actions Tessel Bank shares with partner sites through its action bridge. The build
// names this file in bridge/agent-manifest.json. Reads run in a hidden frame on Tessel Bank's
// origin; the balance is not among them. The transfer runs in Tessel Bank's own window, where the visitor confirms it.
import { payableAction, transactionsAction } from "./bank-api.js";
import { TransferWindow } from "./transfer-window.js";

/** Exact origins, with port, of the sites that may call these actions. Never "*". */
export const CALLERS = [
  "http://localhost:3000",
];

export function registerActions(actions) {
  actions.register({ ...payableAction(), availability: "bridge", callerOrigins: CALLERS });
  actions.register({ ...transactionsAction(), availability: "bridge", callerOrigins: CALLERS });
  actions.register(TransferWindow.definition(CALLERS));
}
