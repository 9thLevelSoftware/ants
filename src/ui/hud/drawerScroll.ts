// When a drawer's body scrolls (app-qa item 4): the "More below" cue shows while part of the body lies under the
// bottom edge. Pure, Node-testable.

/** Pixels of the body that may stay hidden without the cue (rounding of fractional layout). */
export const MORE_BELOW_SLACK_PX = 8;

export function moreBelow(scrollHeight: number, scrollTop: number, clientHeight: number): boolean {
  return scrollHeight - scrollTop - clientHeight > MORE_BELOW_SLACK_PX;
}
