import { z } from "zod";

export const emailSchema = z.string('Enter a valid email.')
    .trim()
    .toLowerCase()
    .pipe(z.email('Enter a valid email address.'))