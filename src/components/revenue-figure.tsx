import { useLayoutEffect, useRef } from "react";
import { formatCentSymbol } from "@/lib/money";
import { animateDecoration } from "@/lib/motion";

export function RevenueFigure({
	cent,
	className,
}: {
	cent: number;
	className?: string;
}) {
	const amount = formatCentSymbol(cent);
	const digits = amount.slice(0, -2);
	const reel = useRef<HTMLSpanElement>(null);
	const previous = useRef(digits);
	useLayoutEffect(() => {
		const old = previous.current;
		previous.current = digits;
		if (
			old === digits ||
			matchMedia("(prefers-reduced-motion: reduce)").matches
		)
			return;
		const animations: Animation[] = [];
		for (const strip of reel.current?.querySelectorAll<HTMLElement>(
			"[data-place]",
		) ?? []) {
			const place = Number(strip.dataset.place);
			const from = old.at(-place);
			const to = digits.at(-place);
			if (!to || from === to) continue;
			strip.dataset.roll = `${from && /\d/.test(from) ? from : "0"}\n${(Number(to) + 9) % 10}`;
			animations.push(
				animateDecoration(
					strip,
					{ transform: ["translateY(200%)", "translateY(0)"] },
					{
						duration: 320 + Math.min(place, 10) * 13,
						easing: "cubic-bezier(.22,.7,.25,1)",
					},
				),
			);
		}
		return () => {
			for (const animation of animations) animation.cancel();
		};
	}, [digits]);
	return (
		<span
			data-financial
			className={className ?? "inline-block whitespace-nowrap"}
		>
			<span className="sr-only">{amount}</span>
			<span
				ref={reel}
				aria-hidden="true"
				className="inline-block whitespace-nowrap tabular-nums"
			>
				{Array.from(digits, (char, i) => {
					const place = digits.length - i;
					return /\d/.test(char) ? (
						<span
							key={place}
							className="inline-block overflow-hidden align-bottom"
						>
							<span
								data-place={place}
								className="relative block before:absolute before:bottom-full before:left-0 before:whitespace-pre before:content-[attr(data-roll)]"
							>
								{char}
							</span>
						</span>
					) : (
						char
					);
				})}
			</span>
			<button
				type="button"
				aria-label="Euro-Münze drehen"
				className="relative ml-[0.4em] inline-block cursor-pointer rounded-full after:absolute after:-inset-2 focus-visible:outline-brass"
				onClick={({ currentTarget }) => {
					if (
						matchMedia("(prefers-reduced-motion: reduce)").matches ||
						currentTarget.getAnimations().length
					)
						return;
					animateDecoration(
						currentTarget,
						{
							transform: [
								"rotateY(0)",
								"translateY(-.35em) rotateY(180deg)",
								"rotateY(360deg)",
							],
							color: ["currentColor", "var(--color-brass)", "currentColor"],
						},
						{ duration: 520, easing: "ease-in-out" },
					);
				}}
			>
				€
			</button>
		</span>
	);
}
