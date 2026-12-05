/**
 * Brand icons for known secret/credential types.
 * Uses real image files from /public/icons/ where available,
 * falls back to SVG text badges for everything else.
 */

// ── Brands that have a real image file in /public/icons/ ─────────────────────
// pad: fraction of size used as padding (default 0.12). Use 0.05 for full-bleed logos.
const IMG_BRANDS: { match: RegExp; src: string; bg: string; pad?: number }[] = [
  { match: /PHISHING|URL_VISIT/i,   src: "/icons/phishing.svg", bg: "#1a0a0a", pad: 0.06 },
  { match: /AWS|AMAZON/i,           src: "/icons/aws.svg",    bg: "#232F3E" },
  { match: /STRIPE/i,               src: "/icons/stripe.svg", bg: "#0A2540" },
  { match: /SLACK/i,                src: "/icons/slack.svg",  bg: "#1a1a1a" },
  { match: /JWT|SECRET_KEY|API_KEY|TOKEN/i, src: "/icons/jwt.svg", bg: "#1a1a1a" },
  { match: /HUAWEI/i,               src: "/icons/huawei.svg",   bg: "#ffffff" },
  { match: /DOCKER/i,               src: "/icons/docker.svg",   bg: "#0d1218" },
  { match: /MONGO|POSTGRES|MYSQL|REDIS|DATABASE|DB_|BOLT_URI|SQL/i, src: "/icons/database.svg", bg: "#0d1218", pad: 0.05 },
];

// ── Text-badge fallbacks for everything else ──────────────────────────────────
type BrandDef = { bg: string; fg: string; label: string };

const BRANDS: { match: RegExp; def: BrandDef }[] = [
  { match: /GITHUB|GH_TOKEN/i,              def: { bg: "#24292E", fg: "#FFFFFF", label: "GH"  } },
  { match: /VERCEL/i,                        def: { bg: "#000000", fg: "#FFFFFF", label: "▲"   } },
  { match: /GOOGLE|GCP|FIREBASE/i,           def: { bg: "#4285F4", fg: "#FFFFFF", label: "G"   } },
  { match: /OPENAI|GPT|CHATGPT/i,            def: { bg: "#10A37F", fg: "#FFFFFF", label: "AI"  } },
  { match: /AZURE|MICROSOFT/i,               def: { bg: "#0078D4", fg: "#FFFFFF", label: "Az"  } },
  { match: /TWILIO/i,                        def: { bg: "#F22F46", fg: "#FFFFFF", label: "Tw"  } },
  { match: /SENDGRID/i,                      def: { bg: "#1A82E2", fg: "#FFFFFF", label: "SG"  } },
  { match: /HUGGING|HF_/i,                   def: { bg: "#FFD21E", fg: "#1A1A1A", label: "HF"  } },
  { match: /SUPABASE/i,                      def: { bg: "#3ECF8E", fg: "#1A1A1A", label: "Sb"  } },
  { match: /CLOUDFLARE/i,                    def: { bg: "#F38020", fg: "#FFFFFF", label: "CF"  } },
  { match: /DATADOG/i,                       def: { bg: "#632CA6", fg: "#FFFFFF", label: "DD"  } },
  { match: /SENTRY/i,                        def: { bg: "#362D59", fg: "#FFFFFF", label: "Se"  } },
  { match: /NPM/i,                           def: { bg: "#CB3837", fg: "#FFFFFF", label: "npm" } },
  { match: /HEROKU/i,                        def: { bg: "#430098", fg: "#FFFFFF", label: "Hk"  } },
  { match: /DIGITALOCEAN|DO_/i,              def: { bg: "#0080FF", fg: "#FFFFFF", label: "DO"  } },
  // PRIVATE_KEY only, never bare "PRIVATE" — PRIVATE_IP is a network address,
  // not a key, and used to wrongly land here.
  { match: /PRIVATE_KEY|RSA|SSH|PEM/i,       def: { bg: "#1F2937", fg: "#6EE7B7", label: "SSH" } },
];

const DEFAULT_DEF: BrandDef = { bg: "#1E293B", fg: "#94A3B8", label: "KEY" };

export function getSecretBrandDef(secretType: string): BrandDef {
  for (const { match, def } of BRANDS) {
    if (match.test(secretType)) return def;
  }
  return DEFAULT_DEF;
}

