import { NavLink } from "react-router-dom";
import { clearStoredApiKey } from "../api/client";

const NAV_ITEMS = [
  { to: "/devices", label: "Devices" },
  { to: "/notifications", label: "Notifications" },
  { to: "/settings", label: "Settings" },
];

export function Sidebar() {
  return (
    <aside className="flex h-screen w-56 flex-col border-r border-slate-200 bg-white">
      <div className="px-4 py-5">
        <h1 className="text-base font-semibold text-slate-900">Notification Bridge</h1>
      </div>
      <nav className="flex-1 space-y-1 px-2">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `block rounded-md px-3 py-2 text-sm font-medium ${
                isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-50"
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-slate-200 p-2">
        <button
          onClick={() => {
            clearStoredApiKey();
            window.location.reload();
          }}
          className="w-full rounded-md px-3 py-2 text-left text-sm text-slate-500 hover:bg-slate-50"
        >
          Lock dashboard
        </button>
      </div>
    </aside>
  );
}
