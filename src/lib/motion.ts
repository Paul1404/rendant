export function animateDecoration(
	target: Element,
	frames: PropertyIndexedKeyframes,
	options: KeyframeAnimationOptions,
) {
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	const animation = target.animate(frames, options);
	const stop = () => animation.cancel();
	const cleanup = () => reduced.removeEventListener("change", stop);
	reduced.addEventListener("change", stop);
	animation.finished.then(cleanup, cleanup);
	if (reduced.matches) stop();
	return animation;
}
