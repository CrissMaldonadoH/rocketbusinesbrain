import { withAuth } from "next-auth/middleware";

export default withAuth({
  callbacks: {
    authorized: ({ token }) => !!token,
  },
});

export const config = {
  /**
   * Protect every route EXCEPT:
   *  - "/"                -> the public login page
   *  - "/api/auth/*"      -> NextAuth's own sign-in/callback/sign-out endpoints
   *  - "/_next/*"         -> Next.js internals & static assets
   *  - files with an extension in /public (favicon.ico, images, etc.)
   */
  
  matcher: [
    "/((?!$|api/auth|api/health|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
  

  // Habilitado temporalmente para poder probar los endpoints crudos por
  // curl/Postman mientras se prueban los cambios de hoy — deja TODO /api
  // sin auth. Antes de mandar esto a producción, volver al matcher de
  // arriba (protege todo excepto api/auth y api/health).
  /*
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
  */
};