// GitHub — inline SVG Octocat (no image file available)
function GitHubIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <rect width={size} height={size} rx={size * 0.5} fill="#24292E" />
      <path
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
        fill="#ffffff"
        transform="scale(0.75) translate(4,4)"
      />
    </svg>
  );
}

/* ────────────────────────────────────────────────────────────────────────────
   Pictorial fallback icons — for secret types that are a recognizable REAL-
   WORLD data shape (a phone number, an email address, a credit card, a
   government ID, an IP address, a URL) rather than a specific vendor's
   credential. These cover both our ~120 built-in detectors and org-defined
   CUSTOM patterns (e.g. an admin's own "INDIAN_MOBILE" rule) — matched by
   keyword on the type name, same as a custom pattern would be named.
   ──────────────────────────────────────────────────────────────────────────── */
type IconFn = (props: { size: number; color: string }) => React.ReactElement;

const PhoneIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="7" y="2" width="10" height="20" rx="2.2" stroke={color} strokeWidth="1.8" />
    <path d="M11 18h2" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const EmailIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="2.5" y="5" width="19" height="14" rx="2.2" stroke={color} strokeWidth="1.8" />
    <path d="M3.5 6.5l8.5 7 8.5-7" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const CardIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="2" y="5" width="20" height="14" rx="2.2" stroke={color} strokeWidth="1.8" />
    <path d="M2 10h20" stroke={color} strokeWidth="1.8" />
    <path d="M5 15h5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const IdCardIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="2" y="4" width="20" height="16" rx="2.2" stroke={color} strokeWidth="1.8" />
    <circle cx="8" cy="11" r="2.2" stroke={color} strokeWidth="1.6" />
    <path d="M4.5 16.5c.6-1.8 2-2.7 3.5-2.7s2.9.9 3.5 2.7" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M14.5 9.5h5M14.5 13h5M14.5 16.5h3" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);
const NetworkIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="5" r="2.3" stroke={color} strokeWidth="1.7" />
    <circle cx="5" cy="18" r="2.3" stroke={color} strokeWidth="1.7" />
    <circle cx="19" cy="18" r="2.3" stroke={color} strokeWidth="1.7" />
    <path d="M12 7.3V12M12 12L6.3 16.2M12 12l5.7 4.2" stroke={color} strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);
const LinkIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M9.5 14.5l5-5" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M11 7l1.3-1.3a4 4 0 115.7 5.7L16.6 13" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M13 17l-1.3 1.3a4 4 0 11-5.7-5.7L7.4 11" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
const ChatIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M3 5.5A2.5 2.5 0 015.5 3h13A2.5 2.5 0 0121 5.5v9a2.5 2.5 0 01-2.5 2.5H9l-5 4v-4H5.5A2.5 2.5 0 013 14.5v-9z" stroke={color} strokeWidth="1.7" strokeLinejoin="round" />
  </svg>
);
const PulseIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M2 12h4l2.2-7 3.6 14L15 9l2 3h5" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const SparkleIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);
const ServerIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <rect x="3" y="4" width="18" height="6" rx="1.6" stroke={color} strokeWidth="1.7" />
    <rect x="3" y="14" width="18" height="6" rx="1.6" stroke={color} strokeWidth="1.7" />
    <path d="M6.5 7h.01M6.5 17h.01" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);
const BranchIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <circle cx="6" cy="5" r="2" stroke={color} strokeWidth="1.7" />
    <circle cx="6" cy="19" r="2" stroke={color} strokeWidth="1.7" />
    <circle cx="18" cy="12" r="2" stroke={color} strokeWidth="1.7" />
    <path d="M6 7v10" stroke={color} strokeWidth="1.7" />
    <path d="M6 9a6 6 0 006 6h4" stroke={color} strokeWidth="1.7" />
  </svg>
);
const ShieldKeyIcon: IconFn = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <path d="M12 3l7 3v5.2c0 4.3-2.9 7.6-7 8.8-4.1-1.2-7-4.5-7-8.8V6l7-3z" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
    <circle cx="11" cy="11.2" r="1.8" stroke={color} strokeWidth="1.4" />
    <path d="M12.3 12.5L15 15.2M15 15.2l1.2-1.2M15 15.2l1.6 1.6" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

type Bucket = "pii" | "phone" | "email" | "card" | "network" | "link" | "chat" | "monitoring" | "ai" | "server" | "branch" | "credential" | "database";

