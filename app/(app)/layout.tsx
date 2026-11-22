import { TabBar } from "@/components/TabBar";
import { ToastProvider } from "@/components/Toast";
import { Topbar } from "@/components/Topbar";
import { PERIOD_START, PERIOD_WEEKS } from "@/lib/config";
import { formatPeriod } from "@/lib/weeks";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="app">
        <Topbar periodLabel={formatPeriod(PERIOD_START, PERIOD_WEEKS)} />
        {children}
        <TabBar />
      </div>
    </ToastProvider>
  );
}
