// Registers OpenReceipts' page actions with the agent runtime ("actions.module" in the
// manifest). Here the visitor is on OpenReceipts itself and confirms a match in the runtime's
// dialog; partners get matches only through the bridge, in OpenReceipts' window.
import { pageMatchAction, receiptAction } from "./bridge/receipts-api.js";

export function registerActions(actions) {
  actions.register(receiptAction());
  actions.register(pageMatchAction());
}
