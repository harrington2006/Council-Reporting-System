import { z } from "zod";

export const ISSUE_CATEGORIES = ["pothole", "lighting", "litter", "other"] as const;

export const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png"];

export const reportIssueSchema = z
  .object({
  category: z.enum(ISSUE_CATEGORIES, { error: "Select a category." }),
  street_name: z.string().trim().min(1, "Enter the street name."),
  postcode: z.string().trim().min(1, "Enter the postcode."),
  description: z
    .string()
    .trim()
    .min(1, "Describe the issue.")
    .max(2000, "Keep the description to 2000 characters or fewer."),
  desired_outcome: z
    .string()
    .trim()
    .min(1, "Tell us what you would like the council to do.")
    .max(1000, "Keep the desired outcome to 1000 characters or fewer."),
  photo: z
    .instanceof(File)
    .refine((file) => PHOTO_TYPES.includes(file.type), "Choose a JPG or PNG image.")
    .refine((file) => file.size <= MAX_PHOTO_SIZE, "The photo must be 5 MB or smaller.")
    .optional(),
  // Optional map pin: both coordinates or neither.
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
})
  .refine(
    (values) => (values.latitude === undefined) === (values.longitude === undefined),
    { message: "Pin the location again on the map.", path: ["latitude"] },
  );
export type ReportIssueFormValues = z.infer<typeof reportIssueSchema>;
