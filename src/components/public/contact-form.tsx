"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, company, message }),
      });

      const payload = await res.json();
      if (!res.ok || !payload.success) {
        setError(payload?.error?.message ?? "Unable to submit your message.");
        return;
      }

      setSubmitted(true);
      setName("");
      setEmail("");
      setCompany("");
      setMessage("");
    } catch {
      setError("Network error while sending message. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#059669] mb-3" />
        <h3 className="text-lg font-bold text-[#0B1730]">Message Received</h3>
        <p className="mt-2 text-sm text-[#334155]">
          Thank you for reaching out. Your inquiry has been logged and our team will
          respond shortly.
        </p>
        <Button
          variant="outline"
          className="mt-5"
          onClick={() => setSubmitted(false)}
        >
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Full Name</Label>
          <Input
            id="contact-name"
            placeholder="Maya Patel"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-email">Work Email</Label>
          <Input
            id="contact-email"
            type="email"
            placeholder="maya@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-company">Company / Organization</Label>
        <Input
          id="contact-company"
          placeholder="SwiftCart Logistics"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="contact-message">How can ResolveX help your team?</Label>
        <Textarea
          id="contact-message"
          rows={4}
          placeholder="Tell us about your branches, monthly complaint volume, or pilot goals..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          minLength={10}
        />
      </div>

      {error && (
        <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]">
          {error}
        </p>
      )}

      <Button type="submit" variant="accent" size="lg" className="w-full" disabled={loading}>
        {loading ? "Sending..." : "Request Pilot / Send Inquiry"}
        <Send className="h-4 w-4" />
      </Button>
    </form>
  );
}
