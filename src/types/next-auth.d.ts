import { DefaultSession } from "next-auth";
import { type PlanType } from "@/types/plans";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      plan: PlanType;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    plan: PlanType;
  }
}
