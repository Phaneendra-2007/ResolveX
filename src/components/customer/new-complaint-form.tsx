"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface BusinessOption {
  id: string;
  name: string;
  slug: string;
  industry: string;
  branches: Array<{ id: string; name: string; city: string | null }>;
  complaintCategories: Array<{ id: string; name: string; defaultPriority: string }>;
}

export function NewComplaintForm({
  businesses,
  initialSlug,
}: {
  businesses: BusinessOption[];
  initialSlug?: string;
}) {
  const router = useRouter();
  const matched = initialSlug
    ? businesses.find((b) => b.slug === initialSlug)
    : undefined;
  const [organizationId, setOrganizationId] = useState(
    matched?.id ?? businesses[0]?.id ?? ""
  );
  const selectedBiz = businesses.find((b) => b.id === organizationId);

  const [branchId, setBranchId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [sourceProductOrService, setSourceProductOrService] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!organizationId) {
      setError("Please select a business before submitting.");
      return;
    }
    if (title.trim().length < 5) {
      setError("Please enter an issue title of at least 5 characters.");
      return;
    }
    if (description.trim().length < 15) {
      setError("Please describe the issue with at least 15 characters.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/customer/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organizationId,
          branchId: branchId || null,
          categoryId: categoryId || null,
          title: title.trim(),
          description: description.trim(),
          sourceProductOrService: sourceProductOrService.trim() || null,
          channel: "WEB",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json?.error?.message ?? "Could not submit complaint.");
        return;
      }

      router.replace(`/customer/complaints/${json.data.complaint.id}`);
    } catch {
      setError("Network error submitting complaint.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle className="text-2xl font-extrabold">Submit a Complaint</CardTitle>
        <CardDescription>
          Select the business and provide clear details so the operations team can resolve
          it promptly and prevent recurrence.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {businesses.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            No businesses are currently accepting public complaints.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Business</Label>
              <Select
                value={organizationId}
                onChange={(e) => {
                  setOrganizationId(e.target.value);
                  setBranchId("");
                  setCategoryId("");
                }}
                required
              >
                {businesses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.industry})
                  </option>
                ))}
              </Select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Branch / Location (optional)</Label>
                <Select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                >
                  <option value="">General / Not sure</option>
                  {selectedBiz?.branches.map((br) => (
                    <option key={br.id} value={br.id}>
                      {br.name}
                      {br.city ? ` (${br.city})` : ""}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Category (optional)</Label>
                <Select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                >
                  <option value="">Select category</option>
                  {selectedBiz?.complaintCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Issue Title</Label>
                <span className="text-[11px] text-[#64748B]">Min 5 characters</span>
              </div>
              <Input
                placeholder="e.g., Same-day parcel delayed 24 hours past window"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                minLength={5}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Product or Service (optional)</Label>
              <Input
                placeholder="e.g., Same-Day Express, Order #SC-1092"
                value={sourceProductOrService}
                onChange={(e) => setSourceProductOrService(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label>Detailed Description</Label>
                <span className="text-[11px] text-[#64748B]">
                  {description.trim().length}/15+ characters
                </span>
              </div>
              <Textarea
                rows={5}
                placeholder="Explain what happened, when it occurred, and what resolution you expect..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                minLength={15}
                required
              />
            </div>

            {error && (
              <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="accent"
              size="lg"
              className="w-full"
              disabled={submitting}
            >
              <Send className="h-4 w-4" />
              {submitting ? "Submitting..." : "Submit Complaint"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
