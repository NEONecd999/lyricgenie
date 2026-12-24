// Where the site's calls to action go. The web app handles sign-up (Google / Apple) and, with
// ?upgrade=, opens Stripe checkout on that plan right after sign-in (Pro members land on their plan).
export const APP_STORE = "https://apps.apple.com/us/app/lyric-genie-songwriting-app/id6739787614";
/** App Store Connect campaign link: pt = our provider token (public), ct = the name shown under Analytics → Campaigns (max 40). */
export const appStoreCampaign = (campaign: string) => {
  const ct = campaign.replace(/[^\w.-]+/g, "_").slice(0, 40);
  return `https://apps.apple.com/app/apple-store/id6739787614?pt=127524908&ct=${encodeURIComponent(ct)}&mt=8`;
};
export const WEB_APP = "https://app.lyricgenie.app";
export const WEB_SIGNUP = `${WEB_APP}/signup`;
export const WEB_SIGNIN = `${WEB_APP}/login`;
export const webTrial = (plan: "monthly" | "yearly") => `${WEB_APP}/settings?upgrade=${plan}`;
