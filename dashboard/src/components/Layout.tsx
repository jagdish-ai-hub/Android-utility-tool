import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { OtpWidget } from "./OtpWidget";

interface Props {
  children: ReactNode;
}

export function Layout({ children }: Props) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-6xl space-y-6 p-6">
          <OtpWidget />
          {children}
        </div>
      </div>
    </div>
  );
}