// Same dark-badge/white-glyph look as the existing vendor badges (JWT/Slack/
// Docker etc. all use a near-black background with a light icon) — kept
// uniform across every bucket rather than giving PII types their own accent
// colour, so the whole row of icons reads as one consistent icon set.
const BUCKET_ICON: Record<Exclude<Bucket, "database">, { icon: IconFn; bg: string; fg: string }> = {
  pii:         { icon: IdCardIcon,   bg: "#1a1a1a", fg: "#ffffff" },
  phone:       { icon: PhoneIcon,    bg: "#1a1a1a", fg: "#ffffff" },
  email:       { icon: EmailIcon,    bg: "#1a1a1a", fg: "#ffffff" },
  card:        { icon: CardIcon,     bg: "#1a1a1a", fg: "#ffffff" },
  network:     { icon: NetworkIcon,  bg: "#1a1a1a", fg: "#ffffff" },
  link:        { icon: LinkIcon,     bg: "#1a1a1a", fg: "#ffffff" },
  chat:        { icon: ChatIcon,     bg: "#1a1a1a", fg: "#ffffff" },
  monitoring:  { icon: PulseIcon,    bg: "#1a1a1a", fg: "#ffffff" },
  ai:          { icon: SparkleIcon,  bg: "#1a1a1a", fg: "#ffffff" },
  server:      { icon: ServerIcon,   bg: "#1a1a1a", fg: "#ffffff" },
  branch:      { icon: BranchIcon,   bg: "#1a1a1a", fg: "#ffffff" },
  credential:  { icon: ShieldKeyIcon, bg: "#1a1a1a", fg: "#ffffff" },
};

// Keyword match on the type's NAME — checked before the static table below,
// so an org's own CUSTOM pattern (e.g. "INDIAN_MOBILE", category "pii") gets
// a sensible icon too, not just our built-in detectors.
const KEYWORD_BUCKET: { match: RegExp; bucket: Bucket }[] = [
  { match: /MOBILE|PHONE_NUMBER|\bPHONE\b/i, bucket: "phone" },
  { match: /\bEMAIL\b/i,                     bucket: "email" },
  { match: /CREDIT_CARD|\bCARD\b/i,          bucket: "card" },
  { match: /AADHAAR|\bSSN\b|PASSPORT|NATIONAL_ID|PAN_CARD/i, bucket: "pii" },
  { match: /\bIP\b|IP_ADDRESS/i,             bucket: "network" },
  { match: /WEBHOOK|_URL\b|ENDPOINT/i,       bucket: "link" },
];

