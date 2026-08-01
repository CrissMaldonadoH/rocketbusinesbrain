import type { NextAuthOptions } from "next-auth";
import AzureADProvider from "next-auth/providers/azure-ad";
import CredentialsProvider from "next-auth/providers/credentials";
import { verificarUsuarioAutorizado, verificarCredenciales, CredencialesInvalidasError, } from "@/app/backend/login/usuarios.model";


export const authOptions: NextAuthOptions = {
  providers: [
    AzureADProvider({
      clientId: process.env.AZURE_AD_CLIENT_ID as string,
      clientSecret: process.env.AZURE_AD_CLIENT_SECRET as string,
      tenantId: process.env.AZURE_AD_TENANT_ID as string,
      authorization: {
        params: { scope: "openid profile email User.Read" },
      },
    }),
    CredentialsProvider({
      id: "credentials",
      name: "Correo y contraseña",
      credentials: {
        correo: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.correo || !credentials?.password) {
          return null;
        }
        try {
          const usuario = await verificarCredenciales(credentials.correo, credentials.password);
          return {
            id: usuario.id,
            name: `${usuario.nombre} ${usuario.apellido ?? ""}`.trim(),
            email: usuario.correo,
          };
        } catch (err) {
          if (err instanceof CredencialesInvalidasError) {
            return null;
          }
          throw err;
        }
      },
    }),
  ],

  session: {
    strategy: "jwt",
    maxAge: 8 * 60 * 60, 
    updateAge: 60 * 60,
  },

  pages: {
    signIn: "/",
    error: "/",
  },

  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "azure-ad") {
        const correo = (profile as { email?: string } | undefined)?.email ?? user.email;

        if (!correo) {
          return `/?error=NotAuthorized`;
        }

        try {
          const autorizado = await verificarUsuarioAutorizado(correo);
          if (!autorizado) {
            return `/?error=NotAuthorized&correo=${encodeURIComponent(correo)}`;
          }
        } catch {
          return `/?error=default`;
        }
      }
      // El login con "credentials" ya fue validado dentro de authorize()
      return true;
    },
    async jwt({ token, account, profile }) {
      if (account) {
        token.accessToken = account.access_token;
        token.accessTokenExpires = account.expires_at
          ? account.expires_at * 1000
          : undefined;
        token.provider = account.provider;
      }
      if (profile) {
        token.name = (profile as { name?: string }).name ?? token.name;
        token.email = (profile as { email?: string }).email ?? token.email;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.name = token.name ?? session.user.name;
        session.user.email = token.email ?? session.user.email;
      }
      session.provider = token.provider;
      session.accessTokenExpires = token.accessTokenExpires;
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,
};
