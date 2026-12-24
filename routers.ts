import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import * as db from "./db";
import { tracks } from "../client/src/content";
import { z } from "zod";

const trackById = new Map(tracks.map((track) => [track.id, track]));

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  learning: router({
    mine: protectedProcedure.query(({ ctx }) => db.listEnrollments(ctx.user.id)),
    enroll: protectedProcedure.input(z.object({ courseId: z.string().min(1).max(64) })).mutation(async ({ ctx, input }) => {
      if (!trackById.has(input.courseId)) throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown course" });
      return db.setEnrollment(ctx.user.id, input.courseId, []);
    }),
    saveProgress: protectedProcedure.input(z.object({ courseId: z.string().min(1).max(64), completedStages: z.array(z.string()).max(6) })).mutation(async ({ ctx, input }) => {
      const track = trackById.get(input.courseId);
      if (!track) throw new TRPCError({ code: "BAD_REQUEST", message: "Unknown course" });
      const allowed = new Set(track.workflow.map((stage) => stage.title));
      const clean = [...new Set(input.completedStages)];
      if (clean.some((stage) => !allowed.has(stage))) throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid workflow stage" });
      return db.setEnrollment(ctx.user.id, input.courseId, clean);
    }),
  }),
});

export type AppRouter = typeof appRouter;
