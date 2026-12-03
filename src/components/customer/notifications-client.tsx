"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatRelativeDate } from "@/lib/utils";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsClient({
  initialNotifications,
}: {
  initialNotifications: NotificationRow[];
}) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [items, setItems] = useState(initialNotifications);
  const [markingAll, setMarkingAll] = useState(false);

  async function markAllRead() {
    setMarkingAll(true);
    const previous = items;
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      const res = await fetch("/api/customer/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        startTransition(() => router.refresh());
      } else {
        setItems(previous);
      }
    } catch {
      setItems(previous);
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0B1730]">
            Notifications
          </h1>
          <p className="text-sm text-[#475569]">
            Status changes and responses on your complaints.
          </p>
        </div>
        {items.some((i) => !i.isRead) && (
          <Button variant="outline" size="sm" onClick={markAllRead} disabled={markingAll}>
            <CheckCheck className="h-4 w-4" />
            {markingAll ? "Updating..." : "Mark all as read"}
          </Button>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              <Bell className="mx-auto h-8 w-8 text-[#CBD5E1] mb-2" />
              No notifications yet.
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {items.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 flex flex-wrap items-start justify-between gap-3 ${
                    !n.isRead ? "bg-[#EFF6FF]/40" : ""
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-sm text-[#0B1730]">{n.title}</p>
                      {!n.isRead && <Badge variant="accent">New</Badge>}
                    </div>
                    <p className="text-sm text-[#475569]">{n.message}</p>
                    <p className="text-xs text-[#94A3B8]">
                      {formatRelativeDate(n.createdAt)}
                    </p>
                  </div>
                  {n.linkUrl && (
                    <Link
                      href={n.linkUrl}
                      className="text-xs font-semibold text-[#2563EB] hover:underline"
                    >
                      View ticket
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
