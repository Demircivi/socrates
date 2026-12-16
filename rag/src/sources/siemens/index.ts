import type { Source } from "../source";
import { fetchAdvisories } from "./fetch";
import { ID_PREFIX, render } from "./render";

/**
 * Siemens ProductCERT security advisories, published as CSAF 2.0.
 * Terms of use: https://www.siemens.com/productcert/terms-of-use
 */
export const siemens: Source = {
  idPrefix: ID_PREFIX,
  fetch: fetchAdvisories,
  render,
};
