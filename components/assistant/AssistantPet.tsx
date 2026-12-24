import styles from "./assistant-chat.module.css";

type Props = {
  size?: "small" | "large";
  state?: "idle" | "thinking";
  animate?: boolean;
};

/** A tiny, original character. Decorative only; no image requests or extra AI calls. */
export function AssistantPet({ size = "small", state = "idle", animate = false }: Props) {
  return (
    <span aria-hidden="true" className={styles.pet}
      data-size={size} data-state={state} data-animate={animate || undefined}>
      <span className={styles.petShadow}/>
      <span className={styles.petBody}>
        <span className={styles.petFace}>
          <span className={styles.petEye}/>
          <span className={styles.petEye}/>
        </span>
        <span className={styles.petSmile}/>
      </span>
    </span>
  );
}
