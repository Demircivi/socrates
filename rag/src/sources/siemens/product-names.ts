import { type Branch, BranchCategory, type ProductTree } from "./csaf";

const ALL_VERSIONS = "vers:all/*";
/** "vers:<scheme>/<constraints>", e.g. "vers:intdot/>=1.0|<2.0". */
const VERS_RANGE = /^vers:[^/]*\/(.*)$/s;
const VERS_OPERATOR = /^(<=|>=|!=|<|>|=)/;

/** Each product id with its full name, version range included. */
export function productNames(tree: ProductTree): Map<string, string> {
  const names = new Map<string, string>();
  for (const { full_product_name: product } of tree.relationships) {
    names.set(product.product_id, product.name);
  }
  addBranchNames(tree.branches, names);
  return names;
}

function addBranchNames(branches: Branch[], names: Map<string, string>): void {
  for (const branch of branches) {
    if (branch.product) {
      const name = withVersionRange(branch.product.name, branch);
      names.set(branch.product.product_id, name);
    }
    addBranchNames(branch.branches, names);
  }
}

/** The product name, plus the version range when the branch holds one. */
function withVersionRange(productName: string, branch: Branch): string {
  if (branch.category !== BranchCategory.ProductVersionRange) {
    return productName;
  }
  const versionRange = readableRange(branch.name);
  return `${productName} ${versionRange}`;
}

/**
 * A vers range in words: "vers:intdot/>=1.0|<2.0" is ">= 1.0 and < 2.0".
 * Free-text ranges such as "All versions < V8.0" are already readable.
 */
function readableRange(versionRange: string): string {
  if (versionRange === ALL_VERSIONS) {
    return "all versions";
  }
  const constraints = VERS_RANGE.exec(versionRange)?.[1];
  if (constraints === undefined) {
    return versionRange;
  }
  return constraints
    .split("|")
    .map((constraint) => constraint.replace(VERS_OPERATOR, "$1 "))
    .join(" and ");
}
