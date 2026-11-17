// Guard happy-dom's eager Animation.finished promise when Motion cancels
// in-flight WAAPI animations synchronously on component unmount in tests.
if (
  typeof Element !== 'undefined' &&
  typeof Element.prototype.animate === 'function'
) {
  const originalAnimate = Element.prototype.animate;
  Element.prototype.animate = function patchedAnimate(
    this: Element,
    ...args: Parameters<Element['animate']>
  ) {
    const animation = originalAnimate.apply(this, args);
    animation.finished?.catch(() => undefined);
    return animation;
  };
}

if (
  typeof Animation !== 'undefined' &&
  typeof Animation.prototype.play === 'function'
) {
  const originalPlay = Animation.prototype.play;
  Animation.prototype.play = function patchedPlay(this: Animation) {
    originalPlay.call(this);
    this.finished?.catch(() => undefined);
  };
}
