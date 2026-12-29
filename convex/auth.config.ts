const clerkIssuerDomain = process.env.CLERK_JWT_ISSUER_DOMAIN?.trim();

const authConfig = {
  providers: clerkIssuerDomain
    ? [
        {
          domain: clerkIssuerDomain,
          applicationID: "convex",
        },
      ]
    : [],
};

export default authConfig;
