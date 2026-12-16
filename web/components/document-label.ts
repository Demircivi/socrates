/** "siemens:SSA-580228" -> "SSA-580228" */
export function documentLabel(id: string): string {
  return id.slice(id.indexOf(":") + 1);
}
