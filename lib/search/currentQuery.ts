/** Never present server results for a different URL query or data source. */
export function searchResultsAreCurrent(activeQuery: string, resultQuery: string, activeDemo: boolean, resultDemo: boolean) {
  return activeQuery === resultQuery && activeDemo === resultDemo;
}
