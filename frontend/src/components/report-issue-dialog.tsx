import { useState, type FormEvent, type ReactElement } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authHeaders } from "@/auth/auth-api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type CreatedIssue = {
  issue_id: number;
  status: string;
};

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const CATEGORIES = [
  { value: "pothole", label: "Pothole / Road Damage" },
  { value: "lighting", label: "Street Lighting" },
  { value: "litter", label: "Litter / Fly-tipping" },
  { value: "other", label: "Other" },
];

type ReportIssueDialogProps = {
  /** Element that opens the dialog. Omit it when controlling `open` yourself. */
  trigger?: ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function ReportIssueDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
}: ReportIssueDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  // Remounting the form once the dialog has closed gives the next open a fresh state.
  const [formKey, setFormKey] = useState(0);

  function handleOpenChange(next: boolean) {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) setFormKey((key) => key + 1);
      }}
    >
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <ReportIssueForm key={formKey} />
      </DialogContent>
    </Dialog>
  );
}

function ReportIssueForm() {
  const queryClient = useQueryClient();
  const [category, setCategory] = useState<string | null>(null);
  const [streetName, setStreetName] = useState("");
  const [postcode, setPostcode] = useState("");
  const [description, setDescription] = useState("");
  const [desiredOutcome, setDesiredOutcome] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdIssue, setCreatedIssue] = useState<CreatedIssue | null>(null);

  function handlePhotoChange(file: File | undefined) {
    setError("");
    if (!file) {
      setPhoto(null);
      return;
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Please choose a JPG or PNG image.");
      setPhoto(null);
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setError("The photo must be 5 MB or smaller.");
      setPhoto(null);
      return;
    }
    setPhoto(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!category) {
      setError("Please select a category.");
      return;
    }

    setSubmitting(true);

    const formData = new FormData();
    formData.append("category", category);
    formData.append("street_name", streetName.trim());
    formData.append("postcode", postcode.trim());
    formData.append("description", description.trim());
    formData.append("desired_outcome", desiredOutcome.trim());
    if (photo) formData.append("photo", photo);

    try {
      const response = await fetch("/api/issues/", {
        method: "POST",
        headers: authHeaders(),
        body: formData,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof result.detail === "string"
            ? result.detail
            : "We could not submit your report. Please check the form and try again.",
        );
      }

      setCreatedIssue({ issue_id: result.issue_id, status: result.status });
      await queryClient.invalidateQueries({ queryKey: ["issues"] });
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "An unexpected error occurred. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (createdIssue) {
    return (
      <>
        <DialogHeader>
          <DialogTitle>Report submitted</DialogTitle>
          <DialogDescription role="status">
            Thank you. Your reference number is #{createdIssue.issue_id}.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button />}>Done</DialogClose>
        </DialogFooter>
      </>
    );
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
      <DialogHeader>
        <DialogTitle>Report an issue</DialogTitle>
        <DialogDescription>
          Tell us what is happening so the council can investigate.
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-2">
        <Label htmlFor="category">Category *</Label>
        <Select items={CATEGORIES} value={category} onValueChange={setCategory}>
          <SelectTrigger id="category" className="w-full">
            <SelectValue placeholder="Select a category" />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map(({ value, label }) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <div className="flex flex-col gap-2">
          <Label htmlFor="street-name">Street name *</Label>
          <Input
            id="street-name"
            value={streetName}
            onChange={(e) => setStreetName(e.target.value)}
            autoComplete="street-address"
            required
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="postcode">Postcode *</Label>
          <Input
            id="postcode"
            value={postcode}
            onChange={(e) => setPostcode(e.target.value)}
            autoComplete="postal-code"
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="description">Description *</Label>
        <Textarea
          id="description"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={2000}
          required
          placeholder="Describe the issue and where it is..."
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="desired-outcome">Desired outcome *</Label>
        <Textarea
          id="desired-outcome"
          rows={3}
          value={desiredOutcome}
          onChange={(e) => setDesiredOutcome(e.target.value)}
          maxLength={1000}
          required
          placeholder="What would you like the council to do?"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="photo">Photo (optional)</Label>
        <Input
          id="photo"
          type="file"
          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
          onChange={(e) => handlePhotoChange(e.target.files?.[0])}
        />
        <p className="text-xs text-muted-foreground">
          JPG or PNG, maximum 5 MB. One photo per report.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit report"}
        </Button>
      </DialogFooter>
    </form>
  );
}
