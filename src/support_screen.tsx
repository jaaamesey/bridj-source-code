import selectableStyles from "./selectable.module.css";

export function SupportScreen() {
  const supportEmail = "mail@bridj.link";

  return (
    <div
      class={selectableStyles.selectable}
      style={{
        "font-family": "ui",
        width: "100%",
        "text-align": "center",
        "margin-top": "30%",
      }}
    >
      For questions and support, contact us at{" "}
      <a href={"mailto:" + supportEmail}>{supportEmail}</a>.
    </div>
  );
}