// Static fallback for our built-in detectors whose name carries no obvious
// keyword above — derived from each pattern's own `category` field in
// utils/patterns.js (cloud_security/auth/iac/cryptography/security/honeypot ->
// credential, monitoring -> monitoring, communication/social -> chat,
// payment/ecommerce -> card, database/cloud_storage -> database,
// web/web_framework/search/media/dev_tools -> link, vcs/ci_cd/
// container_registry/package_registry -> branch, ai -> ai, hosting -> server,
// network/geo/iot -> network). Types not listed here (truly generic
// high-entropy secrets) keep the plain "KEY" text badge — that's an honest
// label when there's nothing more specific to say.
const TYPE_BUCKET: Record<string, Bucket> = {
  AADHAAR_NUMBER: "pii", ADAFRUIT_IO_API_KEY: "network", ALGOLIA_API_KEY: "monitoring",
  ALIBABA_CLOUD_ACCESS_KEY_ID: "credential", AMAZON_AWS_ACCESS_KEY_ID: "credential",
  AMAZON_AWS_SECRET_ACCESS_KEY: "credential", AMAZON_AWS_SESSION_TOKEN: "credential",
  ANTHROPIC_API_KEY: "ai", API_ENDPOINT_WITH_TOKEN: "link",
  AUTHRESS_SERVICE_CLIENT_ACCESS_KEY: "credential", AUTHZED_API_TOKEN: "credential",
  BASIC_AUTH_URL: "link", BEARER_TOKEN: "link", CANARYTOKENS_URL: "credential",
  CERTIFICATE_PEM: "credential", CLERK_SECRET_KEY: "credential",
  CLOUDFLARE_GLOBAL_API_KEY: "credential", CLOUDINARY_URL: "database", COHERE_API_KEY: "ai",
  CREDIT_CARD: "pii", DATABASE_CONNECTION_STRING: "database", DATADOG_API_KEY: "monitoring",
  DATADOG_APP_KEY: "monitoring", DEEPSEEK_API_KEY: "ai", DIGITALOCEAN_TOKEN: "credential",
  DISCORD_BOT_TOKEN: "chat", DISCORD_WEBHOOK_URL: "chat", DOCKERHUB_TOKEN: "branch",
  DOCKER_REGISTRY_AUTH: "branch", DUFFEL_API_TOKEN: "credential", DYNATRACE_API_TOKEN: "monitoring",
  EASYPOST_API_TOKEN: "credential", ELASTIC_APM_SECRET_TOKEN: "monitoring",
  ELASTIC_CLOUD_API_KEY: "link", EMAIL_ADDRESS: "email", FACEBOOK_PAGE_ACCESS_TOKEN: "chat",
  FLUTTERWAVE_KEY: "card", FRAMEIO_API_TOKEN: "link", GENERIC_HIGH_ENTROPY_SECRET: "credential",
  GITGUARDIAN_API_KEY: "credential", GITHUB_RUNNER_REGISTRATION_TOKEN: "branch",
  GITHUB_TOKEN: "branch", GITLAB_RUNNER_TOKEN: "branch", GITLAB_TOKEN: "branch",
  GOCARDLESS_API_TOKEN: "card", GOOGLE_API_KEY: "credential", GOOGLE_OAUTH_ACCESS_TOKEN: "credential",
  GOOGLE_RECAPTCHA_SECRET_KEY: "credential", GOOGLE_SERVICE_ACCOUNT_KEY: "credential",
  GRAFANA_API_KEY: "monitoring", GRAFANA_CLOUD_API_KEY: "monitoring", GROQ_API_KEY: "ai",
  H2_DB_URL: "database", HASHICORP_VAULT_TOKEN: "credential", HASHICORP_VAULT_UNSEAL_KEY: "credential",
  HUAWEI_CLOUD_ACCESS_KEY: "credential", HUAWEI_CLOUD_SECRET_KEY: "credential",
  HUGGINGFACE_TOKEN: "ai", IBM_CLOUD_API_KEY: "credential", INTRA42_CLIENT_SECRET: "credential",
  JENKINS_API_TOKEN: "branch", JWT_KUBERNETES_TOKEN: "credential", LINEAR_API_KEY: "credential",
  LOGICMONITOR_API_KEY: "monitoring", MAILGUN_API_KEY: "email", MAPBOX_ACCESS_TOKEN: "network",
  MICROSOFT_AZURE_CLIENT_SECRET: "credential", MICROSOFT_AZURE_SAS_TOKEN: "credential",
  MICROSOFT_AZURE_STORAGE_CONNECTION_STRING: "credential", MISTRAL_API_KEY: "ai",
  NEO4J_BOLT_URI: "database", NETLIFY_TOKEN: "server", NEW_RELIC_LICENSE_KEY: "monitoring",
  NPM_ACCESS_TOKEN: "branch", OCI_API_KEY_FINGERPRINT: "credential", OCI_RESOURCE_OCID: "credential",
  ONEPASSWORD_SECRET_KEY: "credential", ONEPASSWORD_SERVICE_ACCOUNT_TOKEN: "credential",
  OPENAI_API_KEY: "ai", OPENAI_ORG_KEY: "ai", OPENSHIFT_USER_TOKEN: "branch",
  PAYPAL_BRAINTREE_ACCESS_TOKEN: "card", PINECONE_API_KEY: "ai", PLANETSCALE_API_TOKEN: "database",
  PLIVO_AUTH_ID: "chat", PLIVO_AUTH_TOKEN: "chat", POSTMAN_API_TOKEN: "link", PRIVATE_IP: "network",
  PYPI_API_TOKEN: "branch", RAILS_SECRET_KEY_BASE: "credential", RAILWAY_TOKEN: "branch",
  REDIS_CONNECTION_URL: "database", SENDGRID_API_KEY: "email", SENDINBLUE_API_KEY: "email",
  SENTRY_AUTH_TOKEN: "monitoring", SENTRY_DSN: "monitoring", SENTRY_ORG_TOKEN: "monitoring",
  SHOPIFY_API_TOKEN: "card", SHOPIFY_SHARED_SECRET: "card", SLACK_APP_TOKEN: "chat",
  SLACK_SIGNING_SECRET: "chat", SLACK_TOKEN: "chat", SLACK_WEBHOOK_URL: "chat",
  SSH_PRIVATE_KEY: "credential", SSN_US: "pii", STRIPE_RESTRICTED_KEY: "card",
  STRIPE_SECRET_KEY: "card", STRIPE_WEBHOOK_SECRET: "card", TELEGRAM_BOT_TOKEN: "chat",
  TENCENT_CLOUD_SECRET_ID: "credential", TENCENT_CLOUD_SECRET_KEY: "credential",
  TERRAFORM_CLOUD_TOKEN: "credential", TWILIO_ACCOUNT_SID: "chat", TWILIO_API_KEY: "chat",
  TWILIO_AUTH_TOKEN: "chat", VERCEL_BLOB_TOKEN: "server", VERCEL_TOKEN: "server",
  WEBHOOK_URL: "link", YANDEX_CLOUD_API_KEY: "credential", YANDEX_CLOUD_IAM_TOKEN: "credential",
};

