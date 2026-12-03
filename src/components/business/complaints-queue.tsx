"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { formatRelativeDate } from "@/lib/utils";

export interface ComplaintQueueRow {
  id: string;
  ticketNumber: string;
  title: string;
  status: string;
  priority: string;
  customerName: string;
  branchName: string | null;
  departmentName: string | null;
  assigneeName: string | null;
  aiSentiment: string | null;
  slaBreached: boolean;
  createdAt: string;
}

export function ComplaintsQueue({
  initialComplaints,
}: {
  initialComplaints: ComplaintQueueRow[];
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");

  const filtered = initialComplaints.filter((c) => {
    const matchesQuery =
      !query.trim() ||
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.ticketNumber.toLowerCase().includes(query.toLowerCase()) ||
      c.customerName.toLowerCase().includes(query.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
    const matchesPriority =
      priorityFilter === "ALL" || c.priority === priorityFilter;
    return matchesQuery && matchesStatus && matchesPriority;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0B1730]">
          Complaint Management Queue
        </h1>
        <p className="text-sm text-[#475569]">
          Triage, assign, prioritize, and resolve customer complaints under SLA tracking.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
          <Input
            placeholder="Search ticket #, title, or customer..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="TRIAGED">Triaged</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="WAITING_CUSTOMER">Waiting Customer</option>
          <option value="ESCALATED">Escalated</option>
          <option value="RESOLVED">Resolved</option>
          <option value="CLOSED">Closed</option>
        </Select>
        <Select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
        >
          <option value="ALL">All Priorities</option>
          <option value="URGENT">Urgent</option>
          <option value="HIGH">High</option>
          <option value="MEDIUM">Medium</option>
          <option value="LOW">Low</option>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#64748B]">
              No complaints match your current filters.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs uppercase text-[#64748B]">
                    <th className="px-6 py-3 font-semibold">Ticket</th>
                    <th className="px-4 py-3 font-semibold">Customer & Scope</th>
                    <th className="px-4 py-3 font-semibold">Assignee</th>
                    <th className="px-4 py-3 font-semibold">Priority</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 font-semibold">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-6 py-4">
                        <Link
                          href={`/business/complaints/${c.id}`}
                          className="font-mono text-xs font-bold text-[#2563EB] hover:underline"
                        >
                          {c.ticketNumber}
                        </Link>
                        <p className="mt-0.5 font-semibold text-[#0B1730] line-clamp-1">
                          <Link href={`/business/complaints/${c.id}`}>{c.title}</Link>
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#475569]">
                        <p className="font-semibold text-[#0B1730]">{c.customerName}</p>
                        <p>
                          {c.branchName ?? "No branch"} •{" "}
                          {c.departmentName ?? "No dept"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#475569]">
                        {c.assigneeName ?? "Unassigned"}
                      </td>
                      <td className="px-4 py-4">
                        <Badge
                          variant={
                            c.priority === "URGENT"
                              ? "destructive"
                              : c.priority === "HIGH"
                              ? "warning"
                              : "neutral"
                          }
                        >
                          {c.priority}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-1">
                          <Badge variant="default">
                            {c.status.replace(/_/g, " ")}
                          </Badge>
                          {c.slaBreached && (
                            <Badge variant="destructive">SLA Breached</Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-[#64748B]">
                        {formatRelativeDate(c.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
