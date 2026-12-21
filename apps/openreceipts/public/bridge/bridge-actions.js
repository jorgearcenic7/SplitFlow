// The actions OpenReceipts shares with partner sites through its action bridge. The build
// names this file in bridge/agent-manifest.json. The receipt read runs in a hidden frame on
// OpenReceipts' origin; a match runs in OpenReceipts' own window, where the visitor saves it.
import { receiptAction } from "./receipts-api.js";
import { MatchWindow } from "./match-window.js";

/** Exact origins, with port, of the sites that may call these actions. Never "*". */
export const CALLERS = [
  "http://localhost:3000",
];

export function registerActions(actions) {
  actions.register({ ...receiptAction(), availability: "bridge", callerOrigins: CALLERS });
  actions.register(MatchWindow.definition(CALLERS));
}
