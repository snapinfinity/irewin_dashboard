"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { addStaffReview } from "@/lib/queries/reviews";

/** Enter a review a real customer gave you off-site (email, WhatsApp, call). */
export function AddReviewDialog({
  open,
  onOpenChange,
  staffUid,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffUid: string;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState("5");
  const [text, setText] = useState("");
  const [source, setSource] = useState("");
  const [saving, setSaving] = useState(false);

  const valid = name.trim() && text.trim().length >= 10 && source.trim().length >= 3;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setSaving(true);
    try {
      await addStaffReview(
        { name: name.trim(), rating: Number(rating), text: text.trim(), source: source.trim(), status: "approved" },
        staffUid,
      );
      toast.success("Review added and published");
      setName("");
      setText("");
      setSource("");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      console.error(err);
      toast.error("Couldn't add the review. Are the latest Firestore rules deployed?");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add review</DialogTitle>
          <DialogDescription>
            Only add feedback a real customer actually gave you. It is published straight away.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="rv-name">Customer name</Label>
            <Input id="rv-name" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="rv-rating">Rating</Label>
            <select
              id="rv-rating"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="rv-text">Review (10–600 characters)</Label>
            <Textarea id="rv-text" rows={4} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="rv-source">Where did the customer give it?</Label>
            <Input
              id="rv-source"
              maxLength={200}
              placeholder="e.g. Email, 12 Nov 2026"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving || !valid}>
              {saving ? <Loader2 className="animate-spin" /> : null}
              Add review
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
