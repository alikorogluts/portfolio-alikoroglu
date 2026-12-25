import styles from "./assistant-chat.module.css";

type Props = {
  size?: "small" | "large";
  state?: "idle" | "thinking";
  animate?: boolean;
};

export function AssistantPet({ size = "small", state = "idle", animate = false }: Props) {
  return (
    <span
      aria-hidden="true"
      className={styles.pet}
      data-size={size}
      data-state={state}
      data-animate={animate || undefined}
    >
      <svg
        className={styles.petBody}
        viewBox="0 0 96 96"
        fill="none"
        focusable="false"
        stroke="currentColor"
        strokeWidth="5.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path
            key={angle}
            transform={`rotate(${angle} 48 48)`}
            d="M35.876 41 48 34 73.98 49a13.856 13.856 0 0 1-13.856 24"
          />
        ))}
      </svg>
    </span>
  );
}
