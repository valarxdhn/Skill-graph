const styles = {
  error: "border-red-300 bg-red-50 text-red-900",
  info: "border-zinc-300 bg-zinc-50 text-zinc-800",
  success: "border-green-300 bg-green-50 text-green-900",
  warning: "border-amber-300 bg-amber-50 text-amber-950",
};

export default function StatusMessage({ variant = "info", children }) {
  return (
    <p
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-md border px-3 py-2 text-sm ${styles[variant] || styles.info}`}
    >
      {children}
    </p>
  );
}
