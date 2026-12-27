// The actions Tessel Bank shares with partner sites through its action bridge. The build
// names this file in bridge/agent-manifest.json. Reads run in a hidden frame on Tessel Bank's
// origin; the balance is not among them. Any site may call them, because they return only synthetic
// demo data (docs/CONNECT.md). The transfer runs in Tessel Bank's own window, where the visitor confirms it.
import { payableAction, transactionsAction } from "./bank-api.js";
import { TransferWindow } from "./transfer-window.js";

/** Exact origins, with port, of the sites that may start a payment. Never "*". */
export const PAYMENT_CALLERS = [
  "http://localhost:3000",
];

export function registerActions(actions) {
  actions.register({ ...payableAction(), availability: "bridge", callerOrigins: ["*"] });
  actions.register({ ...transactionsAction(), availability: "bridge", callerOrigins: ["*"] });
  actions.register(TransferWindow.definition(PAYMENT_CALLERS));
}
