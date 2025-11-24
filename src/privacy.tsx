import selectableStyles from "./selectable.module.css";

export function PrivacyScreen() {
  const supportEmail = "mail@bridj.link";
  const cloudflarePrivacyPolicy = "https://www.cloudflare.com/privacypolicy/";

  return (
    <div
      class={selectableStyles.selectable}
      style={{
        "font-family": "ui",
        width: "100%",
        "text-align": "start",
        "margin-top": "30%",
      }}
    >
      <h3
        style={{
          "user-select": "text",
        }}
      >
        Privacy Policy
      </h3>
      <p>
        We collect only the basic network traffic data necessary for the
        application to function, including IP addresses and basic device
        information.
      </p>
      <p>
        This data is solely used in aggregate to analyze network traffic
        patterns and optimize user experience. The only third party with access
        to this data is our hosting provider Cloudflare; their own privacy
        policy is available at{" "}
        <a href={cloudflarePrivacyPolicy}>{cloudflarePrivacyPolicy}</a>.
      </p>
      <p>
        We do not collect or retain any personal data, except for names and
        email addresses provided when contacting us or signing up for an
        account. This data is used exclusively to respond to inquiries or manage
        user accounts.
      </p>
      <p>
        You can contact us at{" "}
        <a href={"mailto:" + supportEmail}>{supportEmail}</a> for more
        information.
      </p>
    </div>
  );
}
