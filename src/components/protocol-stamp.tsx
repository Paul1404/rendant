export function ProtocolStamp({ cancelled = false }: { cancelled?: boolean }) {
	return (
		<span className={cancelled ? "text-destructive" : "text-success"}>
			<span className="my-1 inline-block -rotate-3 rounded-sm border-[3px] border-double border-current px-2 py-0.5 font-mono text-base font-bold tracking-widest motion-safe:animate-[stamp_340ms_ease-out]">
				{cancelled ? "STORNIERT" : "GEBUCHT"}
			</span>
		</span>
	);
}
