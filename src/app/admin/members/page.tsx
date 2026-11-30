"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Crown, Loader2, Search, Users, X } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmptyState } from "@/components/shared/EmptyState";
import { useAuth } from "@/lib/auth/useAuth";
import { findMembersByEmail, grantPremium, isPremiumActive, listMembers, MEMBERS_PAGE_SIZE, removePremium } from "@/lib/queries/members";
import { formatDate } from "@/lib/utils/format";
import type { Member } from "@/types/member";

const PLAN_LABELS: Record<string, string> = { "1h": "1 Hour", "1w": "Weekly", "3m": "3 Months", admin: "Given by admin" };

const DURATIONS = [
  { value: "1d", label: "1 day" },
  { value: "1w", label: "1 week" },
  { value: "1m", label: "1 month" },
  { value: "3m", label: "3 months" },
  { value: "6m", label: "6 months" },
  { value: "1y", label: "1 year" },
  { value: "custom", label: "Until a date I choose" },
] as const;
type Duration = (typeof DURATIONS)[number]["value"];

function addDuration(from: Date, d: Exclude<Duration, "custom">): Date {
  const out = new Date(from);
  if (d === "1d") out.setDate(out.getDate() + 1);
  else if (d === "1w") out.setDate(out.getDate() + 7);
  else if (d === "1m") out.setMonth(out.getMonth() + 1);
  else if (d === "3m") out.setMonth(out.getMonth() + 3);
  else if (d === "6m") out.setMonth(out.getMonth() + 6);
  else out.setFullYear(out.getFullYear() + 1);
  return out;
}

const formatDateTime = (d: Date) => new Intl.DateTimeFormat("en-IE", { dateStyle: "medium", timeStyle: "short" }).format(d);

function PremiumBadge({ member }: { member: Member }) {
  const m = member.membership;
  if (!isPremiumActive(m)) {
    return <Badge variant="outline" className="font-normal text-muted-foreground">Free</Badge>;
  }
  const paid = m!.source.startsWith("dodo");
  return (
    <div className="flex flex-col gap-1">
      <Badge variant="outline" className="w-fit gap-1 border-amber-300 bg-amber-50 text-amber-800">
        <Crown className="size-3" /> Premium
      </Badge>
      <span className="text-xs text-muted-foreground">
        {PLAN_LABELS[m!.planId] ?? m!.planId} · {paid ? (m!.autoRenew ? "auto-renew" : "paid") : m!.source === "admin" ? "given by admin" : m!.source}
      </span>
    </div>
  );
}

