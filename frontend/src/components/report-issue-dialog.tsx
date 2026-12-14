import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactElement } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { reportIssue, uploadIssuePhoto } from "@/actions/issues";
import IssueMap from "@/components/issue-map-lazy";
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
import {
  reportIssueSchema,
  type ReportIssueFormValues,
} from "@/lib/validations/report-issue";

const CATEGORIES: {
  value: ReportIssueFormValues["category"];
  label: string;
}[] = [
  { value: "pothole", label: "Pothole / Road Damage" },
  { value: "lighting", label: "Street Lighting" },
  { value: "litter", label: "Litter / Fly-tipping" },
  { value: "other", label: "Other" },
];

type ReportIssueDialogProps = {
  trigger?: ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
};

export default function ReportIssueDialog({
  trigger,
  open: controlledOpen,
  onOpenChange,
}: ReportIssueDialogProps) {
  const queryClient = useQueryClient();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ReportIssueFormValues>({
    resolver: zodResolver(reportIssueSchema),
    defaultValues: {
      street_name: "",
      postcode: "",
      description: "",
      desired_outcome: "",
    },
  });

  const [latitude, longitude] = useWatch({
    control,
    name: ["latitude", "longitude"],
  });
  const pin =
    latitude !== undefined && longitude !== undefined
      ? { lat: latitude, lng: longitude }
      : null;

  function setPin(next: { lat: number; lng: number } | null) {
    const options = { shouldDirty: true, shouldValidate: true };
    setValue("latitude", next?.lat, options);
    setValue("longitude", next?.lng, options);
  }

  function handleOpenChange(next: boolean) {
    setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  const onSubmit = async (values: ReportIssueFormValues) => {
    const { photo, ...report } = values;

    try {
      const issue = await reportIssue(report);

      // The report is saved at this point, so a failed photo upload is not fatal.
      if (photo) {
        try {
          await uploadIssuePhoto(issue.issue_id, photo);
        } catch {
          toast.warning(
            "Your report was saved, but the photo could not be uploaded.",
          );
        }
      }

      toast.success("Report submitted");
      handleOpenChange(false);
      await queryClient.invalidateQueries({ queryKey: ["issues"] });
    } catch (error) {
      setError("root", {
        message:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred. Please try again.",
      });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      onOpenChangeComplete={(isOpen) => {
        // Clear the form once the closing animation has finished.
        if (!isOpen) reset();
      }}
    >
      {trigger && <DialogTrigger render={trigger} />}

      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto w-[90vw] max-w-360 sm:max-w-360">
        <form
          className="flex flex-col gap-4"
          onSubmit={handleSubmit(onSubmit)}
          noValidate
        >
          <DialogHeader>
            <DialogTitle>Report an issue</DialogTitle>
            <DialogDescription>
              Tell us what is happening so the council can investigate.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="category">Category *</Label>
            <Controller
              name="category"
              control={control}
              render={({ field }) => (
                <Select
                  items={CATEGORIES}
                  value={field.value ?? null}
                  onValueChange={(value) => field.onChange(value ?? undefined)}
                >
                  <SelectTrigger
                    id="category"
                    ref={field.ref}
                    onBlur={field.onBlur}
                    className="w-full"
                    aria-invalid={!!errors.category}
                  >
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
              )}
            />
            <FieldError message={errors.category?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="street_name">Street name *</Label>
              <Input
                id="street_name"
                autoComplete="street-address"
                aria-invalid={!!errors.street_name}
                {...register("street_name")}
              />
              <FieldError message={errors.street_name?.message} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="postcode">Postcode *</Label>
              <Input
                id="postcode"
                autoComplete="postal-code"
                aria-invalid={!!errors.postcode}
                {...register("postcode")}
              />
              <FieldError message={errors.postcode?.message} />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label id="location-pin-label">Exact location (optional)</Label>
            <IssueMap
              mode="interactive"
              value={pin}
              onChange={setPin}
              className="h-72"
              aria-label="Map: click to pin the exact location of the issue"
            />
            <div className="flex min-h-8 items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                {pin
                  ? `Pinned at ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}. Drag the pin to adjust.`
                  : "Click the map to pin the exact spot."}
              </p>
              {pin && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setPin(null)}
                >
                  Clear pin
                </Button>
              )}
            </div>
            <FieldError message={errors.latitude?.message} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              rows={4}
              placeholder="Describe the issue and where it is..."
              aria-invalid={!!errors.description}
              {...register("description")}
            />
            <FieldError message={errors.description?.message} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="desired_outcome">Desired outcome *</Label>
            <Textarea
              id="desired_outcome"
              rows={3}
              placeholder="What would you like the council to do?"
              aria-invalid={!!errors.desired_outcome}
              {...register("desired_outcome")}
            />
            <FieldError message={errors.desired_outcome?.message} />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="photo">Photo (optional)</Label>
            <Controller
              name="photo"
              control={control}
              render={({ field }) => (
                <Input
                  id="photo"
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  ref={field.ref}
                  name={field.name}
                  onBlur={field.onBlur}
                  onChange={(e) => field.onChange(e.target.files?.[0])}
                  aria-invalid={!!errors.photo}
                />
              )}
            />
            {errors.photo ? (
              <FieldError message={errors.photo.message} />
            ) : (
              <p className="text-sm text-muted-foreground">
                JPG or PNG, maximum 5 MB. One photo per report.
              </p>
            )}
          </div>

          {errors.root && (
            <p role="alert" className="text-sm text-destructive">
              {errors.root.message}
            </p>
          )}

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit report"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}