function pictorialBadge(size: number, bg: string, icon: React.ReactElement) {
  return (
    <div style={{
      width: size, height: size, borderRadius: size * 0.28, background: bg,
      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
    }}>
      {icon}
    </div>
  );
}

export function SecretBrandIcon({ secretType, size = 22 }: { secretType: string; size?: number }) {
  // 1. GitHub — inline SVG
  if (/GITHUB|GH_TOKEN/i.test(secretType)) return <GitHubIcon size={size} />;

  // 2. Brands with a real image file
  for (const brand of IMG_BRANDS) {
    if (brand.match.test(secretType)) {
      const pad = (brand.pad ?? 0.12) * size;
      return (
        <div style={{
          width: size, height: size, borderRadius: size * 0.28,
          background: brand.bg,
          display: "flex", alignItems: "center", justifyContent: "center",
          overflow: "hidden", flexShrink: 0,
          padding: pad,
          boxSizing: "border-box",
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={brand.src}
            alt={secretType}
            style={{ objectFit: "contain", width: "100%", height: "100%", display: "block" }}
          />
        </div>
      );
    }
  }

  // 3. Vendor text-badge fallback
  for (const { match, def } of BRANDS) {
    if (match.test(secretType)) {
      const isSmall = def.label.length <= 2;
      const fontSize = isSmall ? Math.round(size * 0.42) : Math.round(size * 0.32);
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" style={{ flexShrink: 0 }}>
          <rect width={size} height={size} rx={size * 0.28} fill={def.bg} />
          <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central"
            fontSize={fontSize} fontWeight="800" fill={def.fg}
            fontFamily="-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" letterSpacing="-0.3">
            {def.label}
          </text>
        </svg>
      );
    }
  }

  // 4. Pictorial fallback by keyword — a real-world data shape (phone, email,
  // card, ID, IP, URL), not a vendor. Covers org-defined custom patterns too.
  for (const { match, bucket } of KEYWORD_BUCKET) {
    if (match.test(secretType)) {
      if (bucket === "database") return pictorialBadge(size, "#0d1218", <img src="/icons/database.svg" alt="" width={size * 0.76} height={size * 0.76} />);
      const { icon: Icon, bg, fg } = BUCKET_ICON[bucket];
      return pictorialBadge(size, bg, <Icon size={size * 0.56} color={fg} />);
    }
  }

  // 5. Pictorial fallback by known category (built-in detectors with no
  // keyword match above, e.g. NEW_RELIC_LICENSE_KEY -> monitoring).
  const bucket = TYPE_BUCKET[secretType.toUpperCase()];
  if (bucket) {
    if (bucket === "database") return pictorialBadge(size, "#0d1218", <img src="/icons/database.svg" alt="" width={size * 0.76} height={size * 0.76} />);
    const { icon: Icon, bg, fg } = BUCKET_ICON[bucket];
    return pictorialBadge(size, bg, <Icon size={size * 0.56} color={fg} />);
  }

  // 6. Last resort — a genuinely generic/unclassifiable secret.
  const { bg, fg, label } = DEFAULT_DEF;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" style={{ flexShrink: 0 }}>
      <rect width={size} height={size} rx={size * 0.28} fill={bg} />
      <text x={size / 2} y={size / 2} textAnchor="middle" dominantBaseline="central"
        fontSize={Math.round(size * 0.32)} fontWeight="800" fill={fg}
        fontFamily="-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif" letterSpacing="-0.3">
        {label}
      </text>
    </svg>
  );
}
