"use client";

import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <WifiOff className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">You Are Offline</h1>
        <p className="text-sm text-slate-600">
          Life for All Nations Ministry ChMS requires a secure internet
          connection to protect church financial and membership records.
          Reconnect and retry.
        </p>
        <Button
          onClick={() => window.location.reload()}
          className="bg-slate-900 text-white hover:bg-slate-800"
        >
          Retry Connection
        </Button>
      </div>
    </div>
  );
}