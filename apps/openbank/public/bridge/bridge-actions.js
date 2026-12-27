// The actions Tessel Bank shares with partner sites through its action bridge. The build
// names this file in bridge/agent-manifest.json. Reads run in a hidden frame on Tessel Bank's
// origin; the transfer runs in Tessel Bank's own window, where the visitor confirms it.
import { balanceAction, transactionsAction } from "./bank-api.js";
import { TransferWindow } from "./transfer-window.js";

/** Exact origins, with port, of the sites that may call these actions. Never "*". */
export const CALLERS = [
  "http://localhost:3000",
];

export function registerActions(actions) {
  actions.register({ ...balanceAction(), availability: "bridge", callerOrigins: CALLERS });
  actions.register({ ...transactionsAction(), availability: "bridge", callerOrigins: CALLERS });
  actions.register(TransferWindow.definition(CALLERS));
}
