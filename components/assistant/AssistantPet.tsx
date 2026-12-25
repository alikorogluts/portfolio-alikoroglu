import styles from "./assistant-chat.module.css";

type Props = {
  size?: "small" | "large";
  state?: "idle" | "thinking";
  animate?: boolean;
};

export function AssistantPet({ size = "small", state = "idle", animate = false }: Props) {
  return (
    <span aria-hidden="true" className={styles.pet} data-size={size} data-state={state} data-animate={animate || undefined}>
      <svg className={styles.petBody} viewBox="0 0 96 96" fill="none" focusable="false">
        <path fill="#f5f4ef" d="M10 48 9 18Q9 10 16 13L35 24Q46 21 58 24L76 13Q82 10 82 18L81 46C89 69 74 82 46 82S3 70 10 48Z"/>
        <path fill="#c2c1bf" d="M10 60Q16 76 46 76T83 58Q81 82 46 82T10 60Z"/>
        <path fill="#212123" d="m16 22 12 7-11 7Zm59 0-12 7 11 7Z"/>
        <rect x="16" y="36" width="60" height="34" rx="17" fill="#161618"/>
        <g className={styles.petEye} fill="#faf9f6">
          <ellipse cx="33" cy="51" rx="3.6" ry="5.7"/>
          <ellipse cx="59" cy="51" rx="3.6" ry="5.7"/>
        </g>
        <path d="M40 56q3 5 6 0 3 5 6 0" stroke="#faf9f6" strokeWidth="2.4" strokeLinecap="round"/>
        <path d="M85 1Q86 10 95 11 86 12 85 21 84 12 75 11 84 10 85 1Z" fill="#fff"/>
      </svg>
    </span>
  );
}
