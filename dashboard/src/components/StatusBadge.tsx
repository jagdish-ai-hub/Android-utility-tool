export function OnlineBadge({ online }: { online: boolean }) {
  return (
    <span className={`badge ${online ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
      <span className={`mr-1 h-1.5 w-1.5 rounded-full ${online ? "bg-green-500" : "bg-slate-400"}`} />
      {online ? "Online" : "Offline"}
    </span>
  );
}

export function OtpBadge() {
  return <span className="badge bg-amber-100 text-amber-700">OTP</span>;
}

export function BatteryBadge({ battery }: { battery: number | null }) {
  if (battery == null) return <span className="text-sm text-slate-400">—</span>;
  const color = battery <= 20 ? "text-red-600" : battery <= 50 ? "text-amber-600" : "text-slate-700";
  return <span className={`text-sm font-medium ${color}`}>{battery}%</span>;
}
