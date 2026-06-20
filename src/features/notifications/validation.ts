import { z } from "zod";

export const notificationUpdateSchema = z.object({
  read: z.boolean(),
});