function GrantDialog({ member, onClose, onSaved }: { member: Member; onClose: () => void; onSaved: (m: Member) => void }) {
  const { user } = useAuth();
  const [duration, setDuration] = useState<Duration>("1m");
  const [customDate, setCustomDate] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const current = member.membership;
  const active = isPremiumActive(current);
  // Adds on top of Premium they already have, so nobody loses days.
  const [now] = useState(() => new Date());
  const base = active && current?.expiresAt ? current.expiresAt.toDate() : now;
  const until =
    duration === "custom" ? (customDate ? new Date(`${customDate}T23:59:00`) : null) : addDuration(base, duration);
  const valid = !!until && until.getTime() > now.getTime();

  async function save() {
    if (!user || !until || !valid) return;
    setSaving(true);
    try {
      const membership = await grantPremium(member.id, until, user.uid, note.trim() || null);
      toast.success(`${member.displayName} has Premium until ${formatDateTime(until)}`);
      onSaved({ ...member, membership });
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Couldn't give Premium. Only Super Admins and Admins can do this.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Give Premium to {member.displayName}</DialogTitle>
          <DialogDescription>{member.email}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {current?.autoRenew && active && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              This member already pays for an auto-renewing plan. Giving Premium here doesn&apos;t stop their Dodo billing.
            </p>
          )}
          <div className="flex flex-col gap-2">
            <Label>How long</Label>
            <Select value={duration} onValueChange={(v) => setDuration(v as Duration)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURATIONS.map((d) => (
                  <SelectItem key={d.value} value={d.value}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {duration === "custom" && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="until">Premium until</Label>
              <Input id="until" type="date" value={customDate} onChange={(e) => setCustomDate(e.target.value)} />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="note">Note (optional)</Label>
            <Input id="note" placeholder="e.g. Partner offer, refund, staff test" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <p className="rounded-lg bg-muted p-3 text-sm">
            {until ? (
              <>
                Premium until <span className="font-semibold">{formatDateTime(until)}</span>
                {active && duration !== "custom" && " (added on after their current Premium ends)"}
                {!valid && " — pick a date in the future"}
              </>
            ) : (
              "Pick a date."
            )}
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={!valid || saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Crown className="size-4" />}
            Give Premium
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Public-site accounts. Admin or above can give Premium by hand (any length,
 * stacked on top of what they have) or remove it. The site picks the change up
 * straight away.
 */
export default function MembersPage() {
  const { isAdminOrAbove } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "premium" | "free">("all");
  const [extra, setExtra] = useState<Member[]>([]); // found by exact email beyond the loaded page
  const [granting, setGranting] = useState<Member | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setMembers(await listMembers());
    } catch (err) {
      console.error(err);
      toast.error("Couldn't load members.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional fetch-on-mount
    refresh();
  }, [refresh]);

  const replace = (m: Member) => {
    setMembers((prev) => prev.map((x) => (x.id === m.id ? m : x)));
    setExtra((prev) => prev.map((x) => (x.id === m.id ? m : x)));
  };

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    const all = [...extra.filter((e) => !members.some((m) => m.id === e.id)), ...members];
    return all.filter((m) => {
      if (term && !`${m.displayName} ${m.email}`.toLowerCase().includes(term)) return false;
      const premium = isPremiumActive(m.membership);
      return filter === "all" || (filter === "premium" ? premium : !premium);
    });
  }, [members, extra, search, filter]);

  async function searchByEmail() {
    const term = search.trim();
    if (!term.includes("@")) return;
    try {
      const found = await findMembersByEmail(term);
      setExtra(found);
      if (found.length === 0) toast.info("No member with that email.");
    } catch (err) {
      console.error(err);
    }
  }

  const premiumCount = members.filter((m) => isPremiumActive(m.membership)).length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Members</h1>
        <p className="text-sm text-muted-foreground">
          People who signed in on the IREWIN website. {isAdminOrAbove ? "Give or remove Premium by hand here." : "Only Admins can change Premium."}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search name or email (press Enter to look up a full email)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && searchByEmail()}
          />
        </div>
        <Select value={filter} onValueChange={(v) => setFilter(v as typeof filter)}>
          <SelectTrigger className="w-full sm:w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All members</SelectItem>
            <SelectItem value="premium">Premium</SelectItem>
            <SelectItem value="free">Free</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {!loading && (
        <p className="text-xs text-muted-foreground">
          {members.length >= MEMBERS_PAGE_SIZE ? `Newest ${MEMBERS_PAGE_SIZE} members` : `${members.length} members`} · {premiumCount} with Premium
        </p>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex flex-col gap-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : shown.length === 0 ? (
            <EmptyState icon={Users} title="No members found" description="Try another name or the member's full email address." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Premium</TableHead>
                  <TableHead>Until</TableHead>
                  <TableHead className="hidden md:table-cell">Joined</TableHead>
                  {isAdminOrAbove && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((m) => {
                  const active = isPremiumActive(m.membership);
                  return (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="size-8">
                            <AvatarImage src={m.photoURL ?? undefined} alt="" referrerPolicy="no-referrer" />
                            <AvatarFallback>{m.displayName[0]?.toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{m.displayName}</p>
                            <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <PremiumBadge member={m} />
                      </TableCell>
                      <TableCell className="text-sm">
                        {active && m.membership?.expiresAt ? formatDateTime(m.membership.expiresAt.toDate()) : "-"}
                      </TableCell>
                      <TableCell className="hidden text-sm text-muted-foreground md:table-cell">{formatDate(m.createdAt)}</TableCell>
                      {isAdminOrAbove && (
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" onClick={() => setGranting(m)}>
                              <Crown className="size-4" /> {active ? "Extend" : "Give Premium"}
                            </Button>
                            {active && (
                              <Button size="sm" variant="outline" onClick={() => setRemoving(m)}>
                                <X className="size-4" /> Remove
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {granting && <GrantDialog member={granting} onClose={() => setGranting(null)} onSaved={replace} />}

      {removing && (
        <ConfirmDialog
          open={!!removing}
          onOpenChange={(open) => !open && setRemoving(null)}
          title={`Remove Premium from ${removing.displayName}?`}
          description={
            removing.membership?.autoRenew
              ? "Premium ends straight away. This member has an auto-renewing plan: cancel or refund it in Dodo Payments too, or their next renewal turns Premium back on."
              : "Premium ends straight away. They keep their account and can buy Premium again."
          }
          confirmLabel="Remove Premium"
          destructive
          onConfirm={async () => {
            await removePremium(removing.id);
            toast.success(`Premium removed from ${removing.displayName}`);
            replace({ ...removing, membership: null });
          }}
        />
      )}
    </div>
  );
}
