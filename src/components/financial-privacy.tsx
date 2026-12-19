import { Eye, EyeOff } from "lucide-react";
import { useEffect, useState } from "react";

const key = "rendant.financialPrivacy";

// Run before the body is painted, including on server-rendered pages.
export const privacyScript = `try { if (sessionStorage.getItem("${key}") === "1") document.documentElement.dataset.privacy = "on" } catch {}`;

export function FinancialPrivacy() {
	const [active, setActive] = useState(false);
	useEffect(
		() => setActive(document.documentElement.dataset.privacy === "on"),
		[],
	);
	function toggle() {
		const next = !active;
		document.documentElement.dataset.privacy = next ? "on" : "off";
		setActive(next);
		try {
			sessionStorage.setItem(key, next ? "1" : "0");
		} catch {
			/* Storage is optional for the current page. */
		}
	}
	const Icon = active ? EyeOff : Eye;
	return (
		<button
			type="button"
			aria-label="Finanzdaten verwischen"
			title={active ? "Finanzdaten anzeigen" : "Finanzdaten verwischen"}
			aria-pressed={active}
			onClick={toggle}
			className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-nav-accent/25 bg-white/5 text-nav-foreground/80 outline-none hover:text-nav-foreground focus-visible:ring-3 focus-visible:ring-nav-accent/80 aria-pressed:bg-nav-accent aria-pressed:text-nav motion-safe:transition-transform motion-safe:active:scale-90 2xl:size-9"
		>
			<Icon className="size-4" />
		</button>
	);
}
