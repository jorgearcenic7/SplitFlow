// Registers OpenBank's page actions with the agent runtime ("actions.module" in the
// manifest). Transfers are shared only through the bridge, so they always open in
// OpenBank's own window.
import { balanceAction } from "./bridge/bank-api.js";

export function registerActions(actions) {
  actions.register(balanceAction());
}
