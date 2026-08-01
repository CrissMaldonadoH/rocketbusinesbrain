import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface Session {
    provider?: string;
    accessTokenExpires?: number;
    user?: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string;
    accessTokenExpires?: number;
    provider?: string;
  }
}
